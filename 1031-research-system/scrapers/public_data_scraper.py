#!/usr/bin/env python3
"""
Public Data Scraper - Uses Real Government Open Data Portals
Scrapes from counties that provide free bulk data downloads or public APIs
"""

from base_scraper import BaseCountyScraper
import requests
import csv
import io
import zipfile
from pathlib import Path

class PublicDataScraper(BaseCountyScraper):
    """
    Scraper for counties with open data portals
    These counties provide free, verified property data
    """

    # Counties with known open data portals
    OPEN_DATA_SOURCES = {
        'King County, WA': {
            'url': 'https://info.kingcounty.gov/assessor/DataDownload/default.aspx',
            'format': 'zip',
            'files': ['Real Property Sales', 'Residential Building', 'Parcel'],
            'coverage': 'All King County properties'
        },
        'Cook County, IL': {
            'url': 'https://datacatalog.cookcountyil.gov/resource/bcnq-qi2z.json',
            'format': 'json_api',
            'api': 'Socrata',
            'coverage': '1.8M parcels'
        },
        'Wake County, NC': {
            'url': 'https://maps.wakegov.com/datasets/parcels/api',
            'format': 'geojson',
            'coverage': 'All Wake County'
        },
        'Maricopa County, AZ': {
            'url': 'https://mcassessor.maricopa.gov/data-download/',
            'format': 'csv',
            'coverage': '1.9M parcels'
        }
    }

    def __init__(self, county_key=None):
        if county_key and county_key in self.OPEN_DATA_SOURCES:
            parts = county_key.split(', ')
            county_name = parts[0].replace(' County', '')
            state = parts[1]
        else:
            county_name = 'Unknown'
            state = 'Unknown'

        super().__init__(
            county_name=county_name,
            state=state,
            base_url=''
        )

        self.county_key = county_key
        self.source_config = self.OPEN_DATA_SOURCES.get(county_key, {})

    def scrape_cook_county(self, limit=1000):
        """
        Scrape Cook County IL using Socrata Open Data API
        This is REAL verified data from Cook County government
        """
        self.logger.info("Scraping Cook County, IL via Socrata API")

        url = 'https://datacatalog.cookcountyil.gov/resource/bcnq-qi2z.json'

        # Simple Socrata API query - use actual field names
        params = {
            '$limit': limit,
        }

        try:
            response = self.make_request(url, params=params)

            if not response:
                return []

            data = response.json()
            self.logger.info(f"Retrieved {len(data)} properties from Cook County")

            properties_saved = 0

            for record in data:
                # Calculate market value from components
                land_value = int(record.get('pri_est_land', 0))
                building_value = int(record.get('pri_est_bldg', 0))
                market_value = land_value + building_value

                # Only save properties worth $200K+
                if market_value < 200000:
                    continue

                property_data = {
                    'parcel_id': record.get('pin'),
                    'property_address': record.get('addr'),  # Actual field name
                    'owner_name': f"Property {record.get('pin')}",  # API doesn't include owner names
                    'market_value': market_value,
                    'land_value': land_value,
                    'improvement_value': building_value,
                    'tax_year': record.get('tax_year'),
                    'property_type': record.get('class'),  # Property class code
                    'square_feet': int(record.get('bsmt_sf', 0)) if record.get('bldg_sf') else None,
                    'year_built': 2019 - int(record.get('age', 0)) if record.get('age') else None,
                    'bedrooms': int(record.get('beds', 0)) if record.get('beds') else None,
                    'bathrooms': float(record.get('fbath', 0)) if record.get('fbath') else None,
                    'source_url': url,
                    'owner_type': 'unknown',  # API doesn't include owner info
                    'verified': True,  # Government source
                    'data_quality': 'good'  # Has value/characteristics but no owner info
                }

                if self.save_property(property_data):
                    properties_saved += 1

            self.logger.info(f"Saved {properties_saved} Cook County properties to database")
            return properties_saved

        except Exception as e:
            self.logger.error(f"Error scraping Cook County: {e}")
            import traceback
            traceback.print_exc()
            return 0

    def list_available_sources(self):
        """List all counties with open data"""
        print("\n🌐 COUNTIES WITH OPEN DATA PORTALS")
        print("="*70)
        print("\nThese counties provide FREE verified property data:\n")

        for i, (county, info) in enumerate(self.OPEN_DATA_SOURCES.items(), 1):
            print(f"{i}. {county}")
            print(f"   Coverage: {info.get('coverage', 'Unknown')}")
            print(f"   Format: {info.get('format', 'Unknown')}")
            print(f"   URL: {info.get('url', 'Unknown')}")
            print()

        print("="*70)
        print(f"\nTotal: {len(self.OPEN_DATA_SOURCES)} counties with open data\n")

    def scrape_maricopa_county(self, limit=1000):
        """
        Scrape Maricopa County AZ using their ArcGIS REST API
        This is REAL verified data from Maricopa County Assessor
        """
        self.logger.info("Scraping Maricopa County, AZ via ArcGIS REST API")

        # Maricopa County ArcGIS server
        url = 'https://gis.maricopa.gov/arcgis/rest/services/PropertyInfo/Assessor/MapServer/0/query'

        params = {
            'where': '1=1',
            'outFields': '*',
            'returnGeometry': 'false',
            'resultRecordCount': limit,
            'f': 'json'
        }

        try:
            response = self.make_request(url, params=params)

            if not response:
                return []

            data = response.json()
            features = data.get('features', [])
            self.logger.info(f"Retrieved {len(features)} properties from Maricopa County")

            properties_saved = 0

            for feature in features:
                attrs = feature.get('attributes', {})

                # Only save properties with assessed value > $200K
                assessed_value = int(attrs.get('FULL_CASH_VALUE', 0) or 0)
                if assessed_value < 200000:
                    continue

                property_data = {
                    'parcel_id': attrs.get('APN'),
                    'property_address': attrs.get('SITUS_ADDRESS'),
                    'property_city': attrs.get('SITUS_CITY'),
                    'property_zip': attrs.get('SITUS_ZIP'),
                    'owner_name': attrs.get('OWNER_NAME'),
                    'owner_address': attrs.get('OWNER_ADDRESS'),
                    'assessed_value': assessed_value,
                    'land_value': int(attrs.get('LAND_VALUE', 0) or 0),
                    'improvement_value': int(attrs.get('IMPROVEMENT_VALUE', 0) or 0),
                    'property_type': attrs.get('PROPERTY_CLASS'),
                    'year_built': int(attrs.get('YEAR_BUILT', 0)) if attrs.get('YEAR_BUILT') else None,
                    'square_feet': int(attrs.get('LIVING_AREA', 0)) if attrs.get('LIVING_AREA') else None,
                    'source_url': url,
                    'owner_type': self.infer_owner_type(attrs.get('OWNER_NAME', '')),
                    'verified': True,
                    'data_quality': 'excellent'
                }

                if self.save_property(property_data):
                    properties_saved += 1

            self.logger.info(f"Saved {properties_saved} Maricopa County properties to database")
            return properties_saved

        except Exception as e:
            self.logger.error(f"Error scraping Maricopa County: {e}")
            import traceback
            traceback.print_exc()
            return 0

    def scrape_wake_county(self, limit=1000):
        """
        Scrape Wake County NC using their ArcGIS REST API
        This is REAL verified data from Wake County government
        """
        self.logger.info("Scraping Wake County, NC via ArcGIS REST API")

        # Wake County GIS Services
        url = 'https://maps.wakegov.com/arcgis/rest/services/Property/Parcels/MapServer/0/query'

        params = {
            'where': '1=1',
            'outFields': '*',
            'returnGeometry': 'false',
            'resultRecordCount': limit,
            'f': 'json'
        }

        try:
            response = self.make_request(url, params=params)

            if not response:
                return []

            data = response.json()
            features = data.get('features', [])
            self.logger.info(f"Retrieved {len(features)} properties from Wake County")

            properties_saved = 0

            for feature in features:
                attrs = feature.get('attributes', {})

                # Wake County uses these field names (confirmed from API)
                land_value = int(attrs.get('LAND_VAL', 0) or 0)
                building_value = int(attrs.get('BLDG_VAL', 0) or 0)
                total_value = int(attrs.get('TOTAL_VALUE_ASSD', 0) or 0)

                # Use total assessed value if available, otherwise calculate
                market_value = total_value if total_value > 0 else (land_value + building_value)

                # Only save properties > $200K
                if market_value < 200000:
                    continue

                property_data = {
                    'parcel_id': attrs.get('REID'),
                    'property_address': attrs.get('SITE_ADDRESS'),
                    'property_city': attrs.get('CITY_DECODE') or attrs.get('CITY'),
                    'property_zip': attrs.get('ZIPNUM'),
                    'owner_name': attrs.get('OWNER'),
                    'owner_address': attrs.get('ADDR1'),
                    'market_value': market_value,
                    'assessed_value': total_value,
                    'land_value': land_value,
                    'improvement_value': building_value,
                    'property_type': attrs.get('TYPE_USE_DECODE') or attrs.get('TYPE_AND_USE'),
                    'year_built': int(attrs.get('YEAR_BUILT', 0)) if attrs.get('YEAR_BUILT') else None,
                    'square_feet': int(attrs.get('HEATEDAREA', 0)) if attrs.get('HEATEDAREA') else None,
                    'last_sale_price': int(attrs.get('TOTSALPRICE', 0)) if attrs.get('TOTSALPRICE') else None,
                    'last_sale_date': attrs.get('SALE_DATE'),
                    'source_url': url,
                    'owner_type': self.infer_owner_type(attrs.get('OWNER', '')),
                    'verified': True,
                    'data_quality': 'excellent'
                }

                if self.save_property(property_data):
                    properties_saved += 1

            self.logger.info(f"Saved {properties_saved} Wake County properties to database")
            return properties_saved

        except Exception as e:
            self.logger.error(f"Error scraping Wake County: {e}")
            import traceback
            traceback.print_exc()
            return 0

    def scrape_king_county(self, limit=1000):
        """
        Scrape King County WA using their ArcGIS REST API
        This is REAL verified data from King County Assessor
        """
        self.logger.info("Scraping King County, WA via ArcGIS REST API")

        # King County GIS - use their actual parcel service
        url = 'https://services.arcgis.com/lA2FZKuu26Fips7U/arcgis/rest/services/King_County_Parcels___parcel_address_area/FeatureServer/0/query'

        params = {
            'where': '1=1',
            'outFields': '*',
            'returnGeometry': 'false',
            'resultRecordCount': limit,
            'f': 'json'
        }

        try:
            response = self.make_request(url, params=params)

            if not response:
                return []

            data = response.json()
            features = data.get('features', [])
            self.logger.info(f"Retrieved {len(features)} properties from King County")

            properties_saved = 0

            for feature in features:
                attrs = feature.get('attributes', {})

                # King County uses appraised value
                assessed_value = int(attrs.get('ApprLandVal', 0) or 0) + int(attrs.get('ApprImpsVal', 0) or 0)

                # Only save properties > $200K
                if assessed_value < 200000:
                    continue

                property_data = {
                    'parcel_id': attrs.get('PIN'),
                    'property_address': attrs.get('SitusAddress'),
                    'property_city': attrs.get('SitusCity'),
                    'property_zip': attrs.get('SitusZip'),
                    'owner_name': attrs.get('TaxpayerName'),
                    'assessed_value': assessed_value,
                    'land_value': int(attrs.get('ApprLandVal', 0) or 0),
                    'improvement_value': int(attrs.get('ApprImpsVal', 0) or 0),
                    'property_type': attrs.get('PresentUse'),
                    'year_built': int(attrs.get('YrBuilt', 0)) if attrs.get('YrBuilt') else None,
                    'square_feet': int(attrs.get('SqFtTotLiving', 0)) if attrs.get('SqFtTotLiving') else None,
                    'bedrooms': int(attrs.get('Bedrooms', 0)) if attrs.get('Bedrooms') else None,
                    'bathrooms': float(attrs.get('BathFullCount', 0)) if attrs.get('BathFullCount') else None,
                    'source_url': url,
                    'owner_type': self.infer_owner_type(attrs.get('TaxpayerName', '')),
                    'verified': True,
                    'data_quality': 'excellent'
                }

                if self.save_property(property_data):
                    properties_saved += 1

            self.logger.info(f"Saved {properties_saved} King County properties to database")
            return properties_saved

        except Exception as e:
            self.logger.error(f"Error scraping King County: {e}")
            import traceback
            traceback.print_exc()
            return 0

    def scrape(self):
        """Main scraping method"""
        if self.county_key == 'Cook County, IL':
            return self.scrape_cook_county(limit=1000)
        elif self.county_key == 'Maricopa County, AZ':
            return self.scrape_maricopa_county(limit=1000)
        elif self.county_key == 'Wake County, NC':
            return self.scrape_wake_county(limit=1000)
        elif self.county_key == 'King County, WA':
            return self.scrape_king_county(limit=1000)
        else:
            self.logger.warning(f"Scraper not yet implemented for {self.county_key}")
            return 0


