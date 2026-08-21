/**
 * ADD COLORADO SCRAPING RESULTS TO EXCEL
 *
 * This script merges the Colorado scraping results into the master Excel workbook
 */

const ExcelJS = require('exceljs');
const fs = require('fs');
const path = require('path');

async function addColoradoToExcel() {
  console.log('🚀 ADDING COLORADO DATA TO EXCEL\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Load the Excel file
  const excelPath = path.join(__dirname, 'TAX-LIEN-VERIFIED-DATA-2026-08-18.xlsx');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(excelPath);

  const masterSheet = workbook.getWorksheet('Master Data');
  if (!masterSheet) {
    throw new Error('Master Data worksheet not found!');
  }

  // Load Colorado scraping results
  const coloradoData = JSON.parse(fs.readFileSync(
    path.join(__dirname, 'colorado-complete-results.json'),
    'utf8'
  ));

  console.log(`📊 Loaded Excel: ${excelPath}`);
  console.log(`📊 Loaded Colorado data: ${coloradoData.counties.length} counties\n`);

  let updatedCount = 0;
  let highConfCount = 0;
  let mediumConfCount = 0;
  let lowConfCount = 0;

  // Process each Colorado county
  coloradoData.counties.forEach(coData => {
    if (!coData.success) return; // Skip failed scrapes

    // Find the county row in Excel
    let foundRow = null;
    masterSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header

      const countyName = row.getCell(1).value; // Column A: County
      const state = row.getCell(2).value;      // Column B: State

      if (countyName === coData.county && state === 'CO') {
        foundRow = row;
      }
    });

    if (!foundRow) {
      console.log(`⚠️  County not found in Excel: ${coData.county}, CO`);
      return;
    }

    // Determine verification status
    let verified = 'NO';
    let confidence = coData.confidence;
    let dataSource = `Automated scraper - ${coData.url} - scraped ${new Date(coData.scrapedAt).toLocaleDateString()}`;

    // Only mark as verified if we have good data
    if (coData.confidence === 'HIGH' || coData.confidence === 'MEDIUM') {
      verified = 'PARTIAL'; // Partial until manually verified
    }

    // Update the row
    foundRow.getCell(5).value = verified;                    // E: Verified
    foundRow.getCell(6).value = confidence;                  // F: Confidence
    foundRow.getCell(7).value = new Date().toLocaleDateString(); // G: Last Verified
    foundRow.getCell(8).value = 'Automated Scraper';         // H: Verified By
    foundRow.getCell(9).value = dataSource;                  // I: Data Source

    // Add auction date if found
    if (coData.findings.auctionDates && coData.findings.auctionDates.length > 0) {
      const firstDate = coData.findings.auctionDates[0].parsed;
      foundRow.getCell(10).value = firstDate; // J: Next Auction Date
    }

    // Add auction website
    if (coData.url) {
      foundRow.getCell(14).value = coData.url; // N: Auction Website
    }

    // Add interest rate if found
    if (coData.findings.interestRates && coData.findings.interestRates.length > 0) {
      const rate = coData.findings.interestRates[0].formatted;
      foundRow.getCell(17).value = rate; // Q: Interest Rate
    }

    // Add phone if found
    if (coData.findings.phones && coData.findings.phones.length > 0) {
      const phone = coData.findings.phones[0];
      if (phone.length === 10 || phone.includes('-')) {
        foundRow.getCell(24).value = phone; // X: Phone
      }
    }

    // Add email if found
    if (coData.findings.emails && coData.findings.emails.length > 0) {
      const email = coData.findings.emails[0];
      if (email.includes('@') && !email.includes('example')) {
        foundRow.getCell(25).value = email; // Y: Email
      }
    }

    // Add notes about findings
    let notes = [];
    if (coData.findings.taxSaleLinks && coData.findings.taxSaleLinks.length > 0) {
      notes.push(`${coData.findings.taxSaleLinks.length} tax sale page(s) found`);
    }
    if (coData.findings.auctionDates && coData.findings.auctionDates.length > 1) {
      notes.push(`${coData.findings.auctionDates.length} auction dates found`);
    }
    if (notes.length > 0) {
      foundRow.getCell(28).value = notes.join('; '); // AB: Notes
    }

    // Color code by confidence
    if (confidence === 'HIGH') {
      foundRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6EFCE' } }; // Green
      foundRow.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6EFCE' } };
      highConfCount++;
    } else if (confidence === 'MEDIUM') {
      foundRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFCC' } }; // Yellow
      foundRow.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFCC' } };
      mediumConfCount++;
    } else {
      foundRow.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFDDDD' } }; // Light red
      foundRow.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFDDDD' } };
      lowConfCount++;
    }

    updatedCount++;

    // Log the update
    const icon = confidence === 'HIGH' ? '🟢' : confidence === 'MEDIUM' ? '🟡' : '🔴';
    console.log(`${icon} Updated: ${coData.county.padEnd(15)} - ${confidence.padEnd(8)} (Score: ${coData.score})`);

    if (coData.findings.auctionDates && coData.findings.auctionDates.length > 0) {
      console.log(`   📅 Auction: ${coData.findings.auctionDates[0].parsed}`);
    }
    if (coData.findings.interestRates && coData.findings.interestRates.length > 0) {
      console.log(`   💰 Interest: ${coData.findings.interestRates[0].formatted}`);
    }
  });

  // Save the updated Excel file
  const newFilename = `TAX-LIEN-VERIFIED-DATA-COLORADO-${new Date().toISOString().split('T')[0]}.xlsx`;
  const newPath = path.join(__dirname, newFilename);

  await workbook.xlsx.writeFile(newPath);

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✅ EXCEL UPDATE COMPLETE!\n');
  console.log('📊 STATISTICS:');
  console.log(`   • Counties Updated: ${updatedCount}`);
  console.log(`   • High Confidence: ${highConfCount}`);
  console.log(`   • Medium Confidence: ${mediumConfCount}`);
  console.log(`   • Low Confidence: ${lowConfCount}\n`);
  console.log('📁 NEW FILE CREATED:');
  console.log(`   ${newFilename}\n`);
  console.log('🎯 NEXT STEPS:');
  console.log('   1. Open the new Excel file');
  console.log('   2. Filter by State = "CO"');
  console.log('   3. Filter by Confidence = "HIGH" or "MEDIUM"');
  console.log('   4. Manually verify the top counties');
  console.log('   5. Change "PARTIAL" to "YES" after verification\n');

  return {
    updatedCount,
    highConfCount,
    mediumConfCount,
    lowConfCount,
    newPath
  };
}

// Run if called directly
if (require.main === module) {
  addColoradoToExcel()
    .then(result => {
      console.log('Done! Open the new Excel file to see Colorado data.');
      process.exit(0);
    })
    .catch(error => {
      console.error('Error:', error);
      process.exit(1);
    });
}

module.exports = { addColoradoToExcel };
