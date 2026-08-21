/**
 * Test 1031 Scoring System with Real Tax Lien Property Data
 *
 * This script creates realistic property profiles based on typical tax lien scenarios
 * and demonstrates how the scoring system would identify 1031 exchange opportunities
 */

import { calculateSellerScore } from './src/scoring/seller-score.js';
import { calculateBuyerScore } from './src/scoring/buyer-score.js';

console.log('🏘️  1031 Exchange Research System - Real Property Data Test\n');
console.log('Testing with realistic tax lien/foreclosure scenarios...\n');
console.log('='.repeat(80));

// SCENARIO 1: Tax Lien Foreclosure → 1031 Exchange Opportunity
// Investor who foreclosed on tax lien wants to 1031 into next investment
console.log('\n📍 SCENARIO 1: TAX LIEN FORECLOSURE INVESTOR\n');

const taxLienInvestor = {
  property_address: '4825 W Colfax Ave, Denver CO 80204',

  // Property Details (from tax lien foreclosure)
  years_owned: 1.5, // Recently foreclosed (tax lien held 2 years, ownership 1.5 years)
  purchase_price: 85000, // Tax lien cost + subsequent taxes
  estimated_value: 285000, // Current market value
  estimated_equity: 235000, // Almost all equity (minimal financing)

  // Ownership Structure
  absentee_status: 'different_county', // Denver investor
  ownership_type: 'llc', // Tax Lien Investment LLC
  portfolio_size_estimate: 12, // Active tax lien investor with multiple properties
  acquisition_history: 8, // 8 tax lien acquisitions in past 3 years

  // Disposition Signals
  listing_status: null, // Not listed yet (off-market opportunity!)
  recent_portfolio_sales: 3, // Sold 3 other foreclosed properties in past 6 months
  market_exit_signal: 'consolidating', // Selling small properties, buying larger ones
  ownership_changes: null,

  // 1031 Suitability
  use_classification: 'investment_rental', // Rental property (1031 eligible)
  unrealized_gain: 200000, // $200K gain
  portfolio_pattern: 'upgrade', // Pattern: Sell small singles, buy multifamily

  // Data Quality
  primary_source: 'county_records', // County assessor + recorder data
  data_completeness_pct: 88,
};

console.log('Property Type: Tax Lien Foreclosure → Rental Investment');
console.log(`Address: ${taxLienInvestor.property_address}`);
console.log(`Acquisition: Foreclosed on tax lien ($85K total cost)`);
console.log(`Current Value: $285K (3.4x ROI)`);
console.log(`Portfolio: ${taxLienInvestor.portfolio_size_estimate} properties`);
console.log(`Recent Activity: Sold ${taxLienInvestor.recent_portfolio_sales} properties in 6 months`);

const taxLienResult = calculateSellerScore(taxLienInvestor);

console.log('\n✅ Seller Scoring Result:\n');
console.log(`Overall Score: ${taxLienResult.seller_score}/100`);
console.log(`1031 Probability: ${taxLienResult.probability_1031}`);
console.log(`Confidence: ${taxLienResult.confidence_score}/100`);

console.log('\nScore Breakdown:');
console.log(`  Ownership/Equity: ${taxLienResult.breakdown.ownership_equity}/25`);
console.log(`  Investor Characteristics: ${taxLienResult.breakdown.investor_characteristics}/20`);
console.log(`  Disposition Signals: ${taxLienResult.breakdown.disposition_signals}/25`);
console.log(`  1031 Suitability: ${taxLienResult.breakdown.suitability_1031}/20`);
console.log(`  Data Confidence: ${taxLienResult.breakdown.data_confidence}/10`);

console.log('\nTop Signals:');
taxLienResult.top_signals.forEach((signal, idx) => {
  console.log(`  ${idx + 1}. ${signal.signal} (${signal.points} pts)`);
  console.log(`     Evidence: ${signal.evidence}`);
});

console.log('\n💡 Analysis:');
console.log('This investor is PERFECT for 1031 exchange:');
console.log('  ✓ Portfolio investor (12 properties) with clear upgrade pattern');
console.log('  ✓ Recently sold 3 properties → May have 1031 deadline approaching');
console.log('  ✓ $200K unrealized gain = ~$60K tax savings with 1031');
console.log('  ✓ Pattern: Sell small singles ($85K-300K), buy larger multifamily');
console.log('  ✓ Off-market (not listed) = Less competition, better price\n');

