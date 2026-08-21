/**
 * SCRAPE ALL 3,143 US COUNTIES - NATIONWIDE TAX LIEN/DEED DATA COLLECTION
 *
 * This is the master scraper that processes every county in America.
 * Saves progress every 50 counties so you can resume if interrupted.
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');
const path = require('path');

// Load all US counties
const rawData = fs.readFileSync(
  path.join(__dirname, 'handson-tax-liens/all-counties.json'),
  'utf8'
);
const cleanedData = rawData.replace(/:\s*NaN/g, ': null');
const ALL_COUNTIES = JSON.parse(cleanedData);

console.log(`📊 Loaded ${ALL_COUNTIES.length} US counties\n`);

// Search patterns
const TAX_SALE_KEYWORDS = [
  'tax lien sale', 'tax deed sale', 'treasurer sale', 'tax sale',
  'delinquent tax', 'public auction', 'certificate sale', 'tax lien auction',
  'tax certificate', 'property tax sale', 'tax lien certificate',
  'tax defaulted', 'delinquent property'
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
  /(\d+(?:\.\d+)?)\s*%\s*interest/gi
];

// Results storage
let results = {
  startedAt: new Date().toISOString(),
  lastUpdated: new Date().toISOString(),
  totalCounties: ALL_COUNTIES.length,
  processed: 0,
  successful: 0,
  failed: 0,
  highConfidence: 0,
  mediumConfidence: 0,
  lowConfidence: 0,
  auctionDatesFound: 0,
  interestRatesFound: 0,
  states: {},
  counties: []
};

// Load progress if exists
const progressFile = 'scraping-progress.json';
if (fs.existsSync(progressFile)) {
  const saved = JSON.parse(fs.readFileSync(progressFile, 'utf8'));
  results = saved;
  console.log(`\n📂 Resuming from previous session...`);
  console.log(`   Already processed: ${results.processed} counties`);
  console.log(`   Resuming from: ${results.processed + 1}\n`);
}

// Helper functions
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
            dates.push({ raw: match, parsed: dateStr, date: date });
          }
        }
      } catch (e) {}
    });
  });

  return dates.sort((a, b) => a.date - b.date);
}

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
        rates.push({ rate: rate, formatted: `${rate}%` });
      }
    }
  });

  return rates;
}

// Scrape single county
async function scrapeCounty(county) {
  const website = county['Website 1'] || county['Website 2'] || county['Website 3'];

  if (!website || website === null) {
    return {
      county: county.County,
      state: county.State,
      success: false,
      error: 'No website available'
    };
  }

  try {
    const response = await axios.get(website, {
      timeout: 10000,
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const html = response.data;
    const text = $('body').text().toLowerCase();

    const hasTaxSaleInfo = TAX_SALE_KEYWORDS.some(keyword =>
      text.includes(keyword.toLowerCase())
    );

    const dates = extractDates(html);
    const interestRates = extractInterestRates(html);
    const phones = (html.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g) || []).slice(0, 2);
    const emails = (html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).slice(0, 2);

    const taxSaleLinks = $('a').filter((i, el) => {
      const linkText = $(el).text().toLowerCase();
      return TAX_SALE_KEYWORDS.some(keyword => linkText.includes(keyword));
    }).map((i, el) => ({
      text: $(el).text().trim(),
      href: $(el).attr('href')
    })).get().slice(0, 3);

    // Score
    let score = 0;
    if (dates.length > 0) score += 40;
    if (interestRates.length > 0) score += 30;
    if (hasTaxSaleInfo) score += 20;
    if (taxSaleLinks.length > 0) score += 10;

    let confidence = 'LOW';
    if (score >= 70) confidence = 'HIGH';
    else if (score >= 40) confidence = 'MEDIUM';

    return {
      county: county.County,
      state: county.State,
      stateName: county['State Name'],
      population: county.Population || 0,
      url: website,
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

  } catch (error) {
    return {
      county: county.County,
      state: county.State,
      url: website,
      success: false,
      error: error.message
    };
  }
}

// Save progress
function saveProgress() {
  results.lastUpdated = new Date().toISOString();
  fs.writeFileSync(progressFile, JSON.stringify(results, null, 2));
  fs.writeFileSync('scraping-results-usa.json', JSON.stringify(results, null, 2));
}

// Main scraper
async function scrapeAllUSA() {
  console.log('🇺🇸 ═══════════════════════════════════════════════════════════');
  console.log('   NATIONWIDE TAX LIEN/DEED DATA COLLECTION');
  console.log('   Scraping ALL 3,143 US Counties');
  console.log('═══════════════════════════════════════════════════════════\n');

  const startTime = Date.now();
  const startIndex = results.processed;

  for (let i = startIndex; i < ALL_COUNTIES.length; i++) {
    const county = ALL_COUNTIES[i];

    console.log(`[${i + 1}/${ALL_COUNTIES.length}] ${county.County}, ${county.State}`);

    const result = await scrapeCounty(county);
    results.counties.push(result);
    results.processed++;

    if (result.success) {
      results.successful++;

      if (result.confidence === 'HIGH') results.highConfidence++;
      else if (result.confidence === 'MEDIUM') results.mediumConfidence++;
      else results.lowConfidence++;

      if (result.findings.auctionDates.length > 0) results.auctionDatesFound++;
      if (result.findings.interestRates.length > 0) results.interestRatesFound++;

      // Track by state
      if (!results.states[result.state]) {
        results.states[result.state] = {
          total: 0,
          successful: 0,
          high: 0,
          medium: 0,
          low: 0
        };
      }
      results.states[result.state].total++;
      results.states[result.state].successful++;
      if (result.confidence === 'HIGH') results.states[result.state].high++;
      else if (result.confidence === 'MEDIUM') results.states[result.state].medium++;
      else results.states[result.state].low++;

      const icon = result.confidence === 'HIGH' ? '🟢' : result.confidence === 'MEDIUM' ? '🟡' : '🔴';
      console.log(`   ${icon} ${result.confidence} (${result.score})`);

      if (result.findings.auctionDates.length > 0) {
        console.log(`   📅 ${result.findings.auctionDates[0].parsed}`);
      }
      if (result.findings.interestRates.length > 0) {
        console.log(`   💰 ${result.findings.interestRates[0].formatted}`);
      }
    } else {
      results.failed++;
      console.log(`   ❌ ${result.error}`);
    }

    // Progress update every 50 counties
    if ((i + 1) % 50 === 0) {
      const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
      const rate = (i + 1 - startIndex) / (elapsed || 1);
      const remaining = (ALL_COUNTIES.length - i - 1) / rate;

      console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`📈 Progress: ${i + 1}/${ALL_COUNTIES.length} (${((i + 1) / ALL_COUNTIES.length * 100).toFixed(1)}%)`);
      console.log(`⏱️  Elapsed: ${elapsed} min | Rate: ${rate.toFixed(1)} counties/min`);
      console.log(`⏳ Est. Remaining: ${remaining.toFixed(0)} minutes`);
      console.log(`✅ Success: ${results.successful} | 🟢 High: ${results.highConfidence} | 🟡 Med: ${results.mediumConfidence}`);
      console.log(`📅 Dates: ${results.auctionDatesFound} | 💰 Rates: ${results.interestRatesFound}`);
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

      saveProgress();
    }

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 1500));
  }

  // Final save
  saveProgress();

  // Summary
  const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);

  console.log('\n\n🎉 ═══════════════════════════════════════════════════════════');
  console.log('   NATIONWIDE SCRAPING COMPLETE!');
  console.log('═══════════════════════════════════════════════════════════\n');

  console.log('📊 FINAL STATISTICS:');
  console.log(`   • Total Counties: ${ALL_COUNTIES.length}`);
  console.log(`   • Processed: ${results.processed} (${(results.processed / ALL_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   • Successful: ${results.successful} (${(results.successful / ALL_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   • Failed: ${results.failed}`);
  console.log(`   • Total Time: ${totalTime} minutes\n`);

  console.log('🎯 CONFIDENCE BREAKDOWN:');
  console.log(`   🟢 HIGH:   ${results.highConfidence} (${(results.highConfidence / ALL_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   🟡 MEDIUM: ${results.mediumConfidence} (${(results.mediumConfidence / ALL_COUNTIES.length * 100).toFixed(1)}%)`);
  console.log(`   🔴 LOW:    ${results.lowConfidence} (${(results.lowConfidence / ALL_COUNTIES.length * 100).toFixed(1)}%)\n`);

  console.log('🎯 KEY FINDINGS:');
  console.log(`   📅 Auction Dates Found: ${results.auctionDatesFound} counties`);
  console.log(`   💰 Interest Rates Found: ${results.interestRatesFound} counties\n`);

  console.log('📁 FILES SAVED:');
  console.log('   • scraping-results-usa.json (full data)');
  console.log('   • scraping-progress.json (progress tracker)\n');

  console.log('🗺️  TOP 10 STATES BY HIGH CONFIDENCE:');
  const topStates = Object.entries(results.states)
    .sort((a, b) => b[1].high - a[1].high)
    .slice(0, 10);

  topStates.forEach(([state, data]) => {
    console.log(`   ${state}: ${data.high} HIGH | ${data.medium} MED | ${data.low} LOW (${data.successful}/${data.total})`);
  });

  console.log('\n═══════════════════════════════════════════════════════════\n');

  return results;
}

// Run
if (require.main === module) {
  scrapeAllUSA()
    .then(() => {
      console.log('✅ Complete! Check scraping-results-usa.json');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Fatal error:', error);
      saveProgress();
      console.log('💾 Progress saved - you can resume by running again');
      process.exit(1);
    });
}

module.exports = { scrapeAllUSA };
