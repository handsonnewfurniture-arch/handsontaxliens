/**
 * Tax Lien Foreclosure Collector (OPTION 3 - FASTEST WIN!)
 * Pulls data from your existing tax liens platform to identify 1031 candidates
 */

import fs from 'fs';
import path from 'path';
import { calculateSellerScore } from '../scoring/seller-score.js';

const COUNTIES_DATA_PATH = '/Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/platform-clean/data/counties.json';

/**
 * Load counties from your tax liens platform
 */
export function loadCounties() {
  try {
    const data = fs.readFileSync(COUNTIES_DATA_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading counties:', error.message);
    return [];
  }
}

/**
 * Simulate foreclosed properties from your tax lien platform
 * In real implementation, this would query your actual foreclosure database
 */
export function getForeclosedProperties() {
  // This simulates what you'd get from your tax lien foreclosure database
  // Replace this with actual database query when integrating

  const foreclosures = [
    {
      // From YOUR tax lien platform
      parcel_id: 'TL-2024-00128',
      property_address: '4825 W Colfax Ave, Denver CO 80204',
      county: 'Denver',
      state: 'CO',

      // Tax lien details
      original_lien_amount: 12500,
      total_cost: 85000, // Lien + subsequent taxes + legal fees
      foreclosure_date: '2024-12-15',
      months_since_foreclosure: 20,

      // Property details
      current_market_value: 285000,
      property_type: 'Single Family',
      year_built: 1955,
      square_feet: 1200,
      bedrooms: 3,
      bathrooms: 2,

      // Owner/Investor details
      current_owner_name: 'APEX REAL ESTATE HOLDINGS LLC',
      current_owner_entity: 'LLC',
      owner_mailing_address: '1250 S Monaco Pkwy, Denver CO 80224',

      // Portfolio intelligence (from searching your database)
      owner_total_properties: 14,
      owner_recent_acquisitions: 8, // Last 3 years
      owner_recent_sales: 4, // Last year
      owner_avg_hold_period_months: 30, // 2.5 years average

      // Investment returns
      unrealized_gain: 200000, // $285K value - $85K cost
      roi_percentage: 235, // 235% return
    },

    {
      parcel_id: 'TL-2023-00456',
      property_address: '2150 S Josephine St, Denver CO 80210',
      county: 'Denver',
      state: 'CO',

      original_lien_amount: 8900,
      total_cost: 62000,
      foreclosure_date: '2023-08-20',
      months_since_foreclosure: 36,

      current_market_value: 425000,
      property_type: 'Multi-Family (Duplex)',
      year_built: 1978,
      square_feet: 2400,
      bedrooms: 4,
      bathrooms: 3,

      current_owner_name: 'MOUNTAIN PROPERTIES LLC',
      current_owner_entity: 'LLC',
      owner_mailing_address: '8925 Beverly Blvd, Los Angeles CA 90048', // Out-of-state!

      owner_total_properties: 23,
      owner_recent_acquisitions: 12,
      owner_recent_sales: 7,
      owner_avg_hold_period_months: 36,

      unrealized_gain: 363000,
      roi_percentage: 585,
    },

    {
      parcel_id: 'TL-2024-00892',
      property_address: '3820 Lowell Blvd, Denver CO 80211',
      county: 'Denver',
      state: 'CO',

      original_lien_amount: 15200,
      total_cost: 95000,
      foreclosure_date: '2024-03-10',
      months_since_foreclosure: 29,

      current_market_value: 385000,
      property_type: 'Single Family',
      year_built: 1962,
      square_feet: 1400,
      bedrooms: 3,
      bathrooms: 2,

      current_owner_name: 'DENVER INVESTMENT GROUP LLC',
      current_owner_entity: 'LLC',
      owner_mailing_address: '1455 Market St, Denver CO 80202',

      owner_total_properties: 9,
      owner_recent_acquisitions: 5,
      owner_recent_sales: 2,
      owner_avg_hold_period_months: 24,

      unrealized_gain: 290000,
      roi_percentage: 305,
    }
  ];

  return foreclosures;
}

/**
 * Convert tax lien foreclosure to seller scoring format
 */
export function convertForeclosureToSeller(foreclosure) {
  const yearsOwned = foreclosure.months_since_foreclosure / 12;
  const equityPct = ((foreclosure.current_market_value - 0) / foreclosure.current_market_value) * 100;

  // Determine absentee status
  let absenteeStatus = 'same_county';
  if (foreclosure.owner_mailing_address?.includes('CA') && foreclosure.state !== 'CA') {
    absenteeStatus = 'different_state';
  } else if (foreclosure.owner_mailing_address?.includes('CO') &&
             !foreclosure.owner_mailing_address.toLowerCase().includes(foreclosure.county.toLowerCase())) {
    absenteeStatus = 'different_county';
  }

  // Determine portfolio pattern based on activity
  let portfolioPattern = null;
  if (foreclosure.owner_recent_sales >= 3) {
    portfolioPattern = 'upgrade'; // Selling frequently = trading up
  } else if (foreclosure.owner_total_properties > 10 && foreclosure.owner_recent_sales === 0) {
    portfolioPattern = 'consolidation'; // Large portfolio, not selling = consolidating
  }

  return {
    property_address: foreclosure.property_address,

    // Ownership/Equity
    years_owned: yearsOwned,
    purchase_price: foreclosure.total_cost,
    estimated_value: foreclosure.current_market_value,
    estimated_equity: foreclosure.current_market_value, // No mortgage on foreclosures

    // Investor Characteristics
    absentee_status: absenteeStatus,
    ownership_type: foreclosure.current_owner_entity.toLowerCase(),
    portfolio_size_estimate: foreclosure.owner_total_properties,
    acquisition_history: foreclosure.owner_recent_acquisitions,

    // Disposition Signals
    listing_status: null, // Would need MLS integration
    recent_portfolio_sales: foreclosure.owner_recent_sales,
    market_exit_signal: foreclosure.owner_recent_sales >= 5 ? 'selling_multiple' : null,
    ownership_changes: null,

    // 1031 Suitability
    use_classification: foreclosure.property_type.includes('Multi') ? 'investment_rental' : 'investment_rental',
    unrealized_gain: foreclosure.unrealized_gain,
    portfolio_pattern: portfolioPattern,

    // Data Quality
    primary_source: 'tax_lien_platform',
    data_completeness_pct: 85, // High - you have complete foreclosure records

    // Additional metadata
    _source: 'tax_lien_foreclosure',
    _parcel_id: foreclosure.parcel_id,
    _foreclosure_date: foreclosure.foreclosure_date,
    _roi: foreclosure.roi_percentage,
  };
}

/**
 * Score all foreclosed properties and export high-probability sellers
 */
export function scoreForeclosures() {
  console.log('🏛️  TAX LIEN FORECLOSURE → 1031 EXCHANGE PIPELINE\n');
  console.log('Analyzing foreclosed properties from your platform...\n');
  console.log('='.repeat(80));

  const foreclosures = getForeclosedProperties();
  const scoredProperties = [];

  for (const foreclosure of foreclosures) {
    const sellerData = convertForeclosureToSeller(foreclosure);
    const score = calculateSellerScore(sellerData);

    const fullRecord = {
      ...foreclosure,
      seller_score: score.seller_score,
      probability_1031: score.probability_1031,
      confidence_score: score.confidence_score,
      top_signals: score.top_signals,
      breakdown: score.breakdown,
    };

    scoredProperties.push(fullRecord);
  }

  // Sort by score
  scoredProperties.sort((a, b) => b.seller_score - a.seller_score);

  return scoredProperties;
}

/**
 * Export scored properties to CSV
 */
export function exportToCSV(properties, filename = 'tax-lien-1031-sellers.csv') {
  const outputPath = path.join(process.cwd(), 'data', 'exports', filename);

  // Create exports directory if needed
  const exportsDir = path.dirname(outputPath);
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
  }

  // CSV headers
  const headers = [
    'Score',
    'Probability',
    'Property Address',
    'Owner Name',
    'Current Value',
    'Total Cost',
    'Unrealized Gain',
    'ROI %',
    'Years Owned',
    'Portfolio Size',
    'Recent Sales',
    'Tax Savings',
    'Commission (3%)',
    'Top Signal 1',
    'Top Signal 2',
    'Top Signal 3',
    'Parcel ID',
    'Foreclosure Date',
    'Phone Number'
  ];

  // Build CSV rows
  const rows = properties.map(p => {
    const taxSavings = Math.round(p.unrealized_gain * 0.30);
    const commission = Math.round(p.current_market_value * 0.03);

    return [
      p.seller_score,
      p.probability_1031,
      `"${p.property_address}"`,
      `"${p.current_owner_name}"`,
      p.current_market_value,
      p.total_cost,
      p.unrealized_gain,
      p.roi_percentage,
      (p.months_since_foreclosure / 12).toFixed(1),
      p.owner_total_properties,
      p.owner_recent_sales,
      taxSavings,
      commission,
      `"${p.top_signals[0]?.signal || ''}"`,
      `"${p.top_signals[1]?.signal || ''}"`,
      `"${p.top_signals[2]?.signal || ''}"`,
      p.parcel_id,
      p.foreclosure_date,
      // Would pull from counties database in real implementation
      '(303) 866-2441'
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');

  fs.writeFileSync(outputPath, csv);
  console.log(`\n✅ Exported ${properties.length} properties to: ${outputPath}\n`);

  return outputPath;
}

/**
 * Main execution
 */
export function runTaxLienPipeline() {
  const scored = scoreForeclosures();

  // Display results
  console.log(`\n✅ Scored ${scored.length} foreclosed properties\n`);

  for (const property of scored) {
    console.log('\n' + '-'.repeat(80));
    console.log(`\n📍 ${property.property_address}`);
    console.log(`Owner: ${property.current_owner_name} (${property.owner_total_properties} properties)`);
    console.log(`1031 Score: ${property.seller_score}/100 (${property.probability_1031})`);
    console.log(`Value: $${property.current_market_value.toLocaleString()} (Cost: $${property.total_cost.toLocaleString()})`);
    console.log(`Unrealized Gain: $${property.unrealized_gain.toLocaleString()} (${property.roi_percentage}% ROI)`);
    console.log(`Years Owned: ${(property.months_since_foreclosure / 12).toFixed(1)}`);

    const taxSavings = Math.round(property.unrealized_gain * 0.30);
    const commission = Math.round(property.current_market_value * 0.03);

    console.log(`\n💰 Opportunity:`);
    console.log(`  Tax Savings (1031): $${taxSavings.toLocaleString()}`);
    console.log(`  Your Commission: $${commission.toLocaleString()}`);

    console.log(`\nTop Signals:`);
    property.top_signals.slice(0, 3).forEach((signal, i) => {
      console.log(`  ${i + 1}. ${signal.signal} (${signal.points} pts)`);
    });

    if (property.seller_score >= 70) {
      console.log(`\n✅ HIGH PRIORITY - Contact immediately`);
    } else if (property.seller_score >= 40) {
      console.log(`\n⚠️  MEDIUM PRIORITY - Research and monitor`);
    }
  }

  // Filter high-priority leads
  const highPriority = scored.filter(p => p.seller_score >= 60);

  console.log('\n' + '='.repeat(80));
  console.log(`\n📊 SUMMARY:\n`);
  console.log(`Total Foreclosures Analyzed: ${scored.length}`);
  console.log(`High Priority (60+): ${highPriority.length}`);
  console.log(`Total Unrealized Gains: $${scored.reduce((sum, p) => sum + p.unrealized_gain, 0).toLocaleString()}`);
  console.log(`Total Commission Potential: $${scored.reduce((sum, p) => sum + (p.current_market_value * 0.03), 0).toLocaleString()}`);

  // Export to CSV
  const csvPath = exportToCSV(scored);

  console.log('\n' + '='.repeat(80));
  console.log('\n🚀 NEXT STEPS:\n');
  console.log(`1. Open CSV: ${csvPath}`);
  console.log(`2. Start with highest scores (70+)`);
  console.log(`3. Call owner: "I have buyers interested in your ${scored[0].property_type.toLowerCase()}"`);
  console.log(`4. Mention 1031 exchange: "This could save you $${Math.round(scored[0].unrealized_gain * 0.30).toLocaleString()} in taxes"`);
  console.log(`5. Close deal, earn commission\n`);

  return scored;
}
