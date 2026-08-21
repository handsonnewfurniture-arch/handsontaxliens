#!/usr/bin/env node
/**
 * ============================================================
 *  HANDSON VENTURES — TAX DISTRESS ENGINE v1.0
 * ============================================================
 *  Multi-county delinquent tax / tax lien scraper + redemption
 *  clock calculator. Homeowner-side lead generation.
 *
 *  Pipeline:  ingest -> normalize -> clock -> score -> export
 *  Next stage joins output against the ATTOM connector for
 *  equity / absentee enrichment, then skip trace.
 *
 *  Usage:
 *    node tax-distress-engine.js --all
 *    node tax-distress-engine.js --county=denver-co
 *    node tax-distress-engine.js --verify            (probe all sources, report status)
 *    node tax-distress-engine.js --import=./file.csv --county=elpaso-co
 *    node tax-distress-engine.js --list              (show county registry)
 *
 *  Install:   npm install cheerio csv-parse
 *  Node 18+ (uses built-in fetch)
 * ============================================================
 */

const fs = require("fs");
const path = require("path");
let cheerio, csvParse;
try { cheerio = require("cheerio"); } catch (e) {}
try { csvParse = require("csv-parse/sync"); } catch (e) {}

const OUT_DIR = path.join(__dirname, "output");
const IMPORT_DIR = path.join(__dirname, "imports");
const USER_AGENT = "HandsOnVentures-Research/1.0 (public records research)";
const POLITE_DELAY_MS = 2500; // be a good citizen on county servers

// ============================================================
// STATE RULES — how the distress clock works per state
// ============================================================
// CO: LIEN state. County sells tax lien certificate (Oct/Nov).
//     Owner has 3 years from lien sale date to redeem; after
//     that the certificate holder may apply for a Treasurer's
//     Deed. Distress escalates as deed eligibility approaches.
// WA: DEED (foreclosure) state. County initiates foreclosure
//     ~3 years after taxes become delinquent, then auctions
//     the property itself (usually Dec). No lien certificates.
// ID: DEED state. County may take tax deed 3 years after
//     delinquency entry; commissioners then auction the parcel.
// ============================================================
const STATE_RULES = {
  CO: { type: "lien", clockYears: 3, clockStartsFrom: "lienSaleDate", terminalEvent: "Treasurer's Deed application" },
  WA: { type: "deed", clockYears: 3, clockStartsFrom: "delinquencyDate", terminalEvent: "County foreclosure auction" },
  ID: { type: "deed", clockYears: 3, clockStartsFrom: "delinquencyDate", terminalEvent: "Tax deed to county / commissioners' auction" },
};

