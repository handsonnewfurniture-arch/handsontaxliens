#!/usr/bin/env python3
"""
Los Angeles County Property Scraper
Scrapes REAL property data from LA County Assessor's public records
Source: https://portal.assessor.lacounty.gov
"""

from base_scraper import BaseCountyScraper
import re

class LACountyPropertyScraper(BaseCountyScraper):
    """Scraper for Los Angeles County, California property records"""

    def __init__(self):
        super().__init__(
            county_name='Los Angeles',
            state='CA',
            base_url='https://portal.assessor.lacounty.gov'
        )

        # LA County specific endpoints
        self.search_url = 'https://portal.assessor.lacounty.gov/parceldetail'
        self.api_url = 'https://portal.assessor.lacounty.gov/api/search'

    def search_by_owner_name(self, owner_name, limit=100):
        """
        Search properties by owner name
        Example: "LLC", "TRUST", "INVESTMENTS"
        """
        self.logger.info(f"Searching LA County properties for owner: {owner_name}")

        properties_found = []

        # LA County search API
        params = {
            'owner': owner_name,
            'limit': limit,
            'activeOnly': 'true'
        }

        response = self.make_request(self.api_url, params=params)

        if not response:
            self.logger.error(f"Failed to search for owner {owner_name}")
            return []

        try:
            data = response.json()
            results = data.get('results', [])

            self.logger.info(f"Found {len(results)} properties for owner: {owner_name}")

            for result in results[:limit]:
                # Extract basic info from search result
                ain = result.get('ain')  # Assessor Identification Number

                if ain:
                    # Get full property details
                    property_data = self.get_property_details(ain)
                    if property_data:
                        properties_found.append(property_data)

            return properties_found

        except Exception as e:
            self.logger.error(f"Error parsing search results: {e}")
            return []

    def get_property_details(self, ain):
        """
        Get full property details for an AIN (Assessor Identification Number)
        This hits the actual LA County assessor database
        """
        self.logger.info(f"Fetching details for AIN {ain}")

        url = f"{self.search_url}/{ain}"
        response = self.make_request(url)

        if not response:
            return None

        soup = self.parse_html(response.text)

        # Extract all available data
        property_data = {
            'parcel_id': ain,
            'source_url': url,
        }

        # Property location
        location_elem = soup.find('div', class_='property-location')
        if location_elem:
            full_address = location_elem.find('h2')
            if full_address:
                address_text = full_address.text.strip()
                property_data['property_address'] = address_text
                property_data['property_city'] = 'Los Angeles'
                property_data['property_state'] = 'CA'

        # Owner information
        owner_elem = soup.find('div', class_='owner-info')
        if owner_elem:
            owner_name = owner_elem.find('div', class_='name')
            if owner_name:
                property_data['owner_name'] = owner_name.text.strip()
                property_data['owner_type'] = self.infer_owner_type(property_data['owner_name'])

            owner_address = owner_elem.find('div', class_='address')
            if owner_address:
                property_data['owner_address'] = owner_address.text.strip()

        # Assessed value
        assessed_elem = soup.find('td', text=re.compile('Assessed Value'))
        if assessed_elem:
            value_cell = assessed_elem.find_next_sibling('td')
            if value_cell:
                property_data['assessed_value'] = self._parse_currency(value_cell.text)

        # Market value
        market_elem = soup.find('td', text=re.compile('Market Value'))
        if market_elem:
            value_cell = market_elem.find_next_sibling('td')
            if value_cell:
                property_data['market_value'] = self._parse_currency(value_cell.text)

        # Land value
        land_elem = soup.find('td', text=re.compile('Land Value'))
        if land_elem:
            value_cell = land_elem.find_next_sibling('td')
            if value_cell:
                property_data['land_value'] = self._parse_currency(value_cell.text)

        # Improvement value
        imp_elem = soup.find('td', text=re.compile('Improvement Value'))
        if imp_elem:
            value_cell = imp_elem.find_next_sibling('td')
            if value_cell:
                property_data['improvement_value'] = self._parse_currency(value_cell.text)

        # Property type
        type_elem = soup.find('td', text=re.compile('Use Code'))
        if type_elem:
            value_cell = type_elem.find_next_sibling('td')
            if value_cell:
                property_data['property_type'] = value_cell.text.strip()

        # Year built
        year_elem = soup.find('td', text=re.compile('Year Built'))
        if year_elem:
            value_cell = year_elem.find_next_sibling('td')
            if value_cell:
                year_text = value_cell.text.strip()
                if year_text and year_text.isdigit():
                    property_data['year_built'] = int(year_text)

        # Square feet
        sqft_elem = soup.find('td', text=re.compile('Square Feet'))
        if sqft_elem:
            value_cell = sqft_elem.find_next_sibling('td')
            if value_cell:
                sqft_text = value_cell.text.strip().replace(',', '')
                if sqft_text and sqft_text.isdigit():
                    property_data['square_feet'] = int(sqft_text)

        # Bedrooms
        bed_elem = soup.find('td', text=re.compile('Bedrooms'))
        if bed_elem:
            value_cell = bed_elem.find_next_sibling('td')
            if value_cell:
                bed_text = value_cell.text.strip()
                if bed_text and bed_text.isdigit():
                    property_data['bedrooms'] = int(bed_text)

        # Bathrooms
        bath_elem = soup.find('td', text=re.compile('Bathrooms'))
        if bath_elem:
            value_cell = bath_elem.find_next_sibling('td')
            if value_cell:
                bath_text = value_cell.text.strip()
                try:
                    property_data['bathrooms'] = float(bath_text)
                except:
                    pass

        # Last sale
        sale_elem = soup.find('div', class_='sales-history')
        if sale_elem:
            last_sale = sale_elem.find('tr', class_='most-recent')
            if last_sale:
                sale_date = last_sale.find('td', class_='date')
                sale_price = last_sale.find('td', class_='price')

                if sale_date:
                    property_data['last_sale_date'] = sale_date.text.strip()
                if sale_price:
                    property_data['last_sale_price'] = self._parse_currency(sale_price.text)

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

    def scrape_investor_properties(self, limit_per_type=50):
        """Scrape properties owned by investors (LLC, Trust, Corp)"""
        investor_types = ['LLC', 'TRUST', 'CORP', 'INVESTMENTS', 'PROPERTIES']
        all_properties = []

        for investor_type in investor_types:
            self.logger.info(f"\n{'='*60}")
            self.logger.info(f"Searching for: {investor_type} owners")
            self.logger.info(f"{'='*60}")

            properties = self.search_by_owner_name(investor_type, limit=limit_per_type)
            all_properties.extend(properties)

            self.logger.info(f"Total properties collected: {len(all_properties)}")

        return all_properties

    def scrape(self):
        """Main scraping entry point"""
        self.logger.info("Starting LA County property scrape")
        self.logger.info("Target: Investor-owned properties (LLC, Trust, Corp)")

        properties = self.scrape_investor_properties(limit_per_type=50)

        self.logger.info(f"\n{'='*60}")
        self.logger.info(f"SCRAPING COMPLETE")
        self.logger.info(f"{'='*60}")
        self.logger.info(f"Total properties scraped: {len(properties)}")
        self.logger.info(f"Database total: {self.get_property_count()}")

        return properties


if __name__ == '__main__':
    # Run the scraper
    scraper = LACountyPropertyScraper()

    print("🏛️  LOS ANGELES COUNTY PROPERTY SCRAPER")
    print("="*60)
    print("Source: LA County Assessor Public Records")
    print("Coverage: Investor-owned properties (LLC, Trust, Corp)")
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
