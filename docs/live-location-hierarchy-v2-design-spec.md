# Live Location Hierarchy v2 — Design Specification

## Discovery and scope
- Product: Farmland Technologies, an agricultural land-intelligence prototype.
- Audience: land operations teams and users preparing a parcel location profile.
- Route: `/live-location-hierarchy-v2`.
- Objective: provide a clear, guided way to assemble an administrative location path and optionally capture device coordinates.
- Existing dashboard: remains untouched.
- Verified integrations available in the repository: Copernicus STAC catalogue search; no authoritative administrative-boundary or land-record hierarchy API is connected.

## Positioning and messaging
- Positioning: a careful location-intake workspace for agricultural parcel intelligence.
- Personality: precise, calm, institutional, transparent.
- Primary message: build a structured parcel location profile; verify official administrative details before operational use.
- No fabricated claims of live government records, parcel matching, cadastral boundaries, or reverse geocoding.

## Visual direction
- Palette: forest green (#173F32), deep green (#102E26), warm ivory (#F5F2E9), muted gold (#B79A62), ink (#1D2A25), sage neutrals.
- Typography: existing DM Sans / Manrope family; use system fallbacks where unavailable.
- Image direction: custom abstract cartographic SVG; no stock imagery or fake satellite imagery.
- Tone: premium geospatial instrument panel, editorial title treatment, fine rules, restrained gold accents.

## Information architecture
1. Branded top bar and breadcrumb.
2. Page introduction and prototype/data-status label.
3. Main location workspace:
   - administrative path selector (state → district → mandal → village);
   - survey / parcel reference input;
   - explicit, user-initiated browser geolocation action;
   - coordinate/accuracy status with clear action;
   - structured profile preview and map-inspired visual.
4. Source and verification note.
5. Footer navigation back to dashboard.

## Interaction and privacy
- Administrative options are explicitly illustrative demo entries, not an authoritative directory.
- Browser geolocation runs only after the user activates the button and grants browser permission.
- Coordinates remain in page state only; no API request, persistence, or automatic sharing is performed.
- Clearing location removes captured coordinates from the page state.
- Cascading selects reset downstream values when an upstream choice changes.
- All controls have labels, keyboard focus styles, and status messaging.

## Design tokens and responsive rules
- Content max width: 1440px; desktop two-column workspace with a narrow profile summary.
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64px.
- Radius: 8px controls, 14px cards, 22px hero surfaces.
- Breakpoints: 1080px tablet, 720px mobile.
- Motion: short opacity/transform transitions only; respect reduced-motion preferences.
- Components: top navigation, eyebrow, status pill, hierarchy field, coordinate panel, map preview, source note, primary/secondary actions.

## Technical and QA checklist
- Next.js 15 / React 19 / TypeScript; CSS Modules; no new dependencies.
- Semantic landmarks and form labels; responsive grid; accessible live status.
- No external location API or geolocation call on page load.
- Verify the route through a Vercel preview build before proposing merge/deployment.
