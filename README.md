# farmland-technologies
AI-powered agricultural land assessment and satellite analytics platform.

## Phase 2 — Live Sentinel-2 parcel analysis

The dashboard calls the official **Copernicus Data Space Ecosystem (CDSE) Sentinel Hub Statistical API** from a server-side Next.js route. It calculates parcel-level mean NDVI and NDWI from real Sentinel-2 Level-2A observations in 30-day intervals. This is not a demo-data feed.

### Free access

- Copernicus Sentinel satellite data is free and openly available.
- CDSE provides a free general-user tier with monthly processing/request quotas. Statistical processing uses Processing Units (PUs), so usage depends on parcel size, resolution and time range. Check the current quota table before high-volume use.
- The app is configured for the CDSE-hosted endpoints, not the legacy commercial Sentinel Hub endpoint.

### One-time setup

1. Create a free Copernicus Data Space account at https://dataspace.copernicus.eu/.
2. Open the Sentinel Hub Dashboard from your account and create an OAuth client under **User Settings → OAuth clients**.
3. In Vercel → Project → Settings → Environment Variables, add:
   - `CDSE_CLIENT_ID`
   - `CDSE_CLIENT_SECRET`
4. Keep both variables server-side and encrypted. Do not add a `NEXT_PUBLIC_` prefix and do not commit secrets.
5. Redeploy the Vercel project.
6. In Satellite analysis, paste a verified GeoJSON Polygon boundary and choose a date range (up to 366 days).

For local development, put the same variables in `.env.local`. The names are listed in `.env.example`.

### Data and safeguards

- OAuth tokens are requested server-side and never returned to the browser.
- Uses the official CDSE token endpoint and Statistical API endpoint.
- Sentinel-2 L2A observations are filtered to a maximum 35% cloud coverage.
- Invalid polygons, oversized parcel areas and unsupported date ranges are rejected.
- The UI reports live observations only after the provider returns statistics; provider errors are not replaced with fabricated values.
- Existing dashboard sample values remain explicitly illustrative.
- A survey number alone is not enough to identify a parcel boundary. Use a verified GIS/survey polygon.
- NDVI/NDWI are environmental indicators, not title verification, crop certification, irrigation certification, loan records or credit decisions.

### Official provider documentation

- Authentication: https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Overview/Authentication.html
- Statistical API: https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/ApiReference.html
- Free-tier quotas: https://documentation.dataspace.copernicus.eu/Quotas.html