// ============================================================
// COUNTY REGISTRY — all counties in the HandsOn target markets
// ============================================================
// adapter types:
//   realauction : {county}.coloradotaxsale.com (RealAuction platform)
//   countyPage  : treasurer page publishing CSV/HTML/PDF lists
//   importOnly  : list must be downloaded manually (or is PDF/newspaper)
//                 -> drop into ./imports/{id}.csv and run --import
// NOTE: every URL here should be re-verified each season with
// --verify; counties move pages and lists publish Sept–Oct.
// ============================================================
const COUNTIES = [
  // ---- Colorado / Denver metro ----
  { id: "denver-co",     state: "CO", county: "Denver",     market: "Denver Metro",     adapter: "countyPage",
    urls: { info: "https://denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Department-of-Finance/Our-Divisions/Treasury/Real-Estate-Delinquent-Taxes-Tax-Lien-Sale" },
    saleMonth: 11, needsVerification: true },
  { id: "adams-co",      state: "CO", county: "Adams",      market: "Denver Metro",     adapter: "realauction",
    urls: { auction: "https://adams.coloradotaxsale.com", info: "https://adamscountyco.gov/our-county/elected-officials/treasurer-public-trustee/treasurer-division/tax-lien-sale/" },
    saleMonth: 10 },
  { id: "arapahoe-co",   state: "CO", county: "Arapahoe",   market: "Denver Metro",     adapter: "realauction",
    urls: { auction: "https://arapahoe.coloradotaxsale.com" }, saleMonth: 11, needsVerification: true },
  { id: "jefferson-co",  state: "CO", county: "Jefferson",  market: "Denver Metro",     adapter: "realauction",
    urls: { auction: "https://jefferson.coloradotaxsale.com" }, saleMonth: 11, needsVerification: true },
  { id: "douglas-co",    state: "CO", county: "Douglas",    market: "Denver Metro",     adapter: "realauction",
    urls: { auction: "https://douglas.coloradotaxsale.com" }, saleMonth: 11, needsVerification: true },
  { id: "broomfield-co", state: "CO", county: "Broomfield", market: "Denver Metro",     adapter: "importOnly",
    urls: { info: "https://www.broomfield.org/" }, saleMonth: 11, needsVerification: true },

  // ---- Colorado / Springs, Boulder, NoCo ----
  { id: "elpaso-co",     state: "CO", county: "El Paso",    market: "Colorado Springs", adapter: "countyPage",
    urls: { info: "https://treasurer.elpasoco.com/tax-lien-sale/", auction: "https://elpaso.coloradotaxsale.com" },
    saleMonth: 10, notes: "Delinquent lists posted every September on treasurer site" },
  { id: "boulder-co",    state: "CO", county: "Boulder",    market: "Boulder",          adapter: "realauction",
    urls: { auction: "https://boulder.coloradotaxsale.com" }, saleMonth: 11, needsVerification: true },
  { id: "larimer-co",    state: "CO", county: "Larimer",    market: "Fort Collins",     adapter: "realauction",
    urls: { auction: "https://larimer.coloradotaxsale.com" }, saleMonth: 11, needsVerification: true },
  { id: "weld-co",       state: "CO", county: "Weld",       market: "Fort Collins",     adapter: "realauction",
    urls: { auction: "https://weld.coloradotaxsale.com" }, saleMonth: 11, needsVerification: true },

  // ---- Washington (deed state) ----
  { id: "spokane-wa",    state: "WA", county: "Spokane",    market: "Spokane",          adapter: "countyPage",
    urls: { info: "https://www.spokanecounty.org/275/Tax-Title-Foreclosure" },
    saleMonth: 12, needsVerification: true,
    notes: "County forecloses ~3yrs delinquent; Dec auction. Pre-foreclosure list = the lead source." },

  // ---- Idaho panhandle (deed state) ----
  { id: "bonner-id",     state: "ID", county: "Bonner",     market: "Sandpoint",        adapter: "countyPage",
    urls: { info: "https://www.bonnercountyid.gov/Treasurer" },
    saleMonth: null, needsVerification: true,
    notes: "Tax deed after 3yrs delinquency; watch commissioners' agendas for deed hearings." },
  { id: "kootenai-id",   state: "ID", county: "Kootenai",   market: "Spokane/CDA",      adapter: "countyPage",
    urls: { info: "https://www.kcgov.us/172/Treasurer" },
    saleMonth: null, needsVerification: true },
];

// ============================================================
// NORMALIZED LEAD SCHEMA
// ============================================================
function blankLead() {
  return {
    leadId: null,            // {countyId}:{parcelId}
    countyId: null, county: null, state: null, market: null,
    parcelId: null,          // parcel / schedule number
    ownerName: null,
    situsAddress: null,      // property address
    mailingAddress: null,    // owner mailing (absentee signal if != situs)
    amountDue: null,         // total delinquent (tax + interest + fees)
    taxYearsDelinquent: [],  // e.g. [2023, 2024, 2025]
    lienSaleDate: null,      // CO: date certificate sold (ISO)
    delinquencyDate: null,   // WA/ID: date taxes first delinquent (ISO)
    deedEligibilityDate: null,
    monthsToDeedEligibility: null,
    distressStage: null,     // WATCH | WARM | HOT | CRITICAL
    absenteeFlag: null,      // set here if mailing != situs; ATTOM confirms
    score: null,
    sourceUrl: null,
    scrapedAt: new Date().toISOString(),
    enrichment: { attom: null, skipTrace: null }, // filled downstream
  };
}

