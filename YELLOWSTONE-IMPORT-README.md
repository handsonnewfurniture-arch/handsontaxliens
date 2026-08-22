# Yellowstone County Tax Lien Import

## 🎯 What You Have

✅ **97 delinquent properties** from Yellowstone County, Montana
✅ **$163,862** in total delinquent taxes
✅ **20 investor-owned properties** (LLCs, Trusts, Corporations)
✅ **All scored and ready to import** into your Hands On Tax Liens platform

## 📊 Score Distribution

- **Excellent (80-100)**: 4 properties
- **Good (60-79)**: 62 properties
- **Fair (40-59)**: 31 properties
- **Poor (<40)**: 0 properties

## 🏆 Top 10 Opportunities

1. **Morgan 1 Enterprises, LLC** - Score: 87/100 | $11,588.56 delinquent
2. **4th Avenue Meat Market Inc** - Score: 85/100 | $11,298.09 delinquent
3. **Dynamic Property Group LLC** - Score: 82/100 | $7,044.36 delinquent
4. **4th Avenue Meat Market Inc** - Score: 80/100 | $5,668.33 delinquent
5. **Dynamic Property Group LLC** - Score: 77/100 | $3,696.53 delinquent

## 🚀 How to Import

### Option 1: Supabase SQL Editor (Easiest)

1. Open your Supabase dashboard:
   ```
   https://supabase.com/dashboard/project/hzcgpuctetpfmxisehhe/sql
   ```

2. Click "New query"

3. Copy the contents of `yellowstone-import.sql` and paste into the editor

4. Click "Run" to execute

5. Refresh your Hands On Tax Liens platform at http://localhost:3000

6. Navigate to **Opportunities** page to see all 97 properties!

### Option 2: Command Line (PostgreSQL)

If you have `psql` installed:

```bash
# Get your Supabase connection string from dashboard
psql "postgresql://postgres:[PASSWORD]@db.hzcgpuctetpfmxisehhe.supabase.co:5432/postgres" \
  -f yellowstone-import.sql
```

## 📁 Files Generated

1. **yellowstone-county-delinquent-2023.csv** - Raw data export
2. **yellowstone-county-delinquent-2023.json** - JSON format
3. **yellowstone-import.sql** - SQL import script (97 INSERT statements)
4. **yellowstone-scored.csv** - All properties with calculated scores
5. **import-yellowstone-to-platform.js** - Node.js import generator

## 🎯 What Happens After Import

Once imported, you'll be able to:

✅ **Browse all 97 properties** in your Opportunities page
✅ **Filter by score** to find the best deals
✅ **Add to watchlist** to track your favorites
✅ **Export data** for further analysis
✅ **View Yellowstone County** in your Counties page

## 📈 Scoring System Explained

Each property is scored 0-100 based on:

- **Yield Score (0-25 pts)**: Higher delinquent amounts = higher yield potential
- **Value Score (0-20 pts)**: Investor-owned properties (LLC, Corp) score higher
- **Crime Score (0-20 pts)**: Default 15 pts (no crime data available)
- **Redemption Score (0-15 pts)**: Montana's ~3 year redemption = 12 pts
- **Competition Score (0-10 pts)**: Rural area = less competition = 8 pts
- **Accessibility Score (0-10 pts)**: Reasonable access = 7 pts

**Total Score = Sum of all categories**

## 💡 Next Steps After Import

1. **Review Top 10** - Start with the highest-scored properties
2. **Research Parcels** - Use tax code to look up property details on county website
3. **Contact Treasurer** - Call (406) 256-2802 for full payment amounts
4. **Verify Values** - Check property values on Yellowstone County GIS
5. **Due Diligence** - Research flood zones, environmental issues, property condition

## 🔗 Useful Links

- **County Treasurer**: https://www.yellowstonecountymt.gov/gis/index.asp
- **GIS/Property Lookup**: https://www.yellowstonecountymt.gov/gis/index.asp
- **Phone**: (406) 256-2802

## 📊 Data Quality

✅ **Source**: Official Yellowstone County delinquent tax list
✅ **Current as of**: August 21, 2026
✅ **Updates**: Database updated twice daily by county
✅ **Accuracy**: All data from government source

---

**Ready to import?** Copy `yellowstone-import.sql` into Supabase SQL Editor and click Run! 🚀
