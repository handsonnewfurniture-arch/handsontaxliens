/**
 * Real Property Data Collector
 * Fetches live property data from public county sources
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import { calculateSellerScore } from '../scoring/seller-score.js';

/**
 * Denver County Public Records Search
 * Source: https://www.denvergov.org/property
 */
export async function searchDenverProperties(address) {
  try {
    // Denver Assessor public search
    const searchUrl = `https://www.denvergov.org/property/search`;

    console.log(`Searching Denver County for: ${address}`);

    const response = await axios.get(searchUrl, {
      params: { term: address },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      },
      timeout: 10000
    });

    const $ = cheerio.load(response.data);
    const properties = [];

    // Parse property results
    $('.property-result').each((i, elem) => {
      const $elem = $(elem);

      const property = {
        property_address: $elem.find('.address').text().trim(),
        parcel_number: $elem.find('.parcel').text().trim(),
        owner_name: $elem.find('.owner').text().trim(),
        estimated_value: parseFloat($elem.find('.value').text().replace(/[^0-9.]/g, '')),
        // Will need additional lookup for purchase price, years owned, etc.
      };

      properties.push(property);
    });

    return properties;

  } catch (error) {
    console.error(`Denver search error: ${error.message}`);
    return [];
  }
}

/**
 * Los Angeles County Assessor API
 * Source: https://portal.assessor.lacounty.gov
 */
export async function searchLACounty(address) {
  try {
    // LA County uses ArcGIS REST API
    const baseUrl = 'https://portal.assessor.lacounty.gov/arcgis/rest/services';
    const queryUrl = `${baseUrl}/assessor/pais_pins_parcels_pub/MapServer/0/query`;

    console.log(`Searching LA County for: ${address}`);

    const response = await axios.get(queryUrl, {
      params: {
        where: `SitusFullAddress LIKE '%${address.toUpperCase()}%'`,
        outFields: '*',
        f: 'json'
      },
      timeout: 10000
    });

    const properties = response.data.features?.map(feature => {
      const attr = feature.attributes;
      return {
        property_address: attr.SitusFullAddress,
        parcel_number: attr.AIN,
        owner_name: attr.MailName1,
        estimated_value: attr.AssessedValue,
        land_use: attr.UseCode,
        year_built: attr.YearBuilt,
        square_feet: attr.SqftMain,
      };
    }) || [];

    return properties;

  } catch (error) {
    console.error(`LA County search error: ${error.message}`);
    return [];
  }
}

/**
 * Cook County (Illinois) Assessor API
 * Source: https://datacatalog.cookcountyil.gov
 */
export async function searchCookCounty(address) {
  try {
    // Cook County uses Socrata Open Data API
    const apiUrl = 'https://datacatalog.cookcountyil.gov/resource/bcnq-qi2z.json';

    console.log(`Searching Cook County for: ${address}`);

    const response = await axios.get(apiUrl, {
      params: {
        '$where': `property_address LIKE '%${address.toUpperCase()}%'`,
        '$limit': 20
      },
      timeout: 10000
    });

    const properties = response.data.map(record => ({
      property_address: record.property_address,
      parcel_number: record.pin,
      owner_name: record.owner_name,
      estimated_value: parseFloat(record.market_value),
      township: record.township_name,
      tax_year: record.tax_year,
    }));

    return properties;

  } catch (error) {
    console.error(`Cook County search error: ${error.message}`);
    return [];
  }
}

/**
 * Get additional property details from county records
 */
export async function enrichPropertyData(property, county) {
  try {
    // This would fetch from county recorder/assessor for:
    // - Purchase price (from last deed)
    // - Years owned (from deed date)
    // - Mortgage info (from lien records)
    // - Sales history
    // - Owner entity type (LLC, Trust, Individual)

    // For now, return property as-is
    // Real implementation would query county recorder APIs

    return property;

  } catch (error) {
    console.error(`Enrichment error: ${error.message}`);
    return property;
  }
}

/**
 * Search multiple counties for an address
 */
export async function searchAllCounties(address) {
  console.log(`\n🔍 Searching public records for: ${address}\n`);

  const results = [];

  // Try Denver
  const denverProps = await searchDenverProperties(address);
  results.push(...denverProps.map(p => ({ ...p, county: 'Denver, CO' })));

  // Try LA County
  const laProps = await searchLACounty(address);
  results.push(...laProps.map(p => ({ ...p, county: 'Los Angeles, CA' })));

  // Try Cook County
  const cookProps = await searchCookCounty(address);
  results.push(...cookProps.map(p => ({ ...p, county: 'Cook, IL' })));

  console.log(`Found ${results.length} properties\n`);

  return results;
}

/**
 * Convert raw property data to seller scoring format
 */
export function convertToSellerFormat(rawProperty) {
  // This converts county data format to our scoring system format

  // For now, we'll need to make educated guesses based on available data
  // Real implementation would fetch additional records

  return {
    property_address: rawProperty.property_address,

    // Ownership/Equity (would need deed records)
    years_owned: null, // Need deed date from recorder
    purchase_price: null, // Need deed amount from recorder
    estimated_value: rawProperty.estimated_value,
    estimated_equity: null, // Need mortgage data from lien search

    // Investor Characteristics (can infer from owner name)
    absentee_status: null, // Need mailing address vs property address
    ownership_type: inferOwnershipType(rawProperty.owner_name),
    portfolio_size_estimate: null, // Need to search for other properties owned
    acquisition_history: null,

    // Disposition Signals (would need listing search)
    listing_status: null, // Need MLS check (or skip for off-market)
    recent_portfolio_sales: null,
    market_exit_signal: null,
    ownership_changes: null,

    // 1031 Suitability (can partially infer)
    use_classification: inferPropertyUse(rawProperty.land_use || rawProperty.property_address),
    unrealized_gain: null, // Need purchase price
    portfolio_pattern: null,

    // Data Quality
    primary_source: 'county_assessor',
    data_completeness_pct: 30, // Low - only have basic assessor data
  };
}

/**
 * Infer ownership type from owner name
 */
function inferOwnershipType(ownerName) {
  if (!ownerName) return 'unknown';

  const name = ownerName.toUpperCase();

  if (name.includes(' LLC') || name.includes(' L.L.C')) return 'llc';
  if (name.includes(' TRUST') || name.includes(' TR ')) return 'trust';
  if (name.includes(' CORP') || name.includes(' INC')) return 'corporation';
  if (name.includes(' LP') || name.includes(' LTD')) return 'partnership';

  return 'individual';
}

/**
 * Infer property use from land use code or address
 */
function inferPropertyUse(landUseOrAddress) {
  if (!landUseOrAddress) return 'unknown';

  const str = landUseOrAddress.toUpperCase();

  // Common land use codes
  if (str.includes('SFR') || str.includes('SINGLE FAMILY')) return 'investment_rental';
  if (str.includes('MULTI') || str.includes('APARTMENT')) return 'investment_rental';
  if (str.includes('COMMERCIAL') || str.includes('RETAIL')) return 'commercial';
  if (str.includes('INDUSTRIAL') || str.includes('WAREHOUSE')) return 'commercial';
  if (str.includes('VACANT') || str.includes('LAND')) return 'land';

  return 'investment_rental'; // Default assumption
}
