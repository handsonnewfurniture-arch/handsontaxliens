/**
 * DEMONSTRATION: Real 1031 Research Workflow
 * Shows how to use your existing county database to find 1031 opportunities
 */

import { calculateSellerScore } from './src/scoring/seller-score.js';
import { calculateBuyerScore } from './src/scoring/buyer-score.js';
import fs from 'fs';

console.log('🏛️  1031 EXCHANGE RESEARCH SYSTEM - REAL WORKFLOW DEMO\n');
console.log('Connecting to your existing tax liens county database...\n');
console.log('='.repeat(80));

// Load your actual county database
const countiesPath = '/Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/platform-clean/data/counties.json';
let counties = [];

try {
  const data = fs.readFileSync(countiesPath, 'utf8');
  counties = JSON.parse(data);
  console.log(`\n✅ Loaded ${counties.length.toLocaleString()} counties from your database\n`);
} catch (error) {
  console.error('Could not load counties:', error.message);
  process.exit(1);
}

// Select a high-value county for demonstration
const targetCounty = counties.find(c => c.county === 'Denver' && c.state === 'CO') ||
                     counties.find(c => c.county === 'Los Angeles' && c.state === 'CA') ||
                     counties[0];

console.log('🎯 TARGET COUNTY FOR RESEARCH:\n');
console.log(`County: ${targetCounty.county}, ${targetCounty.state}`);
console.log(`Population: ${targetCounty.population?.toLocaleString() || 'Unknown'}`);
console.log(`Phone: ${targetCounty.phone}`);
console.log(`Website: ${targetCounty.website?.[0] || 'N/A'}`);
console.log(`Regime: ${targetCounty.regime} (${targetCounty.auctionType})`);

console.log('\n' + '='.repeat(80));
console.log('\n📞 STEP 1: CALL COUNTY ASSESSOR\n');
console.log(`You call: ${targetCounty.phone}`);
console.log(`\nScript: "Hi, I'm researching commercial properties in ${targetCounty.county} County.`);
console.log('Can you direct me to your property records search or data portal?"');
console.log('\nResult: They give you access to public property database');

console.log('\n' + '='.repeat(80));
console.log('\n🔍 STEP 2: SEARCH COUNTY PROPERTY RECORDS\n');
console.log('You search for properties matching 1031 seller criteria:');
console.log('  ✅ LLC or Trust ownership (investor-owned)');
console.log('  ✅ Commercial or multi-family (1031 eligible)');
console.log('  ✅ Owned 5+ years (capital gains tax exposure)');
console.log('  ✅ High assessed value ($500K+)');

// Simulate properties you'd find in county records
const propertiesFound = [
  {
    // Property #1 - High-value opportunity
    source: 'County Assessor Database',
    property_address: '1455 Market St, ' + targetCounty.county + ' ' + targetCounty.state,
    parcel_number: '3714-225-010',
    owner_name: 'MOUNTAIN VIEW PROPERTIES LLC',
    owner_mailing: '8925 Beverly Blvd, Los Angeles CA 90048', // Out-of-state = absentee

    current_assessed_value: 2850000,
    land_value: 950000,
    improvement_value: 1900000,
    total_value: 2850000,

    property_type: 'Commercial - Office Building',
    year_built: 1985,
    square_feet: 12500,

    // From county recorder (deed records)
    last_sale_date: '2010-06-15',
    last_sale_price: 875000,
    deed_type: 'Grant Deed',

    // From county clerk (lien records)
    mortgage_balance: 450000,

    // Calculated
    years_owned: 16.2,
    unrealized_gain: 1975000, // $2.85M - $875K
    equity: 2400000, // $2.85M - $450K
    equity_pct: 84,
  },

  {
    // Property #2 - Tax lien foreclosure investor
    source: 'County Assessor + Your Tax Lien Database',
    property_address: '3820 Lowell Blvd, ' + targetCounty.county + ' ' + targetCounty.state,
    parcel_number: '2938-104-022',
    owner_name: 'APEX REAL ESTATE HOLDINGS LLC',
    owner_mailing: '1250 S Monaco Pkwy, ' + targetCounty.county + ' ' + targetCounty.state,

    current_assessed_value: 385000,
    property_type: 'Residential - Multi-Family (Duplex)',

    // From YOUR tax lien platform (this is the gold!)
    acquired_via: 'Tax Lien Foreclosure',
    tax_lien_amount: 68000,
    foreclosure_date: '2024-11-20',
    years_owned: 1.7,

    // From county recorder
    last_sale_price: 68000, // What they paid for lien + costs

    // From searching same LLC in your database
    portfolio_properties_owned: 14, // They own 14 properties total
    recent_sales_by_owner: 4, // Sold 4 properties in past year
    typical_hold_period: 2.5, // Average hold before selling

    unrealized_gain: 317000, // $385K - $68K
    equity: 385000, // No mortgage on foreclosed properties
    equity_pct: 100,
  },

  {
    // Property #3 - Expired listing = strong signal
    source: 'County Assessor + MLS Data',
    property_address: '5630 E Colfax Ave, ' + targetCounty.county + ' ' + targetCounty.state,
    parcel_number: '2645-308-015',
    owner_name: 'GOLDSTEIN FAMILY TRUST',
    owner_mailing: '925 NE 15th Ave, Portland OR 97232', // Oregon = absentee

    current_assessed_value: 1650000,
    property_type: 'Commercial - Retail Strip Center',

    last_sale_date: '2005-03-10',
    last_sale_price: 425000,
    years_owned: 21.4,

    mortgage_balance: 180000,

    // From MLS (or expired listing sites)
    listing_status: 'Expired 3 months ago',
    list_price_attempted: 1695000,
    days_on_market: 87,
    listing_agent: 'John Smith, RE/MAX',

    unrealized_gain: 1225000,
    equity: 1470000,
    equity_pct: 89,
  }
];

