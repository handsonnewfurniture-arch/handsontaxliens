# How to Get Property Data for All States

**Current Status:**
- ✅ **Florida:** 586,000 properties (WORKING)
- ❌ **Other States:** Need bulk databases

---

## 🎯 The Problem

Your county API requires specific addresses to search. Example:
```
/api/property/search?address=123 Main St&countyFIPS=08031
```

This works great for looking up individual properties, but doesn't work for:
- "Give me all LLC-owned properties in LA County"
- "Find all commercial properties worth $500K+"
- "Show me out-of-state owners"

To get that data, you need **bulk property databases**.

---

## 💰 Option 1: Purchase Bulk Property Databases (FASTEST)

### Commercial Data Providers

**CoreLogic** (Most comprehensive)
- Coverage: All 50 states, 155M+ properties
- Data: Owner, value, sales history, liens, foreclosures
- Cost: $5,000-$50,000/year depending on states
- Website: corelogic.com
- **Best for:** Complete national coverage

**ATTOM Data Solutions**
- Coverage: 155M+ properties nationwide
- Data: Property characteristics, sales, foreclosures, liens
- Cost: $10,000-$100,000/year
- API Access: Yes (better for automation)
- Website: attomdata.com
- **Best for:** API-first approach

**DataTree by First American**
- Coverage: Nationwide property records
- Data: Ownership, sales, liens, foreclosures
- Cost: Pay-per-search ($2-$5/property) or monthly subscription ($200-$2,000/mo)
- Website: datatree.com
- **Best for:** Smaller budgets, specific markets

**Black Knight** (formerly CoreLogic LPS)
- Coverage: 160M+ properties
- Data: Liens, foreclosures, mortgages
- Cost: Enterprise pricing (expensive)
- **Best for:** Large-scale operations

### State-Specific Providers

**PropertyShark** (Good for major metros)
- Coverage: NY, NJ, CA, FL, IL, TX
- Cost: $300-$2,000/month per state
- **Best for:** Major metros only

**RealtyTrac**
- Coverage: Foreclosures, pre-foreclosures
- Cost: $50-$200/month
- **Best for:** Distressed properties only

### What You Get:
```csv
Owner Name, Owner Address, Property Address, Property Type,
Assessed Value, Market Value, Last Sale Price, Last Sale Date,
Years Owned, Mortgages, Liens, Foreclosure Status, etc.
```

Exactly what you need for 1031 scoring!

---

## 🆓 Option 2: Free Bulk Downloads (SLOWER, but FREE)

Many counties offer free bulk property data downloads. This is likely how you got the Florida database.

### How to Find Free Downloads:

**1. Check County Assessor Websites**

Most counties have a "Data Download" or "Open Data" section:

```
Examples:
- LA County: https://assessor.lacounty.gov/data-downloads/
- Cook County: https://datacatalog.cookcountyil.gov
- King County WA: https://info.kingcounty.gov/assessor/DataDownload/
- Fulton County GA: https://www.fultonassessor.org/data-downloads
```

**2. State Open Data Portals**

Some states aggregate county data:

```
California: https://data.ca.gov
Texas: https://data.texas.gov
Florida: https://floridaopendata.org
Illinois: https://data.illinois.gov
New York: https://data.ny.gov
```

**3. Use Your 3,143 County Database**

You have contact info for EVERY county. Call them:

```
Script:
"Hi, I'm researching property records in [County]. Do you offer bulk
property data downloads? I'm specifically looking for owner information,
assessed values, and sales history."

80% of counties will say:
- "Yes, it's on our website under Data Downloads"
- "Email us and we'll send you a file" (often free!)
- "It costs $50-500 for the full dataset"
```

**4. FOIA Requests**

All property records are public. You can request them:

