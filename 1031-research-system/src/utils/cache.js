/**
 * Cache Utility
 * File-based caching with TTL support
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'fs';
import { join } from 'path';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import logger from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CACHE_DIR = join(__dirname, '../../data/cache');
const CACHE_ENABLED = process.env.CACHE_ENABLED !== 'false';
const CACHE_TTL_HOURS = parseInt(process.env.CACHE_TTL_HOURS || '24', 10);
const CACHE_MAX_SIZE_MB = parseInt(process.env.CACHE_MAX_SIZE_MB || '500', 10);

// Ensure cache directory exists
if (!existsSync(CACHE_DIR)) {
  mkdirSync(CACHE_DIR, { recursive: true });
}

/**
 * Generate cache key from data
 * @param {string} namespace - Cache namespace (e.g., 'property', 'entity')
 * @param {string} identifier - Unique identifier
 * @returns {string} Cache key
 */
function getCacheKey(namespace, identifier) {
  const hash = createHash('md5').update(identifier.toLowerCase()).digest('hex');
  return `${namespace}_${hash}.json`;
}

/**
 * Get cache file path
 * @param {string} key - Cache key
 * @returns {string} Full file path
 */
function getCachePath(key) {
  return join(CACHE_DIR, key);
}

/**
 * Check if cache entry is expired
 * @param {number} timestamp - Cache timestamp
 * @param {number} ttlHours - TTL in hours
 * @returns {boolean} True if expired
 */
function isExpired(timestamp, ttlHours = CACHE_TTL_HOURS) {
  const now = Date.now();
  const age = (now - timestamp) / (1000 * 60 * 60); // hours
  return age > ttlHours;
}

/**
 * Get data from cache
 * @param {string} namespace - Cache namespace
 * @param {string} identifier - Unique identifier
 * @param {number} ttlHours - Optional custom TTL
 * @returns {Object|null} Cached data or null
 */
export function getCache(namespace, identifier, ttlHours = CACHE_TTL_HOURS) {
  if (!CACHE_ENABLED) return null;

  try {
    const key = getCacheKey(namespace, identifier);
    const path = getCachePath(key);

    if (!existsSync(path)) {
      return null;
    }

    const data = JSON.parse(readFileSync(path, 'utf8'));

    // Check expiration
    if (isExpired(data.timestamp, ttlHours)) {
      logger.debug({ namespace, identifier }, 'Cache expired');
      unlinkSync(path); // Delete expired cache
      return null;
    }

    logger.debug({ namespace, identifier }, 'Cache hit');
    return data.value;
  } catch (error) {
    logger.warn({ error, namespace, identifier }, 'Cache read error');
    return null;
  }
}

/**
 * Set data in cache
 * @param {string} namespace - Cache namespace
 * @param {string} identifier - Unique identifier
 * @param {any} value - Data to cache
 */
export function setCache(namespace, identifier, value) {
  if (!CACHE_ENABLED) return;

  try {
    const key = getCacheKey(namespace, identifier);
    const path = getCachePath(key);

    const data = {
      timestamp: Date.now(),
      namespace,
      identifier,
      value,
    };

    writeFileSync(path, JSON.stringify(data, null, 2), 'utf8');
    logger.debug({ namespace, identifier }, 'Cache set');

    // Check cache size and cleanup if needed
    cleanupCache();
  } catch (error) {
    logger.warn({ error, namespace, identifier }, 'Cache write error');
  }
}

/**
 * Delete cache entry
 * @param {string} namespace - Cache namespace
 * @param {string} identifier - Unique identifier
 */
export function deleteCache(namespace, identifier) {
  try {
    const key = getCacheKey(namespace, identifier);
    const path = getCachePath(key);

    if (existsSync(path)) {
      unlinkSync(path);
      logger.debug({ namespace, identifier }, 'Cache deleted');
    }
  } catch (error) {
    logger.warn({ error, namespace, identifier }, 'Cache delete error');
  }
}

