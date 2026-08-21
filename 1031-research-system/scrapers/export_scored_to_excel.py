#!/usr/bin/env python3
"""
Export Scored Properties to Excel
Creates a formatted Excel workbook with 1031 Exchange scored properties
"""

import sqlite3
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from datetime import datetime

DB_PATH = '../data/properties.db'
OUTPUT_PATH = '../data/exports/1031-SCORED-OPPORTUNITIES.xlsx'

def calculate_1031_score(property_data):
    """Calculate 0-100 score for 1031 Exchange seller probability"""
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

    # Appreciation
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

    entity_keywords = ['PROPERTIES', 'INVESTMENTS', 'REALTY', 'HOLDINGS', 'VENTURES']
    if any(keyword in owner_name.upper() for keyword in entity_keywords):
        score += 10
        signals.append('Investment entity name')

    owner_addr = property_data.get('owner_address', '')
    prop_city = property_data.get('property_city', '')

    if owner_addr and prop_city and prop_city.upper() not in owner_addr.upper():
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

    year_built = property_data.get('year_built')
    if year_built and year_built < 1980:
        score += 5
        signals.append(f'Older property ({year_built})')

    last_sale_date = property_data.get('last_sale_date', '')
    if last_sale_date:
        try:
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

    score = min(score, 100)
    return score, signals[:5]


