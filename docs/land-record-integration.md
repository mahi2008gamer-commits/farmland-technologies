# Land-record integration notes

## What is verified

| Source | What it provides | What this application may safely use it for |
| --- | --- | --- |
| [MeeBhoomi](https://meebhoomi.ap.gov.in/) | Andhra Pradesh's public land-record portal for citizen-facing records such as 1-B and Adangal | Direct users to verify official records. No public developer API contract is configured here. |
| [BhuNaksha AP](https://bhunaksha.ap.gov.in/bhunakshalpm) | Official AP cadastral mapping / survey parcel viewer | Direct users to inspect official parcel maps. Do not infer parcel geometry from a basemap. |
| [DILRMP State RoR directory](https://dilrmp.gov.in/dilrmpold/State-RoR-Web) | Government of India directory of state/UT Record of Rights portals | Discover the correct state portal; it is not a nationwide owner lookup API. |
| [APSSAC WMS services](https://apsac.ap.gov.in/?page_id=6966) | Published Andhra Pradesh geospatial WMS layers, including administrative boundaries and thematic layers | Add geographic context after checking layer metadata. These layers do not establish a specific cadastral survey boundary. |

## API decision

The public official sources checked for this prototype did not establish a free, documented public API for owner-level AP 1-B / Adangal retrieval or one India-wide survey-number lookup API. A public web portal, WMS endpoint, or state-wise directory must not be described as an owner-record API.

The search route therefore returns HTTP 503 with OFFICIAL_DATA_SOURCE_NOT_CONNECTED. This is intentional fail-closed behaviour.

## Production adapter contract

Before enabling live search, obtain and document the relevant government's or authorised provider's integration terms and technical contract. A production adapter should return, for every field:

- value
- sourceName
- sourceRecordUrl
- retrievedAt
- recordEffectiveDate (when available)
- verificationStatus (verified, not_found, unavailable, manual_review)
- limitations

Never fill missing values from guesses, user-entered text, geocoding, satellite imagery, or an unrelated dataset. A farmer name supplied by the user is a cross-check input, not proof of title.

## Map rules

- Use BhuNaksha or an authorised cadastral source for plot boundaries and survey subdivisions.
- Use APSSAC / Survey of India / Bhuvan WMS only for the layers and scale that their metadata actually describes.
- Keep a visible distinction between administrative geography, satellite basemaps and cadastral boundaries.
- If the cadastral layer is unavailable, show CADASTRAL MAP NOT LOADED; do not draw a fake polygon.

## Privacy and banking safeguards

- Do not collect Aadhaar, bank account numbers, phone numbers or unrelated identifiers in the public search form.
- Use only the minimum farmer / parcel details needed for a permitted check.
- Require appropriate customer authorisation and institutional access before retrieving restricted records.
- Keep source timestamps, reviewer identity, access logs and the original official extract for audit.
- Do not make automated lending, ownership or fraud decisions from an unverified report.