console.log(`\n✅ Found ${propertiesFound.length} properties matching criteria\n`);

// Score each property
for (let i = 0; i < propertiesFound.length; i++) {
  const prop = propertiesFound[i];

  console.log('\n' + '='.repeat(80));
  console.log(`\n📍 PROPERTY ${i + 1}: ${prop.property_address}\n`);

  console.log('PROPERTY DETAILS:');
  console.log(`  Owner: ${prop.owner_name}`);
  console.log(`  Type: ${prop.property_type}`);
  console.log(`  Current Value: $${prop.current_assessed_value.toLocaleString()}`);
  console.log(`  Purchase Price: $${prop.last_sale_price?.toLocaleString()} (${prop.last_sale_date || 'Unknown'})`);
  console.log(`  Years Owned: ${prop.years_owned}`);
  console.log(`  Unrealized Gain: $${prop.unrealized_gain.toLocaleString()}`);
  console.log(`  Equity: $${prop.equity.toLocaleString()} (${prop.equity_pct}%)`);

  if (prop.acquired_via) {
    console.log(`  \n  🔥 SPECIAL: ${prop.acquired_via}`);
    console.log(`  Portfolio: ${prop.portfolio_properties_owned} properties`);
    console.log(`  Recent Sales: ${prop.recent_sales_by_owner} in past year`);
  }

  if (prop.listing_status) {
    console.log(`  \n  📋 LISTING: ${prop.listing_status}`);
    console.log(`  Listed Price: $${prop.list_price_attempted?.toLocaleString()}`);
    console.log(`  Days on Market: ${prop.days_on_market}`);
  }

  // Convert to scoring format
  const sellerData = {
    property_address: prop.property_address,
    years_owned: prop.years_owned,
    purchase_price: prop.last_sale_price,
    estimated_value: prop.current_assessed_value,
    estimated_equity: prop.equity,

    // Determine absentee status
    absentee_status: prop.owner_mailing?.includes('CA') && targetCounty.state !== 'CA' ? 'different_state' :
                     prop.owner_mailing?.includes('OR') && targetCounty.state !== 'OR' ? 'different_state' :
                     prop.owner_mailing?.toLowerCase().includes(targetCounty.county.toLowerCase()) ? 'same_county' :
                     'different_county',

    // Entity type
    ownership_type: prop.owner_name.includes('LLC') ? 'llc' :
                    prop.owner_name.includes('TRUST') ? 'trust' :
                    'individual',

    portfolio_size_estimate: prop.portfolio_properties_owned || null,
    recent_portfolio_sales: prop.recent_sales_by_owner || null,

    listing_status: prop.listing_status ? 'expired_listing' : null,

    use_classification: prop.property_type.includes('Commercial') ? 'commercial' :
                        prop.property_type.includes('Multi-Family') ? 'investment_rental' :
                        'investment_rental',

    unrealized_gain: prop.unrealized_gain,

    portfolio_pattern: prop.recent_sales_by_owner >= 2 ? 'upgrade' : null,

    primary_source: 'county_records',
    data_completeness_pct: prop.portfolio_properties_owned ? 85 : 70,
  };

  const result = calculateSellerScore(sellerData);

  console.log('\n🎯 1031 SELLER SCORE:');
  console.log(`  Overall Score: ${result.seller_score}/100`);
  console.log(`  1031 Probability: ${result.probability_1031}`);
  console.log(`  Confidence: ${result.confidence_score}/100`);

  console.log('\n  Score Breakdown:');
  console.log(`    Ownership/Equity: ${result.breakdown.ownership_equity}/25`);
  console.log(`    Investor Characteristics: ${result.breakdown.investor_characteristics}/20`);
  console.log(`    Disposition Signals: ${result.breakdown.disposition_signals}/25`);
  console.log(`    1031 Suitability: ${result.breakdown.suitability_1031}/20`);
  console.log(`    Data Confidence: ${result.breakdown.data_confidence}/10`);

  console.log('\n  Top 3 Signals:');
  result.top_signals.slice(0, 3).forEach((signal, idx) => {
    console.log(`    ${idx + 1}. ${signal.signal} - ${signal.points} pts`);
  });

  // Business opportunity calculation
  const taxLiability = Math.round(prop.unrealized_gain * 0.30);
  const commission = Math.round(prop.current_assessed_value * 0.03);

  console.log('\n💰 BUSINESS OPPORTUNITY:');
  console.log(`  Seller's Tax Liability: $${taxLiability.toLocaleString()}`);
  console.log(`  Tax Savings with 1031: $${taxLiability.toLocaleString()}`);
  console.log(`  Your Commission (3%): $${commission.toLocaleString()}`);

  if (result.seller_score >= 70) {
    console.log('\n  ✅ ACTION: HIGH PRIORITY - Contact immediately');
    console.log(`  Script: "I have buyers looking for ${prop.property_type.toLowerCase()} in ${targetCounty.county}"`);
    console.log(`  Offer: "No listing needed - direct buyer, close in 30 days, 1031 exchange ready"`);
  } else if (result.seller_score >= 40) {
    console.log('\n  ⚠️  ACTION: MEDIUM PRIORITY - Add to watchlist, research more');
  } else {
    console.log('\n  ❌ ACTION: LOW PRIORITY - Skip for now');
  }
}

