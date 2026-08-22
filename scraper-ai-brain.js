#!/usr/bin/env node

/**
 * SENTIENT SCRAPER AI BRAIN
 *
 * Gives the scraper intelligence to:
 * - Learn from successful patterns
 * - Adapt strategy in real-time
 * - Predict which URLs will work
 * - Make smart decisions about what to try next
 */

class ScraperAI {
  constructor() {
    // Learning memory
    this.urlPatternSuccess = {}; // Track success rate per pattern
    this.stateStrategies = {}; // Successful strategies per state
    this.contentSignals = {}; // Words/phrases that indicate success
    this.failurePatterns = {}; // Patterns that consistently fail

    // Intelligence stats
    this.decisions = 0;
    this.correctPredictions = 0;
    this.adaptations = 0;
  }

  /**
   * LEARN - Train from successful scrape
   */
  learn(county, state, url, pattern, success, confidence, content) {
    this.decisions++;

    // Pattern learning
    if (!this.urlPatternSuccess[pattern]) {
      this.urlPatternSuccess[pattern] = { success: 0, total: 0 };
    }
    this.urlPatternSuccess[pattern].total++;
    if (success) {
      this.urlPatternSuccess[pattern].success++;
    }

    // State-level learning
    if (!this.stateStrategies[state]) {
      this.stateStrategies[state] = {
        workingPatterns: [],
        avgScore: 0,
        totalScraped: 0,
        successCount: 0
      };
    }

    this.stateStrategies[state].totalScraped++;
    if (success) {
      this.stateStrategies[state].successCount++;
      if (!this.stateStrategies[state].workingPatterns.includes(pattern)) {
        this.stateStrategies[state].workingPatterns.push(pattern);
      }
    }

    // Content analysis - learn what good pages look like
    if (success && confidence === 'HIGH' && content) {
      const words = content.toLowerCase().match(/\w+/g) || [];
      const keySignals = [
        'auction', 'sale', 'tax lien', 'tax deed', 'treasurer',
        'delinquent', 'foreclosure', 'redemption', 'interest rate',
        'bid', 'bidding', 'annual sale', 'next sale'
      ];

      keySignals.forEach(signal => {
        if (content.toLowerCase().includes(signal)) {
          this.contentSignals[signal] = (this.contentSignals[signal] || 0) + 1;
        }
      });
    }

    // Learn failure patterns
    if (!success) {
      if (!this.failurePatterns[pattern]) {
        this.failurePatterns[pattern] = { states: {} };
      }
      if (!this.failurePatterns[pattern].states[state]) {
        this.failurePatterns[pattern].states[state] = 0;
      }
      this.failurePatterns[pattern].states[state]++;
    }
  }

  /**
   * PREDICT - Predict success probability for a URL pattern
   */
  predict(pattern, state) {
    let probability = 0.5; // Base 50% chance

    // Pattern history
    if (this.urlPatternSuccess[pattern]) {
      const patternStats = this.urlPatternSuccess[pattern];
      const patternSuccessRate = patternStats.success / patternStats.total;
      probability = patternSuccessRate * 0.6 + probability * 0.4; // Weighted
    }

    // State-specific knowledge
    if (this.stateStrategies[state]) {
      const stateStats = this.stateStrategies[state];
      const stateSuccessRate = stateStats.successCount / stateStats.totalScraped;

      // Boost if this pattern worked in this state before
      if (stateStats.workingPatterns.includes(pattern)) {
        probability += 0.3;
      }

      // Adjust based on state's overall success rate
      probability = probability * 0.7 + stateSuccessRate * 0.3;
    }

    // Penalize known failure patterns
    if (this.failurePatterns[pattern] && this.failurePatterns[pattern].states[state]) {
      const failures = this.failurePatterns[pattern].states[state];
      if (failures > 5) {
        probability *= 0.3; // Heavily penalize consistent failures
      }
    }

    return Math.min(Math.max(probability, 0), 1); // Clamp 0-1
  }

  /**
   * ADAPT - Get optimized URL pattern order for a county
   */
  adapt(county, state, allPatterns) {
    this.adaptations++;

    // Score each pattern
    const scoredPatterns = allPatterns.map(pattern => ({
      pattern,
      score: this.predict(pattern, state)
    }));

    // Sort by predicted success (highest first)
    scoredPatterns.sort((a, b) => b.score - a.score);

    // If we have strong state-specific knowledge, prioritize those
    if (this.stateStrategies[state] && this.stateStrategies[state].workingPatterns.length > 0) {
      const workingPatterns = this.stateStrategies[state].workingPatterns;

      // Move working patterns to front
      const prioritized = scoredPatterns.filter(p => workingPatterns.includes(p.pattern));
      const others = scoredPatterns.filter(p => !workingPatterns.includes(p.pattern));

      return [...prioritized, ...others].map(p => p.pattern);
    }

    return scoredPatterns.map(p => p.pattern);
  }

