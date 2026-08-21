# 1031 Exchange Seller/Buyer Research System

> **Identify investment property owners likely to sell, buyers actively seeking replacement properties, and geographic farming opportunities**

**Version:** 1.0.0-alpha
**Status:** Architecture Phase
**Date:** 2026-08-15

---

## What This System Does

This is a **lead generation and research system** that identifies 1031 exchange opportunities BEFORE they happen.

### Core Capabilities

1. **Seller Profiling** - Score property owners 0-100 on likelihood to sell + 1031 suitability
2. **Buyer Identification** - Find investors actively seeking replacement properties
3. **Geographic Analysis** - Rank markets by opportunity concentration
4. **Title Research** - Preliminary ownership/title chain research
5. **Entity Resolution** - Connect related LLCs and portfolio owners
6. **Buyer-Seller Matching** - Match properties to best-fit buyers
7. **Lead Prioritization** - Rank opportunities across 4 pipelines

---

## Distinction from Existing 1031 Exchange Module

**This System (Research/Lead Gen):**
- Identifies POTENTIAL 1031 sellers before they list
- Profiles buyers actively seeking properties
- Generates leads and opportunities
- Research and intelligence platform

**Existing Exchange Hub (Transaction Management):**
- Manages ACTIVE 1031 exchanges in progress
- Deadline tracking (45-day, 180-day)
- Boot calculators, property identification
- Compliance tools for transactions underway

**They work together:**
```
Research System → Identify opportunity → Contact seller →
Close deal → Exchange Hub manages 1031 execution
```

---

## Quick Start

```bash
# Install dependencies
npm install

# Configure
cp .env.example .env
# Edit .env with your data source credentials

# Run research commands
npm run research property "123 Main St, Denver CO"
npm run find-sellers --area "Denver County, CO" --min-score 70
npm run find-buyers --recent-sale 180
npm run match-buyers --property "456 Oak Ave, Chicago IL"
npm run export sellers --format csv
```

---

## System Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for complete technical documentation.

### Directory Structure

```
/src
  /collectors       # Data collection modules
  /scoring          # Scoring engines (seller, buyer, area)
  /research         # Title, entity, portfolio research
  /matching         # Buyer-seller matching
  /pipelines        # Lead management
  /exports          # CSV/Excel/PDF exports
  /cli              # Command-line interface
  /utils            # Logging, caching, rate limiting

/data
  /raw              # Raw data inputs
  /processed        # Processed data
  /exports          # Generated reports
  /cache            # Cached lookups

/config
  scoring.yaml      # Scoring weights (configurable)
  markets.yaml      # Target markets
  sources.yaml      # Data source configs
```

---

## Data Sources

### Currently Integrated (from Tax Liens Platform)

✅ **County Database:** 3,143 U.S. counties with contact info
✅ **County API Adapters:** 6 major counties (LA, Cook, Harris, Maricopa, San Diego, Denver)
✅ **Public Records:** Property transfers, sales history
✅ **Entity Registrations:** State business records

### Planned Integrations

⏳ **Census/BLS Data:** Population, employment trends
⏳ **MLS Data:** Active listings, sold comps (if user has access)
⏳ **Commercial Data Providers:** CoreLogic, ATTOM (if user purchases)

---

## Scoring Methodologies

### Seller Score (0-100)

- **Ownership/Equity (25 pts):** Hold period, appreciation, equity
- **Investor Characteristics (20 pts):** Absentee, entity, portfolio
- **Disposition Signals (25 pts):** Listings, sales, market exits
- **1031 Suitability (20 pts):** Investment property, tax motivation
- **Data Confidence (10 pts):** Source quality, completeness

**Output:**
- Seller Score: 0-100
- 1031 Probability: Low / Medium / High
- Confidence Score: 0-100
- Top 3 signals with evidence

### Buyer Score (0-100)

- **Recent Activity (30 pts):** Dispositions, acquisitions, frequency
- **Portfolio Characteristics (25 pts):** Size, expansion, geography
- **1031 Urgency (25 pts):** Recent sale, deadline proximity
- **Acquisition Criteria (15 pts):** Clear patterns, deal size
- **Data Confidence (5 pts):** Source reliability

### Area Opportunity Score (0-100)

- **Seller Concentration (30 pts):** High equity owners, absentee rate
- **Buyer Activity (25 pts):** Transactions, active buyers
- **Market Fundamentals (25 pts):** Growth, employment, cap rates
- **Investment Attractiveness (15 pts):** Regulations, taxes, insurance
- **Data Quality (5 pts):** Completeness

---

## CLI Commands

### Research Commands

```bash
# Research a specific property
1031-research property "123 Main St, Denver CO"
1031-research property --apn 12345678 --county "Denver County"

# Research an owner/entity
1031-research owner "John Smith"
1031-research entity "ABC Investments LLC"
1031-research portfolio "Smith Family Trust"

# Analyze a geographic area
1031-research area "80202"
1031-research area "Denver County, CO"
1031-research rank-areas "Colorado"
```

### Seller Identification

```bash
# Find high-probability sellers
1031-research find-sellers --area "Denver County" --min-score 70

# Filter by property type
1031-research find-sellers --type multifamily --units-min 10

# Filter by equity
1031-research find-sellers --equity-min 500000

# Rank sellers in a market
1031-research rank-sellers --area "Chicago" --top 50
```

### Buyer Identification

```bash
# Find active buyers in a market
1031-research find-buyers --area "Denver County"

# Find buyers with recent 1031 triggers
1031-research find-1031-buyers --recent-sale 180

# Filter by acquisition criteria
1031-research find-buyers --property-type industrial --price-range 1000000-5000000
```