// ============================================================
// REDEMPTION / DEED CLOCK
// ============================================================
function computeClock(lead) {
  const rules = STATE_RULES[lead.state];
  if (!rules) return lead;

  let startDate = rules.clockStartsFrom === "lienSaleDate" ? lead.lienSaleDate : lead.delinquencyDate;

  // Fallback: infer from oldest delinquent tax year.
  // CO liens for tax year N sell in fall of N+1.
  // WA/ID delinquency for tax year N effectively begins in N+1.
  if (!startDate && lead.taxYearsDelinquent.length) {
    const oldest = Math.min(...lead.taxYearsDelinquent);
    startDate = `${oldest + 1}-11-01`;
    lead._clockInferred = true;
  }
  if (!startDate) return lead;

  const start = new Date(startDate);
  const deedDate = new Date(start);
  deedDate.setFullYear(deedDate.getFullYear() + rules.clockYears);
  lead.deedEligibilityDate = deedDate.toISOString().slice(0, 10);

  const months = (deedDate - new Date()) / (1000 * 60 * 60 * 24 * 30.44);
  lead.monthsToDeedEligibility = Math.round(months * 10) / 10;

  // Distress staging
  if (months <= 0)       lead.distressStage = "CRITICAL"; // deed eligible NOW
  else if (months <= 6)  lead.distressStage = "HOT";
  else if (months <= 18) lead.distressStage = "WARM";
  else                   lead.distressStage = "WATCH";
  return lead;
}

// ============================================================
// SCORING v1 (pre-enrichment)
// Full score lands after ATTOM join (equity, absentee, value).
// ============================================================
function scoreLead(lead) {
  let s = 0;
  const stagePts = { CRITICAL: 50, HOT: 40, WARM: 20, WATCH: 5 };
  s += stagePts[lead.distressStage] || 0;
  if (lead.taxYearsDelinquent.length >= 2) s += 15;           // multi-year = sustained distress
  if (lead.amountDue && lead.amountDue > 5000) s += 10;       // bigger hole
  if (lead.absenteeFlag) s += 15;                              // mailing != situs
  if (lead.ownerName && /llc|inc|trust|corp/i.test(lead.ownerName)) s -= 10; // entities less "homeowner"
  lead.score = Math.max(0, Math.min(100, s));
  return lead;
}

// ============================================================
// ADAPTERS
// ============================================================
async function politeFetch(url) {
  await new Promise(r => setTimeout(r, POLITE_DELAY_MS));
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" });
  return res;
}

// --- realauction: {county}.coloradotaxsale.com -------------
// The advertised-liens list is typically public in the run-up
// to the sale (Sept–Nov). Off-season the site may be dormant —
// verify mode reports that. Many lists sit behind an ASP.NET
// front end; if the auto-parse finds nothing, download the
// advertised list manually and use --import.
async function adapterRealauction(c) {
  const res = await politeFetch(c.urls.auction);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  if (!cheerio) throw new Error("cheerio not installed (npm install cheerio)");
  const $ = cheerio.load(html);
  const leads = [];
  // Generic table sweep — RealAuction list pages render parcel rows in tables.
  $("table tr").each((i, tr) => {
    const cells = $(tr).find("td").map((j, td) => $(td).text().trim()).get();
    if (cells.length < 3) return;
    const parcel = cells.find(v => /^[A-Z0-9\-\.]{6,}$/i.test(v.replace(/\s/g, "")));
    const amount = cells.map(v => parseMoney(v)).find(v => v !== null);
    if (!parcel || amount === null) return;
    const lead = blankLead();
    lead.countyId = c.id; lead.county = c.county; lead.state = c.state; lead.market = c.market;
    lead.parcelId = parcel;
    lead.ownerName = cells.find(v => /[a-z]/i.test(v) && v !== parcel && !parseMoney(v)) || null;
    lead.amountDue = amount;
    lead.sourceUrl = c.urls.auction;
    lead.leadId = `${c.id}:${parcel}`;
    leads.push(lead);
  });
  return leads;
}

// --- countyPage: treasurer info page -----------------------
// Scans the page for links to CSV/XLSX/PDF delinquent lists.
// CSVs are pulled and parsed; PDF/XLSX links are reported for
// manual download -> --import.
async function adapterCountyPage(c) {
  const res = await politeFetch(c.urls.info);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  if (!cheerio) throw new Error("cheerio not installed");
  const $ = cheerio.load(html);
  const fileLinks = [];
  $("a[href]").each((i, a) => {
    const href = $(a).attr("href");
    const text = $(a).text().toLowerCase();
    if (/\.(csv|xlsx?|pdf)(\?|$)/i.test(href) &&
        /(delinquen|tax.?(lien|sale|foreclos)|advertis)/i.test(text + " " + href)) {
      fileLinks.push(new URL(href, c.urls.info).href);
    }
  });
  const leads = [];
  for (const link of fileLinks) {
    if (/\.csv/i.test(link)) {
      const fres = await politeFetch(link);
      if (fres.ok) leads.push(...parseDelinquentCsv(await fres.text(), c, link));
    } else {
      console.log(`  [${c.id}] non-CSV list found (manual download -> --import): ${link}`);
    }
  }
  if (!fileLinks.length) console.log(`  [${c.id}] no list links found on info page — check ${c.urls.info}`);
  return leads;
}

