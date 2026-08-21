#!/usr/bin/env python3
"""
tax_lien_auction_scraper.py
Starter scraper for official county/state auction pages.

Usage examples:
  python tax_lien_auction_scraper.py --url https://www.flataxsales.com/ --out florida_links.csv
  python tax_lien_auction_scraper.py --urls urls.txt --out auction_links.csv

What it does:
- Downloads seed page(s) politely.
- Extracts links that look related to tax sale, tax lien, tax certificate, delinquent tax, auction, or treasurer pages.
- Saves a CSV for manual review.

Important:
- Respect robots.txt, website terms, and rate limits.
- Many official auction sites require login/session, PDF downloads, or CAPTCHA; this script is a starting point, not a bypass tool.
"""
import argparse, csv, re, time, sys
from urllib.parse import urljoin, urlparse
import requests
from bs4 import BeautifulSoup

KEYWORDS = re.compile(r"tax\s*(sale|lien|certificate)|delinquent|auction|treasurer|collector|property\s*tax", re.I)
HEADERS = {"User-Agent": "TaxLienResearchBot/0.1 (+educational due diligence; contact site owner if problematic)"}

def fetch(url, timeout=20):
    r = requests.get(url, headers=HEADERS, timeout=timeout)
    r.raise_for_status()
    return r.text

def extract_links(url, html):
    soup = BeautifulSoup(html, "html.parser")
    rows = []
    for a in soup.find_all("a", href=True):
        text = " ".join(a.get_text(" ", strip=True).split())
        href = urljoin(url, a["href"])
        haystack = f"{text} {href}"
        if KEYWORDS.search(haystack):
            rows.append({"seed_url": url, "link_text": text[:200], "url": href})
    return rows

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", action="append", help="Seed URL. Can be used multiple times.")
    ap.add_argument("--urls", help="Text file of seed URLs, one per line.")
    ap.add_argument("--out", default="auction_links.csv")
    ap.add_argument("--delay", type=float, default=1.5, help="Delay between requests in seconds.")
    args = ap.parse_args()

    seeds = args.url or []
    if args.urls:
        with open(args.urls, "r", encoding="utf-8") as f:
            seeds += [line.strip() for line in f if line.strip() and not line.startswith("#")]
    if not seeds:
        sys.exit("Provide --url or --urls")

    all_rows = []
    for url in seeds:
        try:
            print(f"Fetching {url}", file=sys.stderr)
            html = fetch(url)
            all_rows.extend(extract_links(url, html))
            time.sleep(args.delay)
        except Exception as e:
            all_rows.append({"seed_url": url, "link_text": f"ERROR: {e}", "url": ""})

    with open(args.out, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["seed_url", "link_text", "url"])
        writer.writeheader(); writer.writerows(all_rows)
    print(f"Wrote {len(all_rows)} rows to {args.out}")

if __name__ == "__main__":
    main()
