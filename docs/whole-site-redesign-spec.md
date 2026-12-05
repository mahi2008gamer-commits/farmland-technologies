# Farmland Technologies — Whole-Site Redesign Specification

Status: Discovery, strategy, architecture and design specification (Phases 1–4)
Working branch: `preview/auto-village-map-zoom`
Baseline commit reviewed: `97e20960e48864fa32e6fec1eb6dbdf068513b36`
Production alias observed on this same baseline: `farmland-technologies.vercel.app`

## 1. Client brief and verified business context

### Product positioning evidenced by the current website and repository
Farmland Technologies presents a source-first land-intelligence workflow for agricultural finance. Its stated audience includes banks, NBFCs and agricultural-finance review teams. The current experience combines administrative location selection, user-drawn parcel geography, public satellite catalogue context, a printable verification dossier and links to official record portals.

Do not imply that Farmland Technologies is a government agency, a land-record authority, a title insurer, a lender, or an official cadastral data provider.

### Current website objectives
1. Explain the land-intelligence proposition clearly to institutional visitors.
2. Let a user identify a location and draw a parcel-shaped area on a map.
3. Retrieve available Copernicus Sentinel-2 L2A scene metadata and, when credentials are configured, calculate NDVI/NDWI statistics for the submitted geometry.
4. Generate a three-page, printable workflow dossier that preserves source status and limitations.
5. Direct users to official portals for independent land-record and cadastral checks.
6. Provide a contact path for product enquiries and institutional collaboration.

### Verified current features
- Single-page landing experience with anchor navigation: Home, Platform, Land Intelligence, How it works, For banks and Contact.
- State → district → mandal/taluk → village hierarchy selectors.
- Location hierarchy data is fetched through server routes that call third-party LGD mirror services and VoiceOfVillage with fallbacks; the code does not directly query an official LGD API. Treat this as directory data, not as a government-certified response.
- Manual district, mandal and village entry when a directory request fails.
- Nominatim geocoding for manually entered location names, with a server-side timeout and cache.
- Custom slippy-map UI with Esri World Imagery and OpenStreetMap street tiles, pan, zoom, reset and satellite/street toggle.
- Parcel selection by 2–5 points; two points form a rectangle and 3–5 points form a polygon. The selected shape is user-drawn, not cadastral geometry.
- Automatic map centering/zooming for selected administrative locations and selected parcel geometry.
- Optional pattadar-name input, currently described as a cross-check only.
- Land-record search route intentionally returns `OFFICIAL_DATA_SOURCE_NOT_CONNECTED` with HTTP 503; no owner/title/extent result is returned.
- Copernicus Sentinel-2 L2A STAC search for recent observations intersecting the submitted geometry.
- Optional Copernicus Statistical API processing for NDVI and NDWI; it requires server-side `CDSE_CLIENT_ID` and `CDSE_CLIENT_SECRET`. Without credentials, scene metadata may be returned while indices remain unavailable.
- Three-page dossier: parcel identity/source context; record-verification status and satellite indicators; parcel map/spatial evidence and limitations.
- Print / Save PDF via browser print.
- Sample/demo mode explicitly labels fictional sample inputs.
- Official-source shortcuts: MeeBhoomi, BhuNaksha AP, DILRMP state RoR directory and APSSAC map services.
- Banking/institutional messaging, workflow explanation and contact details.

### Facts not established; do not invent
- No authorised government land-record API or owner-level 1-B/Adangal integration is configured.
- No confirmed cadastral boundary API is configured.
- No production-grade user accounts, roles, bank tenancy, reviewer audit trail, case storage, payments or submission backend is evidenced.
- No verified customer logos, testimonials, certifications, awards, performance statistics or lending outcomes are evidenced.
- No contact form backend is evidenced; current contact area exposes contact links/details.
- The current repository README describes the product as a prototype workflow, not a certified land-verification service.

## 2. Current-state UX and technical audit

### Strengths to preserve
- Strong source-first positioning and clear disclaimers.
- Useful location hierarchy and manual-entry fallback.
- A map-first parcel selection workflow.
- Explicit separation between user-drawn geometry and cadastral boundaries.
- Copernicus source attribution and index caveats.
- Printable dossier structure and sample-data labels.
- Official portal links rather than fabricated record values.
- Existing API boundaries and no new dependency requirement as the default.

