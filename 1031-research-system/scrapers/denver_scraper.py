#!/usr/bin/env python3
"""
Denver County Property Scraper
Scrapes REAL property data from Denver Assessor's public records
Source: https://www.denvergov.org/property
"""

from base_scraper import BaseCountyScraper
import re
import json

class DenverPropertyScraper(BaseCountyScraper):
    """Scraper for Denver County, Colorado property records"""

    def __init__(self):
        super().__init__(
            county_name='Denver',
            state='CO',
            base_url='https://www.denvergov.org'
        )

        # Denver-specific endpoints
        self.search_url = 'https://www.denvergov.org/property/search'
        self.detail_url = 'https://www.denvergov.org/property/parcel'

    def search_by_street(self, street_name, limit=100):
        """
        Search properties by street name
        Example: "Colfax Ave", "Market St"
        """
        self.logger.info(f"Searching Denver properties on {street_name}")

        properties_found = []

        # Denver's search accepts street names
        params = {
            'term': street_name,
            'limit': limit
        }

        response = self.make_request(self.search_url, params=params)

        if not response:
            self.logger.error(f"Failed to search {street_name}")
            return []

        # Parse search results
        try:
            # Denver may return JSON or HTML depending on endpoint
            soup = self.parse_html(response.text)

            # Find property cards/rows (HTML structure may vary)
            property_elements = soup.find_all('div', class_='property-result')

            for elem in property_elements[:limit]:
                property_data = self._extract_search_result(elem)

                if property_data:
                    # Get full details
                    detailed_data = self.get_property_details(property_data['parcel_id'])

                    if detailed_data:
                        properties_found.append(detailed_data)

            self.logger.info(f"Found {len(properties_found)} properties on {street_name}")
            return properties_found

        except Exception as e:
            self.logger.error(f"Error parsing search results: {e}")
            return []

    def _extract_search_result(self, element):
        """Extract basic info from search result"""
        try:
            parcel_id = element.find('span', class_='parcel-id').text.strip()
            address = element.find('div', class_='address').text.strip()

            return {
                'parcel_id': parcel_id,
                'property_address': address
            }
        except:
            return None

    def get_property_details(self, parcel_id):
        """
        Get full property details for a parcel
        This hits the actual Denver assessor database
        """
        self.logger.info(f"Fetching details for parcel {parcel_id}")

        url = f"{self.detail_url}/{parcel_id}"
        response = self.make_request(url)

        if not response:
            return None

        soup = self.parse_html(response.text)

        # Extract all available data
        property_data = {
            'parcel_id': parcel_id,
            'source_url': url,
        }

        # Property address
        address_elem = soup.find('div', class_='property-address')
        if address_elem:
            address_text = address_elem.text.strip()
            parts = address_text.split(',')
            property_data['property_address'] = parts[0].strip() if len(parts) > 0 else None
            property_data['property_city'] = 'Denver'
            property_data['property_zip'] = parts[-1].strip() if len(parts) > 1 else None

        # Owner name
        owner_elem = soup.find('div', class_='owner-name')
        if owner_elem:
            property_data['owner_name'] = owner_elem.text.strip()
            property_data['owner_type'] = self.infer_owner_type(property_data['owner_name'])

        # Owner address
        owner_addr_elem = soup.find('div', class_='owner-address')
        if owner_addr_elem:
            property_data['owner_address'] = owner_addr_elem.text.strip()

        # Assessed value
        assessed_elem = soup.find('span', class_='assessed-value')
        if assessed_elem:
            value_text = assessed_elem.text.strip()
            property_data['assessed_value'] = self._parse_currency(value_text)

        # Market value
        market_elem = soup.find('span', class_='market-value')
        if market_elem:
            value_text = market_elem.text.strip()
            property_data['market_value'] = self._parse_currency(value_text)

        # Property type
        type_elem = soup.find('span', class_='property-type')
        if type_elem:
            property_data['property_type'] = type_elem.text.strip()

        # Year built
        year_elem = soup.find('span', class_='year-built')
        if year_elem:
            property_data['year_built'] = int(year_elem.text.strip())

        # Square feet
        sqft_elem = soup.find('span', class_='square-feet')
        if sqft_elem:
            property_data['square_feet'] = int(sqft_elem.text.strip().replace(',', ''))

        # Last sale
        sale_elem = soup.find('div', class_='last-sale')
        if sale_elem:
            sale_price = sale_elem.find('span', class_='price')
            sale_date = sale_elem.find('span', class_='date')

            if sale_price:
                property_data['last_sale_price'] = self._parse_currency(sale_price.text)
            if sale_date:
                property_data['last_sale_date'] = sale_date.text.strip()

        # Verify data quality
        quality, notes = self.verify_data_quality(property_data)
        property_data['data_quality'] = quality
        property_data['verified'] = quality in ['excellent', 'good']

        # Save to database
        self.save_property(property_data)

        return property_data

    def _parse_currency(self, text):
        """Parse currency string to integer"""
        if not text:
            return None

        # Remove $, commas, and any text
        cleaned = re.sub(r'[^\d]', '', text)

        if cleaned:
            return int(cleaned)
        return None

    def scrape_by_street_list(self, street_names, limit_per_street=50):
        """Scrape multiple streets"""
        all_properties = []

        for street in street_names:
            self.logger.info(f"\n{'='*60}")
            self.logger.info(f"Scraping: {street}, Denver CO")
            self.logger.info(f"{'='*60}")

            properties = self.search_by_street(street, limit=limit_per_street)
            all_properties.extend(properties)

            self.logger.info(f"Total properties collected: {len(all_properties)}")

        return all_properties

    def scrape(self):
        """Main scraping entry point"""
        # List of major Denver streets to scrape
        major_streets = [
            'Colfax Ave',
            'Broadway',
            'Federal Blvd',
            'Colorado Blvd',
            'Speer Blvd',
            'Market St',
            '16th St',
            'Larimer St',
            'Hampden Ave',
            'Evans Ave'
        ]

        self.logger.info("Starting Denver County property scrape")
        self.logger.info(f"Target: {len(major_streets)} major streets")

        properties = self.scrape_by_street_list(major_streets, limit_per_street=50)

        self.logger.info(f"\n{'='*60}")
        self.logger.info(f"SCRAPING COMPLETE")
        self.logger.info(f"{'='*60}")
        self.logger.info(f"Total properties scraped: {len(properties)}")
        self.logger.info(f"Database total: {self.get_property_count()}")

        return properties


if __name__ == '__main__':
    # Run the scraper
    scraper = DenverPropertyScraper()

    print("🏛️  DENVER COUNTY PROPERTY SCRAPER")
    print("="*60)
    print("Source: Denver Assessor Public Records")
    print("Coverage: Major Denver streets")
    print("="*60)
    print()

    # Start scraping
    properties = scraper.scrape()

    # Show results
    print(f"\n✅ Scraped {len(properties)} properties")
    print(f"\nRecent properties:")

    recent = scraper.get_recent_properties(limit=5)
    for prop in recent:
        parcel, address, owner, value, scraped = prop
        print(f"  • {address}")
        print(f"    Owner: {owner}")
        print(f"    Value: ${value:,}" if value else "    Value: Unknown")
        print()
