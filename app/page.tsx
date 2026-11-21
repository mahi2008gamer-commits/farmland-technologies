"use client";

import { useMemo, useState } from "react";

type SearchForm = {
  state: string;
  district: string;
  mandal: string;
  village: string;
  latitude: string;
  longitude: string;
  pattadarName: string;
};

type SearchStatus = "idle" | "checking" | "unavailable" | "demo";

type SatelliteAnalysis = {
  status: "ready" | "partial" | "unavailable";
  message: string;
  ndviMean?: number;
  ndwiMean?: number;
  observationDate?: string;
  sceneId?: string;
  validPixelCount?: number;
  imageDataUrl?: string;
  imageUrl?: string;
  cloudCover?: number;
  areaRadiusKm?: number;
  observations?: Array<{ sceneId: string; date?: string | null; cloudCover?: number; ndviMean?: number; ndwiMean?: number }>;
};

const initialForm: SearchForm = {
  state: "Andhra Pradesh",
  district: "",
  mandal: "",
  village: "",
  latitude: "",
  longitude: "",
  pattadarName: ""
};

const officialLinks = [
  { label: "MeeBhoomi · 1-B & Adangal", url: "https://meebhoomi.ap.gov.in/", note: "Official AP revenue records portal" },
  { label: "BhuNaksha AP · Cadastral maps", url: "https://bhunaksha.ap.gov.in/bhunakshalpm", note: "Official survey and parcel map portal" },
  { label: "DILRMP · State record availability", url: "https://dilrmp.gov.in/dilrmpold/State-RoR-Web", note: "Government of India state-wise record links" }
];

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    arrow: "M5 12h14m-6-6 6 6-6 6",
    shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z",
    map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15",
    file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h8",
    layers: "m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5m-18 5 9 5 9-5",
    bank: "M3 10h18M5 10V20m5-10V20m4-10V20m5-10V20M2 21h20M12 3 2 8h20L12 3Z",
    check: "m5 12 4 4L19 6",
    search: "m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name] || paths.arrow} /></svg>;
}