// --- importOnly / --import: local CSV ----------------------
function adapterImport(c, filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return parseDelinquentCsv(raw, c, `import:${path.basename(filePath)}`);
}

// ============================================================
// CSV PARSING — tolerant header mapping across county formats
// ============================================================
const HEADER_MAP = {
  parcelId:       [/parcel/i, /schedule/i, /account/i, /apn/i],
  ownerName:      [/owner/i, /name/i, /taxpayer/i],
  situsAddress:   [/situs/i, /property.?add/i, /location/i],
  mailingAddress: [/mail/i],
  amountDue:      [/amount/i, /total.?due/i, /tax.?due/i, /balance/i],
  taxYear:        [/tax.?year/i, /year/i],
  lienSaleDate:   [/sale.?date/i, /lien.?date/i],
};

function mapHeader(header) {
  for (const [field, patterns] of Object.entries(HEADER_MAP)) {
    if (patterns.some(p => p.test(header))) return field;
  }
  return null;
}

function parseDelinquentCsv(raw, c, sourceUrl) {
  if (!csvParse) throw new Error("csv-parse not installed (npm install csv-parse)");
  let rows;
  try {
    rows = csvParse.parse(raw, { columns: true, skip_empty_lines: true, relax_column_count: true });
  } catch (e) {
    console.log(`  [${c.id}] CSV parse failed: ${e.message}`);
    return [];
  }
  const leads = [];
  for (const row of rows) {
    const lead = blankLead();
    lead.countyId = c.id; lead.county = c.county; lead.state = c.state; lead.market = c.market;
    lead.sourceUrl = sourceUrl;
    for (const [header, value] of Object.entries(row)) {
      const field = mapHeader(header);
      if (!field || value == null || value === "") continue;
      if (field === "amountDue") lead.amountDue = parseMoney(String(value));
      else if (field === "taxYear") {
        const y = parseInt(String(value).slice(0, 4), 10);
        if (y > 1990) lead.taxYearsDelinquent.push(y);
      }
      else if (field === "lienSaleDate") lead.lienSaleDate = toIsoDate(String(value));
      else if (!lead[field]) lead[field] = String(value).trim();
    }
    if (!lead.parcelId) continue;
    lead.leadId = `${c.id}:${lead.parcelId}`;
    if (lead.mailingAddress && lead.situsAddress &&
        normAddr(lead.mailingAddress) !== normAddr(lead.situsAddress)) {
      lead.absenteeFlag = true;
    }
    leads.push(lead);
  }
  return leads;
}

