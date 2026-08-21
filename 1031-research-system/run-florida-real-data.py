#!/usr/bin/env python3
"""
REAL DATA COLLECTOR - Florida Parcels
Pull from 586,000 actual Florida properties
"""

import sqlite3
import json
import csv
from pathlib import Path

DB_PATH = '/Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/data/florida-parcels.db'

def query_llc_properties(limit=50, min_value=200000):
    """Find LLC-owned properties"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    query = """
        SELECT objectid, co_no, parcel_id, own_name, dor_uc, jv, data
        FROM parcels
        WHERE own_name LIKE '%LLC%'
        AND jv >= ?
        LIMIT ?
    """

    cursor.execute(query, (min_value, limit))
    rows = cursor.fetchall()
    conn.close()

    properties = []
    for row in rows:
        objectid, co_no, parcel_id, own_name, dor_uc, jv, data_json = row

        # Parse JSON data
        try:
            data = json.loads(data_json) if data_json else {}
        except:
            data = {}

        properties.append({
            'objectid': objectid,
            'county_number': co_no,
            'parcel_id': parcel_id,
            'owner_name': own_name,
            'use_code': dor_uc,
            'just_value': jv,
            'data': data
        })

    return properties

def calculate_simple_score(prop):
    """Simplified 1031 scoring"""
    score = 0
    signals = []

    data = prop['data']
    just_value = prop['just_value'] or 0

    # 1. LLC ownership (investor) = 10 pts
    if 'LLC' in prop['owner_name'].upper():
        score += 10
        signals.append('LLC ownership (investor profile)')

    # 2. Out-of-state owner (absentee) = 15 pts
    owner_state = data.get('OWN_STATE', 'FL')
    if owner_state != 'FL':
        score += 15
        signals.append(f'Out-of-state owner ({owner_state})')

    # 3. Property value range = 10-20 pts
    if just_value >= 500000:
        score += 20
        signals.append(f'High value (${just_value:,})')
    elif just_value >= 200000:
        score += 10
        signals.append(f'Medium value (${just_value:,})')

    # 4. Years owned (long hold) = 0-20 pts
    last_sale_year = data.get('SALE_YR1', 0)
    if last_sale_year > 0:
        years_owned = 2026 - last_sale_year
        if years_owned >= 10:
            score += 20
            signals.append(f'Long hold ({years_owned} years)')
        elif years_owned >= 5:
            score += 10
            signals.append(f'Medium hold ({years_owned} years)')

    # 5. Unrealized gain = 0-25 pts
    last_sale_price = data.get('SALE_PRC1', 0)
    if last_sale_price > 0 and just_value > 0:
        unrealized_gain = just_value - last_sale_price
        if unrealized_gain > 0:
            gain_pct = (unrealized_gain / last_sale_price) * 100
            if gain_pct >= 100:  # 2x or more
                score += 25
                signals.append(f'High gain (${unrealized_gain:,}, {gain_pct:.0f}%)')
            elif gain_pct >= 50:
                score += 15
                signals.append(f'Medium gain (${unrealized_gain:,}, {gain_pct:.0f}%)')

    # 6. Commercial/Multi-family = 10 pts
    use_code = str(prop['use_code'])
    if use_code.startswith('1') or use_code.startswith('2'):
        score += 10
        signals.append('Commercial/Multi-family property')

    return score, signals[:3]  # Top 3 signals

def export_to_csv(properties, filename='florida-1031-leads.csv'):
    """Export to CSV"""
    output_dir = Path('data/exports')
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = output_dir / filename

    with open(output_path, 'w', newline='') as f:
        writer = csv.writer(f)

        # Headers
        writer.writerow([
            'Score',
            'Owner Name',
            'Owner State',
            'Property Address',
            'Current Value',
            'Last Sale Price',
            'Last Sale Year',
            'Years Owned',
            'Unrealized Gain',
            'Tax Savings (30%)',
            'Commission (3%)',
            'Top Signals',
            'Parcel ID',
            'Use Code'
        ])

        # Data rows
        for prop in properties:
            data = prop['data']
            just_value = prop['just_value'] or 0

            owner_name = prop['owner_name']
            owner_state = data.get('OWN_STATE', 'FL')

            phys_addr = data.get('PHY_ADDR1', 'UNASSIGNED')
            phys_city = data.get('PHY_CITY', '')
            phys_zip = data.get('PHY_ZIPCD', '')
            property_address = f"{phys_addr}, {phys_city} FL {phys_zip}".strip()

            last_sale_price = data.get('SALE_PRC1', 0)
            last_sale_year = data.get('SALE_YR1', 0)

            years_owned = 2026 - last_sale_year if last_sale_year > 0 else 0
            unrealized_gain = just_value - last_sale_price if last_sale_price > 0 else 0
            tax_savings = int(unrealized_gain * 0.30) if unrealized_gain > 0 else 0
            commission = int(just_value * 0.03)

            signals_str = ' | '.join(prop['signals'])

            writer.writerow([
                prop['score'],
                owner_name,
                owner_state,
                property_address,
                just_value,
                last_sale_price,
                last_sale_year if last_sale_year > 0 else '',
                f"{years_owned:.1f}" if years_owned > 0 else '',
                unrealized_gain if unrealized_gain > 0 else '',
                tax_savings if tax_savings > 0 else '',
                commission,
                signals_str,
                prop['parcel_id'],
                prop['use_code']
            ])

    return output_path

def main():
    print('🏛️  FLORIDA PARCELS - REAL DATA COLLECTOR\n')
    print(f'Database: {DB_PATH}')
    print('Total Records: 586,000 Florida properties\n')
    print('='*80)

    print('\n🔍 Searching for LLC-owned investment properties...\n')

    # Query properties
    properties = query_llc_properties(limit=100, min_value=200000)

    print(f'✅ Found {len(properties)} LLC-owned properties\n')

    # Score each property
    scored = []
    for prop in properties:
        score, signals = calculate_simple_score(prop)
        prop['score'] = score
        prop['signals'] = signals
        scored.append(prop)

    # Sort by score
    scored.sort(key=lambda x: x['score'], reverse=True)

    # Display top 10
    print('🏆 TOP 10 1031 OPPORTUNITIES:\n')

    for i, prop in enumerate(scored[:10], 1):
        data = prop['data']
        just_value = prop['just_value'] or 0
        last_sale_price = data.get('SALE_PRC1', 0)
        unrealized_gain = just_value - last_sale_price if last_sale_price > 0 else 0
        tax_savings = int(unrealized_gain * 0.30) if unrealized_gain > 0 else 0
        commission = int(just_value * 0.03)

        owner_state = data.get('OWN_STATE', 'FL')

        print(f"{i}. {prop['owner_name']}")
        print(f"   From: {owner_state} → Owns in FL")
        print(f"   Score: {prop['score']}/100")
        print(f"   Value: ${just_value:,}")

        if unrealized_gain > 0:
            print(f"   Unrealized Gain: ${unrealized_gain:,}")
            print(f"   Tax Savings: ${tax_savings:,}")

        print(f"   Commission: ${commission:,}")
        print(f"   Top Signal: {prop['signals'][0] if prop['signals'] else 'N/A'}")
        print()

    # Export to CSV
    csv_path = export_to_csv(scored)

    print('='*80)
    print('\n📊 SUMMARY:\n')
    print(f'Total Properties Scored: {len(scored)}')
    print(f'High Priority (70+): {len([p for p in scored if p["score"] >= 70])}')
    print(f'Medium Priority (40-69): {len([p for p in scored if 40 <= p["score"] < 70])}')
    print(f'Low Priority (<40): {len([p for p in scored if p["score"] < 40])}')

    total_value = sum(p['just_value'] or 0 for p in scored)
    total_commission = int(total_value * 0.03)

    print(f'\nTotal Property Value: ${total_value:,}')
    print(f'Total Commission Potential: ${total_commission:,}')

    print(f'\n✅ Exported to: {csv_path}\n')
    print('='*80)
    print('\n🚀 NEXT STEPS:\n')
    print(f'1. Open: {csv_path}')
    print('2. Sort by Score (highest first)')
    print('3. Start calling top 10-20 leads')
    print('4. Script: "I have buyers looking for [property type] in Florida')
    print('   With your unrealized gain, a 1031 exchange could save you $XXX,XXX in taxes."')
    print()

if __name__ == '__main__':
    main()
