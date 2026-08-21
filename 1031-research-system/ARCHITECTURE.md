# 1031 Exchange Research System - Architecture Proposal

**Version:** 1.0
**Date:** 2026-08-15
**Status:** PROPOSAL - Awaiting Approval

---

## Executive Summary

This document outlines the architecture for a comprehensive **1031 Exchange Seller/Buyer Research System** that identifies investment property owners likely to sell, buyers actively seeking replacement properties, and geographic farming opportunities.

### Distinction from Existing 1031 Module

**Existing System** (`exchange-hub.html`):
- Manages ACTIVE 1031 exchanges
- Deadline tracking, boot calculators, property identification
- For investors already executing exchanges
- Compliance and education tools

**New System** (this proposal):
- IDENTIFIES potential 1031 sellers BEFORE they list
- PROFILES active buyers seeking replacement properties
- Geographic opportunity mapping
- Title/ownership research pipeline
- Lead generation and prioritization
- Property-to-buyer matching engine

---

## System Architecture

### Directory Structure

```
/Users/tigermcbride/Desktop/1031-research-system/
├── README.md
├── ARCHITECTURE.md (this file)
├── .env.example
├── package.json
│
├── /src
│   ├── /collectors          # Data collection modules
│   │   ├── property.js       # Property data collection
│   │   ├── ownership.js      # Ownership/title data
│   │   ├── transactions.js   # Sales/transfer data
│   │   ├── entities.js       # Entity/LLC research
│   │   └── market.js         # Market data (comps, rents, etc.)
│   │
│   ├── /scoring             # Scoring engines
│   │   ├── seller-score.js   # 0-100 seller probability
│   │   ├── buyer-score.js    # 0-100 buyer probability
│   │   ├── area-score.js     # Geographic opportunity
│   │   └── weights.yaml      # Configurable scoring weights
│   │
│   ├── /research            # Research workflows
│   │   ├── title-search.js   # Title/ownership chain
│   │   ├── entity-resolution.js  # Link related entities
│   │   ├── portfolio-analysis.js # Multi-property owners
│   │   └── due-diligence.js  # Verification workflows
│   │
│   ├── /matching            # Buyer-seller matching
│   │   ├── property-matcher.js   # Match properties to buyers
│   │   ├── criteria-filter.js    # Filter by buyer criteria
│   │   └── scoring.js            # Match score 0-100
│   │
│   ├── /pipelines           # Lead management
│   │   ├── seller-pipeline.js
│   │   ├── buyer-pipeline.js
│   │   ├── property-pipeline.js
│   │   └── area-pipeline.js
│   │
│   ├── /exports             # Data export
│   │   ├── csv-exporter.js
│   │   ├── excel-exporter.js
│   │   ├── pdf-reporter.js
│   │   └── templates/
│   │
│   ├── /utils               # Utilities
│   │   ├── logger.js
│   │   ├── cache.js
│   │   ├── rate-limiter.js
│   │   ├── validators.js
│   │   └── formatters.js
│   │
│   └── /cli                 # Command-line interface
│       ├── index.js
│       ├── commands/
│       │   ├── research.js
│       │   ├── find.js
│       │   ├── rank.js
│       │   ├── match.js
│       │   └── export.js
│       └── interactive.js
│
├── /data
│   ├── /raw                 # Raw data inputs
│   ├── /processed           # Processed data
│   ├── /exports             # CSV/Excel exports
│   └── /cache               # Cached lookups
│
├── /config
│   ├── scoring.yaml         # Scoring weights
│   ├── markets.yaml         # Target markets
│   ├── sources.yaml         # Data source configs
│   └── filters.yaml         # Default filters
│
├── /docs
│   ├── API.md
│   ├── SCORING-METHODOLOGY.md
│   ├── DATA-SOURCES.md
│   └── USAGE-GUIDE.md
│
└── /tests
    ├── unit/
    └── integration/
```

---

## Reusable Infrastructure from Tax Liens Platform

### Existing Assets We Can Leverage

1. **County Database** (`/data/counties.json`)
   - 3,143 U.S. counties
   - Contact information (99.6% phone coverage)
   - Geographic data
   - **Reuse for:** Area analysis, title research sources

2. **County API System** (`/county-api/`)
   - 6 county assessor adapters (LA, Cook, Harris, Maricopa, San Diego, Denver)
   - Property search, parcel lookup, sales history
   - **Reuse for:** Property data collection, ownership research

