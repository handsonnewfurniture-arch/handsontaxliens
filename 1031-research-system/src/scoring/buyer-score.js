/**
 * Buyer Scoring Engine
 * Calculates 0-100 score for buyer acquisition likelihood + 1031 urgency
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
const buyerConfig = scoringConfig.buyer;
const classificationConfig = scoringConfig.classification.buyer;

/**
 * Calculate recent activity score (30 points)
 * @param {Object} buyer - Buyer data
 * @returns {Object} Score breakdown
 */
function scoreRecentActivity(buyer) {
  const config = buyerConfig.recent_activity;
  let points = 0;
  const breakdown = {};

  // Recent disposition (0-15 points)
  if (buyer.days_since_disposition !== undefined && buyer.days_since_disposition !== null) {
    const days = buyer.days_since_disposition;
    const thresholds = config.factors.recent_disposition.thresholds;

    if (days <= 30) {
      breakdown.recent_disposition = thresholds.critical;
    } else if (days <= 90) {
      breakdown.recent_disposition = thresholds.urgent;
    } else if (days <= 180) {
      breakdown.recent_disposition = thresholds.active;
    } else if (days <= 365) {
      breakdown.recent_disposition = thresholds.moderate;
    } else {
      breakdown.recent_disposition = thresholds.low;
    }

    points += breakdown.recent_disposition;
  }

  // Recent acquisition (0-10 points)
  if (buyer.days_since_acquisition !== undefined && buyer.days_since_acquisition !== null) {
    const days = buyer.days_since_acquisition;
    const thresholds = config.factors.recent_acquisition.thresholds;

    if (days <= 90) {
      breakdown.recent_acquisition = thresholds.very_active;
    } else if (days <= 180) {
      breakdown.recent_acquisition = thresholds.active;
    } else if (days <= 365) {
      breakdown.recent_acquisition = thresholds.moderate;
    } else {
      breakdown.recent_acquisition = thresholds.low;
    }

    points += breakdown.recent_acquisition;
  }

  // Transaction frequency (0-5 points)
  if (buyer.transactions_per_year) {
    const freq = buyer.transactions_per_year;
    const thresholds = config.factors.transaction_frequency.thresholds;

    if (freq >= 6) {
      breakdown.transaction_frequency = thresholds.very_high;
    } else if (freq >= 3) {
      breakdown.transaction_frequency = thresholds.high;
    } else if (freq === 2) {
      breakdown.transaction_frequency = thresholds.moderate;
    } else if (freq === 1) {
      breakdown.transaction_frequency = thresholds.low;
    } else {
      breakdown.transaction_frequency = thresholds.minimal;
    }

    points += breakdown.transaction_frequency;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate portfolio characteristics score (25 points)
 * @param {Object} buyer - Buyer data
 * @returns {Object} Score breakdown
 */
function scorePortfolioCharacteristics(buyer) {
  const config = buyerConfig.portfolio_characteristics;
  let points = 0;
  const breakdown = {};

  // Portfolio size (0-10 points)
  if (buyer.portfolio_size) {
    const size = buyer.portfolio_size;
    const thresholds = config.factors.portfolio_size.thresholds;

    if (size >= 10) {
      breakdown.portfolio_size = thresholds.institutional;
    } else if (size >= 5) {
      breakdown.portfolio_size = thresholds.large;
    } else if (size >= 3) {
      breakdown.portfolio_size = thresholds.medium;
    } else if (size === 2) {
      breakdown.portfolio_size = thresholds.small;
    } else {
      breakdown.portfolio_size = thresholds.individual;
    }

    points += breakdown.portfolio_size;
  }

  // Expansion pattern (0-10 points)
  if (buyer.acquisitions_last_year) {
    const acqs = buyer.acquisitions_last_year;
    const pointsConfig = config.factors.expansion_pattern.points;

    if (acqs >= 3) {
      breakdown.expansion_pattern = pointsConfig.rapid_growth;
    } else if (acqs === 2) {
      breakdown.expansion_pattern = pointsConfig.steady_growth;
    } else if (acqs === 1) {
      breakdown.expansion_pattern = pointsConfig.slow_growth;
    } else {
      breakdown.expansion_pattern = pointsConfig.stable;
    }

    points += breakdown.expansion_pattern;
  }

  // Geographic focus (0-5 points)
  if (buyer.market_count) {
    const markets = buyer.market_count;
    const pointsConfig = config.factors.geographic_focus.points;

    if (markets <= 2) {
      breakdown.geographic_focus = pointsConfig.concentrated;
    } else if (markets <= 5) {
      breakdown.geographic_focus = pointsConfig.regional;
    } else {
      breakdown.geographic_focus = pointsConfig.diversified;
    }

    points += breakdown.geographic_focus;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate 1031 urgency score (25 points)
 * @param {Object} buyer - Buyer data
 * @returns {Object} Score breakdown
 */
function score1031Urgency(buyer) {
  const config = buyerConfig.urgency_1031;
  let points = 0;
  const breakdown = {};

  // Confirmed disposition (0-15 points)
  if (buyer.disposition_evidence) {
    const pointsConfig = config.factors.confirmed_disposition.points;

    switch (buyer.disposition_evidence) {
      case 'confirmed_sale':
        breakdown.confirmed_disposition = pointsConfig.confirmed_sale;
        break;
      case 'likely_sale':
        breakdown.confirmed_disposition = pointsConfig.likely_sale;
        break;
      case 'possible_sale':
        breakdown.confirmed_disposition = pointsConfig.possible_sale;
        break;
      default:
        breakdown.confirmed_disposition = pointsConfig.no_evidence;
    }

    points += breakdown.confirmed_disposition;
  }

  // Deadline proximity (0-10 points)
  if (buyer.days_until_deadline !== undefined && buyer.days_until_deadline !== null) {
    const days = buyer.days_until_deadline;
    const thresholds = config.factors.deadline_proximity.thresholds;

    if (days <= 45) {
      breakdown.deadline_proximity = thresholds.critical;
    } else if (days <= 90) {
      breakdown.deadline_proximity = thresholds.urgent;
    } else if (days <= 135) {
      breakdown.deadline_proximity = thresholds.moderate;
    } else if (days <= 180) {
      breakdown.deadline_proximity = thresholds.low;
    } else {
      breakdown.deadline_proximity = thresholds.no_deadline;
    }

    points += breakdown.deadline_proximity;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate acquisition criteria score (15 points)
 * @param {Object} buyer - Buyer data
 * @returns {Object} Score breakdown
 */
function scoreAcquisitionCriteria(buyer) {
  const config = buyerConfig.acquisition_criteria;
  let points = 0;
  const breakdown = {};

  // Clear preferences (0-10 points)
  if (buyer.criteria_clarity) {
    const pointsConfig = config.factors.clear_preferences.points;

    switch (buyer.criteria_clarity) {
      case 'well_defined':
        breakdown.clear_preferences = pointsConfig.well_defined;
        break;
      case 'partially_defined':
        breakdown.clear_preferences = pointsConfig.partially_defined;
        break;
      case 'unclear':
        breakdown.clear_preferences = pointsConfig.unclear;
        break;
      default:
        breakdown.clear_preferences = pointsConfig.unknown;
    }

    points += breakdown.clear_preferences;
  }

  // Deal size known (0-5 points)
  if (buyer.deal_size_confidence) {
    const pointsConfig = config.factors.deal_size_known.points;

    switch (buyer.deal_size_confidence) {
      case 'precise':
        breakdown.deal_size_known = pointsConfig.precise;
        break;
      case 'range_known':
        breakdown.deal_size_known = pointsConfig.range_known;
        break;
      case 'estimated':
        breakdown.deal_size_known = pointsConfig.estimated;
        break;
      default:
        breakdown.deal_size_known = pointsConfig.unknown;
    }

    points += breakdown.deal_size_known;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Calculate data confidence score (5 points)
 * @param {Object} buyer - Buyer data
 * @returns {Object} Score breakdown
 */
function scoreDataConfidence(buyer) {
  const config = buyerConfig.data_confidence;
  let points = 0;
  const breakdown = {};

  // Source reliability (0-5 points)
  if (buyer.data_reliability) {
    const pointsConfig = config.factors.source_reliability.points;

    switch (buyer.data_reliability) {
      case 'verified':
        breakdown.source_reliability = pointsConfig.verified;
        break;
      case 'public_records':
        breakdown.source_reliability = pointsConfig.public_records;
        break;
      case 'estimated':
        breakdown.source_reliability = pointsConfig.estimated;
        break;
      default:
        breakdown.source_reliability = pointsConfig.unknown;
    }

    points += breakdown.source_reliability;
  }

  return { points, breakdown, max: config.weight };
}

/**
 * Classify buyer urgency based on score
 * @param {number} score - Buyer score
 * @returns {string} Classification (Critical/High/Moderate/Low)
 */
function classifyBuyerUrgency(score) {
  if (score >= classificationConfig.urgency.critical) {
    return 'Critical';
  } else if (score >= classificationConfig.urgency.high) {
    return 'High';
  } else if (score >= classificationConfig.urgency.moderate) {
    return 'Moderate';
  } else {
    return 'Low';
  }
}

/**
 * Calculate estimated 1031 deadlines
 * @param {Date} dispositionDate - Sale/disposition date
 * @returns {Object} Deadline dates
 */
function calculate1031Deadlines(dispositionDate) {
  if (!dispositionDate) return null;

  const saleDate = new Date(dispositionDate);
  const deadline45 = new Date(saleDate);
  deadline45.setDate(deadline45.getDate() + 45);

  const deadline180 = new Date(saleDate);
  deadline180.setDate(deadline180.getDate() + 180);

  return {
    sale_date: saleDate.toISOString().split('T')[0],
    deadline_45_day: deadline45.toISOString().split('T')[0],
    deadline_180_day: deadline180.toISOString().split('T')[0],
    days_remaining_45: Math.max(0, Math.floor((deadline45 - new Date()) / (1000 * 60 * 60 * 24))),
    days_remaining_180: Math.max(0, Math.floor((deadline180 - new Date()) / (1000 * 60 * 60 * 24))),
  };
}

/**
 * Calculate complete buyer score
 * @param {Object} buyer - Buyer data with all signals
 * @returns {Object} Complete scoring result
 */
export function calculateBuyerScore(buyer) {
  logger.debug({ buyer_name: buyer.buyer_name }, 'Calculating buyer score');

  const categories = {
    recent_activity: scoreRecentActivity(buyer),
    portfolio_characteristics: scorePortfolioCharacteristics(buyer),
    urgency_1031: score1031Urgency(buyer),
    acquisition_criteria: scoreAcquisitionCriteria(buyer),
    data_confidence: scoreDataConfidence(buyer),
  };

  // Calculate total score
  const totalScore = Object.values(categories).reduce((sum, cat) => sum + cat.points, 0);

  // Classify urgency
  const urgency = classifyBuyerUrgency(totalScore);

  // Calculate deadlines if disposition date available
  const deadlines = buyer.recent_disposition_date ? calculate1031Deadlines(buyer.recent_disposition_date) : null;

  // Calculate confidence from data confidence category
  const confidenceScore = categories.data_confidence.points * 20; // Convert to 0-100 scale

  const result = {
    buyer_score: Math.round(totalScore * 10) / 10, // Round to 1 decimal
    urgency_classification: urgency,
    confidence_score: Math.round(confidenceScore),
    deadlines,
    categories,
    breakdown: {
      recent_activity: categories.recent_activity.points,
      portfolio_characteristics: categories.portfolio_characteristics.points,
      urgency_1031: categories.urgency_1031.points,
      acquisition_criteria: categories.acquisition_criteria.points,
      data_confidence: categories.data_confidence.points,
    },
  };

  logger.info(
    {
      buyer_name: buyer.buyer_name,
      score: result.buyer_score,
      urgency: result.urgency_classification,
    },
    'Buyer score calculated'
  );

  return result;
}

export default {
  calculateBuyerScore,
  calculate1031Deadlines,
};
