/**
 * COLORADO COUNTY SCRAPER - With Real URLs
 *
 * This scraper uses actual verified Colorado county treasurer URLs
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');

// Real Colorado county treasurer websites
const COLORADO_COUNTIES = [
  {
    county: 'Adams',
    state: 'CO',
    url: 'https://www.adamscounty.gov/government/administration-offices/treasurer',
    population: 519572
  },
  {
    county: 'Arapahoe',
    state: 'CO',
    url: 'https://www.arapahoegov.com/158/Treasurer',
    population: 655070
  },
  {
    county: 'Boulder',
    state: 'CO',
    url: 'https://www.bouldercounty.gov/government/departments/treasurer/',
    population: 330758
  },
  {
    county: 'Denver',
    state: 'CO',
    url: 'https://www.denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Department-of-Finance/Our-Divisions/Treasury-Division',
    population: 715522
  },
  {
    county: 'Douglas',
    state: 'CO',
    url: 'https://www.douglas.co.us/treasurer/',
    population: 357978
  },
  {
    county: 'El Paso',
    state: 'CO',
    url: 'https://treasurer.elpasoco.com/',
    population: 730395
  },
  {
    county: 'Jefferson',
    state: 'CO',
    url: 'https://www.jeffco.us/1087/Treasurer',
    population: 582910
  },
  {
    county: 'Larimer',
    state: 'CO',
    url: 'https://www.larimer.gov/treasurer',
    population: 359066
  },
  {
    county: 'Mesa',
    state: 'CO',
    url: 'https://www.mesacounty.us/treasurer/',
    population: 155703
  },
  {
    county: 'Pueblo',
    state: 'CO',
    url: 'https://www.pueblo.us/155/Treasurer',
    population: 168162
  },
  {
    county: 'Weld',
    state: 'CO',
    url: 'https://www.weldgov.com/Government/Departments/Treasurer',
    population: 328981
  }
];

// Keywords to search for
const TAX_SALE_KEYWORDS = [
  'tax lien sale', 'tax deed sale', 'treasurer sale', 'tax sale',
  'delinquent tax', 'public auction', 'certificate sale', 'tax lien auction',
  'tax certificate', 'property tax sale'
];

const DATE_PATTERNS = [
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}\b/gi,
  /\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b/g,
  /\b\d{4}[-\/]\d{1,2}[-\/]\d{1,2}\b/g
];

const INTEREST_PATTERNS = [
  /(\d+(?:\.\d+)?)\s*%\s*(?:per\s+)?(?:annum|annual|yearly|interest)/gi,
  /interest\s+(?:rate\s+)?(?:of\s+)?(\d+(?:\.\d+)?)\s*%/gi,
  /(\d+(?:\.\d+)?)\s*%\s*interest/gi
];

async function scrapeCounty(county) {
  console.log(`\n🔍 Scraping ${county.county} County, CO...`);
  console.log(`   URL: ${county.url}`);

  try {
    const response = await axios.get(county.url, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const html = response.data;
    const text = $('body').text().toLowerCase();

    // Check for tax sale information
    const hasTaxSaleInfo = TAX_SALE_KEYWORDS.some(keyword =>
      text.includes(keyword.toLowerCase())
    );

    // Extract dates
    const dates = extractDates(html);

    // Extract interest rates
    const interestRates = extractInterestRates(html);

    // Extract phone numbers
    const phones = extractPhones(html);

    // Extract email addresses
    const emails = extractEmails(html);

    // Look for specific links
    const taxSaleLinks = $('a').filter((i, el) => {
      const linkText = $(el).text().toLowerCase();
      return TAX_SALE_KEYWORDS.some(keyword => linkText.includes(keyword));
    }).map((i, el) => ({
      text: $(el).text().trim(),
      href: $(el).attr('href')
    })).get();

    // Calculate confidence
    let confidence = 'LOW';
    let score = 0;

    if (dates.length > 0) score += 30;
    if (interestRates.length > 0) score += 25;
    if (hasTaxSaleInfo) score += 25;
    if (taxSaleLinks.length > 0) score += 20;

    if (score >= 60) confidence = 'HIGH';
    else if (score >= 35) confidence = 'MEDIUM';

    const result = {
      county: county.county,
      state: 'CO',
      population: county.population,
      url: county.url,
      success: true,
      confidence: confidence,
      score: score,
      findings: {
        hasTaxSaleInfo: hasTaxSaleInfo,
        auctionDates: dates.slice(0, 3), // Top 3 dates
        interestRates: interestRates,
        phones: phones.slice(0, 2),
        emails: emails.slice(0, 2),
        taxSaleLinks: taxSaleLinks.slice(0, 5)
      },
      scrapedAt: new Date().toISOString()
    };

    // Print findings
    console.log(`   ✅ Success!`);
    console.log(`   Confidence: ${confidence} (score: ${score})`);
    if (dates.length > 0) {
      console.log(`   📅 Dates found: ${dates.length}`);
      dates.slice(0, 2).forEach(d => console.log(`      - ${d.parsed}`));
    }
    if (interestRates.length > 0) {
      console.log(`   💰 Interest rates: ${interestRates.map(r => r.formatted).join(', ')}`);
    }
    if (taxSaleLinks.length > 0) {
      console.log(`   🔗 Tax sale links: ${taxSaleLinks.length} found`);
    }

    return result;

  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    return {
      county: county.county,
      state: 'CO',
      url: county.url,
      success: false,
      error: error.message
    };
  }
}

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

function extractInterestRates(html) {
  const rates = [];
  const seenRates = new Set();

  INTEREST_PATTERNS.forEach(pattern => {
    let match;
    while ((match = pattern.exec(html)) !== null) {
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

function extractPhones(html) {
  const phonePattern = /\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
  const matches = html.match(phonePattern) || [];
  return [...new Set(matches)].slice(0, 3);
}

function extractEmails(html) {
  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const matches = html.match(emailPattern) || [];
  return [...new Set(matches)].slice(0, 3);
}

async function scrapeColorado() {
  console.log('🚀 COLORADO COUNTY TAX LIEN SCRAPER\n');
  console.log(`📊 Scraping ${COLORADO_COUNTIES.length} major Colorado counties...\n`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const results = [];
  let successCount = 0;
  let highConfidence = 0;
  let mediumConfidence = 0;
  let lowConfidence = 0;

  for (const county of COLORADO_COUNTIES) {
    const result = await scrapeCounty(county);
    results.push(result);

    if (result.success) {
      successCount++;
      if (result.confidence === 'HIGH') highConfidence++;
      else if (result.confidence === 'MEDIUM') mediumConfidence++;
      else if (result.confidence === 'LOW') lowConfidence++;
    }

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  // Save results
  const output = {
    scrapedAt: new Date().toISOString(),
    state: 'Colorado',
    totalCounties: COLORADO_COUNTIES.length,
    successful: successCount,
    failed: COLORADO_COUNTIES.length - successCount,
    highConfidence: highConfidence,
    mediumConfidence: mediumConfidence,
    lowConfidence: lowConfidence,
    counties: results
  };

  fs.writeFileSync('colorado-scraping-results.json', JSON.stringify(output, null, 2));

  // Summary
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n✅ COLORADO SCRAPING COMPLETE!\n');
  console.log('📊 RESULTS:');
  console.log(`   • Total Counties: ${COLORADO_COUNTIES.length}`);
  console.log(`   • Successful: ${successCount}`);
  console.log(`   • Failed: ${COLORADO_COUNTIES.length - successCount}`);
  console.log(`   • Success Rate: ${((successCount / COLORADO_COUNTIES.length) * 100).toFixed(1)}%`);
  console.log('\n🎯 CONFIDENCE BREAKDOWN:');
  console.log(`   🟢 High Confidence: ${highConfidence} counties`);
  console.log(`   🟡 Medium Confidence: ${mediumConfidence} counties`);
  console.log(`   🔴 Low Confidence: ${lowConfidence} counties`);
  console.log('\n📁 Results saved to: colorado-scraping-results.json\n');

  // Print summary table
  console.log('📋 COUNTY SUMMARY:\n');
  results.forEach(r => {
    if (r.success) {
      const icon = r.confidence === 'HIGH' ? '🟢' : r.confidence === 'MEDIUM' ? '🟡' : '🔴';
      console.log(`${icon} ${r.county.padEnd(12)} - ${r.confidence.padEnd(8)} (${r.score} pts)`);
      if (r.findings.auctionDates.length > 0) {
        console.log(`   📅 Next date: ${r.findings.auctionDates[0].parsed}`);
      }
      if (r.findings.interestRates.length > 0) {
        console.log(`   💰 Interest: ${r.findings.interestRates.map(i => i.formatted).join(', ')}`);
      }
    } else {
      console.log(`❌ ${r.county.padEnd(12)} - FAILED (${r.error})`);
    }
  });

  console.log('\n');
  return output;
}

// Run if called directly
if (require.main === module) {
  scrapeColorado()
    .then(() => process.exit(0))
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { scrapeColorado, scrapeCounty };
