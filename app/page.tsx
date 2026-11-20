"use client";

import { useMemo, useState } from "react";
import LandMap from "./components/LandMap";

type SampleKey = "paddy" | "aqua";

type Parcel = {
  key: SampleKey;
  title: string;
  district: string;
  mandal: string;
  village: string;
  survey: string;
  extent: string;
  declaredUse: string;
  finding: string;
  ndvi: string;
  ndwi: string;
  observation: string;
  source: string;
  terrain: string;
  note: string;
};

const samples: Record<SampleKey, Parcel> = {
  paddy: {
    key: "paddy",
    title: "West Godavari · Paddy parcel",
    district: "West Godavari",
    mandal: "Bhimavaram",
    village: "Vendra",
    survey: "214/2A",
    extent: "3.40 acres",
    declaredUse: "Kharif paddy (sample declaration)",
    finding: "Illustrative standing-paddy scenario",
    ndvi: "0.74",
    ndwi: "0.18",
    observation: "16 Nov 2026 · sample metadata",
    source: "Sentinel-2 style sample record · not fetched live",
    terrain: "Delta lowland",
    note: "Low-lying canal-fed delta scenario. Drainage conditions should be checked against verified elevation and local records."
  },
  aqua: {
    key: "aqua",
    title: "West Godavari · Aquaculture scenario",
    district: "West Godavari",
    mandal: "Undi",
    village: "Chilukuru",
    survey: "88/1B",
    extent: "4.85 acres",
    declaredUse: "Paddy (sample declaration)",
    finding: "Illustrative open-water / aquaculture scenario",
    ndvi: "0.09",
    ndwi: "0.62",
    observation: "16 Nov 2026 · sample metadata",
    source: "Sentinel-1 style sample record · not fetched live",
    terrain: "Riverside / riparian",
    note: "Illustrative water-detection discrepancy. Field inspection, parcel boundary confirmation and applicable permissions are required."
  }
};

const districts = [
  "West Godavari", "East Godavari", "Eluru", "Konaseema", "Kakinada",
  "Krishna", "NTR", "Guntur", "Bapatla", "Palnadu", "Prakasam",
  "Markapuram", "Polavaram", "Visakhapatnam", "Anakapalli",
  "Alluri Sitharama Raju", "Vizianagaram", "Srikakulam",
  "Parvathipuram Manyam", "SPSR Nellore", "Tirupati", "Chittoor",
  "Annamayya", "YSR Kadapa", "Kurnool", "Nandyal",
  "Ananthapuramu", "Sri Sathya Sai"
];

