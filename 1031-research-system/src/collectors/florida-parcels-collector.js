/**
 * REAL DATA COLLECTOR - Florida Parcels Database
 * Pulls from your actual 586,000 Florida property database
 */

import sqlite3 from 'sqlite3';
import { calculateSellerScore } from '../scoring/seller-score.js';
import fs from 'fs';
import path from 'path';

const DB_PATH = '/Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/data/florida-parcels.db';

/**
 * Query Florida parcels database
 */
export function queryParcels(query, params = []) {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH, sqlite3.OPEN_READONLY, (err) => {
      if (err) {
        reject(err);
        return;
      }

      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
        db.close();
      });
    });
  });
}

/**
 * Find LLC-owned properties (investors)
 */
export async function findLLCProperties(options = {}) {
  const limit = options.limit || 100;
  const minValue = options.minValue || 200000;

  const query = `
    SELECT * FROM parcels
    WHERE own_name LIKE '%LLC%'
    AND jv >= ?
    LIMIT ?
  `;

  const parcels = await queryParcels(query, [minValue, limit]);
  return parcels.map(parseParcelData);
}

/**
 * Find out-of-state owners (absentee)
 */
export async function findOutOfStateOwners(options = {}) {
  const limit = options.limit || 100;
  const minValue = options.minValue || 200000;

  // Parse data field to get owner state
  const query = `
    SELECT * FROM parcels
    WHERE own_name LIKE '%LLC%'
    AND jv >= ?
    LIMIT ?
  `;

  const parcels = await queryParcels(query, [minValue, limit * 2]); // Get more, filter below
  const parsed = parcels.map(parseParcelData);

  // Filter for out-of-state
  const outOfState = parsed.filter(p => {
    const ownerState = p.owner_state;
    return ownerState && ownerState !== 'FL';
  });

  return outOfState.slice(0, limit);
}

/**
 * Parse parcel data (JSON in 'data' field)
 */
function parseParcelData(row) {
  let parsedData = {};

  try {
    if (row.data) {
      parsedData = JSON.parse(row.data);
    }
  } catch (error) {
    console.error('Error parsing parcel data:', error.message);
  }

  return {
    // Basic fields
    objectid: row.objectid,
    county_number: row.co_no,
    parcel_id: row.parcel_id,
    owner_name: row.own_name,
    just_value: row.jv,
    use_code: row.dor_uc,

    // From JSON data
    assessed_value: parsedData.AV_SD || parsedData.AV_NSD || row.jv,
    land_value: parsedData.LND_VAL,
    year_built: parsedData.ACT_YR_BLT,
    living_area: parsedData.TOT_LVG_AR,

    // Owner info
    owner_address: parsedData.OWN_ADDR1,
    owner_city: parsedData.OWN_CITY,
    owner_state: parsedData.OWN_STATE,
    owner_zip: parsedData.OWN_ZIPCD,

    // Property location
    physical_address: parsedData.PHY_ADDR1,
    physical_city: parsedData.PHY_CITY,
    physical_zip: parsedData.PHY_ZIPCD,

    // Sales data
    last_sale_price: parsedData.SALE_PRC1,
    last_sale_year: parsedData.SALE_YR1,
    last_sale_month: parsedData.SALE_MO1,

    previous_sale_price: parsedData.SALE_PRC2,
    previous_sale_year: parsedData.SALE_YR2,

    // Raw data for advanced analysis
    _raw: parsedData,
  };
}

/**
 * Convert Florida parcel to seller scoring format
 */