export default function Home() {
  const [form, setForm] = useState<SearchForm>(initialForm);
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [message, setMessage] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [activeReportTab, setActiveReportTab] = useState(1);
  const [reportId, setReportId] = useState("");
  const [satellite, setSatellite] = useState<SatelliteAnalysis | null>(null);

  const hasCoordinates = Number.isFinite(Number(form.latitude)) && Number.isFinite(Number(form.longitude)) && form.latitude.trim() !== "" && form.longitude.trim() !== "" && Number(form.latitude) >= -90 && Number(form.latitude) <= 90 && Number(form.longitude) >= -180 && Number(form.longitude) <= 180;
  const hasLocation = Boolean(form.district.trim() && form.mandal.trim() && form.village.trim() && hasCoordinates);

  const update = (key: keyof SearchForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  };

  async function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasLocation) {
      setMessage("District, Mandal, Village, valid latitude and valid longitude are required.");
      return;
    }
    setStatus("checking");
    setReportOpen(true);
    setActiveReportTab(1);
    setReportId("FT-" + new Date().toISOString().slice(0, 10).replaceAll("-", "") + "-DRAFT");
    setSatellite(null);
    setMessage("Checking official land-record availability and requesting Sentinel-2 satellite analysis…");
    try {
      const response = await fetch("/api/land-records/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const result = await response.json();
      try {
        const satelliteResponse = await fetch("/api/satellite/analysis", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ latitude: Number(form.latitude), longitude: Number(form.longitude) })
        });
        const satelliteResult = await satelliteResponse.json();
        setSatellite(satelliteResult);
      } catch {
        setSatellite({ status: "unavailable", message: "Satellite analysis service could not be reached." });
      }
      if (response.ok && result.verified === true) {
        setStatus("unavailable");
        setMessage("A live source response was received. Review each source and its verification timestamp before relying on it.");
      } else {
        setStatus("unavailable");
        setMessage(result.message || "No authorised government data connection is configured. No land record has been verified.");
      }
    } catch {
      setStatus("unavailable");
      setMessage("The land-record connector is not available in this deployment. Your inputs are shown only as an unverified draft.");
      setSatellite({ status: "unavailable", message: "Satellite analysis could not be completed. Check the Copernicus credentials and try again." });
    }
  }

  function loadDemo() {
    setForm({
      state: "Andhra Pradesh",
      district: "Guntur",
      mandal: "Demo Mandal",
      village: "Demo Village",
      latitude: "16.3067",
      longitude: "80.4365",
      pattadarName: "Sample Pattadar (DEMO)"
    });
    setSatellite(null);
    setStatus("demo");
    setMessage("Illustrative sample loaded. These values are fictional and are not connected to a government record.");
    setReportId("FT-DEMO-1422A");
    setReportOpen(true);
    setActiveReportTab(1);
    fetch("/api/satellite/analysis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ latitude: 16.3067, longitude: 80.4365 }) })
      .then((response) => response.json()).then((result) => setSatellite(result))
      .catch(() => setSatellite({ status: "unavailable", message: "Satellite analysis is unavailable for this sample preview." }));
  }

  const reportSections = useMemo(() => [
    { id: 1, title: "Land identity", subtitle: "Survey reference & source status" },
    { id: 2, title: "Record verification", subtitle: "1-B, Adangal & ownership checks" },
    { id: 3, title: "Parcel map", subtitle: "Cadastral boundary & map evidence" }
  ], []);

  return (
    <main>
      <nav className="site-nav">
        <a className="wordmark" href="#home" aria-label="Farmland Technologies home">
          <span className="mark">F<span>.</span></span>
          <span className="wordmark-copy"><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span>
        </a>
        <div className="nav-links">
          <a href="#platform">Platform</a>
          <a href="#workflow">How it works</a>
          <a href="#sources">Data sources</a>
          <a href="#banking">For banks</a>
        </div>
        <a className="nav-cta" href="#land-search">Open land search <Icon name="arrow" /></a>
      </nav>

      <section className="hero" id="home">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> LAND INTELLIGENCE FOR AGRICULTURAL FINANCE</div>
            <h1>Know the land.<br /><em>Understand</em> the risk.</h1>
            <p className="hero-lede">A clearer starting point for agricultural land assessment — bringing public land-record sources, parcel mapping and lender workflows into one considered workspace.</p>
            <div className="hero-actions">
              <a className="button button-light" href="#land-search">Start land verification <Icon name="arrow" /></a>
              <a className="text-link" href="#platform">Explore the platform <span>↘</span></a>
            </div>
            <div className="hero-proof">
              <span className="proof-icon"><Icon name="shield" /></span>
              <span><strong>Source-first by design</strong><small>Unverified data is never presented as an official record.</small></span>
            </div>
          </div>
          <div className="hero-visual" aria-label="Illustrative aerial agricultural landscape and parcel mapping">
            <div className="visual-topline"><span>LAND INTELLIGENCE / 01</span><span>AP · INDIA</span></div>
            <div className="terrain">
              <div className="field field-a" /><div className="field field-b" /><div className="field field-c" /><div className="field field-d" />
              <svg className="parcel-lines" viewBox="0 0 620 500" preserveAspectRatio="none" aria-hidden="true">
                <path d="M60 30 260 80 245 220 60 180Z M260 80 460 25 540 180 245 220Z M60 180 245 220 300 430 45 390Z M245 220 540 180 570 390 300 430Z" />
                <path className="parcel-highlight" d="M260 80 460 25 540 180 245 220Z" />
                <path className="contour" d="M0 110 C130 70 210 130 320 85S500 65 620 95 M0 300 C120 260 220 340 360 285S510 260 620 300" />
              </svg>
              <div className="map-pin"><span /><b>PARCEL VIEW</b><small>Illustrative boundary</small></div>
              <div className="visual-coord">NOT TO SCALE <span>SCHEMATIC ONLY</span></div>
            </div>
            <div className="visual-caption"><span>GEOSPATIAL CONTEXT</span><span>01 / 03</span></div>
          </div>
        </div>
        <div className="hero-bottom"><span>LAND RECORDS</span><span>PARCEL INTELLIGENCE</span><span>AGRICULTURAL FINANCE</span><span>INSTITUTIONAL WORKFLOWS</span></div>
      </section>

      <section className="search-section" id="land-search">
        <div className="section-intro">
          <div className="eyebrow dark-eyebrow">01 / LAND VERIFICATION WORKSPACE</div>
          <h2>Start with<br /><em>coordinates.</em></h2>
          <p>Enter the administrative location and map coordinates. The satellite section will search public Sentinel-2 imagery and calculate area indicators for a 1 km radius around the point.</p>
          <div className="source-assurance"><Icon name="shield" /><span><strong>No fabricated records</strong><small>Live government integration is not yet connected in this prototype.</small></span></div>
        </div>
        <div className="search-card">
          <div className="card-top"><div><span className="step-label">PARCEL LOOKUP</span><h3>Land record search</h3></div><span className="secure-label">SECURE WORKSPACE</span></div>
          <form onSubmit={submitSearch}>
            <div className="form-row">
              <label>State <select value={form.state} onChange={(e) => update("state", e.target.value)}><option>Andhra Pradesh</option><option>Telangana</option><option>Karnataka</option><option>Other state (connector pending)</option></select></label>
              <label>District <input value={form.district} onChange={(e) => update("district", e.target.value)} placeholder="e.g. Guntur" required /></label>
            </div>
            <div className="form-row">
              <label>Mandal / Taluk <input value={form.mandal} onChange={(e) => update("mandal", e.target.value)} placeholder="Enter mandal" required /></label>
              <label>Village <input value={form.village} onChange={(e) => update("village", e.target.value)} placeholder="Enter village" required /></label>
            </div>
            <div className="form-row">
              <label>Latitude <input inputMode="decimal" type="number" step="any" min="-90" max="90" value={form.latitude} onChange={(e) => update("latitude", e.target.value)} placeholder="e.g. 16.3067" required /></label>
              <label>Longitude <input inputMode="decimal" type="number" step="any" min="-180" max="180" value={form.longitude} onChange={(e) => update("longitude", e.target.value)} placeholder="e.g. 80.4365" required /></label>
            </div>
            <div className="form-row"><label>Pattadar name <input value={form.pattadarName} onChange={(e) => update("pattadarName", e.target.value)} placeholder="Optional cross-check only" /></label><div className="coordinate-hint">WGS84 coordinates · Decimal degrees</div></div>
            <div className="privacy-note"><Icon name="shield" /><span>Coordinates identify a map point, not a legally verified cadastral boundary. Do not enter Aadhaar or other sensitive identifiers.</span></div>
            <div className="form-actions">
              <button className="button button-dark" type="submit" disabled={status === "checking"}>{status === "checking" ? "Checking sources…" : "Prepare verification dossier"} <Icon name="arrow" /></button>
              <button className="demo-button" type="button" onClick={loadDemo}>Load sample preview</button>
            </div>
            {message && <div className={"form-message " + (status === "demo" ? "demo-message" : "")} role="status">{message}</div>}
          </form>
          {status === "unavailable" && <div className="source-shortcuts"><strong>Continue with official sources</strong>{officialLinks.slice(0, 2).map((link) => <a key={link.label} href={link.url} target="_blank" rel="noreferrer">{link.label} ↗</a>)}</div>}
        </div>
      </section>

      {reportOpen && (
        <section className="report-workspace" id="report">
          <div className="report-heading">
            <div><div className="eyebrow dark-eyebrow">02 / VERIFICATION DOSSIER</div><h2>Land intelligence <em>report</em></h2><p>Reference {reportId} · {status === "demo" ? "Illustrative demo" : "Draft · source verification pending"}</p></div>
            <button className="button button-dark print-button" onClick={() => window.print()}>Print / Save PDF <Icon name="file" /></button>
          </div>
          <div className="report-tabs" role="tablist" aria-label="Report pages">
            {reportSections.map((item) => <button key={item.id} role="tab" aria-selected={activeReportTab === item.id} className={activeReportTab === item.id ? "active" : ""} onClick={() => setActiveReportTab(item.id)}><span>0{item.id}</span><b>{item.title}</b><small>{item.subtitle}</small></button>)}
          </div>
          <div className="report-page-preview">
            <ReportPage form={form} page={activeReportTab} status={status} reportId={reportId} satellite={satellite} />
          </div>
          <div className="print-all-pages" aria-hidden="true">
            <ReportPage form={form} page={1} status={status} reportId={reportId} satellite={satellite} />
            <ReportPage form={form} page={2} status={status} reportId={reportId} satellite={satellite} />
            <ReportPage form={form} page={3} status={status} reportId={reportId} satellite={satellite} />
          </div>
          <div className="report-footnote"><Icon name="shield" /> This dossier is a workflow preview, not a title certificate, encumbrance certificate, legal opinion or credit decision.</div>
        </section>
      )}

      <section className="platform-section" id="platform">
        <div className="platform-heading"><div className="eyebrow dark-eyebrow">03 / THE PLATFORM</div><h2>One parcel. A clearer<br /><em>picture of the land.</em></h2><p>Built around the questions lenders need answered — with evidence, provenance and gaps kept visible.</p></div>
        <div className="platform-grid">
          <article className="feature-card feature-large"><div className="feature-icon"><Icon name="file" /></div><span className="feature-number">01 — RECORDS</span><h3>Land record intelligence</h3><p>Organise 1-B, Adangal, pattadar and survey references with a clear source and verification status for every field.</p><div className="feature-footer">SOURCE ATTRIBUTION / RECORD STATUS</div></article>
          <article className="feature-card"><div className="feature-icon"><Icon name="map" /></div><span className="feature-number">02 — GEOSPATIAL</span><h3>Parcel mapping</h3><p>Bring cadastral maps and administrative geography into the same review workflow.</p><div className="feature-footer">BOUNDARIES / MAP EVIDENCE</div></article>
          <article className="feature-card"><div className="feature-icon"><Icon name="bank" /></div><span className="feature-number">03 — BANKING</span><h3>Credit workflows</h3><p>Give authorised teams a structured view of land evidence, document gaps and review milestones.</p><div className="feature-footer">ASSESSMENT / AUDIT TRAIL</div></article>
          <article className="feature-card feature-wide"><div className="feature-icon"><Icon name="layers" /></div><span className="feature-number">04 — AGRICULTURE</span><h3>Farm context & intelligence</h3><p>Prepare for future integration of soil, crop and earth-observation layers. Satellite-derived indicators are shown only when a real observation source and date are available.</p><div className="feature-footer">CROP CONTEXT / EARTH OBSERVATION</div></article>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="workflow-intro"><div className="eyebrow">04 / REVIEW WORKFLOW</div><h2>Evidence before<br /><em>assessment.</em></h2><p>A disciplined process from a parcel reference to an auditable lending review.</p></div>
        <div className="workflow-list">
          {[
            ["01", "Identify the parcel", "Capture state, district, mandal, village and survey reference."],
            ["02", "Check official records", "Verify 1-B and Adangal directly against the relevant state source."],
            ["03", "Review parcel geography", "Compare cadastral map evidence and note boundary limitations."],
            ["04", "Compile the dossier", "Keep source links, timestamps, missing fields and reviewer notes together."]
          ].map((item) => <div className="workflow-item" key={item[0]}><span>{item[0]}</span><div><h3>{item[1]}</h3><p>{item[2]}</p></div><Icon name="arrow" /></div>)}
        </div>
      </section>

      <section className="sources-section" id="sources">
        <div className="eyebrow dark-eyebrow">05 / OFFICIAL DATA ECOSYSTEM</div>
        <div className="sources-heading"><h2>Connected to the<br /><em>right sources.</em></h2><p>These government portals are the current verification destinations. Public viewing portals and map services do not automatically provide a free, documented developer API.</p></div>
        <div className="source-list">{officialLinks.map((link, index) => <a className="source-row" href={link.url} target="_blank" rel="noreferrer" key={link.label}><span className="source-index">0{index + 1}</span><span className="source-name"><strong>{link.label}</strong><small>{link.note}</small></span><span className="source-open">OPEN OFFICIAL SOURCE ↗</span></a>)}</div>
        <div className="integration-note"><span className="integration-dot" /><span><strong>Integration status</strong><small>Official portal links available · API credentials / authorised integration pending</small></span><span className="pending-pill">PENDING</span></div>
      </section>

      <section className="banking-section" id="banking">
        <div className="banking-copy"><div className="eyebrow">06 / INSTITUTIONAL WORKSPACE</div><h2>Designed for the<br /><em>people who review.</em></h2><p>Bring land-document checks, map evidence and reviewer notes into a repeatable process for banks, NBFCs and agricultural finance teams.</p><a className="button button-light" href="#land-search">Explore the workflow <Icon name="arrow" /></a></div>
        <div className="banking-visual">
          <div className="bank-panel-top"><span>LAND REVIEW / OVERVIEW</span><span className="review-status">PROTOTYPE</span></div>
          <div className="bank-kpis"><div><small>RECORD SOURCES</small><strong>03</strong><span>Official destinations</span></div><div><small>VERIFIED FIELDS</small><strong>—</strong><span>Awaiting live connector</span></div></div>
          <div className="review-line"><span>01</span><div><strong>Parcel identity</strong><small>Location & survey reference</small></div><b className="review-pending">INPUT REQUIRED</b></div>
          <div className="review-line"><span>02</span><div><strong>Ownership record</strong><small>1-B / Adangal source check</small></div><b className="review-pending">NOT CONNECTED</b></div>
          <div className="review-line"><span>03</span><div><strong>Cadastral map</strong><small>Official parcel boundary</small></div><b className="review-pending">NOT CONNECTED</b></div>
        </div>
      </section>

      <footer className="site-footer">
        <a className="wordmark footer-mark" href="#home"><span className="mark">F<span>.</span></span><span className="wordmark-copy"><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span></a>
        <p>Land Intelligence · Agriculture · Banking Technology</p>
        <span>© 2026 Farmland Technologies. Prototype experience.</span>
      </footer>
    </main>
  );
}