/**
 * Clear all cache for a namespace
 * @param {string} namespace - Cache namespace
 */
export function clearNamespace(namespace) {
  try {
    const files = readdirSync(CACHE_DIR);
    let count = 0;

    for (const file of files) {
      if (file.startsWith(`${namespace}_`)) {
        unlinkSync(join(CACHE_DIR, file));
        count++;
      }
    }

    logger.info({ namespace, count }, 'Cache namespace cleared');
  } catch (error) {
    logger.warn({ error, namespace }, 'Cache namespace clear error');
  }
}

/**
 * Clear all cache
 */
export function clearAll() {
  try {
    const files = readdirSync(CACHE_DIR);

    for (const file of files) {
      unlinkSync(join(CACHE_DIR, file));
    }

    logger.info({ count: files.length }, 'All cache cleared');
  } catch (error) {
    logger.warn({ error }, 'Cache clear all error');
  }
}

/**
 * Get cache stats
 * @returns {Object} Cache statistics
 */
export function getCacheStats() {
  try {
    const files = readdirSync(CACHE_DIR);
    let totalSize = 0;
    let expiredCount = 0;
    const namespaces = {};

    for (const file of files) {
      const path = join(CACHE_DIR, file);
      const stats = statSync(path);
      totalSize += stats.size;

      // Parse namespace
      const namespace = file.split('_')[0];
      namespaces[namespace] = (namespaces[namespace] || 0) + 1;

      // Check if expired
      const data = JSON.parse(readFileSync(path, 'utf8'));
      if (isExpired(data.timestamp)) {
        expiredCount++;
      }
    }

    return {
      totalFiles: files.length,
      totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2),
      expiredCount,
      namespaces,
    };
  } catch (error) {
    logger.warn({ error }, 'Cache stats error');
    return {
      totalFiles: 0,
      totalSizeMB: 0,
      expiredCount: 0,
      namespaces: {},
    };
  }
}

/**
 * Cleanup cache (remove expired, enforce size limit)
 */
function cleanupCache() {
  try {
    const files = readdirSync(CACHE_DIR);
    let totalSize = 0;
    const filesWithStats = [];

    // Collect file stats
    for (const file of files) {
      const path = join(CACHE_DIR, file);
      const stats = statSync(path);
      totalSize += stats.size;

      const data = JSON.parse(readFileSync(path, 'utf8'));
      filesWithStats.push({
        file,
        path,
        size: stats.size,
        timestamp: data.timestamp,
        expired: isExpired(data.timestamp),
      });
    }

    // Remove expired files
    const expiredFiles = filesWithStats.filter((f) => f.expired);
    for (const { path } of expiredFiles) {
      unlinkSync(path);
      totalSize -= statSync(path).size;
    }

    if (expiredFiles.length > 0) {
      logger.info({ count: expiredFiles.length }, 'Removed expired cache files');
    }

    // Check size limit
    const totalSizeMB = totalSize / (1024 * 1024);
    if (totalSizeMB > CACHE_MAX_SIZE_MB) {
      // Remove oldest files until under limit
      const nonExpired = filesWithStats
        .filter((f) => !f.expired)
        .sort((a, b) => a.timestamp - b.timestamp);

      let removedSize = 0;
      let removedCount = 0;

      for (const { path, size } of nonExpired) {
        if (totalSizeMB - removedSize / (1024 * 1024) <= CACHE_MAX_SIZE_MB) {
          break;
        }
        unlinkSync(path);
        removedSize += size;
        removedCount++;
      }

      if (removedCount > 0) {
        logger.info({ count: removedCount, sizeMB: (removedSize / (1024 * 1024)).toFixed(2) }, 'Removed old cache files to enforce size limit');
      }
    }
  } catch (error) {
    logger.warn({ error }, 'Cache cleanup error');
  }
}

export default {
  get: getCache,
  set: setCache,
  delete: deleteCache,
  clearNamespace,
  clearAll,
  getStats: getCacheStats,
};