3. **Scraping Infrastructure** (`/scripts/`)
   - Robust error handling
   - Rate limiting
   - Progress saving
   - **Reuse for:** Data collectors

4. **Due Diligence System** (`/cockpit/due-diligence-hub.html`)
   - Property intelligence framework
   - Title research checklist
   - **Reuse for:** Title/ownership research module

5. **Workflow System** (`/cockpit/workflow-hub.html`)
   - 8-stage investment pipeline
   - Lead prioritization
   - **Reuse for:** Lead management pipelines

---

## Data Schema Design

### SELLERS.csv

```csv
seller_id,property_address,city,state,zip,county,apn,owner_name,entity_name,
ownership_type,mailing_address,purchase_date,years_owned,purchase_price,
estimated_value,estimated_equity,property_type,units,portfolio_size_estimate,
seller_score,probability_1031,confidence_score,signal_1,signal_2,signal_3,
sources,last_verified,notes
```

**Key Fields:**
- `seller_score` (0-100): Composite likelihood of sale
- `probability_1031` (Low/Medium/High): Likelihood of 1031 vs cash sale
- `confidence_score` (0-100): Data quality/reliability

### BUYERS.csv

```csv
buyer_id,buyer_name,entity_name,related_entities,primary_market,target_markets,
property_types,min_price,max_price,typical_deal_size,recent_acquisition_date,
recent_disposition_date,possible_1031_trigger,deadline_45_day,deadline_180_day,
buyer_score,confidence,sources,notes
```

**Key Fields:**
- `buyer_score` (0-100): Acquisition likelihood/activity
- `possible_1031_trigger`: Recent sale creating exchange need
- `deadline_45_day/180_day`: Estimated deadlines (if trigger identified)

### PROPERTIES.csv

```csv
property_id,address,apn,owner,property_type,units,sqft,estimated_value,
last_sale_date,last_sale_price,estimated_equity,seller_score,
best_buyer_match,buyer_match_score,area_score,research_status,sources
```

### TITLE_RESEARCH.csv

```csv
property_id,address,apn,vesting_owner,legal_description,last_deed_date,
deed_type,instrument_number,grantor,grantee,mortgage_lender,
original_mortgage_amount,mortgage_date,recorded_liens,easements,
other_recorded_documents,entity_details,title_confidence,
requires_professional_verification,source,last_checked
```

### AREAS.csv

```csv
area_id,state,county,city,zip,investor_owned_properties,absentee_owner_rate,
median_hold_period,estimated_equity_metric,recent_sales,active_buyers,
seller_opportunities,buyer_opportunities,area_score,priority,
reason_for_priority
```

---

## Scoring Methodologies

### Seller Score (0-100)

**Ownership/Equity (25 points):**
- Long hold period: 0-10 pts (10+ years = max)
- Unrealized appreciation: 0-10 pts (2x+ purchase price = max)
- Equity position: 0-5 pts (70%+ equity = max)

**Investor Characteristics (20 points):**
- Absentee ownership: 0-5 pts
- Entity ownership (LLC/corp): 0-5 pts
- Portfolio size: 0-5 pts (5+ properties = max)
- Repeat investor pattern: 0-5 pts

**Disposition Signals (25 points):**
- Recent listing/expired: 0-10 pts
- Recent portfolio sale: 0-5 pts
- Market exit signals: 0-5 pts
- Ownership changes: 0-5 pts

**1031 Suitability (20 points):**
- Investment/business property: 0-10 pts
- Tax motivation indicators: 0-5 pts
- Portfolio consolidation pattern: 0-5 pts

**Data Confidence (10 points):**
- Source reliability: 0-5 pts
- Data completeness: 0-5 pts

**Output:**
- Seller Score: 0-100
- 1031 Probability: Low (<40), Medium (40-69), High (70+)
- Confidence: 0-100 based on data quality

### Buyer Score (0-100)

**Recent Activity (30 points):**
- Recent disposition: 0-15 pts (within 180 days = max)
- Recent acquisition: 0-10 pts (active buyer)
- Transaction frequency: 0-5 pts

**Portfolio Characteristics (25 points):**
- Portfolio size: 0-10 pts (10+ properties = max)
- Portfolio expansion pattern: 0-10 pts
- Geographic concentration: 0-5 pts

