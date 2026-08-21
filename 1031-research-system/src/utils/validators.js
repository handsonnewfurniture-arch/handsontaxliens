/**
 * Validation Utilities
 * Input validation and data sanitization
 */

import logger from './logger.js';

/**
 * Validate US address
 * @param {string} address - Address string
 * @returns {Object} Validation result
 */
export function validateAddress(address) {
  if (!address || typeof address !== 'string') {
    return { valid: false, error: 'Address must be a non-empty string' };
  }

  const trimmed = address.trim();

  if (trimmed.length < 5) {
    return { valid: false, error: 'Address too short' };
  }

  if (trimmed.length > 200) {
    return { valid: false, error: 'Address too long' };
  }

  // Basic format check (should contain number and letters)
  if (!/\d/.test(trimmed) || !/[a-zA-Z]/.test(trimmed)) {
    return { valid: false, error: 'Address must contain numbers and letters' };
  }

  return { valid: true, address: trimmed };
}

/**
 * Validate APN (Assessor's Parcel Number)
 * @param {string} apn - APN string
 * @returns {Object} Validation result
 */
export function validateAPN(apn) {
  if (!apn || typeof apn !== 'string') {
    return { valid: false, error: 'APN must be a non-empty string' };
  }

  const trimmed = apn.trim().replace(/[^a-zA-Z0-9-]/g, '');

  if (trimmed.length < 3) {
    return { valid: false, error: 'APN too short' };
  }

  if (trimmed.length > 30) {
    return { valid: false, error: 'APN too long' };
  }

  return { valid: true, apn: trimmed };
}

/**
 * Validate county name
 * @param {string} county - County name
 * @returns {Object} Validation result
 */
export function validateCounty(county) {
  if (!county || typeof county !== 'string') {
    return { valid: false, error: 'County must be a non-empty string' };
  }

  const trimmed = county.trim();

  if (trimmed.length < 3) {
    return { valid: false, error: 'County name too short' };
  }

  return { valid: true, county: trimmed };
}

/**
 * Validate US state (2-letter code or full name)
 * @param {string} state - State code or name
 * @returns {Object} Validation result
 */
export function validateState(state) {
  if (!state || typeof state !== 'string') {
    return { valid: false, error: 'State must be a non-empty string' };
  }

  const trimmed = state.trim().toUpperCase();

  const stateCodes = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  ];

  if (trimmed.length === 2 && stateCodes.includes(trimmed)) {
    return { valid: true, state: trimmed };
  }

  // Allow full state names (will need to map to code in actual usage)
  if (trimmed.length > 2) {
    return { valid: true, state: trimmed };
  }

  return { valid: false, error: 'Invalid state code or name' };
}

/**
 * Validate ZIP code
 * @param {string} zip - ZIP code
 * @returns {Object} Validation result
 */
export function validateZIP(zip) {
  if (!zip) {
    return { valid: false, error: 'ZIP code required' };
  }

  const cleaned = String(zip).trim().replace(/[^0-9-]/g, '');

  // 5-digit ZIP
  if (/^\d{5}$/.test(cleaned)) {
    return { valid: true, zip: cleaned };
  }

  // 9-digit ZIP (ZIP+4)
  if (/^\d{5}-\d{4}$/.test(cleaned)) {
    return { valid: true, zip: cleaned };
  }

  return { valid: false, error: 'Invalid ZIP code format' };
}

/**
 * Validate entity name
 * @param {string} name - Entity name
 * @returns {Object} Validation result
 */
export function validateEntityName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Entity name must be a non-empty string' };
  }

  const trimmed = name.trim();

  if (trimmed.length < 2) {
    return { valid: false, error: 'Entity name too short' };
  }

  if (trimmed.length > 200) {
    return { valid: false, error: 'Entity name too long' };
  }

  return { valid: true, name: trimmed };
}

/**
 * Validate property type
 * @param {string} type - Property type
 * @returns {Object} Validation result
 */
