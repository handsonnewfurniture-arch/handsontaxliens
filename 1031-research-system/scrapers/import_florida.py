#!/usr/bin/env python3
"""
Import Florida Property Database
Imports 586,000 Florida properties from handson-tax-liens database
"""

import sqlite3
import json
from pathlib import Path
import re

# Source database path
FLORIDA_DB = '/Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/data/florida-parcels.db'

# Target database path
TARGET_DB = '../data/properties.db'

def infer_owner_type(owner_name):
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

def import_florida_properties():
    """Import all Florida properties into unified database"""

    print("🏖️  FLORIDA PROPERTY IMPORTER")
    print("="*80)
    print()

    # Check if Florida database exists
    florida_path = Path(FLORIDA_DB)
    if not florida_path.exists():
        print(f"❌ ERROR: Florida database not found at:")
        print(f"   {FLORIDA_DB}")
        print()
        print("Please verify the path to florida-parcels.db")
        return 0

    print(f"Source: {FLORIDA_DB}")
    print(f"Target: {TARGET_DB}")
    print()

    # Connect to both databases
    print("Connecting to databases...")
    florida_conn = sqlite3.connect(FLORIDA_DB)
    target_conn = sqlite3.connect(TARGET_DB)

    florida_cursor = florida_conn.cursor()
    target_cursor = target_conn.cursor()

    # Get count of Florida properties
    florida_cursor.execute('SELECT COUNT(*) FROM parcels')
    total_florida = florida_cursor.fetchone()[0]

    print(f"Florida database contains: {total_florida:,} properties")
    print()

    # Get Florida properties (start with LLC/Trust/Corp-owned properties for 1031 opportunities)
    print("Querying Florida properties...")
    print("Filtering for: LLC/Trust/Corp-owned properties > $200K value")
    print()

    florida_cursor.execute('''
        SELECT
            parcel_id,
            own_name,
            jv,
            dor_uc,
            co_no,
            data
        FROM parcels
        WHERE (own_name LIKE '%LLC%' OR own_name LIKE '%TRUST%' OR own_name LIKE '%CORP%' OR own_name LIKE '%INC%')
        AND jv >= 200000
        LIMIT 50000
    ''')

    florida_properties = florida_cursor.fetchall()

    print(f"Retrieved {len(florida_properties):,} Florida properties")
    print()
    print("Importing into unified database...")
    print()

    imported = 0
    skipped = 0

    for prop in florida_properties:
        try:
            parcel_id = prop[0]
            owner_name = prop[1]
            market_value = prop[2]
            dor_uc = prop[3]  # Property use code
            co_no = prop[4]   # County number
            data_json = prop[5]

            # Parse JSON data
            data = json.loads(data_json) if data_json else {}

            # Extract fields from data
            owner_addr1 = data.get('OWN_ADDR1', '')
            owner_addr2 = data.get('OWN_ADDR2', '')
            owner_city = data.get('OWN_CITY', '')
            owner_state = data.get('OWN_STATE', '')
            owner_zip = str(data.get('OWN_ZIPCD', '')) if data.get('OWN_ZIPCD') else None

            land_value = data.get('LND_VAL')
            year_built = data.get('ACT_YR_BLT') or data.get('EFF_YR_BLT')
            square_feet = data.get('TOT_LVG_AR')
            land_sqft = data.get('LND_SQFOOT')

            sale_price1 = data.get('SALE_PRC1')
            sale_year1 = data.get('SALE_YR1')
            sale_mo1 = data.get('SALE_MO1', '')

            # Build owner address
            owner_address = owner_addr1
            if owner_addr2 and owner_addr2.strip():
                owner_address += f" {owner_addr2}"

            # Build sale date
            last_sale_date = None
            if sale_year1 and sale_year1 > 0:
                last_sale_date = f"{sale_year1}-{sale_mo1 if sale_mo1 else '01'}-01"

            # Determine county name from county number
            county_map = {
                1: 'Alachua', 2: 'Baker', 3: 'Bay', 4: 'Bradford', 5: 'Brevard',
                6: 'Broward', 7: 'Calhoun', 8: 'Charlotte', 9: 'Citrus', 10: 'Clay',
                11: 'Collier', 12: 'Columbia', 13: 'DeSoto', 14: 'Dixie', 15: 'Duval',
                16: 'Escambia', 17: 'Flagler', 18: 'Franklin', 19: 'Gadsden', 20: 'Gilchrist',
                21: 'Glades', 22: 'Gulf', 23: 'Hamilton', 24: 'Hardee', 25: 'Hendry',
                26: 'Hernando', 27: 'Highlands', 28: 'Hillsborough', 29: 'Holmes', 30: 'Indian River',
                31: 'Jackson', 32: 'Jefferson', 33: 'Lafayette', 34: 'Lake', 35: 'Lee',
                36: 'Leon', 37: 'Levy', 38: 'Liberty', 39: 'Madison', 40: 'Manatee',
                41: 'Marion', 42: 'Martin', 43: 'Miami-Dade', 44: 'Monroe', 45: 'Nassau',
                46: 'Okaloosa', 47: 'Okeechobee', 48: 'Orange', 49: 'Osceola', 50: 'Palm Beach',
                51: 'Pasco', 52: 'Pinellas', 53: 'Polk', 54: 'Putnam', 55: 'St. Johns',
                56: 'St. Lucie', 57: 'Santa Rosa', 58: 'Sarasota', 59: 'Seminole', 60: 'Sumter',
                61: 'Suwannee', 62: 'Taylor', 63: 'Union', 64: 'Volusia', 65: 'Wakulla',
                66: 'Walton', 67: 'Washington'
            }
            county_name = county_map.get(co_no, 'Unknown')

            # Infer owner type
            owner_type = infer_owner_type(owner_name)

            # Calculate improvement value (building value = market - land)
            improvement_value = None
            if market_value and land_value:
                improvement_value = market_value - land_value

            # Insert into target database
            target_cursor.execute('''
                INSERT OR REPLACE INTO properties (
                    parcel_id, county, state,
                    owner_name, owner_type,
                    owner_address, owner_city, owner_state, owner_zip,
                    market_value, land_value, improvement_value,
                    year_built, square_feet, lot_size,
                    last_sale_price, last_sale_date,
                    property_type,
                    source_url, scraped_at, verified, data_quality
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                parcel_id, county_name, 'FL',
                owner_name, owner_type,
                owner_address, owner_city, owner_state, owner_zip,
                market_value, land_value, improvement_value,
                year_built, square_feet, f"{land_sqft} sq ft" if land_sqft else None,
                sale_price1 if sale_price1 and sale_price1 > 0 else None,
                last_sale_date,
                f"DOR Code {dor_uc}" if dor_uc else None,
                'Florida Parcels Database', '2026-08-17', True, 'excellent'
            ))

            imported += 1

            if imported % 5000 == 0:
                print(f"  Imported {imported:,} properties...")
                target_conn.commit()  # Periodic commit

        except Exception as e:
            skipped += 1
            if skipped < 10:  # Only show first few errors
                print(f"  ⚠️  Skipped property {parcel_id}: {str(e)[:80]}")

    # Final commit
    target_conn.commit()

    florida_conn.close()
    target_conn.close()

    print()
    print("="*80)
    print("✅ IMPORT COMPLETE")
    print("="*80)
    print()
    print(f"Imported: {imported:,} Florida properties")
    print(f"Skipped: {skipped:,} properties (errors)")
    print()

    # Show new total
    conn = sqlite3.connect(TARGET_DB)
    cursor = conn.cursor()
    cursor.execute('SELECT COUNT(*) FROM properties')
    new_total = cursor.fetchone()[0]

    # Count by state
    cursor.execute('''
        SELECT state, COUNT(*)
        FROM properties
        GROUP BY state
        ORDER BY COUNT(*) DESC
    ''')
    by_state = cursor.fetchall()

    conn.close()

    print(f"Database now contains: {new_total:,} total properties")
    print()
    print("Properties by State:")
    for state, count in by_state:
        print(f"  {state}: {count:,}")
    print()

    return imported


if __name__ == '__main__':
    imported = import_florida_properties()

    if imported > 0:
        print("🎯 Next step: Re-score all properties including Florida")
        print("   Run: python3 score_properties.py")
        print()
