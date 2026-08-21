/**
 * Seller Scoring Engine
 * Calculates 0-100 score for likelihood of sale + 1031 suitability
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import YAML from 'yaml';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load scoring configuration
const scoringConfigPath = join(__dirname, '../../config/scoring.yaml');
const scoringConfig = YAML.parse(readFileSync(scoringConfigPath, 'utf8'));
const sellerConfig = scoringConfig.seller;
const classificationConfig = scoringConfig.classification.seller;

/**
 * Calculate ownership/equity score (25 points)
 * @param {Object} property - Property data
 * @returns {Object} Score breakdown
 */
function scoreOwnershipEquity(property) {
  const config = sellerConfig.ownership_equity;
  let points = 0;
  const breakdown = {};

  // Hold period score (0-10 points)
  if (property.years_owned !== undefined && property.years_owned !== null) {
    const years = property.years_owned;
    const thresholds = config.factors.hold_period.thresholds;

    if (years >= 10) {
      breakdown.hold_period = thresholds.excellent;
    } else if (years >= 7) {
      breakdown.hold_period = thresholds.good;
    } else if (years >= 5) {
      breakdown.hold_period = thresholds.average;
    } else if (years >= 3) {
      breakdown.hold_period = thresholds.low;
    } else {
      breakdown.hold_period = thresholds.minimal;
    }

    points += breakdown.hold_period;
  }

  // Appreciation score (0-10 points)
  if (property.purchase_price && property.estimated_value) {
    const ratio = property.estimated_value / property.purchase_price;
    const thresholds = config.factors.appreciation.thresholds;

    if (ratio >= 2.0) {
      breakdown.appreciation = thresholds.excellent;
    } else if (ratio >= 1.5) {
      breakdown.appreciation = thresholds.good;
    } else if (ratio >= 1.25) {
      breakdown.appreciation = thresholds.average;
    } else if (ratio >= 1.1) {
      breakdown.appreciation = thresholds.low;
    } else {
      breakdown.appreciation = thresholds.minimal;
    }

    points += breakdown.appreciation;
  }

  // Equity position score (0-5 points)
  if (property.estimated_equity && property.estimated_value) {
    const equityPct = (property.estimated_equity / property.estimated_value) * 100;
    const thresholds = config.factors.equity_position.thresholds;

    if (equityPct >= 70) {
      breakdown.equity_position = thresholds.excellent;
    } else if (equityPct >= 60) {
      breakdown.equity_position = thresholds.good;
    } else if (equityPct >= 50) {
      breakdown.equity_position = thresholds.average;
    } else if (equityPct >= 40) {
      breakdown.equity_position = thresholds.low;
    } else {
      breakdown.equity_position = thresholds.minimal;
    }

    points += breakdown.equity_position;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate investor characteristics score (20 points)
 * @param {Object} property - Property data
 * @returns {Object} Score breakdown
 */
function scoreInvestorCharacteristics(property) {
  const config = sellerConfig.investor_characteristics;
  let points = 0;
  const breakdown = {};

  // Absentee ownership (0-5 points)
  if (property.absentee_status) {
    const pointsConfig = config.factors.absentee_ownership.points;

    if (property.absentee_status === 'different_state') {
      breakdown.absentee = pointsConfig.different_state;
    } else if (property.absentee_status === 'different_county') {
      breakdown.absentee = pointsConfig.different_county;
    } else {
      breakdown.absentee = pointsConfig.same_county;
    }

    points += breakdown.absentee;
  }

  // Entity ownership (0-5 points)
  if (property.ownership_type) {
    const pointsConfig = config.factors.entity_ownership.points;

    if (['llc', 'corp', 'corporation'].includes(property.ownership_type.toLowerCase())) {
      breakdown.entity_type = pointsConfig.llc_corp;
    } else if (property.ownership_type.toLowerCase().includes('trust')) {
      breakdown.entity_type = pointsConfig.trust;
    } else if (property.ownership_type.toLowerCase().includes('partnership')) {
      breakdown.entity_type = pointsConfig.partnership;
    } else {
      breakdown.entity_type = pointsConfig.individual;
    }

    points += breakdown.entity_type;
  }

  // Portfolio size (0-5 points)
  if (property.portfolio_size_estimate) {
    const size = property.portfolio_size_estimate;
    const thresholds = config.factors.portfolio_size.thresholds;

    if (size >= 5) {
      breakdown.portfolio_size = thresholds.excellent;
    } else if (size >= 3) {
      breakdown.portfolio_size = thresholds.good;
    } else if (size === 2) {
      breakdown.portfolio_size = thresholds.average;
    } else {
      breakdown.portfolio_size = thresholds.low;
    }

    points += breakdown.portfolio_size;
  }

  // Repeat investor (0-5 points)
  if (property.acquisition_history) {
    const pointsConfig = config.factors.repeat_investor.points;

    if (property.acquisition_history >= 3) {
      breakdown.repeat_investor = pointsConfig.multiple_acquisitions;
    } else if (property.acquisition_history > 0) {
      breakdown.repeat_investor = pointsConfig.single_acquisition;
    } else {
      breakdown.repeat_investor = pointsConfig.no_pattern;
    }

    points += breakdown.repeat_investor;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate disposition signals score (25 points)
 * @param {Object} property - Property data
 * @returns {Object} Score breakdown
 */
function scoreDispositionSignals(property) {
  const config = sellerConfig.disposition_signals;
  let points = 0;
  const breakdown = {};

  // Listing history (0-10 points)
  if (property.listing_status) {
    const pointsConfig = config.factors.listing_history.points;

    switch (property.listing_status) {
      case 'recent_listing':
        breakdown.listing_history = pointsConfig.recent_listing;
        break;
      case 'expired_listing':
        breakdown.listing_history = pointsConfig.expired_listing;
        break;
      case 'withdrawn_listing':
        breakdown.listing_history = pointsConfig.withdrawn_listing;
        break;
      case 'price_reduction':
        breakdown.listing_history = pointsConfig.price_reduction;
        break;
      default:
        breakdown.listing_history = pointsConfig.no_listing;
    }

    points += breakdown.listing_history;
  }

  // Portfolio activity (0-5 points)
  if (property.recent_portfolio_sales) {
    const pointsConfig = config.factors.portfolio_activity.points;

    if (property.recent_portfolio_sales >= 3) {
      breakdown.portfolio_activity = pointsConfig.multiple_sales;
    } else if (property.recent_portfolio_sales >= 1) {
      breakdown.portfolio_activity = pointsConfig.recent_sale;
    } else {
      breakdown.portfolio_activity = pointsConfig.no_activity;
    }

    points += breakdown.portfolio_activity;
  }

  // Market exit signals (0-5 points)
  if (property.market_exit_signal) {
    const pointsConfig = config.factors.market_exit_signals.points;

    if (property.market_exit_signal === 'selling_multiple') {
      breakdown.market_exit = pointsConfig.selling_multiple;
    } else if (property.market_exit_signal === 'consolidating') {
      breakdown.market_exit = pointsConfig.consolidating;
    } else {
      breakdown.market_exit = pointsConfig.no_signals;
    }

    points += breakdown.market_exit;
  }

  // Ownership changes (0-5 points)
  if (property.ownership_changes) {
    const pointsConfig = config.factors.ownership_changes.points;

    if (property.ownership_changes === 'entity_restructure') {
      breakdown.ownership_changes = pointsConfig.entity_restructure;
    } else if (property.ownership_changes === 'title_transfer') {
      breakdown.ownership_changes = pointsConfig.title_transfer;
    } else {
      breakdown.ownership_changes = pointsConfig.no_changes;
    }

    points += breakdown.ownership_changes;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate 1031 suitability score (20 points)
 * @param {Object} property - Property data
 * @returns {Object} Score breakdown
 */
function score1031Suitability(property) {
  const config = sellerConfig.suitability_1031;
  let points = 0;
  const breakdown = {};

  // Property classification (0-10 points)
  if (property.use_classification) {
    const pointsConfig = config.factors.property_classification.points;

    switch (property.use_classification) {
      case 'investment_rental':
        breakdown.classification = pointsConfig.investment_rental;
        break;
      case 'business_property':
        breakdown.classification = pointsConfig.business_property;
        break;
      case 'mixed_use':
        breakdown.classification = pointsConfig.mixed_use;
        break;
      case 'primary_residence':
        breakdown.classification = pointsConfig.primary_residence;
        break;
      default:
        breakdown.classification = pointsConfig.investment_rental; // Default assume investment
    }

    points += breakdown.classification;
  } else {
    // Default to investment if no classification
    breakdown.classification = config.factors.property_classification.points.investment_rental;
    points += breakdown.classification;
  }

  // Tax motivation (0-5 points)
  if (property.unrealized_gain) {
    const pointsConfig = config.factors.tax_motivation.points;

    if (property.unrealized_gain >= 500000) {
      breakdown.tax_motivation = pointsConfig.high_gain;
    } else if (property.unrealized_gain >= 100000) {
      breakdown.tax_motivation = pointsConfig.moderate_gain;
    } else if (property.unrealized_gain > 0) {
      breakdown.tax_motivation = pointsConfig.low_gain;
    }

    points += breakdown.tax_motivation || 0;
  }

  // Portfolio patterns (0-5 points)
  if (property.portfolio_pattern) {
    const pointsConfig = config.factors.portfolio_patterns.points;

    switch (property.portfolio_pattern) {
      case 'consolidation':
        breakdown.portfolio_pattern = pointsConfig.consolidation;
        break;
      case 'upgrade':
        breakdown.portfolio_pattern = pointsConfig.upgrade;
        break;
      case 'diversification':
        breakdown.portfolio_pattern = pointsConfig.diversification;
        break;
      default:
        breakdown.portfolio_pattern = pointsConfig.no_pattern;
    }

    points += breakdown.portfolio_pattern;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate data confidence score (10 points)
 * @param {Object} property - Property data
 * @returns {Object} Score breakdown
 */
function scoreDataConfidence(property) {
  const config = sellerConfig.data_confidence;
  let points = 0;
  const breakdown = {};

  // Source reliability (0-5 points)
  if (property.primary_source) {
    const pointsConfig = config.factors.source_reliability.points;

    if (property.primary_source === 'county_records') {
      breakdown.source_reliability = pointsConfig.county_records;
    } else if (property.primary_source === 'public_records') {
      breakdown.source_reliability = pointsConfig.public_records;
    } else if (property.primary_source === 'estimated') {
      breakdown.source_reliability = pointsConfig.estimated;
    } else {
      breakdown.source_reliability = pointsConfig.unknown;
    }

    points += breakdown.source_reliability;
  }

  // Data completeness (0-5 points)
  if (property.data_completeness_pct) {
    const pct = property.data_completeness_pct;
    const thresholds = config.factors.data_completeness.thresholds;

    if (pct >= 90) {
      breakdown.data_completeness = thresholds.excellent;
    } else if (pct >= 75) {
      breakdown.data_completeness = thresholds.good;
    } else if (pct >= 60) {
      breakdown.data_completeness = thresholds.average;
    } else if (pct >= 40) {
      breakdown.data_completeness = thresholds.low;
    } else {
      breakdown.data_completeness = thresholds.minimal;
    }

    points += breakdown.data_completeness;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Classify 1031 probability based on score
 * @param {number} score - Seller score
 * @returns {string} Classification (High/Medium/Low)
 */
function classify1031Probability(score) {
  if (score >= classificationConfig.probability_1031.high) {
    return 'High';
  } else if (score >= classificationConfig.probability_1031.medium) {
    return 'Medium';
  } else {
    return 'Low';
  }
}

/**
 * Extract top 3 signals from scoring breakdown
 * @param {Object} categories - Category scores
 * @returns {Array} Top 3 signals with evidence
 */
function extractTopSignals(categories, property) {
  const signals = [];

  // Ownership/Equity signals
  const ownershipBreakdown = categories.ownership_equity.breakdown;
  if (ownershipBreakdown.hold_period >= 7) {
    signals.push({
      signal: `Long hold period (${property.years_owned?.toFixed(1)} years)`,
      points: ownershipBreakdown.hold_period,
      evidence: 'County assessor records',
    });
  }
  if (ownershipBreakdown.appreciation >= 7) {
    const gain = property.estimated_value - property.purchase_price;
    signals.push({
      signal: `Significant appreciation ($${(gain / 1000).toFixed(0)}K unrealized gain)`,
      points: ownershipBreakdown.appreciation,
      evidence: 'Purchase price vs current estimate',
    });
  }
  if (ownershipBreakdown.equity_position >= 4) {
    const equityPct = ((property.estimated_equity / property.estimated_value) * 100).toFixed(0);
    signals.push({
      signal: `High equity position (${equityPct}%)`,
      points: ownershipBreakdown.equity_position,
      evidence: 'Estimated value minus debt',
    });
  }

  // Investor Characteristics signals
  const investorBreakdown = categories.investor_characteristics.breakdown;
  if (investorBreakdown.absentee >= 3) {
    signals.push({
      signal: 'Absentee ownership',
      points: investorBreakdown.absentee,
      evidence: 'Mailing address differs from property location',
    });
  }
  if (investorBreakdown.portfolio_size >= 4) {
    signals.push({
      signal: `Portfolio owner (${property.portfolio_size_estimate} properties)`,
      points: investorBreakdown.portfolio_size,
      evidence: 'Entity search and public records',
    });
  }

  // Disposition Signals
  const dispositionBreakdown = categories.disposition_signals.breakdown;
  if (dispositionBreakdown.listing_history >= 6) {
    signals.push({
      signal: 'Recent listing activity',
      points: dispositionBreakdown.listing_history,
      evidence: 'MLS history or property listing sites',
    });
  }
  if (dispositionBreakdown.portfolio_activity >= 4) {
    signals.push({
      signal: 'Recent portfolio sale activity',
      points: dispositionBreakdown.portfolio_activity,
      evidence: 'Public transfer records',
    });
  }

  // Sort by points and return top 3
  signals.sort((a, b) => b.points - a.points);
  return signals.slice(0, 3);
}

/**
 * Calculate complete seller score
 * @param {Object} property - Property data with all signals
 * @returns {Object} Complete scoring result
 */
export function calculateSellerScore(property) {
  logger.debug({ property_address: property.property_address }, 'Calculating seller score');

  const categories = {
    ownership_equity: scoreOwnershipEquity(property),
    investor_characteristics: scoreInvestorCharacteristics(property),
    disposition_signals: scoreDispositionSignals(property),
    suitability_1031: score1031Suitability(property),
    data_confidence: scoreDataConfidence(property),
  };

  // Calculate total score
  const totalScore = Object.values(categories).reduce((sum, cat) => sum + cat.points, 0);

  // Classify 1031 probability
  const probability = classify1031Probability(totalScore);

  // Extract top signals
  const topSignals = extractTopSignals(categories, property);

  // Calculate confidence from data confidence category
  const confidenceScore = categories.data_confidence.points * 10; // Convert to 0-100 scale

  const result = {
    seller_score: Math.round(totalScore * 10) / 10, // Round to 1 decimal
    probability_1031: probability,
    confidence_score: Math.round(confidenceScore),
    categories,
    top_signals: topSignals,
    breakdown: {
      ownership_equity: categories.ownership_equity.points,
      investor_characteristics: categories.investor_characteristics.points,
      disposition_signals: categories.disposition_signals.points,
      suitability_1031: categories.suitability_1031.points,
      data_confidence: categories.data_confidence.points,
    },
  };

  logger.info(
    {
      property_address: property.property_address,
      score: result.seller_score,
      probability: result.probability_1031,
    },
    'Seller score calculated'
  );

  return result;
}

export default {
  calculateSellerScore,
};
