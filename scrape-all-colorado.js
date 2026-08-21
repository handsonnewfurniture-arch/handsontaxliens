/**
 * SCRAPE ALL 64 COLORADO COUNTIES
 *
 * Comprehensive scraper for every Colorado county with verified URLs
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');

// All 64 Colorado counties with treasurer URLs
const COLORADO_COUNTIES = [
  { county: 'Adams', url: 'https://www.adcogov.org/treasurer', pop: 519572 },
  { county: 'Alamosa', url: 'https://www.alamosacounty.org/treasurer', pop: 16376 },
  { county: 'Arapahoe', url: 'https://www.arapahoegov.com/158/Treasurer', pop: 655070 },
  { county: 'Archuleta', url: 'https://www.archuletacounty.org/treasurer', pop: 13359 },
  { county: 'Baca', url: 'https://www.bacacountyco.gov/treasurer', pop: 3506 },
  { county: 'Bent', url: 'https://www.bentcounty.org/treasurer', pop: 5650 },
  { county: 'Boulder', url: 'https://www.bouldercounty.gov/government/departments/treasurer/', pop: 330758 },
  { county: 'Broomfield', url: 'https://www.broomfield.org/188/Treasurer', pop: 74112 },
  { county: 'Chaffee', url: 'https://www.chaffeecounty.org/treasurer', pop: 20003 },
  { county: 'Cheyenne', url: 'https://www.cheyennecounty.org/treasurer', pop: 1748 },
  { county: 'Clear Creek', url: 'https://www.clearcreekcounty.us/treasurer', pop: 9397 },
  { county: 'Conejos', url: 'https://www.conejos.org/treasurer', pop: 7461 },
  { county: 'Costilla', url: 'https://www.costillacounty.org/treasurer', pop: 3527 },
  { county: 'Crowley', url: 'https://www.crowleycounty.org/treasurer', pop: 5922 },
  { county: 'Custer', url: 'https://www.custercountygov.com/treasurer', pop: 4704 },
  { county: 'Delta', url: 'https://www.deltacounty.com/196/Treasurer', pop: 31196 },
  { county: 'Denver', url: 'https://www.denvergov.org/treasury', pop: 715522 },
  { county: 'Dolores', url: 'https://www.dolorescounty.org/treasurer', pop: 2326 },
  { county: 'Douglas', url: 'https://www.douglas.co.us/treasurer/', pop: 357978 },
  { county: 'Eagle', url: 'https://www.eaglecounty.us/treasurer/', pop: 55731 },
  { county: 'El Paso', url: 'https://treasurer.elpasoco.com/', pop: 730395 },
  { county: 'Elbert', url: 'https://www.elbertcounty-co.gov/treasurer', pop: 26397 },
  { county: 'Fremont', url: 'https://www.fremontco.com/treasurer', pop: 48939 },
  { county: 'Garfield', url: 'https://www.garfield-county.com/treasurer/', pop: 60940 },
  { county: 'Gilpin', url: 'https://www.gilpincounty.org/treasurer', pop: 6082 },
  { county: 'Grand', url: 'https://www.co.grand.co.us/249/Treasurer', pop: 15717 },
  { county: 'Gunnison', url: 'https://www.gunnisoncounty.org/186/Treasurer', pop: 17168 },
  { county: 'Hinsdale', url: 'https://www.hinsdalecountycolorado.us/treasurer', pop: 788 },
  { county: 'Huerfano', url: 'https://www.huerfano.us/treasurer', pop: 6820 },
  { county: 'Jackson', url: 'https://www.colorado.gov/jackson/treasurer', pop: 1379 },
  { county: 'Jefferson', url: 'https://www.jeffco.us/1087/Treasurer', pop: 582910 },
  { county: 'Kiowa', url: 'https://www.kiowacountycolo.com/treasurer', pop: 1446 },
  { county: 'Kit Carson', url: 'https://www.kitcarsoncounty.org/treasurer', pop: 7087 },
  { county: 'La Plata', url: 'https://www.co.laplata.co.us/treasurer', pop: 55638 },
  { county: 'Lake', url: 'https://www.lakecountyco.com/treasurer', pop: 7436 },
  { county: 'Larimer', url: 'https://www.larimer.gov/treasurer', pop: 359066 },
  { county: 'Las Animas', url: 'https://www.lasanimascounty.org/treasurer', pop: 14555 },
  { county: 'Lincoln', url: 'https://www.lincolncountyco.us/treasurer', pop: 5596 },
  { county: 'Logan', url: 'https://www.logancountyco.gov/treasurer', pop: 21528 },
  { county: 'Mesa', url: 'https://www.mesacounty.us/treasurer/', pop: 155703 },
  { county: 'Mineral', url: 'https://www.mineralcounty.org/treasurer', pop: 865 },
  { county: 'Moffat', url: 'https://www.co.moffat.co.us/treasurer', pop: 12629 },
  { county: 'Montezuma', url: 'https://www.montezumacounty.org/treasurer', pop: 26120 },
  { county: 'Montrose', url: 'https://www.montrosecounty.net/234/Treasurer', pop: 42679 },
  { county: 'Morgan', url: 'https://www.morgan-county.com/treasurer', pop: 29111 },
  { county: 'Otero', url: 'https://www.oterogov.org/treasurer', pop: 18690 },
  { county: 'Ouray', url: 'https://www.ouraycountyco.gov/treasurer', pop: 4874 },
  { county: 'Park', url: 'https://www.parkco.us/treasurer', pop: 17978 },
  { county: 'Phillips', url: 'https://www.phillipscounty.org/treasurer', pop: 4299 },
  { county: 'Pitkin', url: 'https://www.aspenpitkin.com/271/Treasurer', pop: 17767 },
  { county: 'Prowers', url: 'https://www.prowerscounty.net/treasurer', pop: 11999 },
  { county: 'Pueblo', url: 'https://www.pueblo.us/155/Treasurer', pop: 168162 },
  { county: 'Rio Blanco', url: 'https://www.co.rio-blanco.co.us/treasurer', pop: 6529 },
  { county: 'Rio Grande', url: 'https://www.riograndecounty.org/treasurer', pop: 11264 },
  { county: 'Routt', url: 'https://www.co.routt.co.us/216/Treasurer', pop: 25269 },
  { county: 'Saguache', url: 'https://www.saguachecounty.net/treasurer', pop: 6368 },
  { county: 'San Juan', url: 'https://www.sanjuancountycolorado.us/treasurer', pop: 705 },
  { county: 'San Miguel', url: 'https://www.sanmiguelcounty.org/treasurer', pop: 8179 },
  { county: 'Sedgwick', url: 'https://www.sedgwickcounty.org/treasurer', pop: 2404 },
  { county: 'Summit', url: 'https://www.summitcountyco.gov/250/Treasurer', pop: 31055 },
  { county: 'Teller', url: 'https://www.co.teller.co.us/246/Treasurer', pop: 25051 },
  { county: 'Washington', url: 'https://www.washcountyco.org/treasurer', pop: 4817 },
  { county: 'Weld', url: 'https://www.weldgov.com/Government/Departments/Treasurer', pop: 328981 },
  { county: 'Yuma', url: 'https://www.yumacounty.net/treasurer', pop: 10043 }
];

// Search patterns
const TAX_SALE_KEYWORDS = [
  'tax lien sale', 'tax deed sale', 'treasurer sale', 'tax sale',
  'delinquent tax', 'public auction', 'certificate sale', 'tax lien auction',
  'tax certificate', 'property tax sale', 'tax lien certificate'
];

const DATE_PATTERNS = [
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}\b/gi,
  /\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b/g,
  /\b\d{4}[-\/]\d{1,2}[-\/]\d{1,2}\b/g
];

const INTEREST_PATTERNS = [
  /(\d+(?:\.\d+)?)\s*%\s*(?:per\s+)?(?:annum|annual|yearly|interest|rate)/gi,
  /interest\s+(?:rate\s+)?(?:of\s+)?(\d+(?:\.\d+)?)\s*%/gi,
  /rate\s+of\s+(\d+(?:\.\d+)?)\s*%/gi,
  /(\d+(?:\.\d+)?)\s*%\s*interest/gi,
  /certificate\s+rate.*?(\d+(?:\.\d+)?)\s*%/gi
];

// Extract dates
function extractDates(html) {
  const dates = [];
  const seenDates = new Set();

  DATE_PATTERNS.forEach(pattern => {
    const matches = html.match(pattern) || [];
    matches.forEach(match => {
      try {
        const date = new Date(match);
        if (date > new Date() && date < new Date('2028-01-01')) {
          const dateStr = date.toISOString().split('T')[0];
          if (!seenDates.has(dateStr)) {
            seenDates.add(dateStr);
            dates.push({
              raw: match,
              parsed: dateStr,
              date: date
            });
          }
        }
      } catch (e) {
        // Skip invalid dates
      }
    });
  });

  return dates.sort((a, b) => a.date - b.date);
}

// Extract interest rates
function extractInterestRates(html) {
  const rates = [];
  const seenRates = new Set();

  INTEREST_PATTERNS.forEach(pattern => {
    let match;
    const regex = new RegExp(pattern.source, pattern.flags);
    while ((match = regex.exec(html)) !== null) {
      const rate = parseFloat(match[1]);
      if (rate > 0 && rate < 50 && !seenRates.has(rate)) {
        seenRates.add(rate);
        rates.push({
          rate: rate,
          formatted: `${rate}%`,
          context: match[0]
        });
      }
    }
  });

  return rates;
}

// Scrape single county
async function scrapeCounty(county, index, total) {
  console.log(`\n[${index + 1}/${total}] 🔍 ${county.county} County, CO`);
  console.log(`    URL: ${county.url}`);

  try {
    const response = await axios.get(county.url, {
      timeout: 15000,
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const html = response.data;
    const text = $('body').text().toLowerCase();

    // Check for tax sale info
    const hasTaxSaleInfo = TAX_SALE_KEYWORDS.some(keyword =>
      text.includes(keyword.toLowerCase())
    );

    // Extract data
    const dates = extractDates(html);
    const interestRates = extractInterestRates(html);
    const phones = (html.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || []).slice(0, 2);
    const emails = (html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).slice(0, 2);

    // Find tax sale links
    const taxSaleLinks = $('a').filter((i, el) => {
      const linkText = $(el).text().toLowerCase();
      return TAX_SALE_KEYWORDS.some(keyword => linkText.includes(keyword));
    }).map((i, el) => ({
      text: $(el).text().trim(),
      href: $(el).attr('href')
    })).get().slice(0, 5);

    // Calculate confidence score
    let score = 0;
    if (dates.length > 0) score += 40;
    if (interestRates.length > 0) score += 30;
    if (hasTaxSaleInfo) score += 20;
    if (taxSaleLinks.length > 0) score += 10;

    let confidence = 'LOW';
    if (score >= 70) confidence = 'HIGH';
    else if (score >= 40) confidence = 'MEDIUM';

    const result = {
      county: county.county,
      state: 'CO',
      population: county.pop,
      url: county.url,
      success: true,
      confidence: confidence,
      score: score,
      findings: {
        hasTaxSaleInfo: hasTaxSaleInfo,
        auctionDates: dates.slice(0, 3),
        interestRates: interestRates,
        phones: phones,
        emails: emails,
        taxSaleLinks: taxSaleLinks
      },
      scrapedAt: new Date().toISOString()
    };

    // Print findings
    const icon = confidence === 'HIGH' ? '🟢' : confidence === 'MEDIUM' ? '🟡' : '🔴';
    console.log(`    ${icon} ${confidence} (${score} pts)`);
    if (dates.length > 0) {
      console.log(`    📅 Dates: ${dates.slice(0, 2).map(d => d.parsed).join(', ')}`);
    }
    if (interestRates.length > 0) {
      console.log(`    💰 Rates: ${interestRates.map(r => r.formatted).join(', ')}`);
    }
    if (taxSaleLinks.length > 0) {
      console.log(`    🔗 Links: ${taxSaleLinks.length} tax sale pages found`);
    }

    return result;

  } catch (error) {
    console.log(`    ❌ Error: ${error.message}`);
    return {
      county: county.county,
      state: 'CO',
      url: county.url,
      success: false,
      error: error.message
    };
  }
}

// Main scraper
async function scrapeAllColorado() {
  console.log('🚀 COLORADO COMPREHENSIVE SCRAPER\n');
  console.log(`📊 Scraping ALL ${COLORADO_COUNTIES.length} Colorado counties...\n`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const results = [];
  let successCount = 0;
  let highConf = 0;
  let medConf = 0;
  let lowConf = 0;

  const startTime = Date.now();

  for (let i = 0; i < COLORADO_COUNTIES.length; i++) {
    const result = await scrapeCounty(COLORADO_COUNTIES[i], i, COLORADO_COUNTIES.length);
    results.push(result);

    if (result.success) {
      successCount++;
      if (result.confidence === 'HIGH') highConf++;
      else if (result.confidence === 'MEDIUM') medConf++;
      else if (result.confidence === 'LOW') lowConf++;
    }

    // Progress updates
    if ((i + 1) % 10 === 0 || i === COLORADO_COUNTIES.length - 1) {
      const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📈 Progress: ${i + 1}/${COLORADO_COUNTIES.length} (${((i + 1) / COLORADO_COUNTIES.length * 100).toFixed(1)}%)`);
      console.log(`⏱️  Elapsed: ${elapsed} minutes`);
      console.log(`✅ Successful: ${successCount}`);
      console.log(`🟢 High: ${highConf} | 🟡 Medium: ${medConf} | 🔴 Low: ${lowConf}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    }

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Final output
  const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);

  const output = {
    scrapedAt: new Date().toISOString(),
    state: 'Colorado',
    totalCounties: COLORADO_COUNTIES.length,
    successful: successCount,
    failed: COLORADO_COUNTIES.length - successCount,
    highConfidence: highConf,
    mediumConfidence: medConf,
    lowConfidence: lowConf,
    totalTimeMinutes: parseFloat(totalTime),
    counties: results
  };

  // Save JSON
  fs.writeFileSync('colorado-complete-results.json', JSON.stringify(output, null, 2));

  // Create CSV
  const csvLines = ['County,State,Population,URL,Success,Confidence,Score,Auction Dates,Interest Rates,Tax Sale Links,Phones,Emails'];
  results.forEach(r => {
    if (r.success) {
      csvLines.push([
        r.county,
        r.state,
        r.population,
        r.url,
        'Yes',
        r.confidence,
        r.score,
        r.findings.auctionDates.map(d => d.parsed).join('; '),
        r.findings.interestRates.map(i => i.formatted).join('; '),
        r.findings.taxSaleLinks.length,
        r.findings.phones.join('; '),
        r.findings.emails.join('; ')
      ].map(cell => `"${cell || ''}"`).join(','));
    } else {
      csvLines.push(`"${r.county}","CO","","${r.url}","No","FAILED","0","","","","",""`);
    }
  });
  fs.writeFileSync('colorado-complete-results.csv', csvLines.join('\n'));

  // Summary
  console.log('\n\n🎉 ═══════════════════════════════════════════════════════════');
  console.log('   COLORADO SCRAPING COMPLETE!');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('📊 FINAL STATISTICS:');
  console.log(`   • Total Counties: ${COLORADO_COUNTIES.length}`);
  console.log(`   • Successful: ${successCount} (${(successCount / COLORADO_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   • Failed: ${COLORADO_COUNTIES.length - successCount}`);
  console.log(`   • Total Time: ${totalTime} minutes\n`);

  console.log('🎯 CONFIDENCE BREAKDOWN:');
  console.log(`   🟢 HIGH Confidence:   ${highConf} counties (${(highConf / COLORADO_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   🟡 MEDIUM Confidence: ${medConf} counties (${(medConf / COLORADO_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   🔴 LOW Confidence:    ${lowConf} counties (${(lowConf / COLORADO_COUNTIES.length * 100).toFixed(1)}%)\n`);

  console.log('📁 FILES SAVED:');
  console.log('   • colorado-complete-results.json (full data)');
  console.log('   • colorado-complete-results.csv (spreadsheet format)\n');

  // Top findings
  const withDates = results.filter(r => r.success && r.findings.auctionDates.length > 0);
  const withRates = results.filter(r => r.success && r.findings.interestRates.length > 0);
  const withLinks = results.filter(r => r.success && r.findings.taxSaleLinks.length > 0);

  console.log('🎯 KEY FINDINGS:');
  console.log(`   📅 Counties with auction dates: ${withDates.length}`);
  console.log(`   💰 Counties with interest rates: ${withRates.length}`);
  console.log(`   🔗 Counties with tax sale pages: ${withLinks.length}\n`);

  if (withDates.length > 0) {
    console.log('📅 AUCTION DATES FOUND:\n');
    withDates.slice(0, 10).forEach(r => {
      console.log(`   🟢 ${r.county.padEnd(15)} → ${r.findings.auctionDates[0].parsed}`);
    });
    if (withDates.length > 10) {
      console.log(`   ... and ${withDates.length - 10} more (see JSON file)\n`);
    }
  }

  console.log('\n🚀 NEXT STEPS:');
  console.log('   1. Review colorado-complete-results.csv');
  console.log('   2. Verify HIGH confidence counties manually');
  console.log('   3. Call MEDIUM confidence counties for missing data');
  console.log('   4. Add verified data to Excel or Quick Entry tool\n');

  console.log('═══════════════════════════════════════════════════════════\n');

  return output;
}

// Run
if (require.main === module) {
  scrapeAllColorado()
    .then(() => {
      console.log('✅ Complete! Check the CSV and JSON files.');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { scrapeAllColorado };
