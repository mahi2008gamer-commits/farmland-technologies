"use client";

import { useState } from "react";

type SatelliteScene = { id: string; collection: string; acquired: string; platform: string; cloudCover: number | null; assets: string[]; itemUrl: string; previewUrl: string | null };

type Sample = {
  title: string; district: string; mandal: string; village: string; survey: string;
  extent: string; declaredUse: string; finding: string; terrain: string; terrainNote: string; image: string;
};

const paddy: Sample = {
  title: "West Godavari paddy parcel", district: "West Godavari", mandal: "Bhimavaram",
  village: "Vendra", survey: "214/2A", extent: "3.40 acres",
  declaredUse: "Kharif paddy (sample declaration)",
  finding: "Illustrative standing-paddy scenario",
  terrain: "Delta Lowland",
  terrainNote: "Low-lying delta context. Drainage and flood exposure require verified elevation and hydrology data.",
  image: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=81.47,16.51,81.54,16.56&bboxSR=4326&imageSR=4326&size=1000,620&format=jpg&f=image"
};
const aqua: Sample = {
  title: "Undi aquaculture discrepancy", district: "West Godavari", mandal: "Undi",
  village: "Chilukuru", survey: "88/1B", extent: "4.85 acres",
  declaredUse: "Paddy (sample loan-application declaration)",
  finding: "Illustrative open-water / aquaculture scenario",
  terrain: "Riverside / Riparian",
  terrainNote: "Drainage-channel proximity is a review prompt, not a verified finding.",
  image: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=81.43,16.55,81.50,16.61&bboxSR=4326&imageSR=4326&size=1000,620&format=jpg&f=image"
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
  const [latitude, setLatitude] = useState("16.5449");
  const [longitude, setLongitude] = useState("81.5212");
  const [dateRange, setDateRange] = useState("2024-11-20/2026-11-20");
  const [satelliteScenes, setSatelliteScenes] = useState<SatelliteScene[]>([]);
  const [satelliteStatus, setSatelliteStatus] = useState("");
  const [satelliteLoading, setSatelliteLoading] = useState(false);
  const [indexLoading, setIndexLoading] = useState(false);
  const [indexStatus, setIndexStatus] = useState("");
  const [indexResult, setIndexResult] = useState<any>(null);

  function load(item: Sample) {
    setSample(item); setDistrict(item.district); setMandal(item.mandal);
    setVillage(item.village); setSurvey(item.survey); setRequest("");
  }
  function lookup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSample({
      title: "Parcel request summary", district, mandal, village, survey, image: sample.image,
      extent: "Awaiting verified parcel boundary", declaredUse: "Not supplied",
      finding: "No observation available yet", terrain: "Pending assessment",
      terrainNote: "A verified parcel polygon and elevation data are required. This prototype does not submit a live processing job."
    });
    setRequest("Request details prepared locally. Live parcel lookup is not connected.");
  }
  async function searchSatelliteCatalog() {
    setSatelliteLoading(true); setSatelliteStatus("Searching the public Sentinel catalogue…"); setSatelliteScenes([]);
    try {
      const response = await fetch("/api/satellite/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ latitude: Number(latitude), longitude: Number(longitude), dateRange }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Satellite catalogue search failed.");
      setSatelliteScenes(result.scenes || []);
      setSatelliteStatus(result.scenes?.length ? "Found " + result.scenes.length + " real catalogue scenes. These are metadata matches, not parcel-level analysis." : "No scenes found for this point and date range. Try a wider date range or nearby coordinates.");
    } catch (error) { setSatelliteStatus(error instanceof Error ? error.message : "Could not reach the public satellite catalogue. Please retry."); }
    finally { setSatelliteLoading(false); }
  }

  async function calculateIndices() {
    const [startDate, endDate] = dateRange.split("/");
    setIndexLoading(true); setIndexStatus("Requesting cloud-filtered Sentinel-2 pixel statistics…"); setIndexResult(null);
    try {
      const response = await fetch("/api/satellite/indices", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: Number(latitude), longitude: Number(longitude), startDate, endDate })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Index calculation could not be completed.");
      if (result.status !== "OK") throw new Error(result.error || "No valid satellite pixels were returned.");
      setIndexResult(result);
      setIndexStatus("Real Sentinel-2 statistics received from Copernicus.");
    } catch (error) {
      setIndexStatus(error instanceof Error ? error.message : "Index calculation failed.");
    } finally { setIndexLoading(false); }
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
          <a href="#satellite"><i>04</i> Satellite data</a>
          <a href="#pilot"><i>05</i> Pilot programme</a>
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
            <div className="hero-visual"><div className="visual-grid" /><div className="field field-a" /><div className="field field-b" /><div className="field field-c" /><div className="field field-d" /><div className="map-pin" /><div className="visual-label">WEST GODAVARI · SATELLITE CONTEXT<small>Esri World Imagery · regional reference only</small></div><div className="visual-coordinates">16.54° N · 81.52° E<small>REFERENCE AREA ONLY</small></div></div>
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
                <button className={"sample-choice "+(sample.title===paddy.title?"chosen":"")} type="button" onClick={()=>load(paddy)}><span className="sample-thumb paddy-thumb" style={{ backgroundImage: `url("${paddy.image}")` }} /><span className="sample-choice-copy"><b>West Godavari paddy parcel</b><small>Bhimavaram · Vendra · 214/2A</small><em>Illustrative healthy-crop scenario</em></span><span className="choice-arrow">↗</span></button>
                <button className={"sample-choice "+(sample.title===aqua.title?"chosen":"")} type="button" onClick={()=>load(aqua)}><span className="sample-thumb water-thumb" style={{ backgroundImage: `url("${aqua.image}")` }} /><span className="sample-choice-copy"><b>Undi aquaculture discrepancy</b><small>Undi · Chilukuru · 88/1B</small><em>Illustrative land-use review scenario</em></span><span className="choice-arrow">↗</span></button>
                <div className="sample-disclaimer"><b>Important:</b> Fictional demonstration records only. Not verified parcels, satellite findings or government records.</div>
              </div>
            </div>
          </section>

          <section className="section-block dossier-section" id="report"><div className="print-report-title">SATELLITE-BASED AGRICULTURAL LAND OBSERVATION REPORT</div>
            <div className="section-heading"><div><div className="eyebrow">02 / PARCEL OBSERVATION DOSSIER</div><h2>{sample.title}</h2><p>{sample.village} · {sample.mandal} · {sample.district} &nbsp; / &nbsp; Survey {sample.survey}</p></div><span className="status-chip"><i /> {isSample?"SAMPLE SCENARIO":"REQUEST PENDING"}</span></div>
            <div className="dossier-grid">
              <div className="panel dossier-main">
                <div className="parcel-imagery" style={{ backgroundImage: `linear-gradient(180deg, transparent 48%, rgba(10,35,26,.72)), url("${sample.image || paddy.image}")` }}><span>REGIONAL SATELLITE IMAGERY</span><small>Esri World Imagery · context view only · not a cadastral boundary</small></div>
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

          <section className="section-block" id="satellite">
            <div className="section-heading"><div><div className="eyebrow">03 / LIVE SATELLITE CATALOGUE</div><h2>Search real Sentinel scenes.</h2><p>Query public Sentinel-2 and Sentinel-1 catalogue metadata around a coordinate. A survey number alone cannot locate a pixel or parcel.</p></div><span className="section-index">03 — 05</span></div>
            <div className="panel satellite-panel">
              <div className="satellite-intro"><div><span className="panel-kicker">PUBLIC DATA DISCOVERY · ELEMENT 84 EARTH SEARCH</span><h3>Find available observations</h3><p>Enter a map coordinate near the parcel. The search returns real scene IDs, acquisition dates, platforms, cloud cover and available data assets.</p></div><span className="live-catalogue-tag"><i /> PUBLIC CATALOGUE</span></div>
              <div className="satellite-form">
                <label>Latitude<input type="number" step="any" min="-90" max="90" value={latitude} onChange={e=>setLatitude(e.target.value)} /></label>
                <label>Longitude<input type="number" step="any" min="-180" max="180" value={longitude} onChange={e=>setLongitude(e.target.value)} /></label>
                <label className="date-range-label">Date range<input value={dateRange} onChange={e=>setDateRange(e.target.value)} placeholder="2024-01-01/2026-11-20" /></label>
                <button className="button button-primary" type="button" onClick={searchSatelliteCatalog} disabled={satelliteLoading}>{satelliteLoading?"Searching…":"Search Sentinel catalogue →"}</button>
              </div>
              <p className="satellite-coordinate-note">Default point is an approximate Bhimavaram town reference, not the Vendra sample parcel boundary. Replace it with verified parcel coordinates before drawing conclusions.</p>
              {satelliteStatus && <div className="satellite-status" role="status">{satelliteStatus}</div>}
              <div className="index-action-row">
                <div><b>Calculate real NDVI + NDWI</b><small>Sentinel-2 L2A · 10 m sampling · cloud-filtered · 30-day intervals</small></div>
                <button className="button button-dark" type="button" onClick={calculateIndices} disabled={indexLoading}>{indexLoading ? "Processing…" : "Calculate indices →"}</button>
              </div>
              {indexStatus && <div className="satellite-status" role="status">{indexStatus}</div>}
              {indexResult && <div className="index-results">
                <div className="index-result-card"><small>NDVI · VEGETATION</small><b>{indexResult.latest.ndviMean.toFixed(3)}</b><span>Mean · −1 to +1</span></div>
                <div className="index-result-card"><small>NDWI · SURFACE WATER</small><b>{indexResult.latest.ndwiMean.toFixed(3)}</b><span>Mean · −1 to +1</span></div>
                <div className="index-result-meta"><b>Latest interval</b><span>{new Date(indexResult.latest.from).toLocaleDateString("en-IN")} – {new Date(indexResult.latest.to).toLocaleDateString("en-IN")}</span><b>Valid pixels sampled</b><span>{indexResult.latest.sampleCount.toLocaleString("en-IN")}</span><b>Data source</b><span>{indexResult.source}</span></div>
                <p>{indexResult.caveat}</p>
              </div>}

              {satelliteScenes.length>0 && <div className="scene-list">{satelliteScenes.map(scene=><article className="scene-card" key={scene.collection+"-"+scene.id}><div className="scene-card-top"><span>{scene.collection==="sentinel-2-l2a"?"SENTINEL-2 L2A":"SENTINEL-1 GRD"}</span><small>{scene.platform}</small></div>{scene.previewUrl && <a className="scene-preview" href={scene.previewUrl} target="_blank" rel="noreferrer" aria-label="Open satellite scene preview"><img src={scene.previewUrl} alt="Satellite scene preview from catalogue" loading="lazy" /></a>}<b>{scene.id}</b><div className="scene-meta"><span>Acquired {new Date(scene.acquired).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</span><span>{scene.cloudCover===null?"Cloud cover n/a":scene.cloudCover.toFixed(1)+"% cloud"}</span></div><div className="scene-assets">Assets: {scene.assets.join(" · ") || "Metadata only"}</div><a href={scene.itemUrl} target="_blank" rel="noreferrer">Open STAC scene record ↗</a></article>)}</div>}
              <div className="satellite-honesty"><b>Data integrity:</b> scene discovery uses Element 84 Earth Search. NDVI and green–NIR NDWI are calculated by the Copernicus Statistical API from Sentinel-2 L2A bands. Current coordinates define a small context window, not a verified cadastral parcel. Use a verified parcel polygon before treating results as parcel-level evidence.</div>
            </div>
          </section>

          <section className="section-block" id="workflow">
            <div className="section-heading"><div><div className="eyebrow">04 / PLATFORM ARCHITECTURE</div><h2>From parcel input to review-ready evidence.</h2><p>Production processing belongs in a secured backend — not inside the browser.</p></div><span className="section-index">04 — 05</span></div>
            <div className="workflow">
              <div className="workflow-step"><i>01</i><span>⌖</span><h3>Parcel input</h3><p>District, mandal, village and survey reference.</p><small>USER WORKSPACE</small></div><b className="workflow-arrow">→</b>
              <div className="workflow-step"><i>02</i><span>▦</span><h3>Boundary check</h3><p>Resolve and validate an official parcel polygon.</p><small>CADASTRAL SOURCE</small></div><b className="workflow-arrow">→</b>
              <div className="workflow-step"><i>03</i><span>◉</span><h3>Observation engine</h3><p>Process optical, radar and terrain datasets.</p><small>BACKEND PIPELINE</small></div><b className="workflow-arrow">→</b>
              <div className="workflow-step"><i>04</i><span>▤</span><h3>Evidence dossier</h3><p>Show dates, sources, indicators and limitations.</p><small>HUMAN REVIEW</small></div>
            </div>
            <div className="integration-note"><div><b>Integration status</b><p>Copernicus Sentinel-2 Statistical API integration is implemented for NDVI/NDWI. Cadastral records and e-Panta remain unconnected; parcel-level results need a verified boundary.</p></div><span>NOT CONNECTED</span></div>
          </section>

          <section className="pilot-section" id="pilot">
            <div className="pilot-copy"><div className="eyebrow">05 / FIELD VALIDATION</div><h2>Prove the workflow<br /><em>with five villages.</em></h2><p>Start with a small, supervised pilot in the Bhimavaram / West Godavari region. Validate parcel matching, observation quality and reviewer usefulness before scaling.</p><div className="pilot-location"><span>⌖</span><div><b>Bhimavaram, Andhra Pradesh</b><small>Proposed pilot region · location reference only</small></div></div></div>
            <form className="pilot-form" onSubmit={pilot}><span className="panel-kicker">PILOT INTEREST</span><h3>Request a 5-village pilot</h3><label>Your name<input value={pilotName} onChange={e=>setPilotName(e.target.value)} placeholder="Name" required /></label><label>Institution / organisation<input value={institution} onChange={e=>setInstitution(e.target.value)} placeholder="Bank, PACS or organisation" required /></label><button className="button button-primary button-wide" type="submit">Prepare pilot request →</button>{pilotMessage&&<p className="inline-feedback">{pilotMessage}</p>}<small className="form-footnote">This demo form prepares a local draft only. A verified contact email / submission endpoint must be configured before requests can be sent.</small></form>
          </section>

          <footer className="footer"><div className="footer-brand"><span className="brand-mark">F</span><div><b>FARMLAND TECHNOLOGIES</b><small>Geospatial intelligence for agricultural land review.</small></div></div><div className="footer-location">Bhimavaram · Andhra Pradesh, India</div><div className="footer-bottom"><span>© 2026 Farmland Technologies</span><span>Prototype · Sample information only · No live data connection</span><span>Contact email and LinkedIn profile: to be configured</span></div></footer>
        </div>
      </div>
    </main>
  );
}
