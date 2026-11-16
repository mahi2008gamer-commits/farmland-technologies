# Farmland Technologies — Land Intelligence

A Next.js workspace for banker-facing agricultural land review workflows.

## Current prototype

- Premium institutional landing page and land-search workspace.
- Three-page printable land verification dossier.
- Official-source shortcuts for Andhra Pradesh MeeBhoomi and BhuNaksha, plus the national DILRMP state-wise RoR directory.
- Fail-closed /api/land-records/search endpoint. Until an authorised provider is configured, it returns OFFICIAL_DATA_SOURCE_NOT_CONNECTED rather than inventing land data.
- All sample values and schematic visuals are labelled as illustrative.

## Run locally

    npm install
    npm run dev

Open http://localhost:3000.

## Land-record integration status

No free, documented public developer API for AP owner-level 1-B / Adangal lookup or a single India-wide parcel-record lookup was verified for this prototype. The public government portals are useful verification destinations, but portal access is not the same as an API licence.

See docs/land-record-integration.md before implementing a live adapter.

## Important use limitation

This prototype is not a title certificate, encumbrance certificate, legal opinion, valuation or credit decision source. Production use by a bank requires authorised source access, customer authorisation where applicable, secure handling, audit logs, and independent verification against current official records.
