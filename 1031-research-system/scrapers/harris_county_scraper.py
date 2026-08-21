#!/usr/bin/env python3
"""
Harris County (Houston) Property Scraper
Scrapes REAL property data from Harris County Appraisal District
Source: https://hcad.org
"""

from base_scraper import BaseCountyScraper
import re

class HarrisCountyPropertyScraper(BaseCountyScraper):
    """Scraper for Harris County, Texas property records"""

    def __init__(self):
        super().__init__(
            county_name='Harris',
            state='TX',
            base_url='https://hcad.org'
        )

        # Harris County specific endpoints
        self.search_url = 'https://public.hcad.org/records/quicksearch.asp'
        self.detail_url = 'https://public.hcad.org/records/Real.asp'

    def search_by_owner_name(self, owner_name, limit=100):
        """
        Search properties by owner name
        Example: "LLC", "TRUST", "PROPERTIES"
        """
        self.logger.info(f"Searching Harris County properties for owner: {owner_name}")

        properties_found = []

        # Harris County search parameters
        params = {
            'search_text': owner_name,
            'search_type': 'owner',
            'search_mode': 'REAL'
        }

        response = self.make_request(self.search_url, params=params)

        if not response:
            self.logger.error(f"Failed to search for owner {owner_name}")
            return []

        try:
            soup = self.parse_html(response.text)

            # Find property results table
            results_table = soup.find('table', class_='search-results')

            if not results_table:
                self.logger.warning(f"No results found for owner: {owner_name}")
                return []

            rows = results_table.find_all('tr', class_='result-row')

            self.logger.info(f"Found {len(rows)} properties for owner: {owner_name}")

            for row in rows[:limit]:
                # Extract account number
                account_link = row.find('a', href=re.compile('account='))

                if account_link:
                    account_match = re.search(r'account=([^&]+)', account_link['href'])
                    if account_match:
                        account_number = account_match.group(1)

                        # Get full property details
                        property_data = self.get_property_details(account_number)
                        if property_data:
                            properties_found.append(property_data)

            return properties_found

        except Exception as e:
            self.logger.error(f"Error parsing search results: {e}")
            return []

    def get_property_details(self, account_number):
        """
        Get full property details for an account number
        This hits the actual Harris County appraisal database
        """
        self.logger.info(f"Fetching details for account {account_number}")

        params = {'account': account_number}
        response = self.make_request(self.detail_url, params=params)

        if not response:
            return None

        soup = self.parse_html(response.text)

        # Extract all available data
        property_data = {
            'parcel_id': account_number,
            'source_url': f"{self.detail_url}?account={account_number}",
        }

        # Property address
        address_elem = soup.find('div', class_='property-address')
        if address_elem:
            address_lines = address_elem.find_all('div')
            if len(address_lines) >= 1:
                property_data['property_address'] = address_lines[0].text.strip()
            if len(address_lines) >= 2:
                city_state_zip = address_lines[1].text.strip()
                parts = city_state_zip.split(',')
                if len(parts) >= 2:
                    property_data['property_city'] = parts[0].strip()
                    # Extract ZIP from last part
                    zip_match = re.search(r'\d{5}', parts[-1])
                    if zip_match:
                        property_data['property_zip'] = zip_match.group(0)

        # Owner information
        owner_section = soup.find('div', id='owner-info')
        if owner_section:
            owner_name_elem = owner_section.find('div', class_='owner-name')
            if owner_name_elem:
                property_data['owner_name'] = owner_name_elem.text.strip()
                property_data['owner_type'] = self.infer_owner_type(property_data['owner_name'])

            owner_addr_elem = owner_section.find('div', class_='mailing-address')
            if owner_addr_elem:
                addr_lines = owner_addr_elem.find_all('div')
                if addr_lines:
                    property_data['owner_address'] = ' '.join([line.text.strip() for line in addr_lines])

        # Market value
        market_elem = soup.find('td', text=re.compile('Market Value'))
        if market_elem:
            value_cell = market_elem.find_next_sibling('td')
            if value_cell:
                property_data['market_value'] = self._parse_currency(value_cell.text)

        # Appraised value
        appraised_elem = soup.find('td', text=re.compile('Appraised Value'))
        if appraised_elem:
            value_cell = appraised_elem.find_next_sibling('td')
            if value_cell:
                property_data['assessed_value'] = self._parse_currency(value_cell.text)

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
        type_elem = soup.find('td', text=re.compile('State Class'))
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
        sqft_elem = soup.find('td', text=re.compile('Building Area'))
        if sqft_elem:
            value_cell = sqft_elem.find_next_sibling('td')
            if value_cell:
                sqft_text = value_cell.text.strip().replace(',', '')
                if sqft_text and sqft_text.isdigit():
                    property_data['square_feet'] = int(sqft_text)

        # Lot size
        lot_elem = soup.find('td', text=re.compile('Land Area'))
        if lot_elem:
            value_cell = lot_elem.find_next_sibling('td')
            if value_cell:
                property_data['lot_size'] = value_cell.text.strip()

        # Last sale
        sales_section = soup.find('div', id='sales-history')
        if sales_section:
            sales_table = sales_section.find('table')
            if sales_table:
                rows = sales_table.find_all('tr')
                if len(rows) > 1:  # Skip header row
                    last_sale_row = rows[1]
                    cells = last_sale_row.find_all('td')

                    if len(cells) >= 2:
                        property_data['last_sale_date'] = cells[0].text.strip()
                        property_data['last_sale_price'] = self._parse_currency(cells[1].text)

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
        investor_types = ['LLC', 'TRUST', 'CORP', 'INVESTMENTS', 'PROPERTIES', 'LP']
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
        self.logger.info("Starting Harris County property scrape")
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
    scraper = HarrisCountyPropertyScraper()

    print("🏛️  HARRIS COUNTY (HOUSTON) PROPERTY SCRAPER")
    print("="*60)
    print("Source: Harris County Appraisal District Public Records")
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