### Priority issues to address during implementation
1. **Information hierarchy:** the landing page is long and mixes marketing narrative, a large workflow and institutional messaging. Reorder it around user intent and a clear primary task.
2. **Visual consistency:** the stylesheet contains successive visual override layers and competing forest/ivory, navy/cyan and glassmorphism treatments. Consolidate into a documented token system.
3. **Navigation:** keep the single-page architecture unless a real user journey justifies another route; make mobile navigation accessible and predictable.
4. **Map resilience:** add explicit tile-loading/error states, clear map instructions, accessible control labels and a robust selection/edit/reset flow. Never imply that the map outline is a legal parcel boundary.
5. **Geometry validation:** validate point count, coordinate ranges, closed rings, area and self-intersection before submitting analysis. Do not silently coerce invalid geometry.
6. **Location provenance:** accurately label hierarchy data as third-party directory data sourced through configured providers/fallbacks. Distinguish location lookup from official record verification.
7. **Workflow state:** communicate land-record unavailability separately from satellite status. Do not collapse independent source outcomes into one generic success/failure state.
8. **Satellite status:** distinguish catalogue scene metadata, image preview availability and calculated NDVI/NDWI. Show the source, observation date, time window, cloud cover, valid pixels and resolution only when returned.
9. **Dossier clarity:** preserve all three pages, improve print layout and ensure all fields carry provenance/status. A draft dossier must not look like a title certificate or lending approval.
10. **Privacy:** explain what is sent to location/geocoding and satellite services. Keep optional personal data minimal; do not request Aadhaar, bank details or unrelated identifiers.
11. **Accessibility:** add keyboard-accessible map alternatives or a coordinate-entry route, visible focus, semantic headings, form error association, sufficient contrast and reduced-motion handling.
12. **Performance:** reduce unnecessary perpetual animation and heavy client work; lazy-load noncritical visuals where possible; keep map tile requests bounded and responsive.
13. **SEO:** expand metadata, social previews, canonical strategy where applicable, heading structure and descriptive link text without keyword stuffing.
14. **Contact:** retain only verified contact details and make email/telephone links usable. Do not add a nonfunctional form.

## 3. Brand strategy

### Positioning
A considered land-intelligence workspace that helps agricultural-finance teams assemble geographic context, source references and review-ready evidence — while keeping unknowns visible.

### Brand personality
Institutional, precise, calm, evidence-led, geographically literate, transparent and quietly premium.

### Messaging hierarchy
- Primary: Know the land. Understand the evidence.
- Supporting: Parcel context, source provenance and satellite observations in one review workflow.
- Trust promise: Unverified data is never presented as an official record.
- CTA: Explore land intelligence / Start a parcel review.
- Qualification: User-selected map geometry is not a cadastral boundary; land ownership and legal title require independent official verification.

Avoid absolute claims such as “instant ownership verification”, “100% accurate”, “bank-approved”, “government verified” or guaranteed lending decisions.

### Visual direction
Use a refined cartographic/editorial system: deep forest green, warm ivory, muted gold and restrained mineral/earth neutrals. Satellite and parcel imagery should be real, sourced and correctly attributed; schematic cartography must be labelled illustrative. Prefer precise linework, map-grid details, measured typography and generous whitespace over generic gradients, excessive glassmorphism or decorative animation.

## 4. Site architecture and user journeys

### Sitemap
- Home (single-page anchor)
  - Hero / proposition
  - Trust and capability summary
  - Land intelligence workspace
  - Platform capabilities
  - Evidence workflow
  - Data sources and limitations
  - Institutional use cases
  - Contact
- Interactive dossier is an in-page workspace state, not a separate marketing page.
- Official external portals open in a new tab with safe rel attributes.

### Primary journeys
**Institutional visitor:** Home → understand proposition → review capabilities and limitations → inspect evidence workflow → contact.

**Parcel-review user:** Land intelligence → choose State/District/Mandal/Village or manual location → map zooms to context → choose basemap → draw 2–5 points → review selected geometry/coordinates → request dossier → independently inspect record links and satellite result status → print/save draft.