### Title Research

```bash
# Run title search on a property
1031-research title-search "456 Oak Ave, Chicago IL"
1031-research title-chain --apn 98765432 --county "Cook County"
```

### Matching

```bash
# Find best buyers for a property
1031-research match-buyers --property "789 Elm St, Denver CO"

# Find best properties for a buyer
1031-research match-properties --buyer "XYZ Capital LLC"
```

### Export

```bash
# Export seller leads
1031-research export sellers --format csv --output sellers.csv
1031-research export sellers --min-score 70 --format excel

# Export buyer profiles
1031-research export buyers --format csv

# Export area analysis
1031-research export areas --state "Colorado" --format excel

# Generate property report
1031-research export report --property "123 Main St" --format pdf
```

---

## Data Outputs

### SELLERS.csv

23 fields per seller including:
- Property details (address, APN, type, value)
- Owner information (name, entity, mailing address)
- Ownership history (purchase date, price, years owned)
- Scoring (seller score, 1031 probability, confidence)
- Signals (top 3 disposition indicators with evidence)
- Sources (data provenance, verification status)

### BUYERS.csv

18 fields per buyer including:
- Buyer identification (name, entity, related entities)
- Acquisition preferences (markets, property types, price range)
- Recent activity (acquisitions, dispositions)
- 1031 urgency (recent triggers, deadlines)
- Scoring (buyer score, confidence)

### PROPERTIES.csv

17 fields per property including:
- Property details
- Current owner
- Valuation and equity
- Seller score
- Best buyer match (with match score)
- Research status

### TITLE_RESEARCH.csv

20 fields per property including:
- Ownership chain
- Recorded documents
- Liens and encumbrances
- Entity details
- Verification status

### AREAS.csv

15 fields per area including:
- Geographic identifiers
- Investor concentration metrics
- Buyer/seller opportunities
- Area score and priority ranking

---

## Compliance & Legal

### Data Usage

✅ Only legally accessible public or licensed data
✅ Respects rate limits and ToS
✅ Source attribution for every fact
✅ Verification status labeling

### Disclaimers

⚠️ **NOT legal, tax, or financial advice**
⚠️ **NOT an insured title search**
⚠️ Requires professional verification (title company, CPA, attorney)
⚠️ Research and education tool only

---

## Integration with Existing Systems

### Tax Lien Platform

**Shared Components:**
- County database (3,143 counties)
- County API adapters (6 counties)
- Scraping infrastructure
- Due diligence framework

**Workflow Synergy:**
- Tax lien foreclosure → 1031 seller profile
- OTC acquisition → 1031 exchange opportunity
- Lead pipelines

### Exchange Hub

**Data Flow:**
```
1031 Research → Identify seller (score 85/100)
              ↓
Contact seller → Negotiate deal
              ↓
Exchange Hub → Manage 1031 execution
             → Track 45/180-day deadlines
```

---

## Implementation Status

### Phase 1: Foundation (Current)
- [x] Architecture design
- [x] Directory structure
- [ ] Core utilities (logging, caching, rate limiting)
- [ ] Data schemas
- [ ] Seller scoring engine
- [ ] Buyer profiling engine

### Phase 2: Research Workflows
- [ ] Title search
- [ ] Entity resolution
- [ ] Geographic analysis

### Phase 3: Matching & Pipelines
- [ ] Property-to-buyer matching
- [ ] Lead pipelines (4 types)

### Phase 4: CLI & Exports
- [ ] Command-line interface
- [ ] CSV/Excel/PDF exports

---

## Technology Stack

**Runtime:** Node.js 18+
**Language:** JavaScript (ES6+)
**CLI:** Commander.js
**Data:** Papa Parse (CSV), ExcelJS (Excel)
**HTTP:** Axios
**Scraping:** Cheerio

**Config:** YAML (scoring weights, filters)
**Storage:** JSON files (local), optional SQLite
**Caching:** File-based with TTL

---

## Performance Targets

**Speed:**
- Property research: <30 seconds
- Title search: <2 minutes
- Area analysis: <5 minutes
- Export generation: <10 seconds

**Quality:**
- 90%+ seller scores backed by 3+ sources
- 95%+ ownership verified from county records
- <5% false positive rate on 1031 probability

**Coverage (Month 1):**
- 100 counties
- 1,000+ seller profiles
- 500+ buyer profiles
- 50+ areas analyzed

---

## Questions & Support

### Before We Build

**User needs to decide:**

1. **Data Access:** Do you have MLS access? Licensed data providers?
2. **Priority Markets:** Which states/counties to focus on first?
3. **Interface:** CLI only or add web UI?
4. **Integration:** Standalone or tight coupling with tax liens platform?
5. **Storage:** Local files or add database (SQLite/PostgreSQL)?

### Getting Started

```bash
# Clone/navigate to project
cd /Users/tigermcbride/Desktop/1031-research-system

# Install
npm install

# Configure
cp .env.example .env

# Run
npm run research property "123 Main St, Denver CO"
```

---

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Complete technical architecture
- [SCORING-METHODOLOGY.md](./docs/SCORING-METHODOLOGY.md) - Scoring algorithms
- [DATA-SOURCES.md](./docs/DATA-SOURCES.md) - Data source integration guide
- [API.md](./docs/API.md) - Programmatic API documentation
- [USAGE-GUIDE.md](./docs/USAGE-GUIDE.md) - User guide with examples

---

## License

Proprietary - All Rights Reserved
© 2026 Hands On Tax Liens

---

**Built by:** Tiger McBride (Claude Code)
**Contact:** handsonnewfurniture@gmail.com
**Platform:** Tax Lien Lens / 1031 Exchange Research System