export default function Home() {
  const [activeKey, setActiveKey] = useState<SampleKey>("paddy");
  const [district, setDistrict] = useState("West Godavari");
  const [mandal, setMandal] = useState("Bhimavaram");
  const [village, setVillage] = useState("Vendra");
  const [survey, setSurvey] = useState("214/2A");
  const [pilotName, setPilotName] = useState("");
  const [pilotOrg, setPilotOrg] = useState("");
  const [pilotVillage, setPilotVillage] = useState("");
  const [pilotNotice, setPilotNotice] = useState("");
  const [lookupNotice, setLookupNotice] = useState("");

  const active = samples[activeKey];
  const searchSummary = useMemo(
    () => [district, mandal, village, survey].filter(Boolean).join(" · "),
    [district, mandal, village, survey]
  );

  function loadSample(key: SampleKey) {
    const parcel = samples[key];
    setActiveKey(key);
    setDistrict(parcel.district);
    setMandal(parcel.mandal);
    setVillage(parcel.village);
    setSurvey(parcel.survey);
    setLookupNotice("Sample scenario loaded. All parcel and satellite details shown are illustrative, not a live verification.");
  }

  function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mandal.trim() || !village.trim() || !survey.trim()) return;
    setLookupNotice("Request details are ready. Live cadastral and satellite lookup is not connected in this prototype, so no real verification has been performed.");
  }

  function handlePilot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPilotNotice("Your pilot request has been prepared in this demo only. No message was sent because a verified contact endpoint is not configured yet.");
  }

  function printReport() {
    window.print();
  }

  return (
    <main className="anthariksh-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Farmland Technologies home">
          <div className="brand-icon">F</div>
          <div><strong>FARMLAND</strong><span>TECHNOLOGIES</span></div>
        </a>
        <div className="nav-label">ANTHARIKSH WORKSPACE</div>
        <a className="nav-item selected" href="#overview">01 · Overview</a>
        <a className="nav-item" href="#workspace">02 · Parcel workspace</a>
        <a className="nav-item" href="#observations">03 · Observations</a>
        <a className="nav-item" href="#workflow">04 · Data workflow</a>
        <a className="nav-item" href="#report">05 · Report</a>
        <a className="nav-item" href="#pilot">06 · Pilot request</a>
        <div className="sidebar-bottom">
          <div className="demo-tag">DEMO ENVIRONMENT</div>
          <p>Geospatial intelligence for agricultural land observation.</p>
          <span>Farmland Technologies · Andhra Pradesh</span>
        </div>
      </aside>

      <section className="main" id="top">
        <header className="topbar">
          <div>
            <div className="eyebrow">GEOSPATIAL INTELLIGENCE PLATFORM</div>
            <h1>Anthariksh</h1>
            <p className="top-subtitle">Agricultural Land Observation Workspace</p>
          </div>
          <span className="top-right"><i className="live-dot" /> Prototype · sample data</span>
        </header>

        <div className="content">
          <div className="notice">
            <strong>IMPORTANT — PROTOTYPE STATUS</strong>
            <p>This preview uses illustrative parcel scenarios and sample indicator values. It is not connected to live satellite processing, government cadastral records, e-Panta or bank systems. It does not verify ownership, title, boundaries, crop status or financial liabilities.</p>
          </div>

          <section id="overview" className="hero-panel">
            <div className="hero-copy">
              <span className="hero-kicker">FARMLAND TECHNOLOGIES · ANDHRA PRADESH</span>
              <h2>See the land.<br /><em>Understand the evidence.</em></h2>
              <p>Explore a sample land-observation workflow designed to help financial institutions and field teams review parcel context, satellite indicators and data limitations in one place.</p>
              <div className="hero-actions">
                <a className="primary-btn" href="#workspace">Explore sample parcel <span>↗</span></a>
                <a className="secondary-btn" href="#pilot">Request a 5-village pilot</a>
              </div>
            </div>
            <div className="hero-visual" aria-label="Illustrative satellite land parcel graphic">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="hero-map-grid" />
              <div className="hero-parcel"><span>DEMO PARCEL</span><b>{active.survey}</b></div>
              <div className="hero-coordinate">WEST GODAVARI · AP</div>
              <div className="hero-stamp"><span>01</span> SAMPLE<br />SCENARIO</div>
            </div>
          </section>

          <section className="section-block" id="workspace">
            <div className="section-heading">
              <div><span className="section-index">02 / PARCEL WORKSPACE</span><h2>Start with a survey number</h2><p>Enter a parcel reference or load one of the ready-made West Godavari scenarios.</p></div>
            </div>
            <div className="sample-switcher">
              <button type="button" className={activeKey === "paddy" ? "sample-choice active" : "sample-choice"} onClick={() => loadSample("paddy")}><span className="choice-number">A</span><span><b>Vendra · Paddy parcel</b><small>Bhimavaram mandal · sample scenario</small></span><span className="choice-arrow">↗</span></button>
              <button type="button" className={activeKey === "aqua" ? "sample-choice active" : "sample-choice"} onClick={() => loadSample("aqua")}><span className="choice-number">B</span><span><b>Chilukuru · Water scenario</b><small>Undi mandal · sample discrepancy</small></span><span className="choice-arrow">↗</span></button>
            </div>

            <div className="two-column workspace-grid">
              <form className="panel lookup-panel" onSubmit={handleLookup}>
                <div className="panel-heading"><div><span className="mini-label">PARCEL IDENTIFICATION</span><h3>AP cadastral lookup</h3><p>District, mandal, revenue village and survey number.</p></div><span className="status-pill">INPUT FORM</span></div>
                <label>District<select value={district} onChange={e => setDistrict(e.target.value)}>{districts.map(item => <option key={item}>{item}</option>)}</select></label>
                <div className="form-grid">
                  <label>Mandal<input value={mandal} onChange={e => setMandal(e.target.value)} placeholder="e.g. Bhimavaram" required /></label>
                  <label>Revenue village<input value={village} onChange={e => setVillage(e.target.value)} placeholder="e.g. Vendra" required /></label>
                </div>
                <label>Survey number / sub-division<input value={survey} onChange={e => setSurvey(e.target.value)} placeholder="e.g. 214/2A" required /></label>
                <button className="primary-btn full-btn" type="submit">Prepare parcel request <span>→</span></button>
                {lookupNotice && <p className="form-notice" role="status">{lookupNotice}</p>}
                <p className="field-hint">A survey number alone may not uniquely identify a parcel. Confirm the village, mandal and district before any official lookup.</p>
              </form>

              <div className="panel parcel-panel">
                <div className="panel-heading"><div><span className="mini-label">SELECTED SAMPLE</span><h3>{active.title}</h3><p>{active.mandal} mandal, {active.district} district</p></div><span className="status-pill">ILLUSTRATIVE</span></div>
                <div className="parcel-id-row"><div><small>SURVEY REFERENCE</small><strong>{active.survey}</strong></div><div className="parcel-area"><small>EXTENT</small><strong>{active.extent}</strong></div></div>
                <div className="details-grid">
                  <div><span>Revenue village</span><strong>{active.village}</strong></div>
                  <div><span>Declared use</span><strong>{active.declaredUse}</strong></div>
                  <div><span>Observation scenario</span><strong>{active.finding}</strong></div>
                  <div><span>Terrain context</span><strong>{active.terrain}</strong></div>
                </div>
                <div className="evidence-callout"><span className="evidence-dot" /><div><b>Sample scenario loaded</b><p>These details demonstrate the intended review experience. They are not a field-verified assessment.</p></div></div>
                <button className="secondary-btn full-btn" type="button" onClick={printReport}>Print / save sample report ↗</button>
              </div>
            </div>
          </section>

          <section className="section-block" id="observations">
            <div className="section-heading"><div><span className="section-index">03 / EARTH OBSERVATION</span><h2>What the satellite layer can tell us</h2><p>Illustrative indicator cards with source and validation status clearly visible.</p></div><span className="status-pill">SAMPLE VALUES · NOT LIVE</span></div>
            <div className="observation-grid">
              <article className="observation-card"><div className="obs-top"><span>VEGETATION</span><span className="obs-icon">↗</span></div><strong>{active.ndvi}</strong><h3>NDVI · sample value</h3><p>Vegetation-index example for the selected scenario. No live raster has been processed.</p><div className="obs-bar"><i style={{width: active.key === "paddy" ? "74%" : "9%"}} /></div><small>Illustrative only · not a measured result</small></article>
              <article className="observation-card water-card"><div className="obs-top"><span>SURFACE WATER</span><span className="obs-icon">≈</span></div><strong>{active.ndwi}</strong><h3>NDWI · sample value</h3><p>Water-index example to demonstrate how a reviewer might inspect moisture or open-water signals.</p><div className="obs-bar"><i style={{width: active.key === "paddy" ? "18%" : "62%"}} /></div><small>Illustrative only · not a measured result</small></article>
              <article className="observation-card source-card"><div className="obs-top"><span>OBSERVATION METADATA</span><span className="obs-icon">◎</span></div><strong className="source-status">Pending</strong><h3>Live satellite connection</h3><p>{active.source}</p><div className="source-meta"><span>Scenario date</span><b>{active.observation}</b></div><div className="source-meta"><span>Acquisition status</span><b>Not independently verified</b></div></article>
            </div>
            <div className="data-note"><b>How to read this:</b> Sample indicator numbers are present only to demonstrate the interface. A production report must include the actual image date, satellite/platform, processing method, cloud or image-quality checks and a traceable source record.</div>
          </section>

          <section className="section-block" id="workflow">
            <div className="section-heading"><div><span className="section-index">04 / DATA WORKFLOW</span><h2>From parcel request to review dossier</h2><p>A transparent architecture with each integration boundary identified.</p></div></div>
            <div className="workflow">
              <div className="workflow-step"><span>01</span><div><b>Parcel input</b><p>District · mandal · village · survey number</p></div><small>USER INPUT</small></div>
              <div className="workflow-connector">↓</div>
              <div className="workflow-step"><span>02</span><div><b>Boundary validation</b><p>Match the request to an authoritative cadastral polygon before analysis.</p></div><small>INTEGRATION REQUIRED</small></div>
              <div className="workflow-connector">↓</div>
              <div className="workflow-sources"><div><span className="source-symbol">G</span><b>Google Earth Engine</b><small>Potential imagery analysis route</small></div><div><span className="source-symbol esa">E</span><b>ESA / Copernicus</b><small>Potential Sentinel data route</small></div></div>
              <div className="workflow-connector">↓</div>
              <div className="workflow-step"><span>03</span><div><b>Observation processing</b><p>Vegetation, water, land-cover and image-quality indicators.</p></div><small>BACKEND REQUIRED</small></div>
              <div className="workflow-connector">↓</div>
              <div className="workflow-step final-step"><span>04</span><div><b>Land observation report</b><p>Parcel context · observation dates · sources · limitations · audit trail.</p></div><small>DEMO REPORT</small></div>
            </div>
            <p className="workflow-footnote">The current website preview does not connect to these external services. API access, backend processing, parcel-boundary licensing and validation must be implemented before live results are displayed.</p>
          </section>

          <section className="section-block report-section" id="report">
            <div className="section-heading"><div><span className="section-index">05 / REPORTING</span><h2>Satellite-Based Agricultural Land Observation Report</h2><p>A print-ready sample report with evidence status and limitations.</p></div><button className="primary-btn" type="button" onClick={printReport}>Print / save as PDF ↓</button></div>
            <div className="report-preview">
              <div className="report-preview-head"><div><span>FARMLAND TECHNOLOGIES</span><h3>LAND OBSERVATION<br />DOSSIER</h3><p>ANTHARIKSH · SAMPLE REPORT</p></div><div className="report-seal">SAMPLE<br />ONLY</div></div>
              <div className="report-preview-body"><div><small>PARCEL REFERENCE</small><b>{active.survey} · {active.village}</b></div><div><small>LOCATION</small><b>{active.mandal}, {active.district}</b></div><div><small>OBSERVATION</small><b>{active.observation}</b></div><div><small>DATA VALIDATION</small><b>Not live-verified</b></div></div>
              <div className="report-preview-foot"><span>NO TITLE / OWNERSHIP CERTIFICATION</span><span>NO CREDIT SCORE OR LOAN DECISION</span></div>
            </div>
            <div className="report-actions"><div><b>Evidence first. No invented risk score.</b><p>Financial exposure and random farmland scores have been removed from this prototype report.</p></div><button className="secondary-btn" type="button" onClick={printReport}>Open print dialog ↗</button></div>
          </section>

          <section className="section-block pilot-section" id="pilot">
            <div className="pilot-copy"><span className="section-index">06 / FIELD PILOT</span><h2>Take Anthariksh to<br /><em>five villages.</em></h2><p>Start with a small, reviewable pilot in West Godavari. Define the villages, parcel sample and data access together before promising live coverage.</p><div className="pilot-location">⌖ Bhimavaram · West Godavari · Andhra Pradesh, India</div></div>
            <form className="pilot-form" onSubmit={handlePilot}><h3>Request a 5-village pilot</h3><p>Prepare a pilot enquiry for your institution or field team.</p><label>Your name<input value={pilotName} onChange={e => setPilotName(e.target.value)} required placeholder="Name" /></label><label>Institution / organisation<input value={pilotOrg} onChange={e => setPilotOrg(e.target.value)} placeholder="Organisation name" /></label><label>Preferred village(s)<input value={pilotVillage} onChange={e => setPilotVillage(e.target.value)} placeholder="List up to five villages" /></label><button className="primary-btn full-btn" type="submit">Prepare pilot request →</button>{pilotNotice && <p className="form-notice" role="status">{pilotNotice}</p>}<small>This demo form does not send or store your details. A verified contact email and submission endpoint must be configured.</small></form>
          </section>

          <footer className="footer"><div className="footer-brand"><b>FARMLAND TECHNOLOGIES</b><span>Geospatial intelligence for agricultural land observation.</span></div><div className="footer-contact"><b>Andhra Pradesh, India</b><span>Bhimavaram · West Godavari</span><span>Contact email and LinkedIn page: to be configured</span></div><div className="footer-bottom">© 2026 Farmland Technologies · Prototype preview · Sample data only</div></footer>

          <section className="print-report" aria-hidden="true">
            <div className="print-brand">FARMLAND TECHNOLOGIES · ANTHARIKSH</div>
            <h1>Satellite-Based Agricultural Land Observation Report</h1>
            <p className="print-subtitle">Sample report · Generated {new Date().toLocaleDateString("en-IN")}</p>
            <div className="print-warning">ILLUSTRATIVE DEMO — NOT AN OFFICIAL LAND RECORD, TITLE CERTIFICATE OR CREDIT ASSESSMENT</div>
            <h2>01 · Parcel identification</h2><p><b>District:</b> {active.district}</p><p><b>Mandal:</b> {active.mandal}</p><p><b>Revenue village:</b> {active.village}</p><p><b>Survey number:</b> {active.survey}</p><p><b>Extent:</b> {active.extent} (sample)</p><p><b>Declared use:</b> {active.declaredUse}</p>
            <h2>02 · Observation summary</h2><p><b>Scenario:</b> {active.finding}</p><p><b>NDVI:</b> {active.ndvi} (illustrative sample value)</p><p><b>NDWI:</b> {active.ndwi} (illustrative sample value)</p><p><b>Observation metadata:</b> {active.observation}</p><p><b>Source:</b> {active.source}</p>
            <h2>03 · Terrain and review notes</h2><p><b>Terrain context:</b> {active.terrain}</p><p>{active.note}</p>
            <h2>04 · Data sources and validation</h2><p>Live satellite connection: pending. Government cadastral boundary: not connected. e-Panta cross-check: not connected. Bank records: not connected.</p><p>Sample metadata is not evidence of an actual satellite acquisition or a verified parcel observation.</p>
            <h2>05 · Limitations and intended use</h2><p>This demonstration does not establish ownership, legal title, exact parcel boundaries, crop identity, land-use permission, debt, liens or creditworthiness. Do not use it as the sole basis for legal, financial, lending or insurance decisions. Obtain authoritative records and independent field verification.</p>
            <div className="print-footer">Farmland Technologies · Anthariksh prototype · Sample report only</div>
          </section>
        </div>
      </section>
    </main>
  );
}