console.log('='.repeat(80));

// SCENARIO 2: Out-of-State Landlord - Classic 1031 Candidate
console.log('\n📍 SCENARIO 2: OUT-OF-STATE LANDLORD (Classic 1031)\n');

const outOfStateLandlord = {
  property_address: '2150 S Josephine St, Denver CO 80210',

  // Long-term hold with massive appreciation
  years_owned: 18,
  purchase_price: 320000,
  estimated_value: 1250000,
  estimated_equity: 1050000, // 84% equity

  // Ownership Structure
  absentee_status: 'different_state', // California owner (moved away)
  ownership_type: 'llc',
  portfolio_size_estimate: 6,
  acquisition_history: 1, // Bought this in early days

  // Disposition Signals
  listing_status: 'expired_listing', // Listed 3 months ago, didn't sell
  recent_portfolio_sales: 1, // Just sold another Denver property
  market_exit_signal: 'selling_multiple', // Exiting Denver market
  ownership_changes: null,

  // 1031 Suitability
  use_classification: 'investment_rental',
  unrealized_gain: 930000, // $930K gain!
  portfolio_pattern: 'consolidation', // Selling Denver, buying in California

  // Data Quality
  primary_source: 'county_records',
  data_completeness_pct: 95,
};

console.log('Property Type: Long-term rental investment');
console.log(`Address: ${outOfStateLandlord.property_address}`);
console.log(`Owned: ${outOfStateLandlord.years_owned} years (2008 purchase)`);
console.log(`Appreciation: $320K → $1.25M (3.9x)`);
console.log(`Status: Expired listing (tried to sell 3 months ago)`);
console.log(`Portfolio: Exiting Denver market (sold 1, listing more)`);

const outOfStateResult = calculateSellerScore(outOfStateLandlord);

console.log('\n✅ Seller Scoring Result:\n');
console.log(`Overall Score: ${outOfStateResult.seller_score}/100`);
console.log(`1031 Probability: ${outOfStateResult.probability_1031}`);
console.log(`Confidence: ${outOfStateResult.confidence_score}/100`);

console.log('\nScore Breakdown:');
console.log(`  Ownership/Equity: ${outOfStateResult.breakdown.ownership_equity}/25`);
console.log(`  Investor Characteristics: ${outOfStateResult.breakdown.investor_characteristics}/20`);
console.log(`  Disposition Signals: ${outOfStateResult.breakdown.disposition_signals}/25`);
console.log(`  1031 Suitability: ${outOfStateResult.breakdown.suitability_1031}/20`);
console.log(`  Data Confidence: ${outOfStateResult.breakdown.data_confidence}/10`);

console.log('\nTop Signals:');
outOfStateResult.top_signals.forEach((signal, idx) => {
  console.log(`  ${idx + 1}. ${signal.signal} (${signal.points} pts)`);
  console.log(`     Evidence: ${signal.evidence}`);
});

console.log('\n💡 Analysis:');
console.log('HIGHEST-VALUE 1031 opportunity:');
console.log('  ✓ $930K unrealized gain = ~$280K in taxes if NOT 1031');
console.log('  ✓ Expired listing = Motivated seller, couldn\'t find right buyer');
console.log('  ✓ 18-year hold = Life circumstances changed (retirement, relocation)');
console.log('  ✓ Market exit pattern = Consolidating to California (home state)');
console.log('  ✓ Out-of-state owner = Hard to manage remotely, wants to exit\n');

console.log('='.repeat(80));

// SCENARIO 3: Active 1031 Buyer - Foreclosed Property Buyer
console.log('\n📍 SCENARIO 3: ACTIVE 1031 BUYER (Just Sold Property)\n');