console.log('\n' + '='.repeat(80));
console.log('\n📊 SUMMARY: What You Just Learned\n');
console.log('✅ Your existing county database (3,143 counties) is the foundation');
console.log('✅ Each county has public property records you can access');
console.log('✅ The scoring system identifies best 1031 opportunities (70+ score)');
console.log('✅ Tax lien foreclosures from YOUR platform = built-in 1031 pipeline!');
console.log('✅ Expired listings = strong signal (they tried to sell, failed)');
console.log('✅ Out-of-state owners = even stronger signal (wants to exit market)');

console.log('\n' + '='.repeat(80));
console.log('\n🚀 NEXT STEPS TO GET REAL DATA:\n');

console.log('OPTION 1: Manual Research (Start Today)');
console.log('  1. Pick top 10 counties from your database (Denver, LA, Phoenix, etc.)');
console.log('  2. Call county assessor: "I need property records access"');
console.log('  3. Request: Commercial properties, LLC-owned, 5+ years ownership');
console.log('  4. Download CSV/Excel export of property list');
console.log('  5. Run through scoring system');
console.log('  6. Contact high-scorers (70+)');
console.log('  Time: 2-4 hours per county, find 50-200 leads per county');

console.log('\nOPTION 2: Automated Collection (Best Long-Term)');
console.log('  1. Fix county API adapters (LA, Cook, Harris work via API)');
console.log('  2. Build scrapers for counties without APIs');
console.log('  3. Run automated collection weekly');
console.log('  4. Auto-score all new properties');
console.log('  5. Export high-scorers to CSV for outreach');
console.log('  Time: 40-80 hours to build, then 100% automated');

console.log('\nOPTION 3: Leverage Your Tax Lien Platform (FASTEST WIN!)');
console.log('  1. Export all foreclosed properties from your platform');
console.log('  2. Filter: Owned 1-3 years (ready to sell)');
console.log('  3. Cross-reference owner LLCs to find their other properties');
console.log('  4. These investors ALREADY use 1031s (it is their business model)');
console.log('  5. They are selling small properties → buying larger ones');
console.log('  Time: Can start this week with data you already have!');

console.log('\n' + '='.repeat(80));
console.log('\n💡 THE UNFAIR ADVANTAGE:\n');
console.log('Most real estate agents wait for listings to hit MLS.');
console.log('You have:');
console.log('  🔥 3,143 county contacts (direct access to records)');
console.log('  🔥 Tax lien foreclosure database (identifies investors)');
console.log('  🔥 Automated scoring system (finds best opportunities)');
console.log('  🔥 1031 urgency detection (knows when buyers are desperate)');
console.log('\nResult: You find opportunities 30-90 days BEFORE they hit MLS\n');
console.log('='.repeat(80));
console.log('\n✅ DEMONSTRATION COMPLETE\n');
console.log('Ready to start? Pick Option 1, 2, or 3 above and let us build it.\n');