def export_scored_to_excel():
    """Export scored properties to formatted Excel file"""

    print("🎯 EXPORTING SCORED PROPERTIES TO EXCEL")
    print("="*80)
    print()

    # Connect to database
    print("Connecting to database...")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Get all properties
    print("Scoring all properties...")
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
            owner_city,
            owner_state,
            owner_zip,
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
            source_url
        FROM properties
    ''')

    properties = cursor.fetchall()
    conn.close()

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
            'owner_city': prop[9],
            'owner_state': prop[10],
            'owner_zip': prop[11],
            'market_value': prop[12],
            'assessed_value': prop[13],
            'land_value': prop[14],
            'improvement_value': prop[15],
            'last_sale_price': prop[16],
            'last_sale_date': prop[17],
            'property_type': prop[18],
            'year_built': prop[19],
            'square_feet': prop[20],
            'bedrooms': prop[21],
            'bathrooms': prop[22],
            'data_quality': prop[23],
            'verified': prop[24],
            'source_url': prop[25]
        }

        score, signals = calculate_1031_score(property_data)
        property_data['score'] = score
        property_data['signals'] = signals

        scored_properties.append(property_data)

    # Sort by score
    scored_properties.sort(key=lambda x: x['score'], reverse=True)

    print(f"Scored {len(scored_properties):,} properties")
    print()

    # Create workbook
    print("Creating Excel workbook...")
    wb = Workbook()

    # Sheet 1: Top 100 Opportunities
    ws_top = wb.active
    ws_top.title = "Top 100 Opportunities"

    # Headers for top 100
    headers_top = [
        'Rank',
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
        'Tax Savings (30%)',
        'Commission (3%)',
        'Property Type',
        'Year Built',
        'Square Feet',
        'Top Signals',
        'Parcel ID',
        'Contact Info'
    ]

    # Style definitions
    header_font = Font(name='Arial', size=11, bold=True, color='FFFFFF')
    header_fill = PatternFill(start_color='366092', end_color='366092', fill_type='solid')
    header_alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)

    # Priority colors
    high_fill = PatternFill(start_color='C6EFCE', end_color='C6EFCE', fill_type='solid')  # Light green
    medium_fill = PatternFill(start_color='FFEB9C', end_color='FFEB9C', fill_type='solid')  # Light yellow
    low_fill = PatternFill(start_color='FFC7CE', end_color='FFC7CE', fill_type='solid')  # Light red

    border = Border(
        left=Side(style='thin', color='CCCCCC'),
        right=Side(style='thin', color='CCCCCC'),
        top=Side(style='thin', color='CCCCCC'),
        bottom=Side(style='thin', color='CCCCCC')
    )

    # Write headers
    for col_num, header in enumerate(headers_top, 1):
        cell = ws_top.cell(row=1, column=col_num)
        cell.value = header
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
        cell.border = border

    ws_top.row_dimensions[1].height = 30

    # Write top 100 data
    print("Writing top 100 opportunities...")
    for idx, prop in enumerate(scored_properties[:100], 1):
        row_num = idx + 1

        value = prop['market_value'] or prop['assessed_value'] or 0
        last_sale = prop['last_sale_price'] or 0
        gain = (value - last_sale) if last_sale > 0 else 0
        tax_savings = int(gain * 0.30) if gain > 0 else 0
        commission = int(value * 0.03) if value > 0 else 0

        # Priority
        if prop['score'] >= 70:
            priority = 'HIGH'
            row_fill = high_fill
        elif prop['score'] >= 50:
            priority = 'MEDIUM'
            row_fill = medium_fill
        else:
            priority = 'LOW'
            row_fill = low_fill

        signals_str = ' | '.join(prop['signals'])

        # Build contact info
        contact_parts = []
        if prop['owner_address']:
            contact_parts.append(prop['owner_address'])
        if prop['owner_city']:
            contact_parts.append(prop['owner_city'])
        if prop['owner_state']:
            contact_parts.append(prop['owner_state'])
        if prop['owner_zip']:
            contact_parts.append(str(prop['owner_zip']))
        contact_info = ', '.join(contact_parts)

        row_data = [
            idx,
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
            last_sale if last_sale > 0 else None,
            gain if gain > 0 else None,
            tax_savings if tax_savings > 0 else None,
            commission,
            prop['property_type'] or '',
            prop['year_built'] or '',
            prop['square_feet'] or '',
            signals_str,
            prop['parcel_id'],
            contact_info
        ]

        for col_num, cell_value in enumerate(row_data, 1):
            cell = ws_top.cell(row=row_num, column=col_num)
            cell.value = cell_value
            cell.border = border

            # Apply priority color to entire row
            if col_num == 3:  # Priority column
                cell.fill = row_fill

            # Format numbers
            if col_num in [11, 12, 13, 14, 15]:  # Value columns
                if cell_value:
                    cell.number_format = '$#,##0'
            elif col_num == 18:  # Square feet
                if cell_value:
                    cell.number_format = '#,##0'

    # Set column widths for top 100
    ws_top.column_dimensions['A'].width = 6   # Rank
    ws_top.column_dimensions['B'].width = 8   # Score
    ws_top.column_dimensions['C'].width = 10  # Priority
    ws_top.column_dimensions['D'].width = 35  # Owner Name
    ws_top.column_dimensions['E'].width = 12  # Owner Type
    ws_top.column_dimensions['F'].width = 30  # Property Address
    ws_top.column_dimensions['G'].width = 15  # City
    ws_top.column_dimensions['H'].width = 15  # County
    ws_top.column_dimensions['I'].width = 8   # State
    ws_top.column_dimensions['J'].width = 10  # ZIP
    ws_top.column_dimensions['K'].width = 15  # Current Value
    ws_top.column_dimensions['L'].width = 15  # Last Sale
    ws_top.column_dimensions['M'].width = 15  # Gain
    ws_top.column_dimensions['N'].width = 15  # Tax Savings
    ws_top.column_dimensions['O'].width = 15  # Commission
    ws_top.column_dimensions['P'].width = 20  # Property Type
    ws_top.column_dimensions['Q'].width = 10  # Year Built
    ws_top.column_dimensions['R'].width = 12  # Square Feet
    ws_top.column_dimensions['S'].width = 40  # Signals
    ws_top.column_dimensions['T'].width = 15  # Parcel ID
    ws_top.column_dimensions['U'].width = 35  # Contact Info

    ws_top.freeze_panes = 'A2'
    ws_top.auto_filter.ref = ws_top.dimensions

    # Sheet 2: All Scored Properties
    print("Writing all scored properties...")
    ws_all = wb.create_sheet("All Scored Properties")

    # Write headers
    for col_num, header in enumerate(headers_top, 1):
        cell = ws_all.cell(row=1, column=col_num)
        cell.value = header
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
        cell.border = border

    ws_all.row_dimensions[1].height = 30

    # Write all scored data
    for idx, prop in enumerate(scored_properties, 1):
        row_num = idx + 1

        value = prop['market_value'] or prop['assessed_value'] or 0
        last_sale = prop['last_sale_price'] or 0
        gain = (value - last_sale) if last_sale > 0 else 0
        tax_savings = int(gain * 0.30) if gain > 0 else 0
        commission = int(value * 0.03) if value > 0 else 0

        if prop['score'] >= 70:
            priority = 'HIGH'
        elif prop['score'] >= 50:
            priority = 'MEDIUM'
        else:
            priority = 'LOW'

        signals_str = ' | '.join(prop['signals'])

        contact_parts = []
        if prop['owner_address']:
            contact_parts.append(prop['owner_address'])
        if prop['owner_city']:
            contact_parts.append(prop['owner_city'])
        if prop['owner_state']:
            contact_parts.append(prop['owner_state'])
        if prop['owner_zip']:
            contact_parts.append(str(prop['owner_zip']))
        contact_info = ', '.join(contact_parts)

        row_data = [
            idx,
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
            last_sale if last_sale > 0 else None,
            gain if gain > 0 else None,
            tax_savings if tax_savings > 0 else None,
            commission,
            prop['property_type'] or '',
            prop['year_built'] or '',
            prop['square_feet'] or '',
            signals_str,
            prop['parcel_id'],
            contact_info
        ]

        for col_num, cell_value in enumerate(row_data, 1):
            cell = ws_all.cell(row=row_num, column=col_num)
            cell.value = cell_value
            cell.border = border

            if col_num in [11, 12, 13, 14, 15]:
                if cell_value:
                    cell.number_format = '$#,##0'
            elif col_num == 18:
                if cell_value:
                    cell.number_format = '#,##0'

        if row_num % 5000 == 0:
            print(f"  Written {row_num-1:,} properties...")

    # Copy column widths
    for col in range(1, 22):
        ws_all.column_dimensions[get_column_letter(col)].width = ws_top.column_dimensions[get_column_letter(col)].width

    ws_all.freeze_panes = 'A2'
    ws_all.auto_filter.ref = ws_all.dimensions

    # Sheet 3: Summary
    print("Creating summary sheet...")
    ws_summary = wb.create_sheet("Summary", 0)

    high_priority = len([p for p in scored_properties if p['score'] >= 70])
    medium_priority = len([p for p in scored_properties if 50 <= p['score'] < 70])
    low_priority = len([p for p in scored_properties if p['score'] < 50])

    llc_count = len([p for p in scored_properties if p['owner_type'] == 'llc'])
    trust_count = len([p for p in scored_properties if p['owner_type'] == 'trust'])
    corp_count = len([p for p in scored_properties if p['owner_type'] == 'corporation'])

    total_value = sum([(p['market_value'] or p['assessed_value'] or 0) for p in scored_properties])
    avg_value = total_value / len(scored_properties) if scored_properties else 0
    avg_score = sum([p['score'] for p in scored_properties]) / len(scored_properties) if scored_properties else 0

    # Top 10 opportunities
    top_10 = scored_properties[:10]
    top_10_value = sum([(p['market_value'] or p['assessed_value'] or 0) for p in top_10])

    summary_data = [
        ['1031 EXCHANGE SCORED OPPORTUNITIES', ''],
        ['Generated: ' + datetime.now().strftime('%Y-%m-%d %H:%M:%S'), ''],
        ['', ''],
        ['SCORING SUMMARY', ''],
        ['Total Properties Scored', f'{len(scored_properties):,}'],
        ['Average Score', f'{avg_score:.1f}/100'],
        ['', ''],
        ['PRIORITY BREAKDOWN', ''],
        ['🔴 HIGH Priority (70+)', f'{high_priority:,}'],
        ['🟡 MEDIUM Priority (50-69)', f'{medium_priority:,}'],
        ['⚪ LOW Priority (<50)', f'{low_priority:,}'],
        ['', ''],
        ['INVESTOR TYPES', ''],
        ['LLC-Owned', f'{llc_count:,}'],
        ['Trust-Owned', f'{trust_count:,}'],
        ['Corporation-Owned', f'{corp_count:,}'],
        ['Total Investor-Owned', f'{llc_count + trust_count + corp_count:,}'],
        ['', ''],
        ['PORTFOLIO VALUE', ''],
        ['Total Value', f'${total_value:,.0f}'],
        ['Average Value', f'${avg_value:,.0f}'],
        ['Top 10 Combined Value', f'${top_10_value:,.0f}'],
        ['', ''],
        ['ACTION ITEMS', ''],
        ['1. Focus on HIGH priority (70+) properties first', ''],
        ['2. Review top 100 opportunities sheet', ''],
        ['3. Contact owners with tax savings pitch', ''],
        ['4. Expected conversion: 2-5% of contacted', ''],
        ['5. Average commission: $15,000-$50,000', ''],
    ]

    for row_num, row_data in enumerate(summary_data, 1):
        for col_num, value in enumerate(row_data, 1):
            cell = ws_summary.cell(row=row_num, column=col_num)
            cell.value = value

            if row_num == 1:
                cell.font = Font(name='Arial', size=16, bold=True, color='366092')
            elif value in ['SCORING SUMMARY', 'PRIORITY BREAKDOWN', 'INVESTOR TYPES', 'PORTFOLIO VALUE', 'ACTION ITEMS']:
                cell.font = Font(name='Arial', size=12, bold=True, color='366092')
            elif col_num == 1 and row_num > 3:
                cell.font = Font(name='Arial', size=10, bold=True)

    ws_summary.column_dimensions['A'].width = 40
    ws_summary.column_dimensions['B'].width = 25

    # Save workbook
    print()
    print("Saving Excel file...")
    wb.save(OUTPUT_PATH)

    print()
    print("="*80)
    print("✅ SCORED PROPERTIES EXCEL EXPORT COMPLETE")
    print("="*80)
    print()
    print(f"File: {OUTPUT_PATH}")
    print(f"Sheets: 3 (Summary + Top 100 + All Scored)")
    print(f"Properties: {len(scored_properties):,}")
    print()
    print("Priority Breakdown:")
    print(f"  🔴 HIGH (70+): {high_priority:,}")
    print(f"  🟡 MEDIUM (50-69): {medium_priority:,}")
    print(f"  ⚪ LOW (<50): {low_priority:,}")
    print()
    print("Features:")
    print("  ✅ Color-coded by priority (green/yellow/red)")
    print("  ✅ Calculated tax savings & commission")
    print("  ✅ Top signals for each property")
    print("  ✅ Contact information included")
    print("  ✅ Ranked by score (best first)")
    print("  ✅ Summary statistics")
    print()
    print("🚀 Ready to start calling!")
    print()


if __name__ == '__main__':
    export_scored_to_excel()
