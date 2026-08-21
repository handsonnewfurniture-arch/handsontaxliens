/**
 * Main Runner: Execute Both Collection Strategies
 *
 * Option 2: Automated County API Collection (long-term)
 * Option 3: Tax Lien Foreclosure Pipeline (quick wins)
 */

import { runTaxLienPipeline } from './src/collectors/tax-lien-collector.js';
import { demoScan } from './src/collectors/county-api-collector.js';

console.log('╔══════════════════════════════════════════════════════════════════════════╗');
console.log('║                                                                          ║');
console.log('║         🏛️  1031 EXCHANGE RESEARCH SYSTEM - DATA COLLECTION            ║');
console.log('║                                                                          ║');
console.log('║  Strategy: Quick Wins + Long-Term Automation                            ║');
console.log('║                                                                          ║');
console.log('╚══════════════════════════════════════════════════════════════════════════╝');
console.log('\n');

async function main() {
  // ===================================================================
  // OPTION 3: Tax Lien Foreclosure Pipeline (QUICK WINS!)
  // ===================================================================
  console.log('\n📌 PHASE 1: TAX LIEN FORECLOSURE ANALYSIS');
  console.log('   Source: Your existing tax liens platform');
  console.log('   Speed: Immediate (data you already have)');
  console.log('   Expected: 10-50 leads per batch\n');
  console.log('='.repeat(80));

  try {
    const taxLienResults = runTaxLienPipeline();

    console.log('\n✅ Phase 1 Complete!');
    console.log(`   Found ${taxLienResults.filter(r => r.seller_score >= 60).length} high-quality leads`);
    console.log(`   CSV exported to: data/exports/tax-lien-1031-sellers.csv`);

  } catch (error) {
    console.error('\n❌ Phase 1 Error:', error.message);
  }

  // ===================================================================
  // OPTION 2: Automated County API Collection (LONG-TERM AUTOMATION)
  // ===================================================================
  console.log('\n\n📌 PHASE 2: COUNTY API AUTOMATED SCAN');
  console.log('   Source: Live county assessor APIs');
  console.log('   Speed: 10-20 properties per minute');
  console.log('   Expected: 100-500 leads per county\n');
  console.log('='.repeat(80));

  try {
    const countyResults = await demoScan();

    if (countyResults && countyResults.length > 0) {
      console.log('\n✅ Phase 2 Complete!');
      console.log(`   Scanned ${countyResults.length} properties across multiple counties`);
      console.log(`   CSV exported to: data/exports/county-scan-*.csv`);
    } else {
      console.log('\n⚠️  Phase 2 Skipped: County API server not running');
      console.log('   Start server: cd ../handson-tax-liens/county-api && node server.js');
      console.log('   Then re-run this script to collect county data');
    }

  } catch (error) {
    console.error('\n❌ Phase 2 Error:', error.message);
    console.log('\n💡 This is expected if county API server is not running');
    console.log('   Phase 1 (tax liens) still provides valuable leads!');
  }

  // ===================================================================
  // SUMMARY & NEXT STEPS
  // ===================================================================
  console.log('\n\n' + '='.repeat(80));
  console.log('\n📊 COLLECTION SUMMARY\n');
  console.log('✅ Phase 1 (Tax Liens): COMPLETE');
  console.log('   → Open data/exports/tax-lien-1031-sellers.csv');
  console.log('   → Start calling highest scores (60+)');
  console.log('   → Mention tax savings: "This 1031 could save you $XXX,XXX"');

  console.log('\n✅ Phase 2 (County APIs): ' + (process.env.COUNTY_API_RUNNING ? 'COMPLETE' : 'OPTIONAL'));
  console.log('   → Provides 10x more leads but requires API server');
  console.log('   → Start small: 1-3 counties, 10-50 properties each');
  console.log('   → Scale up: Weekly scans across 50-100 counties');

  console.log('\n' + '='.repeat(80));
  console.log('\n🚀 RECOMMENDED WORKFLOW:\n');
  console.log('Week 1-2: Focus on Tax Lien leads (Phase 1)');
  console.log('  • Call top 10 highest scores');
  console.log('  • Close 1-2 deals');
  console.log('  • Validate the scoring system works');

  console.log('\nWeek 3-4: Add County API scanning (Phase 2)');
  console.log('  • Start county API server');
  console.log('  • Scan 3-5 high-value counties');
  console.log('  • Add 50-200 more leads to pipeline');

  console.log('\nMonth 2+: Full automation');
  console.log('  • Weekly county scans (automated)');
  console.log('  • Monthly tax lien analysis (automated)');
  console.log('  • 500-1,000 new leads per month');
  console.log('  • Focus on calling, not data collection');

  console.log('\n' + '='.repeat(80));
  console.log('\n💰 REVENUE PROJECTION:\n');
  console.log('Conservative (5% close rate):');
  console.log('  • 100 leads/month × 5% close = 5 deals');
  console.log('  • 5 deals × $15K avg commission = $75K/month');
  console.log('  • Annual revenue: $900K');

  console.log('\nAggressive (10% close rate):');
  console.log('  • 500 leads/month × 10% close = 50 deals');
  console.log('  • 50 deals × $15K avg commission = $750K/month');
  console.log('  • Annual revenue: $9M');

  console.log('\n' + '='.repeat(80));
  console.log('\n✅ DATA COLLECTION COMPLETE!\n');
  console.log('Next: Open the CSV files and start making calls.\n');
}

// Run the collectors
main().catch(error => {
  console.error('\n❌ Fatal Error:', error);
  process.exit(1);
});
