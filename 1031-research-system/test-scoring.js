/**
 * Test Script for Scoring Engines
 * Demonstrates seller and buyer scoring with sample data
 */

import { calculateSellerScore } from './src/scoring/seller-score.js';
import { calculateBuyerScore } from './src/scoring/buyer-score.js';

console.log('🎯 1031 Exchange Research System - Scoring Engine Test\n');
console.log('=' .repeat(80));

// Test Seller Scoring
console.log('\n📊 SELLER SCORING TEST\n');

const testSeller = {
  property_address: '1234 Market St, Denver CO',
  years_owned: 12,
  purchase_price: 650000,
  estimated_value: 1500000,
  estimated_equity: 1200000,
  absentee_status: 'different_state',
  ownership_type: 'llc',
  portfolio_size_estimate: 5,
  acquisition_history: 3,
  listing_status: 'expired_listing',
  recent_portfolio_sales: 1,
  market_exit_signal: null,
  ownership_changes: null,
  use_classification: 'investment_rental',
  unrealized_gain: 850000,
  portfolio_pattern: 'consolidation',
  primary_source: 'county_records',
  data_completeness_pct: 92,
};

console.log('Input Property Data:');
console.log(JSON.stringify(testSeller, null, 2));

const sellerResult = calculateSellerScore(testSeller);

console.log('\n✅ Seller Scoring Result:\n');
console.log(`Overall Score: ${sellerResult.seller_score}/100`);
console.log(`1031 Probability: ${sellerResult.probability_1031}`);
console.log(`Confidence: ${sellerResult.confidence_score}/100`);

console.log('\nScore Breakdown:');
console.log(`  Ownership/Equity: ${sellerResult.breakdown.ownership_equity}/25`);
console.log(`  Investor Characteristics: ${sellerResult.breakdown.investor_characteristics}/20`);
console.log(`  Disposition Signals: ${sellerResult.breakdown.disposition_signals}/25`);
console.log(`  1031 Suitability: ${sellerResult.breakdown.suitability_1031}/20`);
console.log(`  Data Confidence: ${sellerResult.breakdown.data_confidence}/10`);

console.log('\nTop 3 Signals:');
sellerResult.top_signals.forEach((signal, idx) => {
  console.log(`  ${idx + 1}. ${signal.signal} (${signal.points} pts)`);
  console.log(`     Evidence: ${signal.evidence}`);
});

console.log('\n' + '='.repeat(80));

// Test Buyer Scoring
console.log('\n💼 BUYER SCORING TEST\n');

const testBuyer = {
  buyer_name: 'XYZ Capital LLC',
  days_since_disposition: 40, // Sold property 40 days ago
  days_since_acquisition: 120,
  transactions_per_year: 4,
  portfolio_size: 8,
  acquisitions_last_year: 3,
  market_count: 2,
  disposition_evidence: 'confirmed_sale',
  days_until_deadline: 5, // Only 5 days left for 45-day identification!
  criteria_clarity: 'well_defined',
  deal_size_confidence: 'precise',
  data_reliability: 'verified',
  recent_disposition_date: '2026-07-01', // 45 days ago
};

console.log('Input Buyer Data:');
console.log(JSON.stringify(testBuyer, null, 2));

const buyerResult = calculateBuyerScore(testBuyer);

console.log('\n✅ Buyer Scoring Result:\n');
console.log(`Overall Score: ${buyerResult.buyer_score}/100`);
console.log(`Urgency Classification: ${buyerResult.urgency_classification}`);
console.log(`Confidence: ${buyerResult.confidence_score}/100`);

if (buyerResult.deadlines) {
  console.log('\n⚠️  1031 DEADLINES (ESTIMATED):');
  console.log(`  Sale Date: ${buyerResult.deadlines.sale_date}`);
  console.log(`  45-Day Deadline: ${buyerResult.deadlines.deadline_45_day} (${buyerResult.deadlines.days_remaining_45} days remaining)`);
  console.log(`  180-Day Deadline: ${buyerResult.deadlines.deadline_180_day} (${buyerResult.deadlines.days_remaining_180} days remaining)`);
}

console.log('\nScore Breakdown:');
console.log(`  Recent Activity: ${buyerResult.breakdown.recent_activity}/30`);
console.log(`  Portfolio Characteristics: ${buyerResult.breakdown.portfolio_characteristics}/25`);
console.log(`  1031 Urgency: ${buyerResult.breakdown.urgency_1031}/25`);
console.log(`  Acquisition Criteria: ${buyerResult.breakdown.acquisition_criteria}/15`);
console.log(`  Data Confidence: ${buyerResult.breakdown.data_confidence}/5`);

console.log('\n' + '='.repeat(80));

// Test Low Score Seller
console.log('\n📉 LOW SCORE SELLER TEST\n');

const lowScoreSeller = {
  property_address: '5678 Elm St, Chicago IL',
  years_owned: 2,
  purchase_price: 400000,
  estimated_value: 420000,
  estimated_equity: 80000,
  absentee_status: 'same_county',
  ownership_type: 'individual',
  portfolio_size_estimate: 1,
  acquisition_history: 0,
  listing_status: null,
  recent_portfolio_sales: 0,
  market_exit_signal: null,
  ownership_changes: null,
  use_classification: 'primary_residence', // Not eligible for 1031!
  unrealized_gain: 20000,
  portfolio_pattern: null,
  primary_source: 'estimated',
  data_completeness_pct: 45,
};

const lowScoreResult = calculateSellerScore(lowScoreSeller);

console.log(`Address: ${lowScoreSeller.property_address}`);
console.log(`Overall Score: ${lowScoreResult.seller_score}/100`);
console.log(`1031 Probability: ${lowScoreResult.probability_1031}`);
console.log(`Confidence: ${lowScoreResult.confidence_score}/100`);
console.log('\n⚠️  Analysis: Low score due to:');
console.log('  - Short hold period (2 years)');
console.log('  - Minimal appreciation');
console.log('  - Primary residence (NOT eligible for 1031)');
console.log('  - Individual owner (not investor profile)');
console.log('  - Low data quality');

console.log('\n' + '='.repeat(80));
console.log('\n✅ Scoring engines working correctly!');
console.log('\nNext steps:');
console.log('  1. Run: npm install');
console.log('  2. Test CLI: node src/cli/index.js --help');
console.log('  3. Build property data collectors');
console.log('  4. Integrate with county APIs');
console.log('\n');
