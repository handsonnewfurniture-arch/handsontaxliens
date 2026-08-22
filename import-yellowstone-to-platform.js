#!/usr/bin/env node
/**
 * Import Yellowstone County Delinquent Tax Data
 * Imports 97 delinquent properties into the Hands On Tax Liens platform
 */

const fs = require('fs');
const path = require('path');

// Load the JSON data
const dataPath = path.join(__dirname, 'yellowstone-county-delinquent-2023.json');
const properties = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

console.log('🏔️  IMPORTING YELLOWSTONE COUNTY DELINQUENT TAX DATA');
console.log('=' .repeat(80));
console.log();
console.log(`📊 Properties to import: ${properties.length}`);
console.log(`💰 Total delinquent: $${properties.reduce((sum, p) => sum + p.delinquent_amount, 0).toLocaleString()}`);
console.log();

// Calculate scores for each property
function calculateOpportunityScore(property) {
  let score = {
    yield_score: 0,      // 0-25 points
    value_score: 0,      // 0-20 points
    crime_score: 15,     // 0-20 points (default 15, we don't have crime data)
    redemption_score: 12,// 0-15 points (default 12, Montana has ~3 year redemption)
    competition_score: 8,// 0-10 points (default 8, rural area = less competition)
    accessibility_score: 7, // 0-10 points (default 7, reasonable access)
    total_score: 0
  };

  // Yield score based on delinquent amount (higher is better)
  if (property.delinquent_amount >= 10000) score.yield_score = 25;
  else if (property.delinquent_amount >= 5000) score.yield_score = 20;
  else if (property.delinquent_amount >= 2500) score.yield_score = 15;
  else if (property.delinquent_amount >= 1000) score.yield_score = 10;
  else score.yield_score = 5;

  // Value score based on owner type (investor-owned = higher potential)
  if (property.owner_type === 'llc') score.value_score = 20;
  else if (property.owner_type === 'corporation') score.value_score = 18;
  else if (property.owner_type === 'trust') score.value_score = 15;
  else if (property.owner_type === 'partnership') score.value_score = 12;
  else score.value_score = 10;

  // Total score
  score.total_score =
    score.yield_score +
    score.value_score +
    score.crime_score +
    score.redemption_score +
    score.competition_score +
    score.accessibility_score;

  return score;
}

// Generate SQL for import
const countyId = 'yellowstone-mt-' + Date.now();
const auctionId = 'yellowstone-2023-auction-' + Date.now();

let sql = `-- Import Yellowstone County Delinquent Tax Data
-- Generated: ${new Date().toISOString()}

BEGIN;

-- Insert Yellowstone County
INSERT INTO counties (
  id,
  state,
  county_name,
  auction_type,
  max_interest_rate,
  redemption_period_months,
  population,
  treasurer_url,
  notes,
  last_scraped_at
) VALUES (
  '${countyId}',
  'MT',
  'Yellowstone',
  'tax_lien',
  12.00,
  36,
  161000,
  'https://www.yellowstonecountymt.gov/gis/index.asp',
  'Data from 2023 delinquent tax list - 97 properties with $163,862.67 total delinquent',
  NOW()
) ON CONFLICT (state, county_name) DO UPDATE SET
  last_scraped_at = NOW(),
  notes = EXCLUDED.notes;

-- Get the actual county ID (in case it already exists)
DO $$
DECLARE
  actual_county_id UUID;
BEGIN
  SELECT id INTO actual_county_id FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';

  -- Insert Auction
  INSERT INTO auctions (
    id,
    county_id,
    auction_date,
    total_parcels,
    status,
    notes
  ) VALUES (
    '${auctionId}',
    actual_county_id,
    '2023-12-31',
    ${properties.length},
    'completed',
    'Delinquent tax list from 2023 - properties available for purchase'
  );

END $$;

`;

