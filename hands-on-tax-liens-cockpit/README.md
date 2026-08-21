# Hands On Tax Liens — Cockpit Prototype

A standalone, browser-based prototype built from the uploaded county workbook and the Intuitive Intelligence product direction.

## Run

Because the app loads JSON files, serve this directory over HTTP:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Included

- Command Center
- Searchable 3,143-county intelligence index
- State rule layer
- County verification gating
- Auction workflow shell
- Local capital-strategy controls
- Parcel research report shell
- Foreclosure/disposition and owner-finance workflow shell
- County email verification inbox design

## Data status

The workbook contains state-level rules and a nationwide county research index. County-specific auction dates, deposits, contacts, and variations remain largely unverified. The UI labels them accordingly and does not treat generated candidate URLs or emails as official sources.

## Production integration

This static prototype is structured to be migrated into the existing Next.js 14/Supabase application. Replace local JSON loading with server-side Supabase queries and connect Gmail ingestion through a controlled extraction-and-approval workflow.
