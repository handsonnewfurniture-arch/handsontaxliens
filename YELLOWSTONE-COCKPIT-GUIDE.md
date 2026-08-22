# Yellowstone County → Cockpit Due Diligence Guide

## 🎯 What's Open Now

✅ **Workflow Hub**: http://localhost:8080/workflow-hub.html
✅ **Property Intelligence**: http://localhost:8080/property-intelligence.html
✅ **Server**: Running on port 8080

## 📊 Your Data

- **97 delinquent properties** from Yellowstone County, MT
- **$163,862** in total delinquent taxes
- **Formatted for import**: `yellowstone-workflow-import.csv`

## 🚀 How to Use the Cockpit

### Option 1: Workflow System (Complete 8-Stage Process)

**What it does:** Full tax lien investment workflow from discovery → due diligence → auction → portfolio management

**Steps:**

1. **Open Workflow Hub** (already open)
   - http://localhost:8080/workflow-hub.html

2. **Click "Stage 1: Discover"**
   - This opens the data import module

3. **Import Yellowstone Data**
   - Click "Import Data" or drag-and-drop
   - Select: `/Users/tigermcbride/Desktop/Projects/Tax-Liens/handson-tax-liens/cockpit/data/yellowstone-workflow-import.csv`
   - All 97 properties will be imported

4. **Click "Stage 4: Due Diligence"**
   - Opens the 8-point automated checklist
   - Each property gets evaluated on:
     - Title/Recorder search
     - Assessor data verification
     - GIS/Parcel mapping
     - Flood zone check
     - Court/Bankruptcy search
     - Code enforcement issues
     - Environmental concerns
     - Permits/Utilities

### Option 2: Property Intelligence (Quick Analysis)

**What it does:** Single-property deep dive with Deal Box and research tracking

**Steps:**

1. **Open Property Intelligence** (already open)
   - http://localhost:8080/property-intelligence.html

2. **Enter Property Details**
   - Use data from `yellowstone-scored.csv`
   - Example: Morgan 1 Enterprises, LLC
     - Parcel: A12624
     - Delinquent: $11,588.56
     - Score: 87/100

3. **Complete Research Tabs**
   - **Overview**: Property basics
   - **Title**: Ownership chain, liens
   - **Financial**: Valuations, tax history
   - **Physical**: Condition, location
   - **Legal**: Zoning, restrictions

4. **Get Deal Decision**
   - System calculates "Ready to Bid" status
   - Shows research completeness %
   - Risk indicators 🟢🟡🔴

## 📋 Top 5 Properties to Research First

| Rank | Owner | Delinquent | Score |
|------|-------|------------|-------|
| 1 | Morgan 1 Enterprises, LLC | $11,588.56 | 87/100 |
| 2 | 4th Avenue Meat Market Inc | $11,298.09 | 85/100 |
| 3 | Dynamic Property Group LLC | $7,044.36 | 82/100 |
| 4 | 4th Avenue Meat Market Inc | $5,668.33 | 80/100 |
| 5 | Dynamic Property Group LLC | $3,696.53 | 77/100 |

## 🔍 Research Resources

**Yellowstone County:**
- Treasurer: (406) 256-2802
- Website: https://www.yellowstonecountymt.gov/gis/index.asp
- GIS Map: Use county site to look up parcels by tax code

**What to Find:**
- Property address (currently we only have tax codes)
- Assessed value
- Property type (residential, commercial, land)
- Owner contact information
- Property photos/condition

## 💡 Pro Tips

1. **Start with highest scores** - Top 10 are most likely to be good investments
2. **LLCs are often investment properties** - 14 LLC-owned properties in dataset
3. **High delinquent = higher yield** - Properties over $5K delinquent are priority
4. **Use both tools together**:
   - Workflow for batch processing all 97
   - Property Intelligence for deep dive on top 10

## 🎯 Next Steps

After due diligence:
1. **Stage 5: Watchlist** - Track your favorites
2. **Stage 6: Auction** - Set max bids
3. **Stage 7: Portfolio** - Manage purchased liens
4. **Stage 8: Outcome** - Record results (builds your learning system)

---

**All systems ready!** Start with the Workflow Hub to import all 97 properties, then use Property Intelligence to deep dive on the top opportunities! 🚀
