#!/usr/bin/env python3
"""
Multi-State Property Collector
Collects data from 6 major counties via County API
Coverage: LA, Cook, Harris, Maricopa, San Diego, Denver (28.4M people, 15% of U.S.)
"""

import requests
import json
import csv
import time
from pathlib import Path
from datetime import datetime

API_BASE = 'http://localhost:3002/api'

# 6 counties with working API adapters
COUNTIES = [
    {'name': 'Los Angeles', 'state': 'CA', 'fips': '06037', 'population': 10000000},
    {'name': 'Cook', 'state': 'IL', 'fips': '17031', 'population': 5200000},
    {'name': 'Harris', 'state': 'TX', 'fips': '48201', 'population': 4700000},
    {'name': 'Maricopa', 'state': 'AZ', 'fips': '04013', 'population': 4500000},
    {'name': 'San Diego', 'state': 'CA', 'fips': '06073', 'population': 3300000},
    {'name': 'Denver', 'state': 'CO', 'fips': '08031', 'population': 700000},
]

def search_county_properties(county_fips, search_params):
    """Search properties in a county"""
    try:
        url = f'{API_BASE}/property/search'
        params = {
            'countyFIPS': county_fips,
            **search_params
        }

        response = requests.get(url, params=params, timeout=30)

        if response.status_code == 200:
            data = response.json()
            return data.get('properties', [])
        else:
            print(f"  ⚠️  Error {response.status_code}: {response.text[:200]}")
            return []

    except Exception as e:
        print(f"  ❌ Search error: {str(e)[:100]}")
        return []

def calculate_score(property_data):
    """Simple 1031 scoring algorithm"""
    score = 0
    signals = []

    # 1. Owner type (LLC/Trust = investor)
    owner = property_data.get('owner_name', '').upper()
    if 'LLC' in owner:
        score += 15
        signals.append('LLC ownership')
    elif 'TRUST' in owner:
        score += 12
        signals.append('Trust ownership')
    elif 'CORP' in owner or 'INC' in owner:
        score += 10
        signals.append('Corporate ownership')

    # 2. Property value
    value = property_data.get('assessed_value', 0) or property_data.get('market_value', 0)
    if value >= 1000000:
        score += 25
        signals.append(f'High value (${value:,.0f})')
    elif value >= 500000:
        score += 20
        signals.append(f'Medium-high value (${value:,.0f})')
    elif value >= 200000:
        score += 10
        signals.append(f'Medium value (${value:,.0f})')

    # 3. Commercial/Multi-family property type
    prop_type = str(property_data.get('property_type', '')).upper()
    land_use = str(property_data.get('land_use', '')).upper()

    if any(word in prop_type or word in land_use for word in ['COMMERCIAL', 'OFFICE', 'RETAIL', 'INDUSTRIAL']):
        score += 20
        signals.append('Commercial property')
    elif any(word in prop_type or word in land_use for word in ['MULTI', 'APARTMENT', 'DUPLEX', 'TRIPLEX']):
        score += 15
        signals.append('Multi-family property')

    # 4. Out of state owner (if we have address data)
    owner_addr = property_data.get('owner_address', '')
    prop_state = property_data.get('state', '')

    # Simple heuristic: if owner address contains a different state abbreviation
    if owner_addr and prop_state:
        # This is crude but works for demo
        if len(owner_addr) > 20 and prop_state not in owner_addr:
            score += 15
            signals.append('Possible absentee owner')

    # 5. Sales history (if available)
    last_sale_price = property_data.get('last_sale_price', 0)
    if last_sale_price and value:
        gain = value - last_sale_price
        if gain > 0:
            gain_pct = (gain / last_sale_price) * 100
            if gain_pct >= 100:
                score += 25
                signals.append(f'High appreciation ({gain_pct:.0f}%)')
            elif gain_pct >= 50:
                score += 15
                signals.append(f'Medium appreciation ({gain_pct:.0f}%)')

    return min(score, 100), signals[:3]  # Cap at 100, top 3 signals

def collect_county(county):
    """Collect properties from a single county"""
    print(f"\n{'='*80}")
    print(f"📍 {county['name']} County, {county['state']}")
    print(f"   Population: {county['population']:,}")
    print(f"   FIPS: {county['fips']}")
    print('='*80)

    properties = []

    # Search strategies: try different approaches
    search_strategies = [
        # Strategy 1: High-value commercial
        {
            'name': 'High-value commercial properties',
            'params': {'min_value': 500000, 'property_type': 'commercial', 'limit': 50}
        },
        # Strategy 2: LLC-owned
        {
            'name': 'LLC-owned properties',
            'params': {'owner': 'LLC', 'min_value': 200000, 'limit': 50}
        },
        # Strategy 3: Multi-family
        {
            'name': 'Multi-family properties',
            'params': {'property_type': 'multi', 'min_value': 300000, 'limit': 50}
        },
    ]

    for strategy in search_strategies:
        print(f"\n🔍 Searching: {strategy['name']}...")

        results = search_county_properties(county['fips'], strategy['params'])

        if results:
            print(f"   ✅ Found {len(results)} properties")

            # Score each property
            for prop in results:
                score, signals = calculate_score(prop)
                prop['_score'] = score
                prop['_signals'] = signals
                prop['_county'] = county['name']
                prop['_state'] = county['state']
                prop['_fips'] = county['fips']
                properties.append(prop)
        else:
            print(f"   ⚠️  No results")

        # Rate limiting
        time.sleep(2)

    return properties

