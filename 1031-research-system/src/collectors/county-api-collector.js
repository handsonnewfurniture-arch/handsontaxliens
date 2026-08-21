/**
 * County API Automated Collector (OPTION 2 - LONG-TERM AUTOMATION)
 * Pulls data from county assessor APIs to find 1031 opportunities at scale
 */

import axios from 'axios';
import { calculateSellerScore } from '../scoring/seller-score.js';
import fs from 'fs';
import path from 'path';

const COUNTY_API_BASE = 'http://localhost:3002/api';

/**
 * Get list of available counties from API
 */
export async function getAvailableCounties() {
  try {
    const response = await axios.get(`${COUNTY_API_BASE}/counties`);
    return response.data.counties || [];
  } catch (error) {
    console.error('Error fetching counties:', error.message);
    return [];
  }
}

/**
 * Search properties in a specific county
 */
export async function searchCountyProperties(countyFIPS, filters = {}) {
  try {
    const params = {
      countyFIPS,
      ...filters
    };

    const response = await axios.get(`${COUNTY_API_BASE}/property/search`, { params });

    return response.data.properties || [];
  } catch (error) {
    console.error(`Error searching ${countyFIPS}:`, error.message);
    return [];
  }
}

/**
 * Get property sales history
 */
export async function getPropertySales(countyFIPS, parcelId) {
  try {
    const response = await axios.get(`${COUNTY_API_BASE}/property/sales/${parcelId}`, {
      params: { countyFIPS }
    });

    return response.data.sales || [];
  } catch (error) {
    console.error(`Error fetching sales for ${parcelId}:`, error.message);
    return [];
  }
}

/**
 * Get property tax information
 */
export async function getPropertyTax(countyFIPS, parcelId) {
  try {
    const response = await axios.get(`${COUNTY_API_BASE}/property/tax/${parcelId}`, {
      params: { countyFIPS }
    });

    return response.data.tax || {};
  } catch (error) {
    console.error(`Error fetching tax for ${parcelId}:`, error.message);
    return {};
  }
}

/**
 * Enrich property with additional data
 */
export async function enrichProperty(property, countyFIPS) {
  // Get sales history
  const sales = await getPropertySales(countyFIPS, property.parcel_number);
  const lastSale = sales.length > 0 ? sales[0] : null;

  // Get tax info
  const taxInfo = await getPropertyTax(countyFIPS, property.parcel_number);

  // Calculate years owned
  let yearsOwned = null;
  if (lastSale?.sale_date) {
    const saleDate = new Date(lastSale.sale_date);
    const now = new Date();
    yearsOwned = (now - saleDate) / (1000 * 60 * 60 * 24 * 365);
  }

  // Calculate unrealized gain
  let unrealizedGain = null;
  if (lastSale?.sale_price && property.assessed_value) {
    unrealizedGain = property.assessed_value - lastSale.sale_price;
  }

  return {
    ...property,
    last_sale_date: lastSale?.sale_date,
    last_sale_price: lastSale?.sale_price,
    years_owned: yearsOwned,
    unrealized_gain: unrealizedGain,
    tax_amount: taxInfo.amount,
    tax_status: taxInfo.status,
  };
}

/**
 * Convert county property to seller format
 */
export function convertCountyPropertyToSeller(property) {
  // Infer ownership type
  let ownershipType = 'individual';
  if (property.owner_name) {
    const name = property.owner_name.toUpperCase();
    if (name.includes(' LLC')) ownershipType = 'llc';
    else if (name.includes(' TRUST')) ownershipType = 'trust';
    else if (name.includes(' CORP') || name.includes(' INC')) ownershipType = 'corporation';
  }

  // Infer property use
  let useClassification = 'investment_rental';
  if (property.land_use) {
    const landUse = property.land_use.toUpperCase();
    if (landUse.includes('COMMERCIAL')) useClassification = 'commercial';
    else if (landUse.includes('INDUSTRIAL')) useClassification = 'commercial';
    else if (landUse.includes('MULTI')) useClassification = 'investment_rental';
  }

  // Estimate equity (if we have mortgage data)
  const estimatedEquity = property.assessed_value - (property.mortgage_balance || 0);

  return {
    property_address: property.property_address,
    years_owned: property.years_owned,
    purchase_price: property.last_sale_price,
    estimated_value: property.assessed_value,
    estimated_equity: estimatedEquity,

    absentee_status: property.mailing_address !== property.property_address ? 'different_county' : 'same_county',
    ownership_type: ownershipType,
    portfolio_size_estimate: null, // Would need to search for other properties by same owner
    acquisition_history: null,

    listing_status: null,
    recent_portfolio_sales: null,
    market_exit_signal: null,
    ownership_changes: null,

    use_classification: useClassification,
    unrealized_gain: property.unrealized_gain,
    portfolio_pattern: null,

    primary_source: 'county_assessor',
    data_completeness_pct: property.years_owned && property.unrealized_gain ? 65 : 40,

    // Metadata
    _county_fips: property.county_fips,
    _parcel_id: property.parcel_number,
    _land_use: property.land_use,
  };
}

/**
 * Scan county for 1031 opportunities
 */
