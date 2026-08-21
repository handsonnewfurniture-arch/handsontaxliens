#!/usr/bin/env python3
"""
Master Multi-County Property Scraper
Coordinates scraping from all county scrapers
Collects REAL verified property data for 1031 Exchange opportunities
"""

import sys
from datetime import datetime
from pathlib import Path

# Import all county scrapers
from public_data_scraper import PublicDataScraper
from denver_scraper import DenverPropertyScraper
from la_county_scraper import LACountyPropertyScraper
from harris_county_scraper import HarrisCountyPropertyScraper

# For summary statistics
import sqlite3


class MasterScraper:
    """Coordinates all county scrapers"""

    def __init__(self, db_path='../data/properties.db'):
        self.db_path = db_path
        self.scrapers = []
        self.results = {}

    def add_scraper(self, name, scraper):
        """Register a county scraper"""
        self.scrapers.append({
            'name': name,
            'scraper': scraper,
            'status': 'pending'
        })

    def run_all(self):
        """Run all registered scrapers"""
        print("\n" + "="*80)
        print("🌐 MULTI-COUNTY PROPERTY SCRAPER - REAL VERIFIED DATA")
        print("="*80)
        print(f"\nStarting scrape of {len(self.scrapers)} counties")
        print(f"Start time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("\nSources: Government open data portals & county assessor websites")
        print("Data verification: 100% from official government sources")
        print()

        start_time = datetime.now()
        total_properties = 0

        for i, scraper_info in enumerate(self.scrapers, 1):
            name = scraper_info['name']
            scraper = scraper_info['scraper']

            print(f"\n{'#'*80}")
            print(f"SCRAPER {i}/{len(self.scrapers)}: {name}")
            print(f"{'#'*80}\n")

            try:
                # Run the scraper
                properties = scraper.scrape()

                # Record results
                count = len(properties) if isinstance(properties, list) else properties
                self.results[name] = {
                    'status': 'success',
                    'count': count,
                    'scraper': scraper
                }
                scraper_info['status'] = 'success'
                total_properties += count

                print(f"\n✅ {name}: {count} properties collected")

            except Exception as e:
                print(f"\n❌ {name}: ERROR - {str(e)}")
                self.results[name] = {
                    'status': 'error',
                    'error': str(e)
                }
                scraper_info['status'] = 'error'

            print(f"\nRunning total: {total_properties} properties")

        end_time = datetime.now()
        duration = end_time - start_time

        # Print final summary
        self.print_summary(total_properties, duration)

    def print_summary(self, total_properties, duration):
        """Print comprehensive summary of scraping results"""
        print("\n\n" + "="*80)
        print("📊 SCRAPING SUMMARY - FINAL RESULTS")
        print("="*80)
        print()

        # Overall stats
        successful = len([r for r in self.results.values() if r['status'] == 'success'])
        failed = len([r for r in self.results.values() if r['status'] == 'error'])

        print(f"Total Counties Scraped: {len(self.scrapers)}")
        print(f"  ✅ Successful: {successful}")
        print(f"  ❌ Failed: {failed}")
        print()
        print(f"Total Properties Collected: {total_properties}")
        print(f"Duration: {duration}")
        print()

        # Per-county breakdown
        print("County Breakdown:")
        print("-" * 80)
        for name, result in self.results.items():
            if result['status'] == 'success':
                print(f"  ✅ {name}: {result['count']} properties")
            else:
                print(f"  ❌ {name}: {result['error']}")
        print()

        # Database stats
        self.print_database_stats()

    def print_database_stats(self):
        """Print statistics from the database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        # Total properties
        cursor.execute('SELECT COUNT(*) FROM properties')
        total = cursor.fetchone()[0]

        # By county
        cursor.execute('''
            SELECT county, state, COUNT(*)
            FROM properties
            GROUP BY county, state
            ORDER BY COUNT(*) DESC
        ''')
        by_county = cursor.fetchall()

        # By owner type
        cursor.execute('''
            SELECT owner_type, COUNT(*)
            FROM properties
            GROUP BY owner_type
            ORDER BY COUNT(*) DESC
        ''')
        by_owner_type = cursor.fetchall()

        # High-value properties ($500K+)
        cursor.execute('''
            SELECT COUNT(*) FROM properties
            WHERE market_value >= 500000 OR assessed_value >= 500000
        ''')
        high_value = cursor.fetchone()[0]

        # Properties with verified owner names
        cursor.execute('''
            SELECT COUNT(*) FROM properties
            WHERE owner_name IS NOT NULL
            AND owner_name != ''
            AND owner_name NOT LIKE 'Property %'
        ''')
        with_owners = cursor.fetchone()[0]

        conn.close()

        # Print stats
        print("="*80)
        print("DATABASE STATISTICS")
        print("="*80)
        print()
        print(f"Total Properties in Database: {total:,}")
        print(f"  • High-value ($500K+): {high_value:,} ({high_value/total*100:.1f}%)" if total > 0 else "")
        print(f"  • With owner names: {with_owners:,} ({with_owners/total*100:.1f}%)" if total > 0 else "")
        print()

        print("Properties by County:")
        print("-" * 60)
        for county, state, count in by_county:
            print(f"  {county}, {state}: {count:,} properties")
        print()

        print("Properties by Owner Type:")
        print("-" * 60)
        for owner_type, count in by_owner_type:
            print(f"  {owner_type or 'Unknown'}: {count:,} properties")
        print()

    def export_to_csv(self, output_path='../data/exports/multi-county-properties.csv'):
        """Export all scraped properties to CSV for analysis"""
        import csv

        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        # Get all properties with key fields
        cursor.execute('''
            SELECT
                parcel_id,
                county,
                state,
                property_address,
                property_city,
                property_zip,
                owner_name,
                owner_type,
                owner_address,
                market_value,
                assessed_value,
                land_value,
                improvement_value,
                last_sale_price,
                last_sale_date,
                property_type,
                year_built,
                square_feet,
                bedrooms,
                bathrooms,
                data_quality,
                verified,
                source_url,
                scraped_at
            FROM properties
            ORDER BY market_value DESC, assessed_value DESC
        ''')

        properties = cursor.fetchall()
        conn.close()

        if not properties:
            print("⚠️  No properties to export")
            return None

        # Ensure output directory exists
        output_file = Path(output_path)
        output_file.parent.mkdir(parents=True, exist_ok=True)

        # Write CSV
        with open(output_file, 'w', newline='') as f:
            writer = csv.writer(f)

            # Headers
            writer.writerow([
                'Parcel ID',
                'County',
                'State',
                'Property Address',
                'City',
                'ZIP',
                'Owner Name',
                'Owner Type',
                'Owner Address',
                'Market Value',
                'Assessed Value',
                'Land Value',
                'Improvement Value',
                'Last Sale Price',
                'Last Sale Date',
                'Property Type',
                'Year Built',
                'Square Feet',
                'Bedrooms',
                'Bathrooms',
                'Data Quality',
                'Verified',
                'Source URL',
                'Scraped At'
            ])

            # Write data
            writer.writerows(properties)

        print("="*80)
        print(f"\n✅ Exported {len(properties):,} properties to:")
        print(f"   {output_file.absolute()}")
        print()
        print("Ready for 1031 Exchange opportunity scoring!")
        print()

        return output_file


def main():
    """Main execution"""
    master = MasterScraper()

    # Register all county scrapers
    print("Initializing county scrapers...")

    # OPEN DATA COUNTIES (Working APIs/Data Feeds)
    # 1. Cook County, IL (Socrata Open Data API)
    cook_scraper = PublicDataScraper('Cook County, IL')
    master.add_scraper('Cook County, IL', cook_scraper)

    # 2. Maricopa County, AZ (ArcGIS REST API)
    maricopa_scraper = PublicDataScraper('Maricopa County, AZ')
    master.add_scraper('Maricopa County, AZ', maricopa_scraper)

    # 3. Wake County, NC (ArcGIS REST API)
    wake_scraper = PublicDataScraper('Wake County, NC')
    master.add_scraper('Wake County, NC', wake_scraper)

    # 4. King County, WA (ArcGIS REST API)
    king_scraper = PublicDataScraper('King County, WA')
    master.add_scraper('King County, WA', king_scraper)

    # WEB SCRAPERS (HTML parsing - may need URL fixes)
    # 5. Denver County, CO
    denver_scraper = DenverPropertyScraper()
    master.add_scraper('Denver County, CO', denver_scraper)

    # 6. Los Angeles County, CA
    la_scraper = LACountyPropertyScraper()
    master.add_scraper('Los Angeles County, CA', la_scraper)

    # 7. Harris County, TX (Houston)
    harris_scraper = HarrisCountyPropertyScraper()
    master.add_scraper('Harris County, TX', harris_scraper)

    print(f"✅ Registered {len(master.scrapers)} county scrapers\n")

    # Run all scrapers
    master.run_all()

    # Export results to CSV
    master.export_to_csv()

    print("="*80)
    print("\n🎉 ALL SCRAPING COMPLETE!")
    print("\nNext steps:")
    print("  1. Review data/exports/multi-county-properties.csv")
    print("  2. Run 1031 Exchange scoring algorithm")
    print("  3. Identify high-priority seller opportunities")
    print()


if __name__ == '__main__':
    main()
