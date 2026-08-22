const fs = require('fs');
const results = JSON.parse(fs.readFileSync('scraping-results-usa-enhanced.json', 'utf8'));

console.log('\n🟡 MEDIUM CONFIDENCE COUNTIES (Top 15 of ' + results.mediumConfidence + ')\n');
console.log('════════════════════════════════════════════════════════════════\n');

const medConfidence = results.counties.filter(c => c.confidence === 'MEDIUM');

medConfidence.slice(0, 15).forEach((c, i) => {
  console.log((i+1) + '. ' + c.county + ', ' + c.state + ' - Score: ' + c.score + '/100');
  console.log('   URL: ' + c.url);
  if (c.auctionDates && c.auctionDates.length > 0) {
    console.log('   📅 Dates: ' + c.auctionDates.length + ' found');
  }
  console.log('');
});

console.log('\n📊 TOP STATES BY HIGH CONFIDENCE COUNTIES:\n');
console.log('════════════════════════════════════════════════════════════════\n');

const byState = {};
results.counties.forEach(c => {
  if (c.success === false) return;
  if (!byState[c.state]) {
    byState[c.state] = { high: 0, medium: 0, low: 0, total: 0, dates: 0 };
  }
  byState[c.state].total++;
  if (c.confidence === 'HIGH') byState[c.state].high++;
  if (c.confidence === 'MEDIUM') byState[c.state].medium++;
  if (c.confidence === 'LOW') byState[c.state].low++;
  if (c.auctionDates && c.auctionDates.length > 0) byState[c.state].dates++;
});

Object.entries(byState)
  .sort((a, b) => b[1].high - a[1].high)
  .slice(0, 15)
  .forEach(([state, counts]) => {
    console.log(state + ': ' + counts.total + ' verified | 🟢 ' + counts.high + ' HIGH | 🟡 ' + counts.medium + ' MED | 📅 ' + counts.dates + ' with dates');
  });

console.log('\n\n💰 COUNTIES WITH INTEREST RATES FOUND:\n');
console.log('════════════════════════════════════════════════════════════════\n');

const withRates = results.counties.filter(c => c.interestRates && c.interestRates.length > 0);
withRates.forEach(c => {
  console.log(c.county + ', ' + c.state + ': ' + c.interestRates.join(', '));
});

console.log('\n\n📈 OVERALL STATS:\n');
console.log('════════════════════════════════════════════════════════════════\n');
console.log('Total Processed: ' + results.processed + ' / ' + results.totalCounties);
console.log('Success Rate: ' + ((results.successful / results.processed) * 100).toFixed(1) + '%');
console.log('HIGH Confidence: ' + results.highConfidence + ' counties');
console.log('MEDIUM Confidence: ' + results.mediumConfidence + ' counties');
console.log('Counties with Auction Dates: ' + results.auctionDatesFound);
console.log('Counties with Interest Rates: ' + results.interestRatesFound);
console.log('');
