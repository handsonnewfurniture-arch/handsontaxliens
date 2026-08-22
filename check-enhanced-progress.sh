#!/bin/bash

# Check enhanced scraper progress

echo "🔍 ENHANCED SCRAPER - PROGRESS CHECK"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if scraper is running
if ps aux | grep "scrape-all-usa-enhanced" | grep -v grep > /dev/null; then
    echo "✅ Scraper Status: RUNNING"
else
    echo "⏹️  Scraper Status: NOT RUNNING"
fi

echo ""

# Check if progress file exists
if [ -f "scraping-progress-enhanced.json" ]; then
    echo "📊 CURRENT PROGRESS:"
    echo ""

    # Extract key stats using grep and basic parsing
    processed=$(grep '"processed"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)
    total=$(grep '"totalCounties"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)
    successful=$(grep '"successful"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)
    high=$(grep '"highConfidence"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)
    medium=$(grep '"mediumConfidence"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)
    dates=$(grep '"auctionDatesFound"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)
    rates=$(grep '"interestRatesFound"' scraping-progress-enhanced.json | grep -o '[0-9]*' | head -1)

    # Calculate percentage and success rate
    if [ ! -z "$processed" ] && [ ! -z "$total" ]; then
        pct=$(awk "BEGIN {printf \"%.1f\", ($processed/$total)*100}")
        if [ "$processed" -gt 0 ]; then
            success_rate=$(awk "BEGIN {printf \"%.1f\", ($successful/$processed)*100}")
        else
            success_rate="0.0"
        fi

        echo "   Counties Processed: $processed / $total ($pct%)"
        echo "   Successful Scrapes: $successful ($success_rate%)"
        echo ""
        echo "   🟢 HIGH Confidence: $high counties"
        echo "   🟡 MEDIUM Confidence: $medium counties"
        echo ""
        echo "   📅 Auction Dates: $dates counties"
        echo "   💰 Interest Rates: $rates counties"
        echo ""

        # Estimate time remaining (based on 15 URLs * 0.3s = 4.5s per county)
        if [ "$processed" -gt 0 ]; then
            remaining=$((total - processed))
            est_mins=$((remaining * 5 / 60))  # ~5 seconds per county average
            echo "   ⏳ Estimated Remaining: ~$est_mins minutes"
        fi

        # Last updated
        if [ -f "scraping-progress-enhanced.json" ]; then
            echo "   Last Updated: $(grep '"lastUpdated"' scraping-progress-enhanced.json | cut -d'"' -f4 | cut -d'T' -f2 | cut -d'.' -f1)"
        fi
    fi
else
    echo "⚠️  No progress file found - scraper hasn't started yet"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "💡 Commands:"
echo "   View live log: tail -f enhanced-scraper.log"
echo "   View progress: ./check-enhanced-progress.sh"
echo "   Stop scraper: pkill -f scrape-all-usa-enhanced"
echo ""