**Directory fallback:** directory request fails → preserve parent selections → show clear manual-entry fallback → geocode typed location if available → keep location result separate from official record verification.

**Satellite partial/unavailable:** explain exactly which part is available (catalogue, preview, indices) → show source/time/limitations → do not imply land ownership was verified.

## 5. Design system

### Color tokens
- Forest 950: #0B241B
- Forest 900: #103B2D
- Forest 800: #174C39
- Forest 700: #23634A
- Ivory 50: #FAFAF6
- Ivory 100: #F3F2E9
- Sage 300: #B9C7B8
- Ink 900: #18231D
- Slate 600: #66736B
- Gold 500: #B99A58
- Gold 200: #E5D7B4
- Info: #426B7A
- Warning: #94672B
- Error: #A54438
- Success: #2F7654

Use gold as a restrained accent, not for long body copy. Maintain WCAG AA contrast for text and interactive controls.

### Typography
- Display/headings: Manrope, with a system sans-serif fallback.
- Body/UI: DM Sans, with a system sans-serif fallback.
- Technical labels/coordinates: DM Mono.
- Use responsive clamp-based scales; avoid tiny metadata below 12px for essential information.
- Keep long-form body copy around 60–75 characters per line.

### Spacing and layout
- 4px base spacing scale; common steps 8, 12, 16, 24, 32, 48, 64, 80, 112.
- Max content width: 1280px; reading text width: 680px.
- Desktop grid: 12 columns, 24px gutters.
- Tablet: 8 columns, 20px gutters.
- Mobile: 4 columns, 16px gutters.
- Breakpoints: 640px, 768px, 1024px, 1280px.
- Main page side padding: clamp(20px, 5vw, 80px).

### Component specifications
- Header: compact, sticky, high-contrast; clear active anchor; accessible mobile menu with keyboard and escape support.
- Buttons: solid forest primary, quiet text secondary, visible focus and disabled/loading states; minimum 44px target height.
- Cards: ivory/white surfaces with fine neutral borders; avoid repeated identical card grids.
- Map: dominant functional surface, compact toolbar, persistent source attribution, loading/error/empty states, accessible controls and non-map coordinate alternative.
- Status: distinct badges and explanatory copy for verified, user-entered, directory-derived, unavailable, partial and demo states.
- Dossier: editorial report pages, stable print margins, repeatable headers/footers, no misleading certificate styling.
- Footer/contact: concise, verified contact paths and legal/product limitations.

### Motion
- Motion should clarify transitions only; no perpetual background animation required for core usability.
- Respect `prefers-reduced-motion`.
- Avoid scroll hijacking; native smooth scrolling is preferred over a continuous animation loop.

## 6. Development and quality gates

### Implementation approach
- Retain Next.js 15, React 19 and TypeScript already in use.
- Prefer CSS Modules or consolidated global design tokens; avoid introducing dependencies without a demonstrated need.
- Keep server routes server-side and secrets out of client bundles.
- Preserve the fail-closed land-record endpoint.
- Add runtime validation for untrusted API payloads and submitted geometry.
- Keep the existing single-page experience and dossier unless tests show a specific architecture problem.

### Required QA
- Build, lint and TypeScript checks.
- Desktop (1440px), tablet (768px) and mobile (390px / 360px) visual review.
- Keyboard-only navigation and visible focus.
- Reduced-motion and no-WebGL fallback.
- Location hierarchy loading, empty and error states.
- Manual location entry and geocoding fallback.
- Map tile failures, both basemaps, pan, zoom, reset, 2–5 point selection and invalid geometry.
- Land-record 503 response remains transparent and does not fabricate data.
- Copernicus configured, partial, no-scene, invalid-geometry and unavailable states.
- Dossier tabs, all three print pages and print/PDF output.
- External links, email/phone links, metadata and console/network errors.

### Delivery constraints
- All source changes only on `preview/auto-village-map-zoom`.
- Do not modify other branches or `main`.
- Use preview deployments for review.
- Do not merge, alias to production, or deploy production without explicit user approval.
- A successful build is not a substitute for rendered visual inspection.