// ============================================================
// HELPERS
// ============================================================
function parseMoney(s) {
  const m = String(s).replace(/[,$\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(m) ? parseFloat(m) : null;
}
function toIsoDate(s) {
  const d = new Date(s);
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
}
function normAddr(a) {
  return String(a).toLowerCase().replace(/[^a-z0-9]/g, "");
}
function dedupe(leads) {
  const seen = new Map();
  for (const l of leads) {
    const prev = seen.get(l.leadId);
    if (!prev || (l.taxYearsDelinquent.length > prev.taxYearsDelinquent.length)) seen.set(l.leadId, l);
  }
  return [...seen.values()];
}

// ============================================================
// ATTOM ENRICHMENT — lives in ./attom-enrich.js
// Runs with --enrich (real API, needs ATTOM_API_KEY) or
// --enrich --mock (fake data, offline testing). Enriches
// HOT/CRITICAL leads only by default; results cached on disk.
// ============================================================
async function enrichWithAttom(leads, opts) {
  try {
    const attom = require("./attom-enrich");
    return attom.enrichWithAttom(leads, opts);
  } catch (e) {
    console.log(`  [attom] module unavailable (${e.message}) — skipping enrichment`);
    return leads;
  }
}

// ============================================================
// EXPORT
// ============================================================
function exportLeads(leads, label) {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const jsonPath = path.join(OUT_DIR, `leads-${label}-${stamp}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(leads, null, 2));

  const cols = ["leadId","market","county","state","parcelId","ownerName","situsAddress","mailingAddress",
    "amountDue","taxYearsDelinquent","lienSaleDate","deedEligibilityDate","monthsToDeedEligibility",
    "distressStage","absenteeFlag","equityEstimate","equityRatio","score","sourceUrl"];
  const csv = [cols.join(",")].concat(leads.map(l =>
    cols.map(cn => {
      let v = l[cn];
      if (Array.isArray(v)) v = v.join("|");
      if (v == null) v = "";
      v = String(v).replace(/"/g, '""');
      return /[",\n]/.test(v) ? `"${v}"` : v;
    }).join(",")
  )).join("\n");
  const csvPath = path.join(OUT_DIR, `leads-${label}-${stamp}.csv`);
  fs.writeFileSync(csvPath, csv);
  console.log(`\n  Exported ${leads.length} leads -> ${jsonPath}\n                          -> ${csvPath}`);
}

// ============================================================
// VERIFY MODE — probe every county source, report status
// ============================================================
async function verifyAll() {
  console.log("\nSOURCE VERIFICATION\n" + "=".repeat(60));
  for (const c of COUNTIES) {
    for (const [kind, url] of Object.entries(c.urls)) {
      try {
        const res = await politeFetch(url);
        console.log(`  ${res.ok ? "OK  " : "FAIL"} [${c.id}] ${kind}: ${url} (${res.status})`);
      } catch (e) {
        console.log(`  ERR  [${c.id}] ${kind}: ${url} (${e.message})`);
      }
    }
  }
  console.log("\nCounties flagged needsVerification: " +
    COUNTIES.filter(c => c.needsVerification).map(c => c.id).join(", "));
}

// ============================================================
// MAIN
// ============================================================
async function runCounty(c, importFile) {
  console.log(`\n[${c.id}] ${c.county} County, ${c.state} — adapter: ${importFile ? "import" : c.adapter}`);
  let leads = [];
  try {
    if (importFile)                      leads = adapterImport(c, importFile);
    else if (c.adapter === "realauction") leads = await adapterRealauction(c);
    else if (c.adapter === "countyPage")  leads = await adapterCountyPage(c);
    else if (c.adapter === "importOnly")  {
      const f = path.join(IMPORT_DIR, `${c.id}.csv`);
      if (fs.existsSync(f)) leads = adapterImport(c, f);
      else console.log(`  import-only county — drop list at ${f}`);
    }
  } catch (e) {
    console.log(`  scrape failed: ${e.message}`);
  }
  leads = dedupe(leads).map(computeClock).map(scoreLead);
  const stages = leads.reduce((a, l) => (a[l.distressStage] = (a[l.distressStage] || 0) + 1, a), {});
  console.log(`  ${leads.length} leads | stages: ${JSON.stringify(stages)}`);
  return leads;
}

(async () => {
  const args = Object.fromEntries(process.argv.slice(2).map(a => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }));

  if (args.list) {
    for (const c of COUNTIES) console.log(`  ${c.id.padEnd(14)} ${c.market.padEnd(18)} ${c.adapter}${c.needsVerification ? "  (verify)" : ""}`);
    return;
  }
  if (args.verify) return verifyAll();

  let targets = COUNTIES;
  if (args.county) {
    targets = COUNTIES.filter(c => c.id === args.county);
    if (!targets.length) return console.log(`Unknown county id: ${args.county} (use --list)`);
  } else if (!args.all && !args.import) {
    return console.log("Usage: --all | --county=<id> | --verify | --list | --import=<file> --county=<id>");
  }

  let all = [];
  for (const c of targets) {
    all.push(...await runCounty(c, args.import && targets.length === 1 ? args.import : null));
  }
  if (args.enrich) all = await enrichWithAttom(all, { mock: !!args.mock });
  all.sort((a, b) => b.score - a.score);
  exportLeads(all, args.county || "all");

  const hot = all.filter(l => ["HOT", "CRITICAL"].includes(l.distressStage));
  console.log(`\n  TOP OF FUNNEL: ${hot.length} HOT/CRITICAL leads ready for ATTOM enrichment + skip trace`);
})();
