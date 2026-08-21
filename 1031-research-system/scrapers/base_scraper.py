#!/usr/bin/env python3
"""
Base Web Scraper for County Property Data
Foundation for scraping real verified property data from county websites
"""

import requests
from bs4 import BeautifulSoup
import time
import random
import sqlite3
from datetime import datetime
import logging
from urllib.parse import urljoin, urlparse
import json

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

class BaseCountyScraper:
    """Base class for county property scrapers"""

    def __init__(self, county_name, state, base_url, db_path='../data/properties.db'):
        self.county_name = county_name
        self.state = state
        self.base_url = base_url
        self.db_path = db_path
        self.logger = logging.getLogger(f'{county_name}_{state}')

        # Polite scraping settings
        self.delay_min = 2  # Minimum seconds between requests
        self.delay_max = 5  # Maximum seconds between requests
        self.timeout = 30   # Request timeout

        # User agent rotation (look like real browsers)
        self.user_agents = [
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
        ]

        # Initialize database
        self._init_database()

        # Session for persistent connections
        self.session = requests.Session()

    def _init_database(self):
        """Initialize SQLite database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        # Create properties table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS properties (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                parcel_id TEXT NOT NULL,
                county TEXT NOT NULL,
                state TEXT NOT NULL,

                -- Property Info
                property_address TEXT,
                property_city TEXT,
                property_zip TEXT,
                property_type TEXT,
                land_use TEXT,
                year_built INTEGER,
                square_feet INTEGER,
                bedrooms INTEGER,
                bathrooms REAL,
                lot_size TEXT,

                -- Owner Info
                owner_name TEXT,
                owner_type TEXT,
                owner_address TEXT,
                owner_city TEXT,
                owner_state TEXT,
                owner_zip TEXT,

                -- Valuation
                assessed_value INTEGER,
                market_value INTEGER,
                land_value INTEGER,
                improvement_value INTEGER,

                -- Sales History
                last_sale_date TEXT,
                last_sale_price INTEGER,
                last_sale_type TEXT,

                -- Tax Info
                annual_tax INTEGER,
                tax_year INTEGER,
                delinquent BOOLEAN,

                -- Metadata
                source_url TEXT,
                scraped_at TEXT,
                verified BOOLEAN DEFAULT 0,
                data_quality TEXT,

                UNIQUE(parcel_id, county, state)
            )
        ''')

        # Create index for faster lookups
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_county_state ON properties(county, state)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_owner_type ON properties(owner_type)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_assessed_value ON properties(assessed_value)')

        conn.commit()
        conn.close()

    def make_request(self, url, method='GET', **kwargs):
        """Make HTTP request with rate limiting and error handling"""

        # Rate limiting - be polite!
        delay = random.uniform(self.delay_min, self.delay_max)
        time.sleep(delay)

        # Random user agent
        headers = kwargs.get('headers', {})
        headers['User-Agent'] = random.choice(self.user_agents)
        kwargs['headers'] = headers

        # Set timeout
        kwargs.setdefault('timeout', self.timeout)

        try:
            if method == 'GET':
                response = self.session.get(url, **kwargs)
            elif method == 'POST':
                response = self.session.post(url, **kwargs)

            response.raise_for_status()
            return response

        except requests.exceptions.RequestException as e:
            self.logger.error(f"Request failed for {url}: {e}")
            return None

    def parse_html(self, html_content):
        """Parse HTML with BeautifulSoup"""
        return BeautifulSoup(html_content, 'html.parser')

    def save_property(self, property_data):
        """Save property to database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        # Add metadata
        property_data['scraped_at'] = datetime.now().isoformat()
        property_data['county'] = self.county_name
        property_data['state'] = self.state

        # Insert or update
        columns = ', '.join(property_data.keys())
        placeholders = ', '.join(['?' for _ in property_data])

        query = f'''
            INSERT OR REPLACE INTO properties ({columns})
            VALUES ({placeholders})
        '''

        try:
            cursor.execute(query, list(property_data.values()))
            conn.commit()
            self.logger.info(f"Saved property: {property_data.get('parcel_id')}")
            return True
        except sqlite3.Error as e:
            self.logger.error(f"Database error: {e}")
            return False
        finally:
            conn.close()

    def verify_data_quality(self, property_data):
        """Verify data completeness and quality"""
        required_fields = ['parcel_id', 'property_address', 'owner_name']
        important_fields = ['assessed_value', 'property_type', 'last_sale_price']

        # Check required fields
        missing_required = [f for f in required_fields if not property_data.get(f)]
        if missing_required:
            return 'incomplete', f"Missing required: {', '.join(missing_required)}"

        # Check important fields
        missing_important = [f for f in important_fields if not property_data.get(f)]

        if not missing_important:
            return 'excellent', 'All key fields present'
        elif len(missing_important) <= 1:
            return 'good', f"Missing: {', '.join(missing_important)}"
        else:
            return 'fair', f"Missing: {', '.join(missing_important)}"

    def infer_owner_type(self, owner_name):
        """Infer owner type from name"""
        if not owner_name:
            return 'unknown'

        name = owner_name.upper()

        if ' LLC' in name or ' L.L.C' in name:
            return 'llc'
        elif ' TRUST' in name or ' TR ' in name or name.endswith(' TR'):
            return 'trust'
        elif ' CORP' in name or ' INC' in name or ' CORPORATION' in name:
            return 'corporation'
        elif ' LP' in name or ' LTD' in name or ' PARTNERSHIP' in name:
            return 'partnership'
        else:
            return 'individual'

    def scrape(self):
        """Main scraping method - override in subclasses"""
        raise NotImplementedError("Subclasses must implement scrape() method")

    def get_property_count(self):
        """Get count of properties in database for this county"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        cursor.execute('''
            SELECT COUNT(*) FROM properties
            WHERE county = ? AND state = ?
        ''', (self.county_name, self.state))

        count = cursor.fetchone()[0]
        conn.close()

        return count

    def get_recent_properties(self, limit=10):
        """Get recently scraped properties"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        cursor.execute('''
            SELECT parcel_id, property_address, owner_name, assessed_value, scraped_at
            FROM properties
            WHERE county = ? AND state = ?
            ORDER BY scraped_at DESC
            LIMIT ?
        ''', (self.county_name, self.state, limit))

        properties = cursor.fetchall()
        conn.close()

        return properties
