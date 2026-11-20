"use client";

import { useState } from "react";

type Sample = {
  title: string; district: string; mandal: string; village: string; survey: string;
  extent: string; declaredUse: string; finding: string; terrain: string; terrainNote: string;
};

const paddy: Sample = {
  title: "West Godavari paddy parcel", district: "West Godavari", mandal: "Bhimavaram",
  village: "Vendra", survey: "214/2A", extent: "3.40 acres",
  declaredUse: "Kharif paddy (sample declaration)",
  finding: "Illustrative standing-paddy scenario",
  terrain: "Delta Lowland",
  terrainNote: "Low-lying delta context. Drainage and flood exposure require verified elevation and hydrology data."
};
const aqua: Sample = {
  title: "Undi aquaculture discrepancy", district: "West Godavari", mandal: "Undi",
  village: "Chilukuru", survey: "88/1B", extent: "4.85 acres",
  declaredUse: "Paddy (sample loan-application declaration)",
  finding: "Illustrative open-water / aquaculture scenario",
  terrain: "Riverside / Riparian",
  terrainNote: "Drainage-channel proximity is a review prompt, not a verified finding."
};
const districts = ["West Godavari","East Godavari","Eluru","Konaseema","Kakinada","Krishna","NTR","Guntur","Bapatla","Palnadu","Prakasam","Visakhapatnam","Anakapalli","Srikakulam","Vizianagaram","Tirupati","Chittoor","Annamayya","YSR Kadapa","Kurnool","Nandyal","Ananthapuramu"];

