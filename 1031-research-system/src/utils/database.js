/**
 * Database Utility
 * SQLite database setup and management
 */

import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import logger from './logger.js';

const DB_PATH = process.env.DATABASE_PATH || './data/research.db';

// Ensure database directory exists
const dbDir = dirname(DB_PATH);
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

// Initialize database
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL'); // Better concurrency

/**
 * Initialize database schema
 */
export function initializeDatabase() {
  logger.info({ path: DB_PATH }, 'Initializing database');

  // Sellers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sellers (
      seller_id TEXT PRIMARY KEY,
      property_address TEXT NOT NULL,
      city TEXT,
      state TEXT,
      zip TEXT,
      county TEXT,
      apn TEXT,
      owner_name TEXT,
      entity_name TEXT,
      ownership_type TEXT,
      mailing_address TEXT,
      purchase_date TEXT,
      years_owned REAL,
      purchase_price REAL,
      estimated_value REAL,
      estimated_equity REAL,
      property_type TEXT,
      units INTEGER,
      portfolio_size_estimate INTEGER,
      seller_score REAL,
      probability_1031 TEXT,
      confidence_score REAL,
      signal_1 TEXT,
      signal_2 TEXT,
      signal_3 TEXT,
      sources TEXT,
      last_verified TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Buyers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS buyers (
      buyer_id TEXT PRIMARY KEY,
      buyer_name TEXT NOT NULL,
      entity_name TEXT,
      related_entities TEXT,
      primary_market TEXT,
      target_markets TEXT,
      property_types TEXT,
      min_price REAL,
      max_price REAL,
      typical_deal_size REAL,
      recent_acquisition_date TEXT,
      recent_disposition_date TEXT,
      possible_1031_trigger TEXT,
      deadline_45_day TEXT,
      deadline_180_day TEXT,
      buyer_score REAL,
      confidence REAL,
      sources TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Properties table
  db.exec(`
    CREATE TABLE IF NOT EXISTS properties (
      property_id TEXT PRIMARY KEY,
      address TEXT NOT NULL,
      apn TEXT,
      owner TEXT,
      property_type TEXT,
      units INTEGER,
      sqft REAL,
      estimated_value REAL,
      last_sale_date TEXT,
      last_sale_price REAL,
      estimated_equity REAL,
      seller_score REAL,
      best_buyer_match TEXT,
      buyer_match_score REAL,
      area_score REAL,
      research_status TEXT,
      sources TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Title research table
  db.exec(`
    CREATE TABLE IF NOT EXISTS title_research (
      research_id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id TEXT NOT NULL,
      address TEXT,
      apn TEXT,
      vesting_owner TEXT,
      legal_description TEXT,
      last_deed_date TEXT,
      deed_type TEXT,
      instrument_number TEXT,
      grantor TEXT,
      grantee TEXT,
      mortgage_lender TEXT,
      original_mortgage_amount REAL,
      mortgage_date TEXT,
      recorded_liens TEXT,
      easements TEXT,
      other_recorded_documents TEXT,
      entity_details TEXT,
      title_confidence REAL,
      requires_professional_verification INTEGER DEFAULT 1,
      source TEXT,
      last_checked TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (property_id) REFERENCES properties(property_id)
    )
  `);

  // Areas table
  db.exec(`
    CREATE TABLE IF NOT EXISTS areas (
      area_id TEXT PRIMARY KEY,
      state TEXT,
      county TEXT,
      city TEXT,
      zip TEXT,
      investor_owned_properties INTEGER,
      absentee_owner_rate REAL,
      median_hold_period REAL,
      estimated_equity_metric REAL,
      recent_sales INTEGER,
      active_buyers INTEGER,
      seller_opportunities INTEGER,
      buyer_opportunities INTEGER,
      area_score REAL,
      priority TEXT,
      reason_for_priority TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Entities table (for entity resolution)
  db.exec(`
    CREATE TABLE IF NOT EXISTS entities (
      entity_id TEXT PRIMARY KEY,
      entity_name TEXT NOT NULL,
      entity_type TEXT,
      state_of_formation TEXT,
      formation_date TEXT,
      registered_agent TEXT,
      registered_address TEXT,
      members_managers TEXT,
      related_entities TEXT,
      properties_owned TEXT,
      confidence TEXT,
      sources TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sellers_score ON sellers(seller_score DESC);
    CREATE INDEX IF NOT EXISTS idx_sellers_state ON sellers(state);
    CREATE INDEX IF NOT EXISTS idx_sellers_county ON sellers(county);
    CREATE INDEX IF NOT EXISTS idx_buyers_score ON buyers(buyer_score DESC);
    CREATE INDEX IF NOT EXISTS idx_properties_score ON properties(seller_score DESC);
    CREATE INDEX IF NOT EXISTS idx_areas_score ON areas(area_score DESC);
    CREATE INDEX IF NOT EXISTS idx_areas_state ON areas(state);
  `);

  logger.info('Database schema initialized');
}

/**
 * Get database instance
 * @returns {Database} SQLite database instance
 */
export function getDatabase() {
  return db;
}

/**
 * Close database connection
 */
export function closeDatabase() {
  db.close();
  logger.info('Database closed');
}

export default {
  initialize: initializeDatabase,
  getDatabase,
  close: closeDatabase,
};