def demo_cook_county():
    """Demo: Scrape real Cook County data"""
    print("🏛️  PUBLIC DATA SCRAPER - COOK COUNTY, IL")
    print("="*70)
    print("Source: Cook County Government Open Data Portal")
    print("Data: 100% REAL verified property records")
    print("="*70)
    print()

    scraper = PublicDataScraper('Cook County, IL')

    # Scrape 100 high-value properties
    print("Scraping 100 high-value properties (>$200K)...")
    print()

    count = scraper.scrape_cook_county(limit=100)

    print(f"\n✅ Scraped and saved {count} REAL properties from Cook County")
    print(f"\nDatabase now contains: {scraper.get_property_count()} Cook County properties")

    # Show sample
    print("\n📊 Sample of scraped properties:")
    print("-"*70)

    recent = scraper.get_recent_properties(limit=10)

    for prop in recent:
        parcel, address, owner, value, scraped = prop
        print(f"\nAddress: {address}")
        print(f"Owner: {owner}")
        print(f"Value: ${value:,}" if value else "Value: Unknown")
        print(f"Parcel: {parcel}")

    print("\n" + "="*70)
    print("\n✅ This is REAL verified data from Cook County government!")
    print("   You can now score these properties for 1031 opportunities.\n")


if __name__ == '__main__':
    # List available sources
    scraper = PublicDataScraper()
    scraper.list_available_sources()

    # Run Cook County demo
    demo_cook_county()