export default function Home() {
  const [sample, setSample] = useState<Sample>(paddy);
  const [district, setDistrict] = useState(paddy.district);
  const [mandal, setMandal] = useState(paddy.mandal);
  const [village, setVillage] = useState(paddy.village);
  const [survey, setSurvey] = useState(paddy.survey);
  const [request, setRequest] = useState("");
  const [pilotName, setPilotName] = useState("");
  const [institution, setInstitution] = useState("");
  const [pilotMessage, setPilotMessage] = useState("");

  function load(item: Sample) {
    setSample(item); setDistrict(item.district); setMandal(item.mandal);
    setVillage(item.village); setSurvey(item.survey); setRequest("");
  }
  function lookup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSample({
      title: "Parcel request summary", district, mandal, village, survey,
      extent: "Awaiting verified parcel boundary", declaredUse: "Not supplied",
      finding: "No observation available yet", terrain: "Pending assessment",
      terrainNote: "A verified parcel polygon and elevation data are required. This prototype does not submit a live processing job."
    });
    setRequest("Request details prepared locally. Live parcel lookup is not connected.");
  }
  function pilot(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPilotMessage("Pilot request draft prepared in this browser. No message was sent because a verified contact endpoint is not configured.");
  }

  const isSample = sample.title !== "Parcel request summary";

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top"><span className="brand-mark">F</span><span><b>FARMLAND</b><small>TECHNOLOGIES</small></span></a>
        <p className="side-kicker">ANTHARIKSH PLATFORM</p>
        <nav className="side-nav">
          <a className="active" href="#workspace"><i>01</i> Workspace</a>
          <a href="#workflow"><i>02</i> How it works</a>
          <a href="#report"><i>03</i> Sample report</a>
          <a href="#pilot"><i>04</i> Pilot programme</a>
        </nav>
        <div className="sidebar-foot"><span className="prototype-dot" /><div><b>Prototype environment</b><small>Live data integrations are not enabled</small></div></div>
      </aside>

      <div className="main-area" id="top">
        <header className="topbar"><div className="mobile-brand"><span className="brand-mark">F</span><b>FARMLAND</b></div><div className="topbar-meta">GEOSPATIAL INTELLIGENCE <span /> ANDHRA PRADESH</div><a href="#pilot" className="topbar-link">Discuss a pilot ↗</a></header>
        <div className="page-content">
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span /> LAND OBSERVATION & PARCEL INTELLIGENCE</div>
              <h1>See the land.<br /><em>Understand the risk.</em></h1>
              <p>Satellite-informed agricultural land observations designed to support review by banks, PACS institutions and field teams.</p>
              <div className="hero-actions"><a className="button button-primary" href="#workspace">Explore workspace ↓</a><a className="button button-quiet" href="#workflow">Platform architecture ↗</a></div>
              <div className="hero-note">ⓘ &nbsp; Demonstration only — this prototype does not verify ownership, title, creditworthiness or lending eligibility.</div>
            </div>
            <div className="hero-visual"><div className="visual-grid" /><div className="field field-a" /><div className="field field-b" /><div className="field field-c" /><div className="field field-d" /><div className="map-pin" /><div className="visual-label">SAMPLE PARCEL VIEW<small>Illustrative graphic · not live imagery</small></div><div className="visual-coordinates">16.54° N · 81.52° E<small>REFERENCE AREA ONLY</small></div></div>
          </section>

          <div className="trust-strip"><div><b>01</b> Transparent data status</div><div><b>02</b> Parcel-first workflow</div><div><b>03</b> Auditable observations</div><div><b>04</b> Human review required</div></div>

          <section className="section-block" id="workspace">
            <div className="section-heading"><div><div className="eyebrow">01 / LAND VERIFICATION WORKSPACE</div><h2>Start with a parcel.</h2><p>Enter a location or load a sample scenario to explore the review experience.</p></div><span className="section-index">01 — 04</span></div>
            <div className="workspace-grid">
              <form className="panel lookup-panel" onSubmit={lookup}>
                <div className="panel-top"><div><span className="panel-kicker">PARCEL IDENTIFICATION</span><h3>Find a land parcel</h3></div><span className="step-number">A</span></div>
                <label>District<select value={district} onChange={e=>setDistrict(e.target.value)}>{districts.map(d=><option key={d}>{d}</option>)}</select></label>
                <div className="input-pair"><label>Mandal<input value={mandal} onChange={e=>setMandal(e.target.value)} placeholder="e.g. Bhimavaram" required /></label><label>Revenue village<input value={village} onChange={e=>setVillage(e.target.value)} placeholder="e.g. Vendra" required /></label></div>
                <label>Survey number<input value={survey} onChange={e=>setSurvey(e.target.value)} placeholder="e.g. 214/2A" required /></label>
                <button className="button button-primary button-wide" type="submit">Prepare parcel request →</button>
                {request && <p className="inline-feedback">{request}</p>}
                <p className="form-footnote">A survey number alone may not uniquely identify a parcel. A verified cadastral boundary is required before analysis.</p>
              </form>

              <div className="panel sample-panel">
                <div className="panel-top"><div><span className="panel-kicker">ONE-CLICK DEMONSTRATION</span><h3>Explore sample outputs</h3></div><span className="sample-tag">SAMPLE DATA</span></div>
                <button className={"sample-choice "+(sample.title===paddy.title?"chosen":"")} type="button" onClick={()=>load(paddy)}><span className="sample-thumb paddy-thumb" /><span className="sample-choice-copy"><b>West Godavari paddy parcel</b><small>Bhimavaram · Vendra · 214/2A</small><em>Illustrative healthy-crop scenario</em></span><span className="choice-arrow">↗</span></button>
                <button className={"sample-choice "+(sample.title===aqua.title?"chosen":"")} type="button" onClick={()=>load(aqua)}><span className="sample-thumb water-thumb" /><span className="sample-choice-copy"><b>Undi aquaculture discrepancy</b><small>Undi · Chilukuru · 88/1B</small><em>Illustrative land-use review scenario</em></span><span className="choice-arrow">↗</span></button>
                <div className="sample-disclaimer"><b>Important:</b> Fictional demonstration records only. Not verified parcels, satellite findings or government records.</div>
              </div>
            </div>
          </section>

          <section className="section-block dossier-section" id="report"><div className="print-report-title">SATELLITE-BASED AGRICULTURAL LAND OBSERVATION REPORT</div>
            <div className="section-heading"><div><div className="eyebrow">02 / PARCEL OBSERVATION DOSSIER</div><h2>{sample.title}</h2><p>{sample.village} · {sample.mandal} · {sample.district} &nbsp; / &nbsp; Survey {sample.survey}</p></div><span className="status-chip"><i /> {isSample?"SAMPLE SCENARIO":"REQUEST PENDING"}</span></div>
            <div className="dossier-grid">
              <div className="panel dossier-main">
                <div className="dossier-banner"><div><span className="panel-kicker">PARCEL REFERENCE</span><h3>{sample.survey}</h3><p>{sample.extent} <span>·</span> {sample.declaredUse}</p></div><div className="parcel-stamp">FT<small>OBSERVATION</small></div></div>
                <div className="dossier-details"><div><small>DISTRICT</small><b>{sample.district}</b></div><div><small>MANDAL</small><b>{sample.mandal}</b></div><div><small>VILLAGE</small><b>{sample.village}</b></div><div><small>SURVEY NUMBER</small><b>{sample.survey}</b></div></div>
                <div className="finding-block"><span>⌁</span><div><small>OBSERVATION SUMMARY</small><b>{sample.finding}</b><p>{isSample?"Demonstration scenario. No satellite scene was processed.":"No live observation is available. Connect a verified processing pipeline."}</p></div></div>
                <div className="indicator-grid"><div className="indicator-card"><small>NDVI · VEGETATION</small><b>Not measured</b><span>Satellite connection pending</span></div><div className="indicator-card"><small>NDWI · WATER</small><b>Not measured</b><span>Satellite connection pending</span></div></div>
                <div className="dossier-foot"><span>DATA QUALITY</span><b>Awaiting live integration</b></div>
              </div>
              <div className="dossier-side">
                <div className="panel status-panel"><div className="panel-top"><div><span className="panel-kicker">VERIFICATION CHECKLIST</span><h3>Evidence status</h3></div><span className="step-number">B</span></div>
                  <div className="evidence-row"><span>○</span><div><b>Cadastral boundary</b><small>Not connected / not verified</small></div><em>PENDING</em></div>
                  <div className="evidence-row"><span>○</span><div><b>Satellite imagery</b><small>ESA / Copernicus not connected</small></div><em>PENDING</em></div>
                  <div className="evidence-row"><span>○</span><div><b>e-Panta cross-check</b><small>Government source not connected</small></div><em>PENDING</em></div>
                  <div className="evidence-row"><span>○</span><div><b>Ownership / title</b><small>Outside current prototype scope</small></div><em>MANUAL</em></div>
                </div>
                <div className="panel terrain-panel"><span className="panel-kicker">TERRAIN CONTEXT</span><h3>{sample.terrain}</h3><p>{sample.terrainNote}</p><div className="terrain-note">Contextual review prompt — not a measured risk rating.</div></div>
              </div>
            </div>
            <div className="report-action-row"><div><b>Need a shareable review document?</b><small>Print a clearly labelled sample observation report for discussion.</small></div><button className="button button-dark" onClick={()=>window.print()}>Print / Save report ↓</button></div>
          </section>

          <section className="section-block" id="workflow">
            <div className="section-heading"><div><div className="eyebrow">03 / PLATFORM ARCHITECTURE</div><h2>From parcel input to review-ready evidence.</h2><p>Production processing belongs in a secured backend — not inside the browser.</p></div><span className="section-index">03 — 04</span></div>
            <div className="workflow">
              <div className="workflow-step"><i>01</i><span>⌖</span><h3>Parcel input</h3><p>District, mandal, village and survey reference.</p><small>USER WORKSPACE</small></div><b className="workflow-arrow">→</b>
              <div className="workflow-step"><i>02</i><span>▦</span><h3>Boundary check</h3><p>Resolve and validate an official parcel polygon.</p><small>CADASTRAL SOURCE</small></div><b className="workflow-arrow">→</b>
              <div className="workflow-step"><i>03</i><span>◉</span><h3>Observation engine</h3><p>Process optical, radar and terrain datasets.</p><small>BACKEND PIPELINE</small></div><b className="workflow-arrow">→</b>
              <div className="workflow-step"><i>04</i><span>▤</span><h3>Evidence dossier</h3><p>Show dates, sources, indicators and limitations.</p><small>HUMAN REVIEW</small></div>
            </div>
            <div className="integration-note"><div><b>Integration status</b><p>Google Earth Engine, ESA Copernicus, cadastral records and e-Panta are not connected in this prototype.</p></div><span>NOT CONNECTED</span></div>
          </section>

          <section className="pilot-section" id="pilot">
            <div className="pilot-copy"><div className="eyebrow">04 / FIELD VALIDATION</div><h2>Prove the workflow<br /><em>with five villages.</em></h2><p>Start with a small, supervised pilot in the Bhimavaram / West Godavari region. Validate parcel matching, observation quality and reviewer usefulness before scaling.</p><div className="pilot-location"><span>⌖</span><div><b>Bhimavaram, Andhra Pradesh</b><small>Proposed pilot region · location reference only</small></div></div></div>
            <form className="pilot-form" onSubmit={pilot}><span className="panel-kicker">PILOT INTEREST</span><h3>Request a 5-village pilot</h3><label>Your name<input value={pilotName} onChange={e=>setPilotName(e.target.value)} placeholder="Name" required /></label><label>Institution / organisation<input value={institution} onChange={e=>setInstitution(e.target.value)} placeholder="Bank, PACS or organisation" required /></label><button className="button button-primary button-wide" type="submit">Prepare pilot request →</button>{pilotMessage&&<p className="inline-feedback">{pilotMessage}</p>}<small className="form-footnote">This demo form prepares a local draft only. A verified contact email / submission endpoint must be configured before requests can be sent.</small></form>
          </section>

          <footer className="footer"><div className="footer-brand"><span className="brand-mark">F</span><div><b>FARMLAND TECHNOLOGIES</b><small>Geospatial intelligence for agricultural land review.</small></div></div><div className="footer-location">Bhimavaram · Andhra Pradesh, India</div><div className="footer-bottom"><span>© 2026 Farmland Technologies</span><span>Prototype · Sample information only · No live data connection</span><span>Contact email and LinkedIn profile: to be configured</span></div></footer>
        </div>
      </div>
    </main>
  );
}