// Add each property
properties.forEach((prop, index) => {
  const scores = calculateOpportunityScore(prop);

  sql += `
-- Property ${index + 1}: ${prop.owner_name}
INSERT INTO opportunities (
  id,
  county_id,
  auction_id,
  parcel_id,
  address,
  lien_amount,
  interest_rate,
  yield_score,
  value_score,
  crime_score,
  redemption_score,
  competition_score,
  accessibility_score,
  total_score,
  status
)
SELECT
  gen_random_uuid(),
  id,
  '${auctionId}',
  '${prop.parcel_id}',
  '${prop.owner_name} (Tax Code: ${prop.parcel_id})',
  ${Math.round(prop.delinquent_amount)},
  12.00,
  ${scores.yield_score},
  ${scores.value_score},
  ${scores.crime_score},
  ${scores.redemption_score},
  ${scores.competition_score},
  ${scores.accessibility_score},
  ${scores.total_score},
  'available'
FROM counties WHERE state = 'MT' AND county_name = 'Yellowstone';
`;
});

sql += `
COMMIT;

-- Verification query
SELECT
  c.county_name,
  c.state,
  COUNT(o.id) as total_opportunities,
  SUM(o.lien_amount) as total_lien_amount,
  ROUND(AVG(o.total_score), 1) as avg_score
FROM counties c
LEFT JOIN opportunities o ON o.county_id = c.id
WHERE c.state = 'MT' AND c.county_name = 'Yellowstone'
GROUP BY c.id, c.county_name, c.state;
`;

// Save SQL file
const sqlPath = path.join(__dirname, 'yellowstone-import.sql');
fs.writeFileSync(sqlPath, sql);

console.log('✅ Generated import SQL file:');
console.log(`   ${sqlPath}`);
console.log();

// Generate import summary
console.log('📋 IMPORT SUMMARY:');
console.log('=' .repeat(80));
console.log();

// Score distribution
const scoreRanges = {
  'Excellent (80-100)': properties.filter(p => calculateOpportunityScore(p).total_score >= 80).length,
  'Good (60-79)': properties.filter(p => {
    const s = calculateOpportunityScore(p).total_score;
    return s >= 60 && s < 80;
  }).length,
  'Fair (40-59)': properties.filter(p => {
    const s = calculateOpportunityScore(p).total_score;
    return s >= 40 && s < 60;
  }).length,
  'Poor (<40)': properties.filter(p => calculateOpportunityScore(p).total_score < 40).length,
};

console.log('Score Distribution:');
Object.entries(scoreRanges).forEach(([range, count]) => {
  console.log(`  ${range}: ${count} properties`);
});
console.log();

// Top 10 by score
const sortedByScore = properties.map(p => ({
  ...p,
  scores: calculateOpportunityScore(p)
})).sort((a, b) => b.scores.total_score - a.scores.total_score);

console.log('🏆 TOP 10 OPPORTUNITIES (by score):');
console.log('-'.repeat(80));
sortedByScore.slice(0, 10).forEach((prop, i) => {
  console.log(`${i + 1}. ${prop.owner_name.substring(0, 45).padEnd(45)} Score: ${prop.scores.total_score}/100 | $${prop.delinquent_amount.toLocaleString()}`);
});
console.log();

console.log('=' .repeat(80));
console.log('🚀 NEXT STEPS:');
console.log();
console.log('1. Connect to your Supabase database');
console.log('2. Run the generated SQL file:');
console.log(`   psql <connection-string> -f ${sqlPath}`);
console.log();
console.log('   OR copy/paste the SQL into the Supabase SQL Editor at:');
console.log('   https://supabase.com/dashboard/project/<your-project>/sql');
console.log();
console.log('3. Refresh your Hands On Tax Liens platform at http://localhost:3000');
console.log('4. Navigate to Opportunities to see the 97 Yellowstone County properties!');
console.log();

// Also create a simple CSV for manual review
const csvPath = path.join(__dirname, 'yellowstone-scored.csv');
const csvContent = [
  'Owner Name,Parcel ID,Owner Type,Delinquent Amount,Score,Yield Score,Value Score,Total Score',
  ...sortedByScore.map(p =>
    `"${p.owner_name}",${p.parcel_id},${p.owner_type},$${p.delinquent_amount.toFixed(2)},${p.scores.total_score},${p.scores.yield_score},${p.scores.value_score},${p.scores.total_score}`
  )
].join('\n');

fs.writeFileSync(csvPath, csvContent);
console.log(`📊 Also created scored CSV for review: ${csvPath}`);
console.log();
