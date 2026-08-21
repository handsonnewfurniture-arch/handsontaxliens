#!/bin/bash

# Check nationwide scraping progress

echo "🔍 NATIONWIDE SCRAPER - PROGRESS CHECK"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if scraper is running
if ps aux | grep "scrape-all-usa.js" | grep -v grep > /dev/null; then
    echo "✅ Scraper Status: RUNNING"
else
    echo "⏹️  Scraper Status: NOT RUNNING"
fi

echo ""

# Check if progress file exists
if [ -f "scraping-progress.json" ]; then
    echo "📊 CURRENT PROGRESS:"
    echo ""

    # Extract key stats using grep and basic parsing
    processed=$(grep '"processed"' scraping-progress.json | grep -o '[0-9]*' | head -1)
    total=$(grep '"totalCounties"' scraping-progress.json | grep -o '[0-9]*' | head -1)
    successful=$(grep '"successful"' scraping-progress.json | grep -o '[0-9]*' | head -1)
    high=$(grep '"highConfidence"' scraping-progress.json | grep -o '[0-9]*' | head -1)
    medium=$(grep '"mediumConfidence"' scraping-progress.json | grep -o '[0-9]*' | head -1)
    dates=$(grep '"auctionDatesFound"' scraping-progress.json | grep -o '[0-9]*' | head -1)
    rates=$(grep '"interestRatesFound"' scraping-progress.json | grep -o '[0-9]*' | head -1)

    # Calculate percentage
    if [ ! -z "$processed" ] && [ ! -z "$total" ]; then
        pct=$(awk "BEGIN {printf \"%.1f\", ($processed/$total)*100}")

        echo "   Counties Processed: $processed / $total ($pct%)"
        echo "   Successful Scrapes: $successful"
        echo ""
        echo "   🟢 HIGH Confidence: $high counties"
        echo "   🟡 MEDIUM Confidence: $medium counties"
        echo ""
        echo "   📅 Auction Dates: $dates counties"
        echo "   💰 Interest Rates: $rates counties"
        echo ""

        # Estimate time remaining
        if [ -f "scraping-progress.json" ]; then
            echo "   Last Updated: $(grep '"lastUpdated"' scraping-progress.json | cut -d'"' -f4 | cut -d'T' -f2 | cut -d'.' -f1)"
        fi
    fi
else
    echo "⚠️  No progress file found - scraper hasn't started yet"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "💡 Commands:"
echo "   View live log: tail -f nationwide-scraper.log"
echo "   View progress: ./check-progress.sh"
echo "   Stop scraper: pkill -f scrape-all-usa"
echo ""
