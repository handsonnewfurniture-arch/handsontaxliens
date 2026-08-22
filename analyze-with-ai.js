#!/usr/bin/env node

/**
 * ANALYZE CURRENT SCRAPING WITH AI BRAIN
 *
 * Train the AI on current results and show what it's learned
 */

const fs = require('fs');
const ScraperAI = require('./scraper-ai-brain.js');

console.log('\n🧠 TRAINING AI BRAIN ON CURRENT SCRAPING RESULTS...\n');

// Load current results
const results = JSON.parse(fs.readFileSync('scraping-results-usa-enhanced.json', 'utf8'));

// Create AI brain
const ai = new ScraperAI();

// Train on all scraped counties
let trained = 0;
results.counties.forEach(county => {
  if (!county.county) return;

  // Extract pattern from URL (if success)
  let pattern = 'unknown';
  if (county.url) {
    // Reverse engineer which pattern was used
    const url = county.url.toLowerCase();
    if (url.includes('assessor.') && url.includes('.gov')) pattern = 'https://assessor.{county}.{state}.us';
    else if (url.includes('treasurer.')) pattern = 'https://treasurer.{county}.{state}.us';
    else if (url.endsWith('.gov')) pattern = 'https://{county}.{state}.gov';
    else if (url.includes('county.com')) pattern = 'https://www.{county}county.com';
    else pattern = url.split('/')[2]; // Use domain as pattern
  }

  ai.learn(
    county.county,
    county.state,
    county.url || '',
    pattern,
    county.success,
    county.confidence || 'NONE',
    '' // We don't have content saved
  );

  trained++;
});

console.log(`✅ Trained on ${trained} counties\n`);

// Get AI insights
const insights = ai.getInsights();

console.log('═══════════════════════════════════════════════════════════════');
console.log('🧠 AI BRAIN INSIGHTS');
console.log('═══════════════════════════════════════════════════════════════\n');

console.log('📊 AI PERFORMANCE:');
console.log('   Total Decisions: ' + insights.performance.decisions);
console.log('   Adaptations Made: ' + insights.performance.adaptations);
console.log('   Patterns Learned: ' + insights.totalPatternsLearned);
console.log('   States Analyzed: ' + insights.totalStatesLearned);
console.log('');

console.log('🏆 TOP 5 URL PATTERNS (by success rate):');
console.log('───────────────────────────────────────────────────────────────');
insights.bestPatterns.forEach((p, i) => {
  console.log(`${i+1}. ${p.successRate}% success - ${p.pattern} (${p.total} attempts)`);
});
console.log('');

console.log('🗺️  TOP 10 STATES (by success rate):');
console.log('───────────────────────────────────────────────────────────────');
insights.bestStates.forEach((s, i) => {
  console.log(`${i+1}. ${s.state}: ${s.successRate}% success (${s.total} counties, ${s.workingPatterns} patterns work)`);
});
console.log('');

// Make predictions for next counties
console.log('🔮 AI PREDICTIONS FOR UPCOMING STATES:\n');

const upcomingStates = ['GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME'];

upcomingStates.forEach(state => {
  const stateStats = ai.stateStrategies[state];

  if (stateStats && stateStats.totalScraped > 0) {
    const successRate = (stateStats.successCount / stateStats.totalScraped * 100).toFixed(1);
    const prediction = successRate > 70 ? '🟢 HIGH' : successRate > 40 ? '🟡 MEDIUM' : '🔴 LOW';
    console.log(`${state}: ${prediction} success expected (${successRate}% so far, ${stateStats.totalScraped} counties)`);
  } else {
    // Predict based on similar patterns
    console.log(`${state}: ⚪ Unknown (not yet scraped)`);
  }
});

console.log('\n');

// Show what the AI would do differently
console.log('💡 AI RECOMMENDATIONS:\n');

// Find states with low success but high pattern diversity
const strugglingStates = Object.entries(ai.stateStrategies)
  .map(([state, stats]) => ({
    state,
    successRate: stats.successCount / stats.totalScraped,
    totalScraped: stats.totalScraped,
    workingPatterns: stats.workingPatterns.length
  }))
  .filter(s => s.totalScraped >= 10 && s.successRate < 0.3)
  .sort((a, b) => a.successRate - b.successRate);

if (strugglingStates.length > 0) {
  console.log('⚠️  States with low success rates (need different approach):');
  strugglingStates.slice(0, 5).forEach(s => {
    console.log(`   ${s.state}: ${(s.successRate * 100).toFixed(1)}% (${s.totalScraped} counties tried)`);
  });
  console.log('');
}

// Find high-performing patterns to prioritize
const bestPattern = insights.bestPatterns[0];
if (bestPattern) {
  console.log(`✅ Best performing pattern: ${bestPattern.pattern}`);
  console.log(`   → Success rate: ${bestPattern.successRate}%`);
  console.log(`   → Recommend trying this FIRST for new counties\n`);
}

// Efficiency recommendations
console.log('⚡ EFFICIENCY GAINS POSSIBLE:');
const avgPatternsPerCounty = 15; // Current default
const avgSuccessRate = (results.successful / results.processed);

if (avgSuccessRate > 0.6) {
  const recommendedPatterns = Math.ceil(8 * avgSuccessRate);
  const timeSaved = ((avgPatternsPerCounty - recommendedPatterns) / avgPatternsPerCounty * 100).toFixed(0);
  console.log(`   With ${(avgSuccessRate * 100).toFixed(1)}% success rate, could reduce to ${recommendedPatterns} patterns`);
  console.log(`   → Would save ~${timeSaved}% of scraping time`);
  console.log(`   → Use AI to predict best ${recommendedPatterns} patterns per county\n`);
}

console.log('═══════════════════════════════════════════════════════════════\n');

// Save the trained brain
ai.saveBrain('scraper-ai-brain.json');

console.log('🎯 Next Steps:');
console.log('   1. AI brain has learned from current scraping');
console.log('   2. Can now predict best URL patterns for new counties');
console.log('   3. Will optimize pattern order to save time');
console.log('   4. Brain saved to scraper-ai-brain.json for reuse\n');
