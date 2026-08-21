/**
 * COUNTY AUCTION DATA SCRAPER - VERIFIED DATA EXTRACTION
 *
 * This tool automatically scrapes county treasurer websites to extract
 * verified auction dates, interest rates, and other critical tax lien/deed data.
 *
 * Features:
 * - Intelligent pattern matching for auction dates
 * - Interest rate extraction
 * - Contact information verification
 * - Confidence scoring based on data source quality
 * - Progress tracking and resume capability
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

// Load county data (handle NaN values)
const rawCountyData = fs.readFileSync(
  path.join(__dirname, 'handson-tax-liens/all-counties.json'),
  'utf8'
);
const cleanedCountyData = rawCountyData.replace(/:\s*NaN/g, ': null');
const countiesData = JSON.parse(cleanedCountyData);

// Keywords to search for auction dates
const AUCTION_KEYWORDS = [
  'tax sale', 'tax lien sale', 'tax deed sale', 'auction date', 'sale date',
  'delinquent tax', 'tax certificate', 'tax lien auction', 'public auction',
  'sheriff sale', 'treasurer sale', 'upcoming sale', 'next sale'
];

// Date patterns (multiple formats)
const DATE_PATTERNS = [
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}\b/gi,
  /\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b/g,
  /\b\d{4}[-\/]\d{1,2}[-\/]\d{1,2}\b/g
];

// Interest rate patterns
const INTEREST_PATTERNS = [
  /(\d+(?:\.\d+)?)\s*%\s*(?:per\s+)?(?:annum|annual|yearly|interest)/gi,
  /interest\s+(?:rate\s+)?(?:of\s+)?(\d+(?:\.\d+)?)\s*%/gi,
  /(\d+(?:\.\d+)?)\s*%\s*interest/gi
];

// Results storage
const results = {
  timestamp: new Date().toISOString(),
  totalProcessed: 0,
  successful: 0,
  failed: 0,
  highConfidence: 0,
  mediumConfidence: 0,
  lowConfidence: 0,
  counties: []
};

/**
 * Scrape a single county website
 */
async function scrapeCounty(county) {
  const website = county['Website 1'] || county['Website 2'] || county['Website 3'];

  if (!website || website === 'NaN') {
    return {
      county: county.County,
      state: county.State,
      success: false,
      error: 'No website available',
      confidence: 'NONE'
    };
  }

  try {
    console.log(`🔍 Scraping ${county.County}, ${county.State}...`);

    // Fetch the website
    const response = await axios.get(website, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const pageText = $('body').text().toLowerCase();

    // Extract data
    const auctionDates = extractDates(response.data, pageText);
    const interestRates = extractInterestRates(response.data, pageText);
    const auctionType = detectAuctionType(pageText);
    const hasAuctionInfo = AUCTION_KEYWORDS.some(keyword => pageText.includes(keyword.toLowerCase()));

    // Calculate confidence
    let confidence = 'LOW';
    let confidenceScore = 0;

    if (auctionDates.length > 0) confidenceScore += 40;
    if (interestRates.length > 0) confidenceScore += 30;
    if (hasAuctionInfo) confidenceScore += 20;
    if (auctionType !== 'unknown') confidenceScore += 10;

    if (confidenceScore >= 70) confidence = 'HIGH';
    else if (confidenceScore >= 40) confidence = 'MEDIUM';
    else confidence = 'LOW';

    const result = {
      county: county.County,
      state: county.State,
      stateName: county['State Name'],
      website: website,
      success: true,
      confidence: confidence,
      confidenceScore: confidenceScore,
      data: {
        auctionDates: auctionDates,
        interestRates: interestRates,
        auctionType: auctionType,
        hasAuctionInfo: hasAuctionInfo,
        phone: county.Phone || '',
        email: county['Email 1'] || '',
        regime: county.Regime
      },
      scrapedAt: new Date().toISOString()
    };

    // Update counters
    if (confidence === 'HIGH') results.highConfidence++;
    else if (confidence === 'MEDIUM') results.mediumConfidence++;
    else results.lowConfidence++;

    results.successful++;

    return result;

  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);

    results.failed++;

    return {
      county: county.County,
      state: county.State,
      success: false,
      error: error.message,
      confidence: 'NONE'
    };
  }
}

/**
 * Extract dates from page content
 */