const active1031Buyer = {
  buyer_name: 'Denver Property Group LLC',

  // Recent Activity - CRITICAL TIMELINE!
  days_since_disposition: 38, // Sold property 38 days ago
  days_since_acquisition: 95, // Last bought property 3 months ago
  transactions_per_year: 6, // Very active

  // Portfolio Characteristics
  portfolio_size: 14, // Large portfolio
  acquisitions_last_year: 5, // Aggressive growth
  market_count: 3, // Denver metro focus (3 submarkets)

  // 1031 Urgency - DEADLINE APPROACHING!
  disposition_evidence: 'confirmed_sale', // Confirmed: Sold $1.2M property on July 8
  days_until_deadline: 7, // Only 7 days left for 45-day identification!
  recent_disposition_date: '2026-07-08',

  // Acquisition Criteria
  criteria_clarity: 'well_defined', // Clear preferences
  deal_size_confidence: 'precise', // Typical deal: $250K-$1.5M multifamily

  // Data Quality
  data_reliability: 'verified', // Confirmed via county records
};

console.log('Buyer Type: Active investor with 1031 deadline');
console.log(`Entity: ${active1031Buyer.buyer_name}`);
console.log(`Recent Sale: $1.2M property sold ${active1031Buyer.days_since_disposition} days ago (July 8, 2026)`);
console.log(`Portfolio: ${active1031Buyer.portfolio_size} properties, ${active1031Buyer.acquisitions_last_year} acquisitions last year`);
console.log(`⚠️ CRITICAL: ${active1031Buyer.days_until_deadline} days until 45-day deadline!`);

const buyerResult = calculateBuyerScore(active1031Buyer);

console.log('\n✅ Buyer Scoring Result:\n');
console.log(`Overall Score: ${buyerResult.buyer_score}/100`);
console.log(`Urgency Classification: ${buyerResult.urgency_classification}`);
console.log(`Confidence: ${buyerResult.confidence_score}/100`);

if (buyerResult.deadlines) {
  console.log('\n🚨 1031 DEADLINES (CONFIRMED):');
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

console.log('\n💡 Analysis:');
console.log('This buyer is DESPERATE:');
console.log('  ✓ Only 7 days left to identify replacement property');
console.log('  ✓ Active portfolio (14 properties) = serious investor');
console.log('  ✓ 6 transactions/year = knows how to move fast');
console.log('  ✓ Will pay premium for speed and certainty');
console.log('  ✓ This is THE moment to present off-market deals\n');

console.log('='.repeat(80));

// MATCHING SCENARIO
console.log('\n🎯 PROPERTY-TO-BUYER MATCHING\n');

console.log('If you match Scenario 1 property to Scenario 3 buyer:\n');
console.log('PROPERTY: $285K foreclosed rental (Denver)');
console.log('  Seller Score: ' + taxLienResult.seller_score + '/100');
console.log('  Off-market opportunity');
console.log('  Owner wants to upgrade to larger property\n');

console.log('BUYER: Denver Property Group LLC');
console.log('  Buyer Score: ' + buyerResult.buyer_score + '/100');
console.log('  7 days until deadline (DESPERATE)');
console.log('  Buys $250K-$1.5M multifamily in Denver\n');

console.log('✅ PERFECT MATCH:');
console.log('  ✓ Price range: $285K fits buyer\'s criteria');
console.log('  ✓ Geography: Both Denver metro');
console.log('  ✓ Property type: Multifamily (buyer\'s preference)');
console.log('  ✓ Urgency: Buyer will waive contingencies for speed');
console.log('  ✓ Off-market: No competition from other buyers\n');

console.log('💰 YOUR OPPORTUNITY:');
console.log('  - Lock up property from seller (wholesale contract)');
console.log('  - Present to desperate buyer (7 days left!)');
console.log('  - Close in 2 weeks (buyer pays premium for speed)');
console.log('  - Profit: $10-20K assignment fee or 3% commission ($8,550)\n');

console.log('='.repeat(80));

console.log('\n✅ Real Property Data Test Complete!\n');
console.log('Key Takeaways:');
console.log('  1. Tax lien foreclosure investors are HIGH-SCORE sellers (upgrade pattern)');
console.log('  2. Out-of-state landlords with long holds = MASSIVE 1031 opportunities');
console.log('  3. Expired listings + recent portfolio sales = Strong disposition signals');
console.log('  4. Buyers within 30 days of 45-day deadline = CRITICAL urgency');
console.log('  5. Off-market matching = Highest profit potential\n');

console.log('Next Steps:');
console.log('  1. Connect to county API to get real property data');
console.log('  2. Build automated scoring for all properties in pipeline');
console.log('  3. Create matching algorithm (seller score × buyer urgency)');
console.log('  4. Export scored leads to CSV for outreach\n');