def export_to_csv(all_properties, filename='multi-state-1031-leads.csv'):
    """Export all properties to CSV"""
    if not all_properties:
        print("\n⚠️  No properties to export")
        return None

    output_dir = Path('data/exports')
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = output_dir / filename

    with open(output_path, 'w', newline='') as f:
        writer = csv.writer(f)

        # Headers
        writer.writerow([
            'Score',
            'County',
            'State',
            'Owner Name',
            'Property Address',
            'Property Type',
            'Assessed Value',
            'Market Value',
            'Last Sale Price',
            'Unrealized Gain',
            'Tax Savings (30%)',
            'Commission (3%)',
            'Top Signals',
            'Parcel Number',
            'FIPS'
        ])

        # Sort by score
        all_properties.sort(key=lambda x: x.get('_score', 0), reverse=True)

        # Write rows
        for prop in all_properties:
            assessed = prop.get('assessed_value', 0) or 0
            market = prop.get('market_value', 0) or 0
            value = assessed or market

            last_sale = prop.get('last_sale_price', 0) or 0
            gain = (value - last_sale) if last_sale > 0 else 0
            tax_savings = int(gain * 0.30) if gain > 0 else 0
            commission = int(value * 0.03) if value > 0 else 0

            signals_str = ' | '.join(prop.get('_signals', []))

            writer.writerow([
                prop.get('_score', 0),
                prop.get('_county', ''),
                prop.get('_state', ''),
                prop.get('owner_name', 'Unknown'),
                prop.get('property_address', 'Unknown'),
                prop.get('property_type', '') or prop.get('land_use', ''),
                assessed,
                market,
                last_sale if last_sale > 0 else '',
                gain if gain > 0 else '',
                tax_savings if tax_savings > 0 else '',
                commission,
                signals_str,
                prop.get('parcel_number', ''),
                prop.get('_fips', '')
            ])

    return output_path

def main():
    print('🏛️  MULTI-STATE PROPERTY COLLECTOR\n')
    print('Collecting data from 6 major U.S. counties...\n')
    print(f'Coverage: 28.4M people (15% of U.S. population)')
    print(f'Counties: {len(COUNTIES)}')
    print(f'API Server: {API_BASE}\n')

    # Check server
    try:
        health = requests.get(f'{API_BASE}/health', timeout=5).json()
        print(f"✅ Server healthy - {health['adaptersLoaded']} adapters loaded\n")
    except:
        print("❌ ERROR: County API server not responding!")
        print("Start it with: cd ../handson-tax-liens/county-api && node server.js\n")
        return

    # Collect from all counties
    all_properties = []

    for i, county in enumerate(COUNTIES, 1):
        print(f"\n{'#'*80}")
        print(f"COUNTY {i}/{len(COUNTIES)}")
        print(f"{'#'*80}")

        properties = collect_county(county)
        all_properties.extend(properties)

        print(f"\n✅ Collected {len(properties)} properties from {county['name']} County")
        print(f"   Running total: {len(all_properties)} properties")

        # Rate limiting between counties
        if i < len(COUNTIES):
            print(f"\n⏸️  Pausing 5 seconds before next county...")
            time.sleep(5)

    # Summary
    print(f"\n\n{'='*80}")
    print('📊 COLLECTION SUMMARY')
    print('='*80)

    print(f"\nTotal Properties Collected: {len(all_properties)}")

    if all_properties:
        # Score distribution
        high_score = len([p for p in all_properties if p.get('_score', 0) >= 70])
        med_score = len([p for p in all_properties if 40 <= p.get('_score', 0) < 70])
        low_score = len([p for p in all_properties if p.get('_score', 0) < 40])

        print(f"High Priority (70+): {high_score}")
        print(f"Medium Priority (40-69): {med_score}")
        print(f"Low Priority (<40): {low_score}")

        # Top 10
        all_properties.sort(key=lambda x: x.get('_score', 0), reverse=True)

        print(f"\n🏆 TOP 10 OPPORTUNITIES:\n")

        for i, prop in enumerate(all_properties[:10], 1):
            value = prop.get('assessed_value', 0) or prop.get('market_value', 0)
            last_sale = prop.get('last_sale_price', 0)
            gain = (value - last_sale) if last_sale > 0 else 0

            print(f"{i}. {prop.get('owner_name', 'Unknown')}")
            print(f"   Location: {prop.get('_county', '')} County, {prop.get('_state', '')}")
            print(f"   Score: {prop.get('_score', 0)}/100")
            print(f"   Value: ${value:,}" if value else "   Value: Unknown")

            if gain > 0:
                print(f"   Unrealized Gain: ${gain:,}")
                print(f"   Tax Savings: ${int(gain * 0.30):,}")

            if value:
                print(f"   Commission: ${int(value * 0.03):,}")

            signals = prop.get('_signals', [])
            if signals:
                print(f"   Top Signal: {signals[0]}")
            print()

        # Export
        csv_path = export_to_csv(all_properties)

        if csv_path:
            print('='*80)
            print(f"\n✅ Exported to: {csv_path}\n")
            print('='*80)
            print('\n🚀 NEXT STEPS:\n')
            print(f'1. Open CSV: {csv_path}')
            print('2. Sort by Score (highest first)')
            print('3. Focus on 70+ scores (high priority)')
            print('4. Start calling top 20-30 leads')
            print('5. Script: "I have buyers looking for [property type] in [county]."')
            print('   "With your unrealized gain, a 1031 exchange could save you $XXX,XXX."')
            print()
    else:
        print("\n⚠️  No properties collected. County API may need configuration.")
        print("Check the API server logs for errors.")

    print('='*80)

if __name__ == '__main__':
    main()
