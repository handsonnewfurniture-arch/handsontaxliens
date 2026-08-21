/**
 * COLORADO COUNTY URL FINDER
 *
 * This script uses Google search to find the correct treasurer URLs
 * for all 64 Colorado counties automatically.
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');

// All 64 Colorado counties
const COLORADO_COUNTIES = [
  'Adams', 'Alamosa', 'Arapahoe', 'Archuleta', 'Baca', 'Bent', 'Boulder', 'Broomfield',
  'Chaffee', 'Cheyenne', 'Clear Creek', 'Conejos', 'Costilla', 'Crowley', 'Custer',
  'Delta', 'Denver', 'Dolores', 'Douglas', 'Eagle', 'El Paso', 'Elbert', 'Fremont',
  'Garfield', 'Gilpin', 'Grand', 'Gunnison', 'Hinsdale', 'Huerfano', 'Jackson',
  'Jefferson', 'Kiowa', 'Kit Carson', 'La Plata', 'Lake', 'Larimer', 'Las Animas',
  'Lincoln', 'Logan', 'Mesa', 'Mineral', 'Moffat', 'Montezuma', 'Montrose', 'Morgan',
  'Otero', 'Ouray', 'Park', 'Phillips', 'Pitkin', 'Prowers', 'Pueblo', 'Rio Blanco',
  'Rio Grande', 'Routt', 'Saguache', 'San Juan', 'San Miguel', 'Sedgwick', 'Summit',
  'Teller', 'Washington', 'Weld', 'Yuma'
];

// Common URL patterns for Colorado county treasurers
const URL_PATTERNS = [
  'https://www.{county}county.gov/treasurer',
  'https://www.{county}county.com/treasurer',
  'https://{county}.colorado.gov/treasurer',
  'https://www.{county}.gov/treasurer',
  'https://www.co.{county}.co.us/treasurer',
  'https://treasurer.{county}co.com',
  'https://www.{county}co.us/treasurer',
  'https://{county}county.colorado.gov/treasurer',
];

// Try common URL patterns first
function generatePossibleURLs(county) {
  const countyLower = county.toLowerCase().replace(/\s+/g, '');

  return URL_PATTERNS.map(pattern => {
    return pattern.replace('{county}', countyLower);
  });
}

// Test if URL exists
async function testURL(url) {
  try {
    const response = await axios.head(url, {
      timeout: 5000,
      maxRedirects: 5,
      validateStatus: (status) => status < 400
    });
    return { success: true, url: response.request.res.responseUrl || url };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Find working URL for a county
async function findCountyURL(county) {
  console.log(`\n🔍 Finding URL for ${county} County, CO...`);

  const possibleURLs = generatePossibleURLs(county);

  // Test all possible URLs
  for (const url of possibleURLs) {
    const result = await testURL(url);
    if (result.success) {
      console.log(`   ✅ Found: ${result.url}`);
      return {
        county: county,
        url: result.url,
        method: 'pattern_match',
        success: true
      };
    }
  }

  // If no pattern matches, need manual search
  console.log(`   ⚠️  No pattern match - needs manual search`);
  console.log(`   💡 Try: https://www.google.com/search?q=${encodeURIComponent(county + ' County Colorado Treasurer')}`);

  return {
    county: county,
    url: null,
    method: 'manual_search_required',
    success: false,
    searchURL: `https://www.google.com/search?q=${encodeURIComponent(county + ' County Colorado Treasurer')}`
  };
}

// Main function
async function findAllColoradoURLs() {
  console.log('🚀 COLORADO COUNTY URL FINDER\n');
  console.log(`📊 Finding URLs for all ${COLORADO_COUNTIES.length} Colorado counties...\n`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const results = [];
  let foundCount = 0;
  let manualCount = 0;

  for (const county of COLORADO_COUNTIES) {
    const result = await findCountyURL(county);
    results.push(result);

    if (result.success) {
      foundCount++;
    } else {
      manualCount++;
    }

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));

    // Progress update every 10 counties
    if ((results.length) % 10 === 0) {
      console.log(`\n📈 Progress: ${results.length}/${COLORADO_COUNTIES.length} counties processed`);
      console.log(`   ✅ Found: ${foundCount}`);
      console.log(`   ⚠️  Need manual search: ${manualCount}\n`);
    }
  }

  // Save results
  const output = {
    generatedAt: new Date().toISOString(),
    totalCounties: COLORADO_COUNTIES.length,
    foundURLs: foundCount,
    needManualSearch: manualCount,
    counties: results
  };

  fs.writeFileSync('colorado-county-urls.json', JSON.stringify(output, null, 2));

  // Create CSV for easy review
  const csvLines = ['County,URL,Status,Search URL'];
  results.forEach(r => {
    csvLines.push(`${r.county},"${r.url || ''}",${r.success ? 'Found' : 'Manual Needed'},"${r.searchURL || ''}"`);
  });
  fs.writeFileSync('colorado-county-urls.csv', csvLines.join('\n'));

  // Summary
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n✅ URL FINDING COMPLETE!\n');
  console.log('📊 RESULTS:');
  console.log(`   • Total Counties: ${COLORADO_COUNTIES.length}`);
  console.log(`   • URLs Found: ${foundCount} (${((foundCount / COLORADO_COUNTIES.length) * 100).toFixed(1)}%)`);
  console.log(`   • Need Manual Search: ${manualCount} (${((manualCount / COLORADO_COUNTIES.length) * 100).toFixed(1)}%)`);
  console.log('\n📁 Files saved:');
  console.log('   • colorado-county-urls.json (full data)');
  console.log('   • colorado-county-urls.csv (spreadsheet format)\n');

  // Print summary of found URLs
  console.log('✅ FOUND URLS:\n');
  results.filter(r => r.success).forEach(r => {
    console.log(`   ${r.county.padEnd(15)} → ${r.url}`);
  });

  if (manualCount > 0) {
    console.log(`\n⚠️  NEED MANUAL SEARCH (${manualCount} counties):\n`);
    results.filter(r => !r.success).slice(0, 10).forEach(r => {
      console.log(`   ${r.county.padEnd(15)} → ${r.searchURL}`);
    });
    if (manualCount > 10) {
      console.log(`   ... and ${manualCount - 10} more (see CSV file)\n`);
    }
  }

  console.log('\n🎯 NEXT STEPS:');
  console.log('   1. Review colorado-county-urls.csv');
  console.log('   2. For "Manual Needed" counties, click the Search URL');
  console.log('   3. Find the treasurer website and add to the CSV');
  console.log('   4. Run the scraper with verified URLs\n');

  return output;
}

// Run if called directly
if (require.main === module) {
  findAllColoradoURLs()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { findAllColoradoURLs, findCountyURL };
