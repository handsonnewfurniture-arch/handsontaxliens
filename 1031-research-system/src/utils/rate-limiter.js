/**
 * Rate Limiter Utility
 * Prevents overwhelming external services with too many requests
 */

import logger from './logger.js';

class RateLimiter {
  constructor(options = {}) {
    this.requestsPerMinute = options.requestsPerMinute || parseInt(process.env.RATE_LIMIT_REQUESTS_PER_MINUTE || '60', 10);
    this.delayBetweenRequests = options.delayBetweenRequests || parseInt(process.env.RATE_LIMIT_DELAY_MS || '1000', 10);
    this.maxRetries = options.maxRetries || 3;
    this.retryDelay = options.retryDelay || 2000;

    // Track request history
    this.requests = [];
    this.name = options.name || 'default';
  }

  /**
   * Wait before making next request
   * @returns {Promise<void>}
   */
  async wait() {
    // Remove requests older than 1 minute
    const now = Date.now();
    this.requests = this.requests.filter((timestamp) => now - timestamp < 60000);

    // Check if we've hit the rate limit
    if (this.requests.length >= this.requestsPerMinute) {
      const oldestRequest = this.requests[0];
      const waitTime = 60000 - (now - oldestRequest);

      if (waitTime > 0) {
        logger.debug(
          { limiter: this.name, waitMs: waitTime, requestCount: this.requests.length },
          'Rate limit reached, waiting'
        );
        await this.sleep(waitTime);
      }
    }

    // Add minimum delay between requests
    if (this.requests.length > 0 && this.delayBetweenRequests > 0) {
      const timeSinceLastRequest = now - this.requests[this.requests.length - 1];
      if (timeSinceLastRequest < this.delayBetweenRequests) {
        await this.sleep(this.delayBetweenRequests - timeSinceLastRequest);
      }
    }

    // Record this request
    this.requests.push(Date.now());
  }

  /**
   * Execute a function with rate limiting and retries
   * @param {Function} fn - Async function to execute
   * @param {Object} context - Context for logging
   * @returns {Promise<any>} Function result
   */
  async execute(fn, context = {}) {
    let lastError;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await this.wait();

        logger.debug(
          { limiter: this.name, attempt, ...context },
          'Executing rate-limited request'
        );

        const result = await fn();
        return result;
      } catch (error) {
        lastError = error;

        logger.warn(
          { limiter: this.name, attempt, error: error.message, ...context },
          'Rate-limited request failed'
        );

        if (attempt < this.maxRetries) {
          const delay = this.retryDelay * attempt; // Exponential backoff
          logger.debug(
            { limiter: this.name, attempt, delayMs: delay },
            'Retrying after delay'
          );
          await this.sleep(delay);
        }
      }
    }

    // All retries failed
    logger.error(
      { limiter: this.name, attempts: this.maxRetries, error: lastError.message, ...context },
      'Rate-limited request failed after all retries'
    );
    throw lastError;
  }

  /**
   * Sleep for specified milliseconds
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise<void>}
   */
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get current rate limit status
   * @returns {Object} Status info
   */
  getStatus() {
    const now = Date.now();
    const recentRequests = this.requests.filter((timestamp) => now - timestamp < 60000);

    return {
      name: this.name,
      requestsInLastMinute: recentRequests.length,
      limit: this.requestsPerMinute,
      remainingCapacity: Math.max(0, this.requestsPerMinute - recentRequests.length),
      delayBetweenRequests: this.delayBetweenRequests,
    };
  }

  /**
   * Reset rate limiter
   */
  reset() {
    this.requests = [];
    logger.debug({ limiter: this.name }, 'Rate limiter reset');
  }
}

/**
 * Create rate limiters for different data sources
 */
export function createRateLimiters(config = {}) {
  const limiters = {};

  // Default limiter
  limiters.default = new RateLimiter({
    name: 'default',
    requestsPerMinute: 60,
    delayBetweenRequests: 1000,
    ...config.default,
  });

  // County assessor limiter (conservative)
  limiters.countyAssessor = new RateLimiter({
    name: 'countyAssessor',
    requestsPerMinute: 30,
    delayBetweenRequests: 2000,
    maxRetries: 3,
    retryDelay: 5000,
    ...config.countyAssessor,
  });

  // Government API limiter (generous)
  limiters.governmentApi = new RateLimiter({
    name: 'governmentApi',
    requestsPerMinute: 100,
    delayBetweenRequests: 600,
    maxRetries: 2,
    retryDelay: 1000,
    ...config.governmentApi,
  });

  // OpenCorporates limiter (respect free tier)
  limiters.openCorporates = new RateLimiter({
    name: 'openCorporates',
    requestsPerMinute: 2, // ~45 per day
    delayBetweenRequests: 5000,
    maxRetries: 1,
    retryDelay: 10000,
    ...config.openCorporates,
  });

  // Web scraping limiter (very conservative)
  limiters.webScraping = new RateLimiter({
    name: 'webScraping',
    requestsPerMinute: 10,
    delayBetweenRequests: 6000,
    maxRetries: 2,
    retryDelay: 10000,
    ...config.webScraping,
  });

  return limiters;
}

export default RateLimiter;