**1031 Urgency (25 points):**
- Confirmed disposition: 0-15 pts
- Days until 45-day deadline: 0-10 pts (closer = higher)

**Acquisition Criteria (15 points):**
- Clear pattern/preferences: 0-10 pts
- Typical deal size known: 0-5 pts

**Data Confidence (5 points):**
- Source reliability: 0-5 pts

### Area Opportunity Score (0-100)

**Seller Concentration (30 points):**
- High equity owners per 1,000 residents: 0-15 pts
- Absentee owner rate: 0-10 pts
- Average hold period: 0-5 pts

**Buyer Activity (25 points):**
- Recent transactions: 0-15 pts
- Active buyer count: 0-10 pts

**Market Fundamentals (25 points):**
- Population growth: 0-10 pts
- Employment growth: 0-10 pts
- Cap rate trends: 0-5 pts

**Investment Attractiveness (15 points):**
- Landlord-friendly regulations: 0-5 pts
- Property tax environment: 0-5 pts
- Insurance market: 0-5 pts

**Data Quality (5 points):**
- Data completeness: 0-5 pts

---

## Data Collection Strategy

### Phase 1: Publicly Available Data

**Property Data:**
- County assessor records (use existing county API adapters)
- MLS data (if user has licensed access)
- Zillow/Redfin (for estimates, with rate limiting)

**Ownership Data:**
- County recorder/clerk records
- State business entity registrations
- Public property transfer records

**Market Data:**
- Census data (population, demographics)
- BLS data (employment)
- Federal Reserve (interest rates)

### Phase 2: Licensed Data Sources (Optional)

**If user purchases access:**
- CoreLogic
- Black Knight
- ATTOM Data Solutions
- CoStar (commercial)
- RealtyTrac

### Phase 3: User-Provided Data

**Import capabilities for:**
- CSV uploads (property lists)
- MLS exports
- CRM data
- Title company reports

---

## Compliance & Legal Safeguards

### Data Usage Rules

1. **Only Legally Accessible Data:**
   - No bypassing paywalls
   - No violating ToS
   - Respect rate limits
   - Honor robots.txt

2. **Privacy Protection:**
   - No protected characteristics inference
   - No personal information fabrication
   - Clear source attribution
   - Verification status labeling

3. **Disclaimer System:**
   - NOT legal/tax/financial advice
   - NOT insured title search
   - Requires professional verification
   - Research tool only

4. **Source Transparency:**
   - Every fact tagged with source
   - Source priority hierarchy
   - Date of retrieval
   - Confidence level

---

## CLI Interface Design

### Command Structure

```bash
# Property research
1031-research property <ADDRESS>
1031-research property --apn <APN> --county <COUNTY>

# Owner/entity research
1031-research owner <NAME>
1031-research entity <ENTITY_NAME>
1031-research portfolio <OWNER>

# Area analysis
1031-research area <ZIP|COUNTY|CITY>
1031-research rank-areas <STATE>

# Seller identification
1031-research find-sellers --area <AREA> --min-score 70
1031-research find-sellers --type multifamily --equity-min 500000

# Buyer identification
1031-research find-buyers --area <AREA>
1031-research find-1031-buyers --recent-sale 180

# Title research
1031-research title-search <ADDRESS>
1031-research title-chain <APN>

# Matching
1031-research match-buyers --property <ADDRESS>
1031-research match-properties --buyer <BUYER_NAME>

# Ranking & Prioritization
1031-research rank-sellers --area <AREA> --top 50
1031-research rank-buyers --type multifamily

# Export
1031-research export sellers --format csv
1031-research export buyers --format excel
1031-research export report --property <ADDRESS> --format pdf
```

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2)

✅ **Setup & Architecture:**
- [ ] Create directory structure
- [ ] Initialize npm project
- [ ] Set up logging, caching, utilities
- [ ] Create data schemas

✅ **Core Engines:**
- [ ] Seller scoring engine
- [ ] Buyer profiling engine
- [ ] Basic property collector

### Phase 2: Research Workflows (Week 3-4)

✅ **Title & Ownership:**
- [ ] Title search workflow
- [ ] Entity resolution
- [ ] Ownership chain builder

✅ **Geographic Analysis:**
- [ ] Area scoring
- [ ] Market data integration
- [ ] Opportunity mapping

### Phase 3: Matching & Pipelines (Week 5-6)