export function validatePropertyType(type) {
  const validTypes = [
    'multifamily',
    'single-family',
    'industrial',
    'retail',
    'office',
    'medical',
    'self-storage',
    'mobile-home-park',
    'hospitality',
    'land',
    'nnn',
    'agricultural',
    'mixed-use',
    'other',
  ];

  if (!type) {
    return { valid: true, type: 'other' }; // Default
  }

  const normalized = String(type).toLowerCase().trim().replace(/\s+/g, '-');

  if (validTypes.includes(normalized)) {
    return { valid: true, type: normalized };
  }

  return { valid: false, error: `Invalid property type. Valid types: ${validTypes.join(', ')}` };
}

/**
 * Validate price/value
 * @param {number|string} value - Price value
 * @returns {Object} Validation result
 */
export function validatePrice(value) {
  const num = Number(value);

  if (isNaN(num)) {
    return { valid: false, error: 'Price must be a number' };
  }

  if (num < 0) {
    return { valid: false, error: 'Price cannot be negative' };
  }

  if (num > 1000000000) {
    return { valid: false, error: 'Price exceeds maximum ($1B)' };
  }

  return { valid: true, price: num };
}

/**
 * Validate date
 * @param {string|Date} date - Date value
 * @returns {Object} Validation result
 */
export function validateDate(date) {
  if (!date) {
    return { valid: false, error: 'Date required' };
  }

  const parsed = new Date(date);

  if (isNaN(parsed.getTime())) {
    return { valid: false, error: 'Invalid date format' };
  }

  // Check reasonable range (1900 - 2100)
  if (parsed.getFullYear() < 1900 || parsed.getFullYear() > 2100) {
    return { valid: false, error: 'Date out of reasonable range' };
  }

  return { valid: true, date: parsed };
}

/**
 * Validate score (0-100)
 * @param {number} score - Score value
 * @returns {Object} Validation result
 */
export function validateScore(score) {
  const num = Number(score);

  if (isNaN(num)) {
    return { valid: false, error: 'Score must be a number' };
  }

  if (num < 0 || num > 100) {
    return { valid: false, error: 'Score must be between 0 and 100' };
  }

  return { valid: true, score: num };
}

/**
 * Sanitize string input
 * @param {string} input - Input string
 * @returns {string} Sanitized string
 */
export function sanitizeString(input) {
  if (!input || typeof input !== 'string') {
    return '';
  }

  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/[\x00-\x1F\x7F]/g, ''); // Remove control characters
}

/**
 * Validate filter options
 * @param {Object} filters - Filter object
 * @returns {Object} Validation result
 */
export function validateFilters(filters) {
  const errors = [];
  const validated = {};

  // Min score
  if (filters.minScore !== undefined) {
    const scoreCheck = validateScore(filters.minScore);
    if (!scoreCheck.valid) {
      errors.push(`minScore: ${scoreCheck.error}`);
    } else {
      validated.minScore = scoreCheck.score;
    }
  }

  // Property type
  if (filters.propertyType) {
    const typeCheck = validatePropertyType(filters.propertyType);
    if (!typeCheck.valid) {
      errors.push(`propertyType: ${typeCheck.error}`);
    } else {
      validated.propertyType = typeCheck.type;
    }
  }

  // Price range
  if (filters.minPrice !== undefined) {
    const priceCheck = validatePrice(filters.minPrice);
    if (!priceCheck.valid) {
      errors.push(`minPrice: ${priceCheck.error}`);
    } else {
      validated.minPrice = priceCheck.price;
    }
  }

  if (filters.maxPrice !== undefined) {
    const priceCheck = validatePrice(filters.maxPrice);
    if (!priceCheck.valid) {
      errors.push(`maxPrice: ${priceCheck.error}`);
    } else {
      validated.maxPrice = priceCheck.price;
    }
  }

  if (validated.minPrice && validated.maxPrice && validated.minPrice > validated.maxPrice) {
    errors.push('minPrice cannot be greater than maxPrice');
  }

  // State
  if (filters.state) {
    const stateCheck = validateState(filters.state);
    if (!stateCheck.valid) {
      errors.push(`state: ${stateCheck.error}`);
    } else {
      validated.state = stateCheck.state;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    filters: validated,
  };
}

export default {
  validateAddress,
  validateAPN,
  validateCounty,
  validateState,
  validateZIP,
  validateEntityName,
  validatePropertyType,
  validatePrice,
  validateDate,
  validateScore,
  sanitizeString,
  validateFilters,
};