```
Subject: Public Records Request - Property Assessor Database

Dear [County] Assessor,

Under [State] public records law, I request a copy of your complete
property assessor database including:
- Parcel numbers
- Owner names and addresses
- Property addresses
- Assessed values
- Sales history
- Property characteristics

Please provide in CSV, Excel, or database format.

I understand there may be a reasonable fee for this request.
```

Most counties respond within 10 days. Fees: $0-$500.

---

## ⚡ Option 3: Web Scraping (TECHNICAL, SLOW)

Build scrapers to collect data from county websites.

**Pros:**
- Free (except your time)
- Complete control

**Cons:**
- Time-consuming (weeks/months)
- Legal gray area
- Data quality varies
- Maintenance burden

**If You Go This Route:**
1. Start with high-value counties (LA, Cook, Harris, Maricopa, etc.)
2. Use tools: Scrapy, Puppeteer, BeautifulSoup
3. Respect rate limits (don't overwhelm servers)
4. Check Terms of Service
5. Budget 40-80 hours per county adapter

---

## 🎯 Recommended Strategy: Hybrid Approach

**Phase 1: Quick Wins (Week 1)**
- ✅ **Florida:** You have 586,000 properties (DONE!)
- Score 1,000+ Florida properties
- Start calling top 100 leads
- Goal: Prove the system works, close 1-2 deals

**Phase 2: Expand to Top 10 States (Weeks 2-4)**

Focus on states with highest 1031 activity:

1. **California** - 39M people, high property values
2. **Texas** - 30M people, no state income tax (attracts investors)
3. **Florida** - 22M people (YOU HAVE THIS!)
4. **New York** - 19M people, high values
5. **Illinois** - 12M people, active investor market
6. **Arizona** - 7M people, growing market
7. **Georgia** - 11M people, Atlanta metro
8. **Washington** - 8M people, Seattle metro
9. **Colorado** - 6M people, Denver market
10. **Nevada** - 3M people, Las Vegas investor hotspot

**For Each State:**
```
Option A: Buy data ($1,000-$5,000/state from DataTree)
Option B: Download free (call counties, FOIA requests)
Option C: Scrape (40-80 hours per state)
```

**Choose based on budget:**
- Have money? Buy it (Option A) - get data in 1 day
- Have time? Free download (Option B) - get data in 1-4 weeks
- Have tech skills? Scrape (Option C) - get data in 2-3 months

**Phase 3: National Coverage (Month 2+)**

Once you prove the model works (closed a few deals), then expand:
- Buy national database ($10K-$50K/year)
- OR continue state-by-state acquisition
- Automate scoring and outreach
- Scale to 500-1,000 leads/month

---

## 📊 Cost-Benefit Analysis

### Buying Data vs. Free Collection

**Example: California (39M people, 14M properties)**

**Option A: Buy from DataTree**
- Cost: $2,000-$5,000
- Time: 1 day (instant access)
- Data quality: Excellent
- ROI: Close 1 deal at $20K commission = paid for itself

**Option B: Free Download**
- Cost: $0-$500 (some counties charge fees)
- Time: 2-4 weeks (calling 58 California counties)
- Data quality: Varies by county
- ROI: Still profitable if you close deals

**Option C: Build Scrapers**
- Cost: $0 (your time)
- Time: 6-12 weeks to scrape 58 counties
- Data quality: Varies
- ROI: Only makes sense if you have development time

**The Math:**
- If you close 1 deal per month at $15K commission = $180K/year
- Spending $10K on data to save 2-3 months = smart investment
- BUT if you're bootstrapping, free data works too (just slower)

---

## 🚀 Fastest Path to All 50 States

**Today:**
1. ✅ Florida - 586,000 properties (YOU HAVE THIS!)
   - Score 1,000 properties: `python3 run-florida-real-data.py`
   - Start calling top 100
   - Goal: Close 1-2 deals this month

**Week 2:**
2. **California** - Buy or download
   - 14M properties
   - High values ($500K-$5M typical)
   - If you buy: 1 day to get data
   - If you download: Call 58 counties (4-5 per day = 2 weeks)

**Week 3:**
3. **Texas** - Buy or download
   - 11M properties
   - No state income tax = attracts investors
   - 254 counties (call top 20 = 90% coverage)

**Week 4:**
4. **New York** - Buy or download
   - 8M properties
   - NYC metro = highest values in U.S.
   - 62 counties

**Month 2:**
- Add Arizona, Georgia, Washington, Colorado, Nevada, Illinois
- Now you have Top 10 states = 75% of U.S. real estate market

**Month 3:**
- Buy national database OR continue state-by-state
- All 50 states covered

---

## 💡 Recommendation: What To Do RIGHT NOW

### Immediate Action (Today):

```bash
# 1. Score more Florida properties (you have 586,000!)
cd /Users/tigermcbride/Desktop/Projects/Tax-Liens/1031-research-system
python3 run-florida-real-data.py  # Gets top 100

# Edit script to get 1,000:
# Change line 27: properties = query_llc_properties(limit=1000, min_value=100000)

python3 run-florida-real-data.py  # Now gets top 1,000

# 2. Start calling Florida leads
open data/exports/florida-1031-leads.csv

# 3. Prove the system works
# Goal: Book 3-5 appointments this week
# Goal: Close 1 deal this month
```

### This Week:

**Option A: Buy California Data** ($2K-$5K)
- Sign up at datatree.com or attomdata.com
- Request California property data
- Get 14M properties in 1 day
- Score for 1031 opportunities
- Now you have FL + CA = 36M properties

**Option B: Download California Data** (FREE)
- Use your county database
- Call 58 California county assessors
- Request bulk data downloads
- Most will email you files for free
- Takes 2-4 weeks but costs $0

### Next Month:

Once you close 1-2 deals (prove ROI), then invest in:
- National database ($10K-$50K/year)
- OR continue state-by-state
- Scale to 100,000+ properties scored
- 500-1,000 leads/month
- 5-10 deals/month = $75K-$150K revenue

---

## 📁 Where Did Your Florida Database Come From?

**Question:** How did you get the 586,000 Florida properties?

If you remember the source, we can get other states the same way:

**Possible Sources:**
1. Florida Department of Revenue bulk download
2. Individual Florida county downloads (67 counties)
3. Commercial data provider trial
4. Someone else collected it for you
5. Web scraping project

**Find Out:**
- Check file metadata: `ls -la /Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/data/florida-parcels.db`
- Check project history: `git log` in tax liens repo
- Ask your team: "Where did we get the Florida property database?"

Once you know, replicate for other states!

---

## ✅ Summary: Your Options

| Option | Cost | Time | Coverage | Best For |
|--------|------|------|----------|----------|
| **Florida (Have It)** | $0 | 0 days | 586K properties | ✅ Start here! |
| **Buy National DB** | $10K-$50K/yr | 1 day | All 50 states | Funded startups |
| **Buy State-by-State** | $1K-$5K/state | 1 day/state | Top 10 states | Proven model |
| **Free Downloads** | $0-$500 | 2-4 weeks/state | Varies | Bootstrapping |
| **Web Scraping** | $0 | 6-12 weeks | Custom | Tech-heavy teams |
| **FOIA Requests** | $0-$500 | 1-4 weeks | Per county | Patient investors |

**My Recommendation:**
1. **Week 1:** Score 1,000 Florida properties, start calling
2. **Week 2:** Buy California data ($2K-$5K) OR start free downloads
3. **Month 2:** Add Texas, NY, Arizona (buy or download)
4. **Month 3:** Buy national if you've closed 5+ deals

**The Goal:**
- Month 1: Florida only → Close 1-2 deals → $20K-$40K revenue
- Month 2: FL + CA + TX → 10-20 deals in pipeline → $50K-$100K revenue
- Month 3: Top 10 states → 50+ deals in pipeline → $200K+ revenue/month

---

Ready to start? Let me know which option you want to pursue and I'll help you execute it.
