# farmland-technologies
AI-powered agricultural land assessment and satellite analytics platform.

## Phase 2 — Live Sentinel-2 parcel analysis (no account required)

The dashboard uses the public **Element 84 Earth Search STAC API** to discover Sentinel-2 Level-2A scenes and reads the public AWS-hosted Cloud-Optimized GeoTIFF (COG) assets. The Next.js server route calculates parcel-level mean NDVI and NDWI directly from red, green and near-infrared pixels at 10 m resolution. No Copernicus account, OAuth client, API key, or environment secret is required.

### Data source and operation

- Public STAC catalog: https://earth-search.aws.element84.com/v1/
- Sentinel-2 L2A collection: `sentinel-2-l2a`
- Public COG data: AWS Open Data Sentinel-2 bucket; assets are accessed using HTTP range requests.
- Scene search is filtered to a maximum 35% scene-level cloud cover and the requested date range.
- Up to eight recent matching scenes are processed per request.
- NDVI = (NIR - Red) / (NIR + Red); NDWI = (Green - NIR) / (Green + NIR).
- The calculation includes pixel centres inside the supplied parcel polygon. Missing/zero reflectance pixels are excluded.
- Results depend on available acquisitions, cloud cover, the public catalog and public data-service availability. Public services do not provide a guaranteed production SLA.

### Use

1. Paste a verified GeoJSON Polygon boundary (longitude, latitude order).
2. Select a date range (1–366 days).
3. Run **Analyze parcel with Sentinel-2**.

No environment setup is needed for this data provider. Do not paste API keys or secrets into the app. A survey number alone is not enough to identify a parcel boundary; use a verified GIS/survey polygon.

### Safeguards and interpretation

- The API validates polygon coordinates, closure, parcel area and date range.
- The route only reads band assets from the expected public Sentinel COG host.
- The processing window is capped to limit server load.
- Cloud filtering is scene-level; this version does not yet apply a per-pixel cloud/shadow mask, so residual clouds or haze can affect results.
- NDVI/NDWI are environmental indicators, not title verification, crop certification, irrigation certification, loan records or credit decisions.
- Existing dashboard sample values remain explicitly illustrative.

### Official data references

- AWS Open Data Sentinel-2: https://registry.opendata.aws/sentinel-2/
- Earth Search API: https://earth-search.aws.element84.com/v1/
- Earth Search project documentation: https://github.com/Element84/earth-search

## Phase 3 — Andhra Pradesh survey-number intake pilot

The dashboard now captures Andhra Pradesh parcel identifiers: survey number, village, mandal and district. Optional owner and extent fields are intentionally not required for satellite discovery. The assessment dossier prints the entered administrative details and clearly labels cadastral boundaries as unverified until a parcel polygon is confirmed.

### Official AP reference portals

- AP Bhunaksha (Government of Andhra Pradesh, cadastral mapping): https://bhunaksha.ap.gov.in/bhunakshalpm/28/index.jsp
- AP MeeBhoomi (land-record services): https://meebhoomi.ap.gov.in/
- ISRO Bhuvan Andhra Pradesh viewer: https://bhuvan-app1.nrsc.gov.in/state/AP
- Bhuvan's published information lists cadastral boundary coverage for Andhra Pradesh, but describes these layers as indicative/planning data rather than legal survey measurements: https://bhuvanlite.nrsc.gov.in/kyrdemo/

**Important integration boundary:** the public Bhunaksha portal is currently linked as an official verification step; this branch does not scrape its pages, bypass CAPTCHA/login controls, or claim that a survey number has been automatically resolved to a polygon. A verified GeoJSON parcel boundary is still required for exact parcel-level Sentinel-2 NDVI/NDWI calculations. If a parcel polygon cannot be obtained from an authorized source, the report must say boundary not verified rather than inventing one.

This AP pilot does not yet provide an automatic Bhunaksha API integration or embed a rendered true-colour satellite image into the PDF. Those are separate integration steps that require a documented, authorized spatial-data endpoint and an image-rendering pipeline.


## Phase 4 — Map-coordinate boundary fallback

Satellite analysis no longer requires users to paste GeoJSON. A user can zoom and pan the OpenStreetMap basemap, click at least three points around the land, and the browser constructs a polygon from those coordinates for the existing public Sentinel-2 analysis route. The analysis date range defaults to the most recent 365 days.

**Important:** this is a user-drawn outline, not an official cadastral boundary. The map does not automatically identify a survey number, owner, or legally measured acreage. NDVI/NDWI describe only the area the user outlines. Do not treat the result as a title certificate, survey measurement, or lending decision. OpenStreetMap tiles and attribution are provided by OpenStreetMap contributors.


## Phase 5 — State-wise land-record provider catalog

The intake form now selects a state-specific parcel identifier label for the 14 states/UTs listed in the current RBIH Unified Lending Interface Land Records Service documentation. Examples include AP survey number, Assam dag, Odisha khata, Rajasthan khata, and UP 16-digit ULPIN. Other states retain a generic state-specific parcel ID field and are explicitly marked as not connected.

The form links to the Government of India's DILRMP state/UT Record of Rights directory and RBIH LRS documentation. A provider appearing in RBIH documentation is **not** an active connection for this app: the LRS is an institutional integration and access approval/credentials have not been obtained or configured. No state API requests, owner lookups, or cadastral boundary retrievals are performed by this catalog.

Sources:
- DILRMP state/UT land-record directory: https://www.dilrmp.gov.in/dilrmpold/State-RoR-Web
- RBIH LRS service overview: https://docs.rbihub.in/unified-lending-interface/next-gen/land-records
- RBIH provider identifiers: https://development.docs.rbihub.in/unified-lending-interface/next-gen/land-records/concepts/providers


## Phase 6 — RBIH LRS integration readiness (credentials required)

This phase adds a server-only environment template and a non-sensitive readiness endpoint at `/api/land-records/status`. It does **not** make a land-record request and deliberately keeps `lookupEnabled: false`.

### Why live lookup is still blocked

RBIH's current LRS integration guide is for institutional ULI integrations. Onboarding includes IP/URL allowlisting, credentials, service subscription approval, JWT authentication, and a consent artefact. Master-data and ownership calls require the `consent-id` and `scope` headers. The LRS query flow is asynchronous (submit, poll, then read result).

Before enabling a real provider adapter, an authorized organization must supply its approved sandbox configuration and API specifications. Do not place credentials in source control or expose them through `NEXT_PUBLIC_*` variables. The readiness endpoint reports only whether server-side values exist; it does not validate credentials or prove provider access.

### Environment template

Copy `.env.example` into the deployment environment and fill values only after the organization has completed RBIH onboarding. Keep secrets in the hosting platform's encrypted environment-variable settings. Never commit a populated `.env` file.

### Official references

- RBIH LRS integration guide: https://docs.rbihub.in/unified-lending-interface/getting-started/service-integration/lrs
- RBIH onboarding prerequisites and timeline: https://docs.rbihub.in/unified-lending-interface/getting-started/service-integration
- RBIH developer portal access: https://docs.rbihub.in/unified-lending-interface/getting-started/service-integration/developer-portal

**Current status:** map-based boundary drawing and public Sentinel-2 NDVI/NDWI analysis are available in the feature branch; government survey-number lookup, official cadastral geometry, ownership verification, and verified acreage remain unavailable until an authorized provider integration is completed.
