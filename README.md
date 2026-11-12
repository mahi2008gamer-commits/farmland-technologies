# farmland-technologies
AI-powered agricultural land assessment and satellite analytics platform. Visibility


## Phase 2 — Satellite analysis

The dashboard now includes a server-side Sentinel Hub Statistical API integration for Sentinel-2 L2A imagery. It calculates parcel-level mean NDVI and NDWI in 30-day intervals, using a GeoJSON Polygon supplied by the operator.

### Configure credentials

1. Create a Sentinel Hub OAuth client with access to Sentinel-2 L2A and the Statistical API.
2. Add `SENTINEL_HUB_CLIENT_ID` and `SENTINEL_HUB_CLIENT_SECRET` as encrypted environment variables in Vercel (and locally in `.env.local`).
3. Redeploy the application after setting the variables.
4. In Satellite analysis, paste a verified parcel GeoJSON Polygon and select a date range of up to 366 days.

See `.env.example` for variable names. Credentials are used only by the server route and are never returned to the browser.

### Data and safety notes

- The API rejects invalid polygon rings and date ranges outside the supported window.
- Sentinel-2 L2A observations are filtered to a maximum 35% cloud coverage.
- Results are labelled as live observations only after the provider returns statistics.
- Existing dashboard sample values remain explicitly illustrative; they are not silently replaced with live values.
- A survey number alone is not enough to identify a parcel boundary. Use a verified GIS/survey polygon.
- Satellite indices are environmental indicators, not title verification, crop certification, loan records, or credit decisions.

Provider documentation: https://docs.sentinel-hub.com/api/latest/api/statistical/