export async function scanCounty(countyFIPS, countyName, options = {}) {
  console.log(`\n🔍 Scanning ${countyName} (FIPS: ${countyFIPS})...\n`);

  const filters = {
    // Target investment properties
    property_type: options.propertyType || 'commercial,multifamily',
    min_value: options.minValue || 500000,
    max_value: options.maxValue || 10000000,
  };

  // Search properties
  const properties = await searchCountyProperties(countyFIPS, filters);
  console.log(`  Found ${properties.length} properties matching criteria`);

  if (properties.length === 0) {
    return [];
  }

  // Enrich and score properties
  const scoredProperties = [];

  for (let i = 0; i < Math.min(properties.length, options.limit || 50); i++) {
    const property = properties[i];

    console.log(`  Enriching ${i + 1}/${Math.min(properties.length, options.limit || 50)}: ${property.property_address}`);

    // Get additional data
    const enriched = await enrichProperty(property, countyFIPS);

    // Convert to seller format
    const sellerData = convertCountyPropertyToSeller(enriched);

    // Score it
    const score = calculateSellerScore(sellerData);

    scoredProperties.push({
      ...enriched,
      seller_score: score.seller_score,
      probability_1031: score.probability_1031,
      confidence_score: score.confidence_score,
      top_signals: score.top_signals,
      breakdown: score.breakdown,
    });

    // Rate limiting - don't hammer the API
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Sort by score
  scoredProperties.sort((a, b) => b.seller_score - a.seller_score);

  return scoredProperties;
}

/**
 * Run multi-county scan
 */
export async function runMultiCountyScan(countyList, options = {}) {
  console.log('🏛️  AUTOMATED COUNTY PROPERTY SCANNER\n');
  console.log(`Scanning ${countyList.length} counties for 1031 opportunities...\n`);
  console.log('='.repeat(80));

  const allResults = [];

  for (const county of countyList) {
    try {
      const results = await scanCounty(county.fips, county.name, options);
      allResults.push(...results);

      console.log(`  ✅ ${county.name}: Found ${results.filter(r => r.seller_score >= 70).length} high-priority leads`);
    } catch (error) {
      console.error(`  ❌ ${county.name}: ${error.message}`);
    }

    // Rate limiting between counties
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Sort all results by score
  allResults.sort((a, b) => b.seller_score - a.seller_score);

  console.log('\n' + '='.repeat(80));
  console.log('\n📊 SCAN RESULTS:\n');
  console.log(`Total Properties Analyzed: ${allResults.length}`);
  console.log(`High Priority (70+): ${allResults.filter(r => r.seller_score >= 70).length}`);
  console.log(`Medium Priority (40-69): ${allResults.filter(r => r.seller_score >= 40 && r.seller_score < 70).length}`);
  console.log(`Low Priority (<40): ${allResults.filter(r => r.seller_score < 40).length}`);

  // Export results
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `county-scan-${timestamp}.csv`;
  exportMultiCountyCSV(allResults, filename);

  return allResults;
}

/**
 * Export multi-county results to CSV
 */
export function exportMultiCountyCSV(properties, filename) {
  const outputPath = path.join(process.cwd(), 'data', 'exports', filename);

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
    'Ownership Type',
    'Assessed Value',
    'Last Sale Price',
    'Last Sale Date',
    'Years Owned',
    'Unrealized Gain',
    'Estimated Equity',
    'Land Use',
    'Tax Savings (30%)',
    'Commission (3%)',
    'Top Signal',
    'County FIPS',
    'Parcel Number',
  ];

  const rows = properties.map(p => {
    const taxSavings = p.unrealized_gain ? Math.round(p.unrealized_gain * 0.30) : 0;
    const commission = Math.round(p.assessed_value * 0.03);

    return [
      p.seller_score,
      p.probability_1031,
      p.confidence_score,
      `"${p.property_address}"`,
      `"${p.owner_name || 'Unknown'}"`,
      p.ownership_type || 'Unknown',
      p.assessed_value || 0,
      p.last_sale_price || 0,
      p.last_sale_date || '',
      p.years_owned ? p.years_owned.toFixed(1) : '',
      p.unrealized_gain || 0,
      p.estimated_equity || 0,
      `"${p.land_use || 'Unknown'}"`,
      taxSavings,
      commission,
      `"${p.top_signals[0]?.signal || ''}"`,
      p._county_fips || '',
      p._parcel_id || '',
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  fs.writeFileSync(outputPath, csv);

  console.log(`\n✅ Exported ${properties.length} properties to: ${outputPath}\n`);

  return outputPath;
}

/**
 * Demonstration: Scan top 3 counties
 */
export async function demoScan() {
  // Check if county API server is running
  try {
    await axios.get(`${COUNTY_API_BASE}/health`);
  } catch (error) {
    console.error('\n❌ County API server not running on http://localhost:3002');
    console.error('\nStart it with: cd /Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/county-api && node server.js\n');
    return;
  }

  const topCounties = [
    { name: 'Los Angeles, CA', fips: '06037' },
    { name: 'Cook, IL', fips: '17031' },
    { name: 'Denver, CO', fips: '08031' },
  ];

  const options = {
    minValue: 500000,
    maxValue: 5000000,
    limit: 10, // Limit to 10 per county for demo
  };

  const results = await runMultiCountyScan(topCounties, options);

  // Display top 5 results
  console.log('\n' + '='.repeat(80));
  console.log('\n🏆 TOP 5 OPPORTUNITIES:\n');

  for (let i = 0; i < Math.min(5, results.length); i++) {
    const property = results[i];
    console.log(`\n${i + 1}. ${property.property_address}`);
    console.log(`   Score: ${property.seller_score}/100 (${property.probability_1031})`);
    console.log(`   Owner: ${property.owner_name || 'Unknown'}`);
    console.log(`   Value: $${property.assessed_value?.toLocaleString()}`);
    console.log(`   Unrealized Gain: $${property.unrealized_gain?.toLocaleString() || 'Unknown'}`);
    console.log(`   Commission: $${Math.round(property.assessed_value * 0.03).toLocaleString()}`);
  }

  console.log('\n' + '='.repeat(80));

  return results;
}
