/**
 * TAX LIEN & TAX DEED VERIFIED DATA COLLECTION SYSTEM
 *
 * This system creates an Excel workbook for tracking verified tax lien/deed data
 * across all US counties with verification status and confidence scoring.
 */

const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

// Load existing county data (handle NaN values)
const rawData = fs.readFileSync(
  path.join(__dirname, 'handson-tax-liens/all-counties.json'),
  'utf8'
);
const cleanedData = rawData.replace(/:\s*NaN/g, ': null');
const countiesData = JSON.parse(cleanedData);

async function createVerifiedDataWorkbook() {
  const workbook = new ExcelJS.Workbook();

  // ===== WORKSHEET 1: MASTER DATA =====
  const masterSheet = workbook.addWorksheet('Master Data', {
    views: [{ state: 'frozen', ySplit: 1 }]
  });

  // Define columns with proper formatting
  masterSheet.columns = [
    { header: 'County', key: 'county', width: 20 },
    { header: 'State', key: 'state', width: 8 },
    { header: 'State Name', key: 'stateName', width: 15 },
    { header: 'Lien/Deed', key: 'regime', width: 12 },

    // VERIFICATION STATUS
    { header: 'Verified', key: 'verified', width: 10 },
    { header: 'Confidence', key: 'confidence', width: 12 },
    { header: 'Last Verified', key: 'lastVerified', width: 15 },
    { header: 'Verified By', key: 'verifiedBy', width: 15 },
    { header: 'Data Source', key: 'dataSource', width: 30 },

    // AUCTION INFORMATION
    { header: 'Next Auction Date', key: 'auctionDate', width: 20 },
    { header: 'Auction Frequency', key: 'auctionFrequency', width: 18 },
    { header: 'Auction Type', key: 'auctionType', width: 15 },
    { header: 'Auction Location', key: 'auctionLocation', width: 30 },
    { header: 'Auction Website', key: 'auctionWebsite', width: 40 },
    { header: 'Registration Deadline', key: 'registrationDeadline', width: 20 },
    { header: 'Registration Required?', key: 'registrationRequired', width: 20 },

    // FINANCIAL TERMS
    { header: 'Interest Rate', key: 'interestRate', width: 15 },
    { header: 'Penalty Rate', key: 'penaltyRate', width: 15 },
    { header: 'Redemption Period', key: 'redemptionPeriod', width: 18 },
    { header: 'Minimum Bid', key: 'minimumBid', width: 30 },
    { header: 'Deposit Required', key: 'depositRequired', width: 30 },
    { header: 'Payment Methods', key: 'paymentMethods', width: 30 },

    // CONTACT INFORMATION
    { header: 'Phone', key: 'phone', width: 18 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Treasurer Website', key: 'website', width: 40 },
    { header: 'Mailing Address', key: 'mailingAddress', width: 40 },

    // SPECIAL RULES
    { header: 'Special Rules', key: 'specialRules', width: 50 },
    { header: 'Notes', key: 'notes', width: 50 },
  ];

  // Style the header row
  const headerRow = masterSheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2E5090' }
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 25;

  // Add data rows for all counties
  countiesData.forEach((county, index) => {
    const row = masterSheet.addRow({
      county: county.County,
      state: county.State,
      stateName: county['State Name'],
      regime: county.Regime,
      verified: 'NO',
      confidence: 'UNVERIFIED',
      lastVerified: '',
      verifiedBy: '',
      dataSource: '',
      auctionDate: '',
      auctionFrequency: county['Auction Frequency'] || '',
      auctionType: county['Auction Type'] || '',
      auctionLocation: '',
      auctionWebsite: '',
      registrationDeadline: '',
      registrationRequired: county['Registration Required'] || '',
      interestRate: county['Interest Rate'] || '',
      penaltyRate: county['Penalty Rate'] || '',
      redemptionPeriod: county['Redemption Period'] || '',
      minimumBid: county['Minimum Bid'] || '',
      depositRequired: county['Deposit Required'] || '',
      paymentMethods: county['Payment Methods'] || '',
      phone: county.Phone || '',
      email: county['Email 1'] || '',
      website: county['Website 1'] || '',
      mailingAddress: county['Mailing Address'] || '',
      specialRules: county['Special Rules'] || '',
      notes: ''
    });

    // Color code verification status
    row.getCell('verified').fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFCCCC' } // Red for unverified
    };

    row.getCell('confidence').fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFCCCC' } // Red for unverified
    };
  });

  // Add filters to all columns
  masterSheet.autoFilter = {
    from: 'A1',
    to: `AB1`
  };

  // ===== WORKSHEET 2: VERIFICATION TRACKER =====
  const trackerSheet = workbook.addWorksheet('Verification Progress');

  trackerSheet.columns = [
    { header: 'State', key: 'state', width: 15 },
    { header: 'Total Counties', key: 'total', width: 15 },
    { header: 'Verified', key: 'verified', width: 12 },
    { header: 'High Confidence', key: 'highConf', width: 18 },
    { header: 'Medium Confidence', key: 'medConf', width: 18 },
    { header: 'Low Confidence', key: 'lowConf', width: 18 },
    { header: 'Unverified', key: 'unverified', width: 12 },
    { header: '% Complete', key: 'pctComplete', width: 15 }
  ];

  // Style tracker header
  const trackerHeader = trackerSheet.getRow(1);
  trackerHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  trackerHeader.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF28A745' }
  };
  trackerHeader.alignment = { vertical: 'middle', horizontal: 'center' };

  // Group by state and add summary rows
  const stateGroups = {};
  countiesData.forEach(county => {
    const state = county['State Name'];
    if (!stateGroups[state]) {
      stateGroups[state] = { total: 0, verified: 0, highConf: 0, medConf: 0, lowConf: 0 };
    }
    stateGroups[state].total++;
  });

  Object.keys(stateGroups).sort().forEach(state => {
    const data = stateGroups[state];
    trackerSheet.addRow({
      state: state,
      total: data.total,
      verified: 0,
      highConf: 0,
      medConf: 0,
      lowConf: 0,
      unverified: data.total,
      pctComplete: '0%'
    });
  });

  // ===== WORKSHEET 3: AUCTION CALENDAR =====
  const calendarSheet = workbook.addWorksheet('Auction Calendar');

  calendarSheet.columns = [
    { header: 'Date', key: 'date', width: 15 },
    { header: 'County', key: 'county', width: 20 },
    { header: 'State', key: 'state', width: 8 },
    { header: 'Type', key: 'type', width: 12 },
    { header: 'Location', key: 'location', width: 30 },
    { header: 'Website', key: 'website', width: 40 },
    { header: 'Registration Deadline', key: 'regDeadline', width: 20 },
    { header: 'Verified', key: 'verified', width: 12 },
    { header: 'Confidence', key: 'confidence', width: 15 }
  ];

  // Style calendar header
  const calHeader = calendarSheet.getRow(1);
  calHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  calHeader.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF6C63FF' }
  };

  // Load existing auction data
  const auctionData = JSON.parse(fs.readFileSync(
    path.join(__dirname, 'handson-tax-liens/bundled-site/auction-dates-consolidated.json'),
    'utf8'
  ));

  Object.values(auctionData.auctions).forEach(auction => {
    const row = calendarSheet.addRow({
      date: new Date(auction.auction_date).toLocaleDateString(),
      county: auction.county,
      state: auction.state,
      type: auction.auction_type,
      location: '',
      website: auction.auction_url,
      regDeadline: auction.registration_deadline ? new Date(auction.registration_deadline).toLocaleDateString() : '',
      verified: auction.confidence === 'confirmed' ? 'YES' : 'PENDING',
      confidence: auction.confidence.toUpperCase()
    });

    // Color code by confidence
    if (auction.confidence === 'confirmed') {
      row.getCell('verified').fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFC6EFCE' } // Green
      };
    }
  });

  // ===== WORKSHEET 4: INSTRUCTIONS =====
  const instructionsSheet = workbook.addWorksheet('Instructions');
  instructionsSheet.getColumn(1).width = 100;

  const instructions = [
    'TAX LIEN & TAX DEED VERIFIED DATA COLLECTION SYSTEM',
    '',
    'PURPOSE:',
    'This workbook helps you systematically collect and verify tax lien/deed auction data for all U.S. counties.',
    '',
    'VERIFICATION LEVELS:',
    '• HIGH CONFIDENCE: Data verified directly from county treasurer website with screenshots/documentation',
    '• MEDIUM CONFIDENCE: Data from reliable third-party source (county phone call, aggregator site)',
    '• LOW CONFIDENCE: Data from secondary sources or outdated information',
    '• UNVERIFIED: No verification completed',
    '',
    'WORKFLOW:',
    '1. Filter Master Data by state',
    '2. Visit county treasurer website (use Website column)',
    '3. Find auction information (dates, rates, rules)',
    '4. Update row with verified data',
    '5. Set Verified = YES',
    '6. Set Confidence level (HIGH/MEDIUM/LOW)',
    '7. Add Data Source (e.g., "County website - https://...")',
    '8. Set Last Verified date (today)',
    '9. Set Verified By (your initials)',
    '',
    'TIPS:',
    '• Start with high-population counties (better ROI)',
    '• Call counties directly if website unclear',
    '• Document EVERYTHING in Data Source column',
    '• Take screenshots and save to Google Drive',
    '• Update Auction Calendar worksheet when you find dates',
    '• Check Verification Progress worksheet to track completion',
    '',
    'DATA SOURCES TO CHECK:',
    '• County treasurer website (look for "tax sale" or "tax lien auction")',
    '• County clerk/recorder website',
    '• State department of revenue',
    '• Aggregator sites: realauction.com, bid4assets.com, civicsource.com',
    '• Direct phone calls to county offices',
    '',
    'REQUIRED FIELDS FOR HIGH CONFIDENCE:',
    '✓ Next Auction Date',
    '✓ Auction Type (online/in-person/hybrid)',
    '✓ Interest/Penalty Rate',
    '✓ Redemption Period',
    '✓ Registration Requirements',
    '✓ County Contact Phone',
    '',
    'Created: ' + new Date().toLocaleDateString(),
    'Total Counties: ' + countiesData.length
  ];

  instructions.forEach((line, index) => {
    const row = instructionsSheet.getRow(index + 1);
    row.getCell(1).value = line;

    if (line.includes('TAX LIEN') || line.includes('PURPOSE:') || line.includes('VERIFICATION') ||
        line.includes('WORKFLOW:') || line.includes('TIPS:') || line.includes('DATA SOURCES:') ||
        line.includes('REQUIRED FIELDS:')) {
      row.font = { bold: true, size: 14, color: { argb: 'FF2E5090' } };
    }
  });

  // Save the workbook
  const filename = `TAX-LIEN-VERIFIED-DATA-${new Date().toISOString().split('T')[0]}.xlsx`;
  const filepath = path.join(__dirname, filename);

  await workbook.xlsx.writeFile(filepath);

  console.log('\n✅ EXCEL WORKBOOK CREATED SUCCESSFULLY!\n');
  console.log('📊 File:', filename);
  console.log('📁 Location:', filepath);
  console.log('\n📈 STATISTICS:');
  console.log(`   • Total Counties: ${countiesData.length}`);
  console.log(`   • Verified Auctions: ${Object.keys(auctionData.auctions).length}`);
  console.log(`   • States: ${Object.keys(stateGroups).length}`);
  console.log(`   • Completion: 0.35% (${Object.keys(auctionData.auctions).length}/${countiesData.length})`);
  console.log('\n🎯 NEXT STEPS:');
  console.log('   1. Open the Excel file');
  console.log('   2. Start with your target state');
  console.log('   3. Follow the Instructions worksheet');
  console.log('   4. Track progress in Verification Progress worksheet');
  console.log('\n');

  return filepath;
}

// Run if called directly
if (require.main === module) {
  createVerifiedDataWorkbook()
    .then(filepath => {
      console.log('Done! Open the file to start collecting data.');
    })
    .catch(error => {
      console.error('Error creating workbook:', error);
      process.exit(1);
    });
}

module.exports = { createVerifiedDataWorkbook };