export function convertFloridaParcelToSeller(parcel) {
  // Calculate years owned
  let yearsOwned = null;
  if (parcel.last_sale_year && parcel.last_sale_year > 0) {
    yearsOwned = 2026 - parcel.last_sale_year;
  }

  // Calculate unrealized gain
  let unrealizedGain = null;
  if (parcel.last_sale_price && parcel.last_sale_price > 0 && parcel.just_value) {
    unrealizedGain = parcel.just_value - parcel.last_sale_price;
  }

  // Determine absentee status
  let absenteeStatus = 'same_county';
  if (parcel.owner_state && parcel.owner_state !== 'FL') {
    absenteeStatus = 'different_state';
  } else if (parcel.owner_city !== parcel.physical_city) {
    absenteeStatus = 'different_county';
  }

  // Determine ownership type
  let ownershipType = 'individual';
  if (parcel.owner_name) {
    const name = parcel.owner_name.toUpperCase();
    if (name.includes(' LLC')) ownershipType = 'llc';
    else if (name.includes(' TRUST')) ownershipType = 'trust';
    else if (name.includes(' CORP') || name.includes(' INC')) ownershipType = 'corporation';
  }

  // Infer property use from DOR code
  // https://floridarevenue.com/property/Documents/PropertyUseCodeList.pdf
  let useClassification = 'investment_rental';
  const useCode = parcel.use_code?.toString();
  if (useCode) {
    if (useCode.startsWith('0')) useClassification = 'investment_rental'; // Residential
    if (useCode.startsWith('1')) useClassification = 'investment_rental'; // Multi-family
    if (useCode.startsWith('2')) useClassification = 'commercial'; // Commercial
    if (useCode.startsWith('3')) useClassification = 'commercial'; // Industrial
    if (useCode.startsWith('4')) useClassification = 'commercial'; // Agriculture
    if (useCode.startsWith('8')) useClassification = 'land'; // Vacant
  }

  // Build full address
  let fullAddress = parcel.physical_address || 'UNASSIGNED';
  if (parcel.physical_city) {
    fullAddress += `, ${parcel.physical_city} FL ${parcel.physical_zip || ''}`;
  }

  return {
    property_address: fullAddress.trim(),
    years_owned: yearsOwned,
    purchase_price: parcel.last_sale_price > 0 ? parcel.last_sale_price : null,
    estimated_value: parcel.just_value,
    estimated_equity: parcel.just_value, // Assume full equity for now

    absentee_status: absenteeStatus,
    ownership_type: ownershipType,
    portfolio_size_estimate: null, // Would need to count all properties by same owner
    acquisition_history: null,

    listing_status: null,
    recent_portfolio_sales: null,
    market_exit_signal: null,
    ownership_changes: null,

    use_classification: useClassification,
    unrealized_gain: unrealizedGain,
    portfolio_pattern: null,

    primary_source: 'florida_parcels_db',
    data_completeness_pct: (yearsOwned && unrealizedGain) ? 70 : 45,

    // Metadata
    _parcel_id: parcel.parcel_id,
    _county_number: parcel.county_number,
    _use_code: parcel.use_code,
    _owner_name: parcel.owner_name,
    _owner_state: parcel.owner_state,
  };
}

/**
 * Score Florida properties and export to CSV
 */
export async function scoreFLProperties(options = {}) {
  console.log('🏛️  FLORIDA PARCELS DATABASE → 1031 EXCHANGE PIPELINE\n');
  console.log('Database: 586,000 Florida properties');
  console.log('Searching for LLC-owned investment properties...\n');
  console.log('='.repeat(80));

  // Find LLC-owned properties
  const llcProperties = await findLLCProperties({
    limit: options.limit || 50,
    minValue: options.minValue || 200000,
  });

  console.log(`\n✅ Found ${llcProperties.length} LLC-owned properties\n`);

  // Score each property
  const scoredProperties = [];

  for (const parcel of llcProperties) {
    const sellerData = convertFloridaParcelToSeller(parcel);
    const score = calculateSellerScore(sellerData);

    scoredProperties.push({
      ...parcel,
      ...sellerData,
      seller_score: score.seller_score,
      probability_1031: score.probability_1031,
      confidence_score: score.confidence_score,
      top_signals: score.top_signals,
      breakdown: score.breakdown,
    });
  }

  // Sort by score
  scoredProperties.sort((a, b) => b.seller_score - a.seller_score);

  // Display top 10
  console.log('🏆 TOP 10 OPPORTUNITIES:\n');

  for (let i = 0; i < Math.min(10, scoredProperties.length); i++) {
    const prop = scoredProperties[i];
    console.log(`\n${i + 1}. ${prop.property_address}`);
    console.log(`   Owner: ${prop._owner_name} (${prop._owner_state || 'FL'})`);
    console.log(`   Score: ${prop.seller_score}/100 (${prop.probability_1031})`);
    console.log(`   Value: $${prop.just_value?.toLocaleString()}`);

    if (prop.unrealized_gain && prop.unrealized_gain > 0) {
      const taxSavings = Math.round(prop.unrealized_gain * 0.30);
      const commission = Math.round(prop.just_value * 0.03);
      console.log(`   Gain: $${prop.unrealized_gain.toLocaleString()}`);
      console.log(`   Tax Savings: $${taxSavings.toLocaleString()}`);
      console.log(`   Commission: $${commission.toLocaleString()}`);
    }

    console.log(`   Top Signal: ${prop.top_signals[0]?.signal || 'N/A'}`);
  }

  // Export to CSV
  exportFloridaCSV(scoredProperties);

  console.log('\n' + '='.repeat(80));
  console.log('\n📊 SUMMARY:\n');
  console.log(`Total Properties Scored: ${scoredProperties.length}`);
  console.log(`High Priority (70+): ${scoredProperties.filter(p => p.seller_score >= 70).length}`);
  console.log(`Medium Priority (40-69): ${scoredProperties.filter(p => p.seller_score >= 40 && p.seller_score < 70).length}`);

  const totalValue = scoredProperties.reduce((sum, p) => sum + (p.just_value || 0), 0);
  const totalCommission = totalValue * 0.03;

  console.log(`Total Property Value: $${totalValue.toLocaleString()}`);
  console.log(`Total Commission Potential: $${totalCommission.toLocaleString()}`);

  return scoredProperties;
}