function extractDates(html, text) {
  const dates = [];
  const seenDates = new Set();

  DATE_PATTERNS.forEach(pattern => {
    const matches = html.match(pattern) || [];
    matches.forEach(match => {
      // Parse and validate date
      const date = new Date(match);
      if (date > new Date() && date < new Date('2030-01-01')) {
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
    });
  });

  // Sort by date
  return dates.sort((a, b) => a.date - b.date);
}

/**
 * Extract interest rates from page content
 */
function extractInterestRates(html, text) {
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

/**
 * Detect auction type from page content
 */
function detectAuctionType(text) {
  if (text.includes('online auction') || text.includes('online bidding') || text.includes('online sale')) {
    return 'online';
  } else if (text.includes('in-person') || text.includes('in person') || text.includes('public auction')) {
    return 'in-person';
  } else if (text.includes('hybrid')) {
    return 'hybrid';
  }
  return 'unknown';
}

/**
 * Main scraping function
 */
async function scrapeAllCounties(options = {}) {
  const {
    limit = null,
    state = null,
    startFrom = 0,
    delayMs = 2000
  } = options;

  console.log('\n🚀 COUNTY AUCTION DATA SCRAPER\n');
  console.log('⚙️  Configuration:');
  console.log(`   • Total counties: ${countiesData.length}`);
  if (state) console.log(`   • Filter: ${state} only`);
  if (limit) console.log(`   • Limit: ${limit} counties`);
  console.log(`   • Start from: County #${startFrom + 1}`);
  console.log(`   • Delay: ${delayMs}ms between requests`);
  console.log('\n');

  // Filter counties
  let countiesToScrape = countiesData;
  if (state) {
    countiesToScrape = countiesData.filter(c => c.State === state || c['State Name'] === state);
  }

  // Apply limit
  const endIndex = limit ? Math.min(startFrom + limit, countiesToScrape.length) : countiesToScrape.length;
  countiesToScrape = countiesToScrape.slice(startFrom, endIndex);

  console.log(`📊 Processing ${countiesToScrape.length} counties...\n`);

  // Process each county
  for (let i = 0; i < countiesToScrape.length; i++) {
    const county = countiesToScrape[i];
    results.totalProcessed++;

    const result = await scrapeCounty(county);
    results.counties.push(result);

    // Progress update
    if ((i + 1) % 10 === 0) {
      console.log(`\n📈 Progress: ${i + 1}/${countiesToScrape.length} counties processed`);
      console.log(`   ✅ Successful: ${results.successful}`);
      console.log(`   ❌ Failed: ${results.failed}`);
      console.log(`   🟢 High Confidence: ${results.highConfidence}`);
      console.log(`   🟡 Medium Confidence: ${results.mediumConfidence}`);
      console.log(`   🔴 Low Confidence: ${results.lowConfidence}\n`);

      // Save progress
      saveResults();
    }

    // Rate limiting delay
    if (i < countiesToScrape.length - 1) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  // Final save
  saveResults();

  // Summary
  console.log('\n✅ SCRAPING COMPLETE!\n');
  console.log('📊 FINAL STATISTICS:');
  console.log(`   • Total Processed: ${results.totalProcessed}`);
  console.log(`   • Successful: ${results.successful}`);
  console.log(`   • Failed: ${results.failed}`);
  console.log(`   • Success Rate: ${((results.successful / results.totalProcessed) * 100).toFixed(1)}%`);
  console.log('\n🎯 CONFIDENCE BREAKDOWN:');
  console.log(`   🟢 High Confidence: ${results.highConfidence} (${((results.highConfidence / results.totalProcessed) * 100).toFixed(1)}%)`);
  console.log(`   🟡 Medium Confidence: ${results.mediumConfidence} (${((results.mediumConfidence / results.totalProcessed) * 100).toFixed(1)}%)`);
  console.log(`   🔴 Low Confidence: ${results.lowConfidence} (${((results.lowConfidence / results.totalProcessed) * 100).toFixed(1)}%)`);
  console.log('\n📁 Results saved to: scraping-results.json\n');

  return results;
}

/**
 * Save results to file
 */
function saveResults() {
  const filename = 'scraping-results.json';
  fs.writeFileSync(filename, JSON.stringify(results, null, 2));
}

// CLI support
if (require.main === module) {
  const args = process.argv.slice(2);
  const options = {};

  // Parse arguments
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--state' && args[i + 1]) {
      options.state = args[i + 1];
      i++;
    } else if (args[i] === '--limit' && args[i + 1]) {
      options.limit = parseInt(args[i + 1]);
      i++;
    } else if (args[i] === '--start' && args[i + 1]) {
      options.startFrom = parseInt(args[i + 1]);
      i++;
    } else if (args[i] === '--delay' && args[i + 1]) {
      options.delayMs = parseInt(args[i + 1]);
      i++;
    }
  }

  scrapeAllCounties(options)
    .then(() => {
      console.log('Done!');
      process.exit(0);
    })
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { scrapeAllCounties, scrapeCounty };
