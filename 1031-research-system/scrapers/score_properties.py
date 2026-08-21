#!/usr/bin/env python3
"""
1031 Exchange Property Scorer
Scores real property data for 1031 Exchange seller opportunities
"""

import sqlite3
import csv
from datetime import datetime
from pathlib import Path

def calculate_1031_score(property_data):
    """
    Calculate 0-100 score for 1031 Exchange seller probability

    Scoring Categories:
    - Ownership/Equity (25 pts): LLC/Trust, hold period, appreciation
    - Investor Characteristics (20 pts): Entity type, portfolio indicators
    - Disposition Signals (25 pts): High value, sale potential
    - 1031 Suitability (20 pts): Property type, tax motivation
    - Data Confidence (10 pts): Completeness, verification
    """
    score = 0
    signals = []

    # 1. OWNERSHIP/EQUITY (25 points)
    owner_type = property_data.get('owner_type', 'unknown')

    if owner_type == 'llc':
        score += 15
        signals.append('LLC ownership (sophisticated investor)')
    elif owner_type == 'trust':
        score += 12
        signals.append('Trust ownership (estate planning)')
    elif owner_type == 'corporation':
        score += 10
        signals.append('Corporate ownership')

    # Appreciation (if we have last sale price)
    current_value = property_data.get('market_value') or property_data.get('assessed_value') or 0
    last_sale = property_data.get('last_sale_price') or 0

    if last_sale > 0 and current_value > last_sale:
        gain = current_value - last_sale
        gain_pct = (gain / last_sale) * 100

        if gain_pct >= 100:
            score += 10
            signals.append(f'High appreciation ({gain_pct:.0f}%)')
        elif gain_pct >= 50:
            score += 7
            signals.append(f'Medium appreciation ({gain_pct:.0f}%)')
        elif gain_pct >= 25:
            score += 4
            signals.append(f'Modest appreciation ({gain_pct:.0f}%)')

    # 2. INVESTOR CHARACTERISTICS (20 points)
    owner_name = property_data.get('owner_name', '')

    # Multiple entity indicators
    entity_keywords = ['PROPERTIES', 'INVESTMENTS', 'REALTY', 'HOLDINGS', 'VENTURES']
    if any(keyword in owner_name.upper() for keyword in entity_keywords):
        score += 10
        signals.append('Investment entity name')

    # Out-of-state owner (if property and owner addresses differ)
    owner_addr = property_data.get('owner_address', '')
    prop_city = property_data.get('property_city', '')

    if owner_addr and prop_city and prop_city.upper() not in owner_addr.upper():
        # Simple heuristic for absentee owner
        score += 5
        signals.append('Possible absentee owner')

    # 3. DISPOSITION SIGNALS (25 points)
    if current_value >= 1000000:
        score += 15
        signals.append(f'High value (${current_value:,.0f})')
    elif current_value >= 500000:
        score += 10
        signals.append(f'Medium-high value (${current_value:,.0f})')
    elif current_value >= 300000:
        score += 5
        signals.append(f'Medium value (${current_value:,.0f})')

    # Property age (older properties often have more equity)
    year_built = property_data.get('year_built')
    if year_built and year_built < 1980:
        score += 5
        signals.append(f'Older property ({year_built})')

    # Last sale date (longer hold = more gain)
    last_sale_date = property_data.get('last_sale_date', '')
    if last_sale_date:
        try:
            # Try to parse year from date
            if len(last_sale_date) >= 4:
                sale_year = int(last_sale_date[:4])
                current_year = datetime.now().year
                hold_years = current_year - sale_year

                if hold_years >= 10:
                    score += 5
                    signals.append(f'Long hold ({hold_years} years)')
                elif hold_years >= 5:
                    score += 3
                    signals.append(f'Medium hold ({hold_years} years)')
        except:
            pass

    # 4. 1031 SUITABILITY (20 points)
    prop_type = str(property_data.get('property_type', '')).upper()

    # Commercial/investment properties
    commercial_keywords = ['COMMERCIAL', 'OFFICE', 'RETAIL', 'INDUSTRIAL', 'WAREHOUSE']
    multifamily_keywords = ['MULTI', 'APARTMENT', 'DUPLEX', 'TRIPLEX', 'QUADPLEX']

    if any(keyword in prop_type for keyword in commercial_keywords):
        score += 15
        signals.append('Commercial property (1031-suitable)')
    elif any(keyword in prop_type for keyword in multifamily_keywords):
        score += 12
        signals.append('Multi-family property (1031-suitable)')
    elif 'RESIDENTIAL' in prop_type and current_value >= 500000:
        score += 8
        signals.append('High-value residential (potential rental)')

    # Size indicators (larger = likely investment)
    square_feet = property_data.get('square_feet') or 0
    if square_feet >= 3000:
        score += 5
        signals.append(f'Large property ({square_feet:,} sq ft)')

    # 5. DATA CONFIDENCE (10 points)
    data_quality = property_data.get('data_quality', 'unknown')

    if data_quality == 'excellent':
        score += 10
    elif data_quality == 'good':
        score += 7
    elif data_quality == 'fair':
        score += 4

    if property_data.get('verified'):
        # Already counted in data quality
        pass

    # Cap score at 100
    score = min(score, 100)

    return score, signals[:5]  # Return top 5 signals