function ReportPage({ form, page, status, reportId, satellite }: { form: SearchForm; page: number; status: SearchStatus; reportId: string; satellite: SatelliteAnalysis | null }) {
  const demo = status === "demo";
  const stateLabel = demo ? "DEMO INPUT" : "USER-ENTERED · NOT VERIFIED";
  if (page === 1) {
    return <article className="dossier-sheet"><div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div><div className="dossier-kicker">LAND VERIFICATION DOSSIER / PAGE 01</div><h3>Parcel identity<br /><em>& source context.</em></h3><div className="dossier-alert">{demo ? "ILLUSTRATIVE SAMPLE — NOT A GOVERNMENT RECORD" : "DRAFT DOSSIER — OFFICIAL RECORDS NOT YET VERIFIED"}</div><div className="dossier-fields"><div><small>STATE</small><strong>{form.state || "—"}</strong></div><div><small>DISTRICT</small><strong>{form.district || "—"}</strong></div><div><small>MANDAL / TALUK</small><strong>{form.mandal || "—"}</strong></div><div><small>VILLAGE</small><strong>{form.village || "—"}</strong></div><div><small>LATITUDE</small><strong>{form.latitude || "—"}</strong></div><div><small>LONGITUDE</small><strong>{form.longitude || "—"}</strong></div><div><small>PATTADAR NAME · OPTIONAL</small><strong>{form.pattadarName || "Not provided"}</strong></div></div><div className="dossier-section"><span>01</span><div><h4>Parcel reference</h4><p>The location and coordinate reference above are supplied as search inputs. They do not independently establish ownership, possession, extent or legal title.</p></div></div><div className="dossier-section"><span>02</span><div><h4>Source provenance</h4><p>Reference ID: {reportId || "Pending"}<br />Input status: {stateLabel}<br />Government source response: Not received</p></div></div><div className="dossier-footer"><span>CONFIDENTIAL WORKFLOW PREVIEW · VERIFY AGAINST ORIGINAL GOVERNMENT RECORDS</span><b>01 / 03</b></div></article>;
  }
  if (page === 2) {
    return <article className="dossier-sheet"><div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div><div className="dossier-kicker">LAND VERIFICATION DOSSIER / PAGE 02</div><h3>Record verification<br /><em>& document checks.</em></h3><div className="dossier-alert">NO LIVE 1-B / ADANGAL CONNECTION IS CONFIGURED</div><div className="verification-table"><div className="table-head"><span>RECORD / FIELD</span><span>STATUS</span><span>SOURCE</span></div>{[["1-B / Record of Rights","Not verified","MeeBhoomi"],["Adangal / crop record","Not verified","MeeBhoomi"],["Pattadar details","Not verified","MeeBhoomi"],["Land extent","Not available","Official extract"],["Mutation / changes","Not verified","Revenue source"],["Encumbrance / mortgage","Not checked","Registration source"]].map((row) => <div className="table-row" key={row[0]}><strong>{row[0]}</strong><span className="status-unchecked">{row[1]}</span><small>{row[2]}</small></div>)}</div><div className="satellite-index-panel"><h4>Satellite-derived indicators · 1 km radius</h4><div className="satellite-index-grid"><div><small>NDVI · VEGETATION · LATEST</small><strong>{satellite?.ndviMean != null ? satellite.ndviMean.toFixed(3) : "No reading"}</strong></div><div><small>NDWI · WATER · LATEST</small><strong>{satellite?.ndwiMean != null ? satellite.ndwiMean.toFixed(3) : "No reading"}</strong></div></div><p>{satellite?.message || "Awaiting real Sentinel-2 observations and raster statistics."}</p><small>Latest scene: {satellite?.observationDate || "Not available"} · Cloud cover: {satellite?.cloudCover != null ? `${satellite.cloudCover.toFixed(1)}%` : "Not available"} · Radius: {satellite?.areaRadiusKm ?? 1} km</small>{satellite?.observations?.length ? <div className="satellite-history"><strong>RECENT OBSERVATIONS · DATE-WISE</strong><div className="satellite-history-head"><span>DATE</span><span>NDVI</span><span>NDWI</span><span>CLOUD</span></div>{satellite.observations.map((item) => <div className="satellite-history-row" key={item.sceneId}><span>{item.date ? new Date(item.date).toLocaleDateString("en-IN") : "—"}</span><b>{item.ndviMean != null ? item.ndviMean.toFixed(3) : "—"}</b><b>{item.ndwiMean != null ? item.ndwiMean.toFixed(3) : "—"}</b><span>{item.cloudCover != null ? `${item.cloudCover.toFixed(0)}%` : "—"}</span></div>)}</div> : null}</div><div className="dossier-section"><span>03</span><div><h4>What is required to verify</h4><p>Open the official state portal, select the matching revenue jurisdiction, retrieve the current extract and compare the survey subdivision, pattadar and extent. Record the document date and source URL.</p></div></div><div className="dossier-source-links"><a href="https://meebhoomi.ap.gov.in/" target="_blank" rel="noreferrer">OPEN MEEBHOOMI ↗</a><a href="https://dilrmp.gov.in/dilrmpold/State-RoR-Web" target="_blank" rel="noreferrer">STATE RoR LINKS ↗</a></div><div className="dossier-footer"><span>NO OWNERSHIP OR LIABILITY CONCLUSION HAS BEEN DRAWN</span><b>02 / 03</b></div></article>;
  }
  return <article className="dossier-sheet"><div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div><div className="dossier-kicker">LAND VERIFICATION DOSSIER / PAGE 03</div><h3>Parcel map<br /><em>& spatial evidence.</em></h3><div className="satellite-image-frame">{satellite?.imageUrl || satellite?.imageDataUrl ? <><img src={satellite.imageUrl || satellite.imageDataUrl} alt="Sentinel-2 satellite imagery around the entered coordinates" /><div className="radius-overlay"><div className="radius-circle"><span>1 KM RADIUS</span></div><i className="radius-center" /></div><div className="radius-map-legend">2 KM DIAMETER AREA · COORDINATE-CENTRED</div></> : <div className="map-placeholder"><div className="map-grid-lines" /><div className="map-placeholder-center"><Icon name="map" /><strong>NO MATCHING SATELLITE IMAGE</strong><small>{satellite?.message || "Waiting for a public Sentinel-2 observation"}</small></div><span className="map-placeholder-tag">1 KM RADIUS · NOT A CADASTRAL BOUNDARY</span></div>}</div><div className="dossier-section"><span>04</span><div><h4>Satellite observation & map evidence</h4><p>Coordinate: {form.latitude}, {form.longitude}. Scene: {satellite?.sceneId || "Not available"}. Acquisition: {satellite?.observationDate || "Not available"}. This is a 1 km radius satellite observation area centred on the entered coordinates, not an official cadastral boundary or land-record extract.</p></div></div><div className="dossier-source-links"><a href="https://bhunaksha.ap.gov.in/bhunakshalpm" target="_blank" rel="noreferrer">OPEN BHUNAKSHA AP ↗</a><a href="https://apsac.ap.gov.in/?page_id=6966" target="_blank" rel="noreferrer">APSSAC MAP SERVICES ↗</a></div><div className="dossier-disclaimer"><strong>IMPORTANT LIMITATION</strong><p>This report is a workflow draft only. It is not a title certificate, encumbrance certificate, survey sketch, legal opinion, valuation or credit recommendation. A bank must independently verify current official records and obtain required customer authorisation before any lending decision.</p></div><div className="dossier-footer"><span>END OF DOSSIER · SOURCE VERIFICATION REQUIRED</span><b>03 / 03</b></div></article>;
}
