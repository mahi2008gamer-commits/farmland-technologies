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


## Sentinel-2 parcel index processing

The Ascend Copernicus integration uses the Copernicus Data Space Sentinel Hub Statistical API to calculate parcel-area mean indices from Sentinel-2 L2A imagery. Configure these server-side environment variables in the deployment environment:

- `CDSE_CLIENT_ID`
- `CDSE_CLIENT_SECRET`

Create an authorised Copernicus Data Space OAuth client for Sentinel Hub API access. Keep the secret server-side; do not add it to client-side variables (such as `NEXT_PUBLIC_*`) or commit it to Git. Without these credentials, the API deliberately returns an unavailable status rather than showing estimated or placeholder NDVI/NDWI values.

The endpoint processes the selected GeoJSON parcel polygon at 10 m resolution for the five most recent distinct acquisition dates in its 180-day search window. NDVI uses (B08 - B04) / (B08 + B04); NDWI uses (B03 - B08) / (B03 + B08). Sentinel-2 scene classification masks no-data, cloud shadow, cloud, cirrus and snow/ice pixels before calculating means. Values are parcel-area averages, not ownership or cadastral verification.

## Important use limitation

This prototype is not a title certificate, encumbrance certificate, legal opinion, valuation or credit decision source. Production use by a bank requires authorised source access, customer authorisation where applicable, secure handling, audit logs, and independent verification against current official records.