def score_all_properties(db_path='../data/properties.db', output_csv='../data/exports/1031-scored-properties.csv'):
    """Score all properties in database and export top opportunities"""

    print("🎯 1031 EXCHANGE PROPERTY SCORER")
    print("="*80)
    print()

    conn = sqlite3.connect(db_path)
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

    print(f"Scoring {len(properties)} properties...\n")

    # Score each property
    scored_properties = []

    for prop in properties:
        property_data = {
            'parcel_id': prop[0],
            'county': prop[1],
            'state': prop[2],
            'property_address': prop[3],
            'property_city': prop[4],
            'property_zip': prop[5],
            'owner_name': prop[6],
            'owner_type': prop[7],
            'owner_address': prop[8],
            'market_value': prop[9],
            'assessed_value': prop[10],
            'land_value': prop[11],
            'improvement_value': prop[12],
            'last_sale_price': prop[13],
            'last_sale_date': prop[14],
            'property_type': prop[15],
            'year_built': prop[16],
            'square_feet': prop[17],
            'bedrooms': prop[18],
            'bathrooms': prop[19],
            'data_quality': prop[20],
            'verified': prop[21],
            'source_url': prop[22],
            'scraped_at': prop[23]
        }

        score, signals = calculate_1031_score(property_data)

        property_data['score'] = score
        property_data['signals'] = signals

        scored_properties.append(property_data)

    # Sort by score
    scored_properties.sort(key=lambda x: x['score'], reverse=True)

    # Print top 20
    print("🏆 TOP 20 1031 EXCHANGE OPPORTUNITIES:")
    print("="*80)
    print()

    for i, prop in enumerate(scored_properties[:20], 1):
        value = prop['market_value'] or prop['assessed_value']
        last_sale = prop['last_sale_price'] or 0
        gain = (value - last_sale) if last_sale > 0 else 0

        print(f"{i}. {prop['owner_name'] or 'Unknown Owner'}")
        print(f"   Location: {prop['property_address']}, {prop['county']} County, {prop['state']}")
        print(f"   Score: {prop['score']}/100")
        print(f"   Value: ${value:,}" if value else "   Value: Unknown")

        if gain > 0:
            tax_savings = int(gain * 0.30)  # Estimated 30% capital gains
            print(f"   Unrealized Gain: ${gain:,}")
            print(f"   Potential Tax Savings (1031): ${tax_savings:,}")

        print(f"   Owner Type: {prop['owner_type']}")

        if prop['signals']:
            print(f"   Top Signal: {prop['signals'][0]}")

        print()

    # Export to CSV
    output_file = Path(output_csv)
    output_file.parent.mkdir(parents=True, exist_ok=True)

    with open(output_file, 'w', newline='') as f:
        writer = csv.writer(f)

        # Headers
        writer.writerow([
            'Score',
            'Priority',
            'Owner Name',
            'Owner Type',
            'Property Address',
            'City',
            'County',
            'State',
            'ZIP',
            'Current Value',
            'Last Sale Price',
            'Unrealized Gain',
            'Potential Tax Savings (30%)',
            'Commission Opportunity (3%)',
            'Property Type',
            'Year Built',
            'Square Feet',
            'Top Signals',
            'Parcel ID',
            'Source URL'
        ])

        # Write all scored properties
        for prop in scored_properties:
            value = prop['market_value'] or prop['assessed_value'] or 0
            last_sale = prop['last_sale_price'] or 0
            gain = (value - last_sale) if last_sale > 0 else 0
            tax_savings = int(gain * 0.30) if gain > 0 else 0
            commission = int(value * 0.03) if value > 0 else 0

            # Priority level
            if prop['score'] >= 70:
                priority = 'HIGH'
            elif prop['score'] >= 50:
                priority = 'MEDIUM'
            else:
                priority = 'LOW'

            signals_str = ' | '.join(prop['signals'])

            writer.writerow([
                prop['score'],
                priority,
                prop['owner_name'] or 'Unknown',
                prop['owner_type'] or 'unknown',
                prop['property_address'] or 'Unknown',
                prop['property_city'] or '',
                prop['county'],
                prop['state'],
                prop['property_zip'] or '',
                value,
                last_sale if last_sale > 0 else '',
                gain if gain > 0 else '',
                tax_savings if tax_savings > 0 else '',
                commission,
                prop['property_type'] or '',
                prop['year_built'] or '',
                prop['square_feet'] or '',
                signals_str,
                prop['parcel_id'],
                prop['source_url']
            ])

    # Statistics
    print("="*80)
    print("📊 SCORING STATISTICS")
    print("="*80)
    print()

    high_priority = len([p for p in scored_properties if p['score'] >= 70])
    medium_priority = len([p for p in scored_properties if 50 <= p['score'] < 70])
    low_priority = len([p for p in scored_properties if p['score'] < 50])

    print(f"Total Properties Scored: {len(scored_properties):,}")
    print(f"  🔴 HIGH Priority (70+): {high_priority:,} properties")
    print(f"  🟡 MEDIUM Priority (50-69): {medium_priority:,} properties")
    print(f"  ⚪ LOW Priority (<50): {low_priority:,} properties")
    print()

    # Owner type breakdown
    llc_count = len([p for p in scored_properties if p['owner_type'] == 'llc'])
    trust_count = len([p for p in scored_properties if p['owner_type'] == 'trust'])
    corp_count = len([p for p in scored_properties if p['owner_type'] == 'corporation'])

    print(f"Investor-Owned Properties:")
    print(f"  LLC: {llc_count:,}")
    print(f"  Trust: {trust_count:,}")
    print(f"  Corporation: {corp_count:,}")
    print(f"  Total Investors: {llc_count + trust_count + corp_count:,}")
    print()

    # Value statistics
    total_value = sum([(p['market_value'] or p['assessed_value'] or 0) for p in scored_properties])
    avg_value = total_value / len(scored_properties) if scored_properties else 0

    print(f"Portfolio Value:")
    print(f"  Total: ${total_value:,.0f}")
    print(f"  Average: ${avg_value:,.0f}")
    print()

    print("="*80)
    print(f"\n✅ Exported scored properties to:")
    print(f"   {output_file.absolute()}")
    print()
    print("🎯 READY FOR 1031 EXCHANGE OUTREACH!")
    print()


if __name__ == '__main__':
    score_all_properties()