  /**
   * ANALYZE CONTENT - Use AI to score content quality
   */
  analyzeContent(html, url) {
    const text = html.toLowerCase();
    let aiScore = 0;

    // Signal strength analysis
    const strongSignals = ['tax lien sale', 'tax deed sale', 'annual auction', 'treasurer sale'];
    const mediumSignals = ['tax sale', 'auction', 'delinquent', 'redemption'];
    const weakSignals = ['treasurer', 'assessor', 'tax'];

    strongSignals.forEach(signal => {
      if (text.includes(signal)) aiScore += 15;
    });

    mediumSignals.forEach(signal => {
      if (text.includes(signal)) aiScore += 8;
    });

    weakSignals.forEach(signal => {
      if (text.includes(signal)) aiScore += 3;
    });

    // Learned signal boost
    Object.entries(this.contentSignals).forEach(([signal, count]) => {
      if (text.includes(signal) && count > 5) {
        aiScore += Math.log(count) * 2; // Proven signals get boost
      }
    });

    // URL quality signals
    if (url.includes('.gov')) aiScore += 10;
    if (url.includes('treasurer')) aiScore += 8;
    if (url.includes('tax')) aiScore += 5;

    // Negative signals
    if (text.includes('for sale') || text.includes('buy this domain')) {
      aiScore = 0; // Parked domain
    }

    return Math.min(aiScore, 100);
  }

  /**
   * SHOULD_SKIP - Decide if we should skip trying more patterns
   */
  shouldSkip(county, state, attemptsSoFar, bestScoreSoFar) {
    // If we found HIGH confidence, stop trying
    if (bestScoreSoFar >= 80) return true;

    // If we've tried 10 patterns and best is LOW, state probably has bad URLs
    if (attemptsSoFar >= 10 && bestScoreSoFar < 30) {
      const stateStats = this.stateStrategies[state];
      if (stateStats && stateStats.totalScraped > 10) {
        const stateSuccessRate = stateStats.successCount / stateStats.totalScraped;
        // If state has <20% success rate, bail early
        if (stateSuccessRate < 0.2) return true;
      }
    }

    return false;
  }

  /**
   * GET INSIGHTS - Return what the AI has learned
   */
  getInsights() {
    // Best patterns
    const patternSuccess = Object.entries(this.urlPatternSuccess)
      .map(([pattern, stats]) => ({
        pattern,
        successRate: (stats.success / stats.total * 100).toFixed(1),
        total: stats.total
      }))
      .filter(p => p.total >= 5)
      .sort((a, b) => parseFloat(b.successRate) - parseFloat(a.successRate));

    // Best states
    const stateSuccess = Object.entries(this.stateStrategies)
      .map(([state, stats]) => ({
        state,
        successRate: (stats.successCount / stats.totalScraped * 100).toFixed(1),
        total: stats.totalScraped,
        workingPatterns: stats.workingPatterns.length
      }))
      .filter(s => s.total >= 3)
      .sort((a, b) => parseFloat(b.successRate) - parseFloat(a.successRate));

    // Top content signals
    const topSignals = Object.entries(this.contentSignals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([signal, count]) => ({ signal, count }));

    // AI performance
    const accuracy = this.decisions > 0
      ? (this.correctPredictions / this.decisions * 100).toFixed(1)
      : 0;

    return {
      performance: {
        decisions: this.decisions,
        accuracy: accuracy + '%',
        adaptations: this.adaptations
      },
      bestPatterns: patternSuccess.slice(0, 5),
      bestStates: stateSuccess.slice(0, 10),
      topContentSignals: topSignals,
      totalPatternsLearned: Object.keys(this.urlPatternSuccess).length,
      totalStatesLearned: Object.keys(this.stateStrategies).length
    };
  }

  /**
   * SAVE BRAIN - Persist learned knowledge
   */
  saveBrain(filepath) {
    const brain = {
      urlPatternSuccess: this.urlPatternSuccess,
      stateStrategies: this.stateStrategies,
      contentSignals: this.contentSignals,
      failurePatterns: this.failurePatterns,
      stats: {
        decisions: this.decisions,
        correctPredictions: this.correctPredictions,
        adaptations: this.adaptations
      }
    };

    require('fs').writeFileSync(filepath, JSON.stringify(brain, null, 2));
    console.log(`🧠 AI Brain saved to ${filepath}`);
  }

  /**
   * LOAD BRAIN - Restore learned knowledge
   */
  loadBrain(filepath) {
    try {
      const brain = JSON.parse(require('fs').readFileSync(filepath, 'utf8'));
      this.urlPatternSuccess = brain.urlPatternSuccess || {};
      this.stateStrategies = brain.stateStrategies || {};
      this.contentSignals = brain.contentSignals || {};
      this.failurePatterns = brain.failurePatterns || {};
      this.decisions = brain.stats?.decisions || 0;
      this.correctPredictions = brain.stats?.correctPredictions || 0;
      this.adaptations = brain.stats?.adaptations || 0;
      console.log(`🧠 AI Brain loaded from ${filepath}`);
      return true;
    } catch (err) {
      console.log('🧠 No existing brain found, starting fresh');
      return false;
    }
  }
}

module.exports = ScraperAI;