/**
 * Export to CSV
 */
function exportFloridaCSV(properties) {
  const outputPath = path.join(process.cwd(), 'data', 'exports', 'florida-parcels-1031-sellers.csv');

  const exportsDir = path.dirname(outputPath);
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
  }

  const headers = [
    'Score',
    'Probability',
    'Confidence',
    'Property Address',
    'Owner Name',
    'Owner State',
    'Ownership Type',
    'Current Value',
    'Last Sale Price',
    'Last Sale Year',
    'Years Owned',
    'Unrealized Gain',
    'Tax Savings (30%)',
    'Commission (3%)',
    'Top Signal',
    'Parcel ID',
    'Use Code',
  ];

  const rows = properties.map(p => {
    const taxSavings = p.unrealized_gain ? Math.round(p.unrealized_gain * 0.30) : 0;
    const commission = Math.round((p.just_value || 0) * 0.03);

    return [
      p.seller_score,
      p.probability_1031,
      p.confidence_score,
      `"${p.property_address}"`,
      `"${p._owner_name || 'Unknown'}"`,
      p._owner_state || 'FL',
      p.ownership_type,
      p.just_value || 0,
      p.last_sale_price || 0,
      p.last_sale_year || '',
      p.years_owned ? p.years_owned.toFixed(1) : '',
      p.unrealized_gain || 0,
      taxSavings,
      commission,
      `"${p.top_signals[0]?.signal || ''}"`,
      p._parcel_id,
      p._use_code,
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  fs.writeFileSync(outputPath, csv);

  console.log(`\n✅ Exported ${properties.length} properties to: ${outputPath}\n`);
}

/**
 * Find out-of-state owners (HIGH priority for 1031)
 */
export async function scoreOutOfStateOwners(options = {}) {
  console.log('🌎 FINDING OUT-OF-STATE FLORIDA PROPERTY OWNERS\n');
  console.log('These are HIGH probability 1031 candidates...\n');
  console.log('='.repeat(80));

  const outOfState = await findOutOfStateOwners({
    limit: options.limit || 50,
    minValue: options.minValue || 200000,
  });

  console.log(`\n✅ Found ${outOfState.length} out-of-state LLC owners\n`);

  const scoredProperties = [];

  for (const parcel of outOfState) {
    const sellerData = convertFloridaParcelToSeller(parcel);
    const score = calculateSellerScore(sellerData);

    scoredProperties.push({
      ...parcel,
      ...sellerData,
      seller_score: score.seller_score,
      probability_1031: score.probability_1031,
      confidence_score: score.confidence_score,
      top_signals: score.top_signals,
      breakdown: score.breakdown,
    });
  }

  scoredProperties.sort((a, b) => b.seller_score - a.seller_score);

  // Display results
  console.log('🏆 TOP OUT-OF-STATE OPPORTUNITIES:\n');

  for (let i = 0; i < Math.min(10, scoredProperties.length); i++) {
    const prop = scoredProperties[i];
    console.log(`\n${i + 1}. ${prop._owner_name}`);
    console.log(`   From: ${prop._owner_state} → Owns in FL`);
    console.log(`   Property: ${prop.property_address}`);
    console.log(`   Score: ${prop.seller_score}/100 (${prop.probability_1031})`);
    console.log(`   Value: $${prop.just_value?.toLocaleString()}`);
  }

  // Export
  const outputPath = path.join(process.cwd(), 'data', 'exports', 'florida-out-of-state-1031.csv');

  const exportsDir = path.dirname(outputPath);
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
  }

  exportFloridaCSV(scoredProperties);

  return scoredProperties;
}