✅ **Buyer-Seller Matching:**
- [ ] Property-to-buyer matching
- [ ] Criteria filtering
- [ ] Match scoring

✅ **Lead Management:**
- [ ] Seller pipeline
- [ ] Buyer pipeline
- [ ] Property pipeline
- [ ] Area pipeline

### Phase 4: CLI & Exports (Week 7-8)

✅ **Interface:**
- [ ] CLI command parser
- [ ] Interactive mode
- [ ] Progress indicators

✅ **Export System:**
- [ ] CSV exports
- [ ] Excel exports
- [ ] PDF reports
- [ ] Documentation

---

## Integration with Existing Systems

### Tax Lien Platform Integration

**Shared Infrastructure:**
- County database → Area analysis
- County API adapters → Property data
- Scraping utilities → Data collectors
- Due diligence framework → Title research

**Workflow Connections:**
- Tax lien foreclosure → 1031 seller opportunity
- OTC property acquisition → 1031 exchange
- Workflow pipeline → Lead management

### Exchange Hub Integration

**Potential Synergy:**
- 1031 Research identifies opportunities
- Exchange Hub manages execution
- Combined offering: Research + Management

**Data Flow:**
```
1031 Research System
    ↓
Identifies high-score seller
    ↓
User contacts seller
    ↓
Seller agrees to sell
    ↓
Export to Exchange Hub
    ↓
Manage transaction with deadline tracking
```

---

## Technology Stack

### Backend
- **Runtime:** Node.js 18+
- **Language:** JavaScript (ES6+)
- **CLI Framework:** Commander.js or Yargs
- **Data Processing:** Papa Parse (CSV), ExcelJS
- **HTTP:** Axios
- **Scraping:** Cheerio, Puppeteer (if needed)

### Data Storage
- **Local:** JSON files in `/data`
- **Caching:** File-based cache with TTL
- **Exports:** CSV, XLSX, PDF

### Configuration
- **Format:** YAML for scoring weights, filters
- **Env Vars:** .env for credentials
- **User Config:** ~/.1031-research/config.yaml

---

## Success Metrics

### Performance Targets

**Data Quality:**
- 90%+ seller scores have 3+ data sources
- 95%+ ownership data verified from county records
- <5% false positive rate on 1031 probability

**Coverage:**
- 100 counties in first month
- 1,000+ seller profiles
- 500+ buyer profiles
- 50+ geographic areas analyzed

**Efficiency:**
- Property research: <30 seconds
- Title search: <2 minutes
- Area analysis: <5 minutes
- Export generation: <10 seconds

---

## Risk Mitigation

### Technical Risks

**Risk:** Data source changes format
**Mitigation:** Modular collectors, version detection

**Risk:** Rate limiting/blocking
**Mitigation:** Built-in rate limiter, proxy rotation option

**Risk:** Data quality issues
**Mitigation:** Confidence scoring, source verification

### Legal Risks

**Risk:** Unauthorized data usage
**Mitigation:** Only public/licensed data, ToS compliance

**Risk:** Privacy violations
**Mitigation:** No personal data inference, clear disclaimers

**Risk:** Liability claims
**Mitigation:** Explicit disclaimers, professional verification requirements

---

## Next Steps

### Decision Points

1. **Approve Architecture?**
   - If yes → Proceed to Phase 1 implementation
   - If no → Revise based on feedback

2. **Data Sources?**
   - Start with free public data only?
   - Purchase licensed data access?
   - User will provide MLS access?

3. **Priority Markets?**
   - Which states/counties to target first?
   - Leverage existing county API coverage (CA, IL, TX, AZ, CO)?

4. **Timeline?**
   - Accelerated (4 weeks)?
   - Standard (8 weeks)?
   - Phased rollout?

---

## Questions for User

1. Do you have access to any licensed real estate data providers (CoreLogic, ATTOM, etc.)?

2. Do you have MLS access we can leverage?

3. Which geographic markets are highest priority? (Leverage existing county API adapters in CA, IL, TX, AZ, CO?)

4. Should we build web UI or focus on CLI first?

5. Integration priority: Standalone system or tight integration with existing tax liens platform?

6. Data storage: Local files only or add database (SQLite, PostgreSQL)?

---

**Status:** PROPOSAL - Awaiting User Approval

**Next Action:** User reviews architecture, provides feedback, approves to proceed with Phase 1 implementation.
