#!/usr/bin/env python3
"""
Export All Property Data to Excel
Creates a formatted Excel workbook with all scraped properties
"""

import sqlite3
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from datetime import datetime

DB_PATH = '../data/properties.db'
OUTPUT_PATH = '../data/exports/ALL-PROPERTIES-DATA.xlsx'

def export_to_excel():
    """Export all properties to formatted Excel file"""

    print("📊 EXPORTING ALL PROPERTIES TO EXCEL")
    print("="*80)
    print()

    # Connect to database
    print("Connecting to database...")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Get all properties
    print("Querying all properties...")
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
            land_use,
            year_built,
            square_feet,
            bedrooms,
            bathrooms,
            lot_size,
            annual_tax,
            tax_year,
            delinquent,
            source_url,
            scraped_at,
            verified,
            data_quality
        FROM properties
        ORDER BY state, county, market_value DESC
    ''')

    properties = cursor.fetchall()
    conn.close()

    print(f"Found {len(properties):,} properties")
    print()

    # Create workbook
    print("Creating Excel workbook...")
    wb = Workbook()
    ws = wb.active
    ws.title = "All Properties"

    # Define headers
    headers = [
        'Parcel ID',
        'County',
        'State',
        'Property Address',
        'City',
        'ZIP',
        'Owner Name',
        'Owner Type',
        'Owner Address',
        'Owner City',
        'Owner State',
        'Owner ZIP',
        'Market Value',
        'Assessed Value',
        'Land Value',
        'Improvement Value',
        'Last Sale Price',
        'Last Sale Date',
        'Property Type',
        'Land Use',
        'Year Built',
        'Square Feet',
        'Bedrooms',
        'Bathrooms',
        'Lot Size',
        'Annual Tax',
        'Tax Year',
        'Delinquent',
        'Source URL',
        'Scraped At',
        'Verified',
        'Data Quality'
    ]

    # Style definitions
    header_font = Font(name='Arial', size=11, bold=True, color='FFFFFF')
    header_fill = PatternFill(start_color='366092', end_color='366092', fill_type='solid')
    header_alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)

    border = Border(
        left=Side(style='thin', color='CCCCCC'),
        right=Side(style='thin', color='CCCCCC'),
        top=Side(style='thin', color='CCCCCC'),
        bottom=Side(style='thin', color='CCCCCC')
    )

    # Write headers
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_num)
        cell.value = header
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
        cell.border = border

    # Set header row height
    ws.row_dimensions[1].height = 30

    # Write data
    print("Writing property data...")
    for row_num, prop in enumerate(properties, 2):
        for col_num, value in enumerate(prop, 1):
            cell = ws.cell(row=row_num, column=col_num)
            cell.value = value
            cell.border = border

            # Format specific columns
            if col_num in [13, 14, 15, 16, 17, 26]:  # Value columns
                if value:
                    cell.number_format = '$#,##0'
            elif col_num == 21:  # Year Built
                if value:
                    cell.number_format = '0'
            elif col_num == 22:  # Square Feet
                if value:
                    cell.number_format = '#,##0'

        # Progress update
        if row_num % 5000 == 0:
            print(f"  Written {row_num-1:,} properties...")

    # Auto-size columns
    print("Formatting columns...")
    for col_num in range(1, len(headers) + 1):
        column_letter = get_column_letter(col_num)

        # Set column widths
        if col_num == 1:  # Parcel ID
            ws.column_dimensions[column_letter].width = 15
        elif col_num in [2, 3]:  # County, State
            ws.column_dimensions[column_letter].width = 12
        elif col_num in [4, 7, 9]:  # Addresses
            ws.column_dimensions[column_letter].width = 30
        elif col_num in [5, 10]:  # Cities
            ws.column_dimensions[column_letter].width = 15
        elif col_num in [6, 12]:  # ZIP codes
            ws.column_dimensions[column_letter].width = 10
        elif col_num == 8:  # Owner Type
            ws.column_dimensions[column_letter].width = 12
        elif col_num in [13, 14, 15, 16, 17]:  # Value columns
            ws.column_dimensions[column_letter].width = 15
        elif col_num == 29:  # Source URL
            ws.column_dimensions[column_letter].width = 40
        else:
            ws.column_dimensions[column_letter].width = 12

    # Freeze header row
    ws.freeze_panes = 'A2'

    # Add filters
    ws.auto_filter.ref = ws.dimensions

    # Create summary sheet
    print("Creating summary sheet...")
    ws_summary = wb.create_sheet("Summary", 0)

    # Summary data
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Get statistics
    cursor.execute('SELECT COUNT(*) FROM properties')
    total_count = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(DISTINCT state) FROM properties')
    state_count = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(DISTINCT county) FROM properties')
    county_count = cursor.fetchone()[0]

    cursor.execute('SELECT SUM(market_value) FROM properties WHERE market_value IS NOT NULL')
    total_value = cursor.fetchone()[0] or 0

    cursor.execute('SELECT AVG(market_value) FROM properties WHERE market_value IS NOT NULL')
    avg_value = cursor.fetchone()[0] or 0

    cursor.execute('SELECT COUNT(*) FROM properties WHERE owner_type = "llc"')
    llc_count = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(*) FROM properties WHERE owner_type = "trust"')
    trust_count = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(*) FROM properties WHERE owner_type = "corporation"')
    corp_count = cursor.fetchone()[0]

    cursor.execute('SELECT COUNT(*) FROM properties WHERE market_value >= 500000')
    high_value_count = cursor.fetchone()[0]

    # Properties by state
    cursor.execute('''
        SELECT state, COUNT(*), SUM(market_value)
        FROM properties
        GROUP BY state
        ORDER BY COUNT(*) DESC
    ''')
    by_state = cursor.fetchall()

    conn.close()

    # Write summary
    summary_data = [
        ['1031 EXCHANGE PROPERTY DATABASE', ''],
        ['Generated: ' + datetime.now().strftime('%Y-%m-%d %H:%M:%S'), ''],
        ['', ''],
        ['OVERVIEW', ''],
        ['Total Properties', f'{total_count:,}'],
        ['States Covered', state_count],
        ['Counties Covered', county_count],
        ['Total Portfolio Value', f'${total_value:,.0f}'],
        ['Average Property Value', f'${avg_value:,.0f}'],
        ['', ''],
        ['OWNER TYPES', ''],
        ['LLC-Owned', f'{llc_count:,}'],
        ['Trust-Owned', f'{trust_count:,}'],
        ['Corporation-Owned', f'{corp_count:,}'],
        ['Total Investor-Owned', f'{llc_count + trust_count + corp_count:,}'],
        ['', ''],
        ['VALUE DISTRIBUTION', ''],
        ['High-Value ($500K+)', f'{high_value_count:,}'],
        ['Percentage High-Value', f'{high_value_count/total_count*100:.1f}%'],
        ['', ''],
        ['PROPERTIES BY STATE', 'Count', 'Total Value'],
    ]

    # Add state breakdown
    for state, count, value in by_state:
        summary_data.append([state, f'{count:,}', f'${value:,.0f}' if value else '$0'])

    # Write summary data
    for row_num, row_data in enumerate(summary_data, 1):
        for col_num, value in enumerate(row_data, 1):
            cell = ws_summary.cell(row=row_num, column=col_num)
            cell.value = value

            # Style title
            if row_num == 1:
                cell.font = Font(name='Arial', size=16, bold=True, color='366092')
            # Style section headers
            elif value in ['OVERVIEW', 'OWNER TYPES', 'VALUE DISTRIBUTION', 'PROPERTIES BY STATE']:
                cell.font = Font(name='Arial', size=12, bold=True, color='366092')
            # Style labels
            elif col_num == 1 and row_num > 3:
                cell.font = Font(name='Arial', size=10, bold=True)

    # Format summary columns
    ws_summary.column_dimensions['A'].width = 30
    ws_summary.column_dimensions['B'].width = 20
    ws_summary.column_dimensions['C'].width = 20

    # Save workbook
    print()
    print("Saving Excel file...")
    wb.save(OUTPUT_PATH)

    print()
    print("="*80)
    print("✅ EXCEL EXPORT COMPLETE")
    print("="*80)
    print()
    print(f"File: {OUTPUT_PATH}")
    print(f"Sheets: 2 (Summary + All Properties)")
    print(f"Properties: {total_count:,}")
    print(f"Size: ~{len(properties) * 0.5 / 1024:.1f} MB")
    print()
    print("Features:")
    print("  ✅ Formatted headers with colors")
    print("  ✅ Auto-sized columns")
    print("  ✅ Frozen header row")
    print("  ✅ Filterable columns")
    print("  ✅ Currency formatting on values")
    print("  ✅ Summary statistics sheet")
    print("  ✅ Properties by state breakdown")
    print()
    print("🚀 Ready to open in Excel!")
    print()


if __name__ == '__main__':
    export_to_excel()
