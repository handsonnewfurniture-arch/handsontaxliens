#!/usr/bin/env node

/**
 * TEST ENHANCED SCRAPER
 * Run on 10 sample counties from different states to verify it works
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

// Create a test subset of counties
const TEST_COUNTIES = [
  { name: "Denver", state: "CO" },
  { name: "Los Angeles", state: "CA" },
  { name: "Cook", state: "IL" },
  { name: "Harris", state: "TX" },
  { name: "Maricopa", state: "AZ" },
  { name: "Orange", state: "FL" },
  { name: "Fulton", state: "GA" },
  { name: "King", state: "WA" },
  { name: "Hennepin", state: "MN" },
  { name: "Franklin", state: "OH" },
];

// Save test counties to temp file
const testCountiesFile = path.join(__dirname, 'handson-tax-liens', 'test-counties.json');
fs.writeFileSync(testCountiesFile, JSON.stringify(TEST_COUNTIES, null, 2));

console.log('🧪 Testing Enhanced Scraper on 10 Sample Counties\n');
console.log('Counties:');
TEST_COUNTIES.forEach((c, i) => {
  console.log(`  ${i + 1}. ${c.name}, ${c.state}`);
});
console.log('\nStarting test...\n');

// Modify the enhanced scraper to use test counties
const enhancedScraperPath = path.join(__dirname, 'scrape-all-usa-enhanced.js');
let scraperCode = fs.readFileSync(enhancedScraperPath, 'utf8');

// Replace the ALL_COUNTIES line
scraperCode = scraperCode.replace(
  /const ALL_COUNTIES = JSON\.parse\([^;]+;/,
  `const ALL_COUNTIES = JSON.parse(fs.readFileSync(path.join(__dirname, 'handson-tax-liens', 'test-counties.json'), 'utf8'));`
);

// Save modified scraper
const testScraperPath = path.join(__dirname, 'scrape-test-enhanced.js');
fs.writeFileSync(testScraperPath, scraperCode);

// Run test scraper
exec(`node ${testScraperPath}`, (error, stdout, stderr) => {
  console.log(stdout);
  if (stderr) console.error(stderr);

  // Show results
  const resultsPath = path.join(__dirname, 'scraping-results-usa-enhanced.json');
  if (fs.existsSync(resultsPath)) {
    const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));

    console.log('\n\n✅ TEST COMPLETE - RESULTS SUMMARY:\n');
    console.log(`Total Tested: ${results.processed}`);
    console.log(`Successful: ${results.successful} (${((results.successful/results.processed)*100).toFixed(1)}%)`);
    console.log(`HIGH Confidence: ${results.highConfidence}`);
    console.log(`MEDIUM Confidence: ${results.mediumConfidence}`);
    console.log(`LOW Confidence: ${results.lowConfidence}`);
    console.log(`Auction Dates Found: ${results.auctionDatesFound}`);
    console.log(`Interest Rates Found: ${results.interestRatesFound}\n`);

    console.log('Sample Results:');
    results.counties.slice(0, 3).forEach(c => {
      console.log(`\n  ${c.county}, ${c.state}:`);
      console.log(`    Success: ${c.success ? '✅' : '❌'}`);
      if (c.success) {
        console.log(`    Confidence: ${c.confidence}`);
        console.log(`    URL: ${c.url}`);
        console.log(`    Dates: ${c.auctionDates?.length || 0}`);
        console.log(`    Rates: ${c.interestRates?.length || 0}`);
      }
    });

    console.log('\n\nIf results look good, run full scraper with:');
    console.log('  node scrape-all-usa-enhanced.js\n');
  }

  if (error) {
    console.error('Test error:', error);
  }
});
