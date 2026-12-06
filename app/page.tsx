"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ParcelGeometry = { type: "Polygon"; coordinates: number[][][] };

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
type LocationOption = { code: string; name: string };

function locationRows(payload: any): LocationOption[] {
  const rows = Array.isArray(payload) ? payload : payload?.data ?? payload?.items ?? payload?.results ?? [];
  if (!Array.isArray(rows)) return [];
  return rows.map((item: any) => ({
    code: String(item.lgdCode ?? item.lgd_code ?? item.lgdcode ?? item.stateCode ?? item.state_code ?? item.districtCode ?? item.district_code ?? item.subdistrictCode ?? item.subdistrict_code ?? item.villageCode ?? item.village_code ?? item.code ?? item.id ?? ""),
    name: String(item.nameEnglish ?? item.name_english ?? item.state_name_english ?? item.district_name_english ?? item.subdistrict_name_english ?? item.village_name_english ?? item.english_name ?? item.name_en ?? item.state_name ?? item.district_name ?? item.subdistrict_name ?? item.village_name ?? item.stateNameEnglish ?? item.stateName ?? item.districtName ?? item.subdistrictName ?? item.villageName ?? item.name ?? "")
  })).filter((item: LocationOption) => item.code && item.name).sort((a: LocationOption, b: LocationOption) => a.name.localeCompare(b.name));
}

type SatelliteAnalysis = {
  status: "ready" | "partial" | "unavailable";
  message: string;
  source?: string;
  ndviMean?: number;
  ndwiMean?: number;
  observationDate?: string;
  sceneId?: string;
  validPixelCount?: number;
  indexPeriod?: { from: string; to: string };
  statisticsResolutionM?: number;
  imageDataUrl?: string;
  imageUrl?: string;
  cloudCover?: number;
  areaRadiusKm?: number;
  observations?: Array<{ sceneId: string; date?: string | null; cloudCover?: number; previewUrl?: string }>;
  geometry?: ParcelGeometry;
  bbox?: number[];
  areaSqKm?: number;
};

function boxAround(lat: number, lon: number, halfKm = 0.5): ParcelGeometry {
  const dLat = halfKm / 111.32;
  const dLon = halfKm / (111.32 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return { type: "Polygon", coordinates: [[[lon-dLon,lat+dLat],[lon+dLon,lat+dLat],[lon+dLon,lat-dLat],[lon-dLon,lat-dLat],[lon-dLon,lat+dLat]]] };
}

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
  { label: "DILRMP · State record availability", url: "https://dilrmp.gov.in/dilrmpold/State-RoR-Web", note: "Government of India state-wise record links" },
  { label: "APSSAC · Published map services", url: "https://apsac.ap.gov.in/?page_id=6966", note: "Andhra Pradesh geospatial layers and service information" }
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
  const [selectedGeometry, setSelectedGeometry] = useState<ParcelGeometry | null>(null);
  const [locationMapCenter, setLocationMapCenter] = useState<{ lat: number; lon: number } | null>(null);
  const [locationMapZoom, setLocationMapZoom] = useState(8);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSampleIndex, setActiveSampleIndex] = useState(0);

  const hasLocation = Boolean(selectedGeometry);

  useEffect(() => {
    if (reportOpen) return;
    const root = document.documentElement;
    root.classList.add("motion-ready");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealTargets = document.querySelectorAll(
      ".hero-copy, .orbital-hero-visual, .section-intro, .search-card, .platform-heading, .feature-card, .workflow-intro, .workflow-item, .banking-copy, .banking-visual, .contact-copy, .contact-card"
    );
    revealTargets.forEach((node, index) => {
      node.setAttribute("data-reveal", "");
      (node as HTMLElement).style.setProperty("--rd", (Math.min(index % 6, 5) * 65) + "ms");
    });
    let observer: IntersectionObserver | null = null;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealTargets.forEach(node => node.classList.add("in"));
    } else {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          // Replay the reveal whenever an element enters the viewport;
          // reset it after leaving so upward and downward scrolling both animate.
          entry.target.classList.toggle("in", entry.isIntersecting);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
      revealTargets.forEach(node => observer?.observe(node));
    }
    const nav = document.querySelector(".site-nav");
    let scrollFrame = 0;
    const updateScrollState = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / max));
      nav?.classList.toggle("nav-scrolled", window.scrollY > 32);
      root.style.setProperty("--scroll-progress", String(progress));
      if (!reduceMotion) {
        root.style.setProperty("--planet-x", ((progress - 0.5) * 10) + "vw");
        root.style.setProperty("--planet-y", ((0.5 - progress) * 5) + "vh");
        root.style.setProperty("--planet-scale", String(0.94 + progress * 0.08));
        root.style.setProperty("--planet-rotate", ((0.5 - progress) * 5) + "deg");
      }
      scrollFrame = 0;
    };
    const onScroll = () => { if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollState); };
    updateScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      observer?.disconnect();
      root.classList.remove("motion-ready");
      ["--planet-x", "--planet-y", "--planet-scale", "--planet-rotate", "--scroll-progress"].forEach(key => root.style.removeProperty(key));
    };
  }, [reportOpen]);


  const update = (key: keyof SearchForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  };

  function handleMenuNavigation(event: React.MouseEvent<HTMLAnchorElement>, sectionId: string) {
    event.preventDefault();
    setMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (!target) return;

    // Reset reveals in the destination so selecting the same menu item can replay them.
    const revealNodes = [
      ...(target.matches("[data-reveal]") ? [target] : []),
      ...Array.from(target.querySelectorAll<HTMLElement>("[data-reveal]"))
    ];
    revealNodes.forEach(node => node.classList.remove("in"));

    window.history.pushState(null, "", "#" + sectionId);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });

    // If a destination is already visible, restart its reveal immediately.
    window.requestAnimationFrame(() => {
      revealNodes.forEach(node => {
        const rect = node.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          void node.offsetWidth;
          node.classList.add("in");
        }
      });
    });
  }

  async function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasLocation || !selectedGeometry) {
      setMessage("Select a parcel area on the map to continue.");
      return;
    }
    setStatus("checking");
    setReportOpen(true);
    setActiveReportTab(1);
    setReportId("FT-" + new Date().toISOString().slice(0, 10).replaceAll("-", "") + "-DRAFT");
    setSatellite(null);
    setMessage("Searching Copernicus Sentinel-2 L2A observations for the selected parcel…");
    const [recordResponse, satelliteResponse] = await Promise.all([
      fetch("/api/land-records/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: form.state, district: form.district, mandal: form.mandal, village: form.village, selectedGeometry })
      }).catch(() => null),
      fetch("/api/satellite/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: Number(form.latitude), longitude: Number(form.longitude), geometry: selectedGeometry })
      }).catch(() => null)
    ]);
    const recordResult = recordResponse ? await recordResponse.json().catch(() => null) : null;
    const satelliteResult = satelliteResponse ? await satelliteResponse.json().catch(() => null) : null;
    setSatellite(satelliteResult || { status: "unavailable", message: "Public satellite analysis service could not be reached." });
    setStatus("unavailable");
    if (recordResponse?.ok && recordResult?.verified === true) {
      setMessage("Government source response received. Review source and verification timestamp before relying on it.");
    } else {
      setMessage(recordResult?.message || "Government land-record API is not connected. Satellite evidence is processed separately; land ownership remains unverified.");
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
    const demoArea = boxAround(16.3067, 80.4365, 0.5);
    setSelectedGeometry(demoArea);
    setSatellite(null);
    setStatus("demo");
    setMessage("Illustrative sample loaded. These values are fictional and are not connected to a government record.");
    setReportId("FT-DEMO-1422A");
    setReportOpen(true);
    setActiveReportTab(1);
    fetch("/api/satellite/analysis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ latitude: 16.3067, longitude: 80.4365, geometry: demoArea }) })
      .then((response) => response.json()).then((result) => setSatellite(result))
      .catch(() => setSatellite({ status: "unavailable", message: "Satellite analysis is unavailable for this sample preview." }));
  }

  const reportSections = useMemo(() => [
    { id: 1, title: "Land identity", subtitle: "Survey reference & source status" },
    { id: 2, title: "Record verification", subtitle: "1-B, Adangal & ownership checks" },
    { id: 3, title: "Parcel map", subtitle: "Cadastral boundary & map evidence" }
  ], []);

  return (
    <main className={reportOpen ? "dossier-screen-active" : ""}>
      {!reportOpen && <>
      <nav className="site-nav">
        <a className="wordmark" href="#home" aria-label="Farmland Technologies home">
          <span className="mark">F</span>
          <span className="wordmark-copy"><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span>
        </a>
        <button className={menuOpen ? "menu-toggle menu-toggle-active" : "menu-toggle"} type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="site-menu" onClick={() => setMenuOpen(open => !open)}>
          <i className={menuOpen ? "menu-icon menu-icon-open" : "menu-icon"} aria-hidden="true"><b></b><b></b></i>
        </button>
        <div className={menuOpen ? "nav-links nav-links-open" : "nav-links"} id="site-menu" aria-hidden={!menuOpen}>
          <div className="menu-panel-head"><span>EXPLORE</span><small>FARMLAND TECHNOLOGIES</small></div>
          <a href="#home" onClick={(event) => handleMenuNavigation(event, "home")}><span>Home</span></a>
          <a href="#platform" onClick={(event) => handleMenuNavigation(event, "platform")}><span>Platform</span></a>
          <a href="#land-search" onClick={(event) => handleMenuNavigation(event, "land-search")}><span>Land Intelligence</span></a>
          <a href="#workflow" onClick={(event) => handleMenuNavigation(event, "workflow")}><span>How it works</span></a>
          <a href="#banking" onClick={(event) => handleMenuNavigation(event, "banking")}><span>For banks</span></a>
          <a href="#contact" onClick={(event) => handleMenuNavigation(event, "contact")}><span>Contact us</span></a>
          <div className="menu-panel-foot">LAND INTELLIGENCE <span>·</span> BUILT WITH PURPOSE</div>
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> LAND INTELLIGENCE FOR AGRICULTURAL FINANCE</div>
            <h1>Know the land.<br /><em>Understand</em> the risk.</h1>
            <p className="hero-lede">Review a parcel with its location, mapped area, official record references and available satellite observations in one place.</p>
            <div className="hero-actions">
              <a className="button button-light" href="#land-search">Start a parcel review <Icon name="arrow" /></a>
              <a className="text-link" href="#platform">Explore the platform <span>↘</span></a>
            </div>
            <div className="hero-proof">
              <span className="proof-icon"><Icon name="shield" /></span>
              <span><strong>Clear source status</strong><small>Every result shows what has been checked and what still needs verification.</small></span>
            </div>
          </div>
          <div className="hero-visual orbital-hero-visual" aria-label="Orbital Earth concept visual highlighting Andhra Pradesh">
            <div className="visual-topline"><span>LAND INTELLIGENCE / CONCEPT</span><span>ANDHRA PRADESH · INDIA</span></div>
            <div className="orbital-image-wrap"><img src="https://i.postimg.cc/2y7MwKYf/file-0000000079788211a8568bd7c0fe9625.png" alt="Illustrative Andhra Pradesh land-intelligence map graphic; not live satellite imagery" fetchPriority="high" decoding="async" /></div>
            
          </div>
        </div>
        <div className="hero-bottom"><span>LAND RECORDS</span><span>PARCEL INTELLIGENCE</span><span>AGRICULTURAL FINANCE</span><span>INSTITUTIONAL WORKFLOWS</span></div>
      </section>

      <section className="search-section" id="land-search">
        <div className="section-intro">
          <div className="eyebrow dark-eyebrow">01 / PARCEL REVIEW WORKSPACE</div>
          <h2>Start with a<br /><em>location.</em></h2>
        </div>
        <div className="search-card">
          <div className="card-top"><div><span className="step-label">PARCEL LOOKUP</span><h3>Parcel review</h3></div><span className="secure-label">PARCEL REVIEW</span></div>
          <form onSubmit={submitSearch}>
            <LocationPicker form={form} onZoom={(center, zoom) => { setLocationMapCenter(center); setLocationMapZoom(zoom); }} onChange={(next) => {
              setForm(current => ({ ...current, ...next }));
              setSelectedGeometry(null);
              setSatellite(null);
              if (status !== "idle") { setStatus("idle"); setMessage(""); }
            }} />
            <div className="parcel-map-block">
              <div className="parcel-map-heading"><div><span className="step-label">SELECT PARCEL AREA</span><h4>Outline the area</h4><p>Mark 2–5 points on the map to outline the area you want to review.</p></div><span className="map-selection-status">{selectedGeometry ? "AREA SELECTED" : "NO AREA SELECTED"}</span></div>
              <ParcelMap selectedGeometry={selectedGeometry} initialCenter={locationMapCenter || stateMapCenters[form.state] || { lat: 16.45, lon: 80.55 }} initialZoom={locationMapZoom} onSelect={(geometry, center) => { setSelectedGeometry(geometry); setForm(current => ({ ...current, latitude: center.lat.toFixed(6), longitude: center.lon.toFixed(6) })); setSatellite(null); }} />
              <div className="selected-area-meta">{selectedGeometry ? <>Selected area centre: <b>{form.latitude}, {form.longitude}</b> · The map and satellite analysis use this selected outline.</> : "No area selected. Select an area on the map to continue."}</div>
            </div>
            <div className="form-row"><label>Optional reference name · not verified <input className="pattadar-input" value={form.pattadarName} onChange={(e) => update("pattadarName", e.target.value)} placeholder="Optional cross-check only" /></label><div className="coordinate-hint">Selected area · WGS84 coordinates</div></div>
            
            <div className="form-actions">
              <button className="button button-dark" type="submit" disabled={status === "checking"}>{status === "checking" ? "Checking sources…" : "Prepare the review"} <Icon name="arrow" /></button>
              <button className="demo-button" type="button" onClick={loadDemo}>Load sample preview</button>
            </div>
            {message && <div className={"form-message " + (status === "demo" ? "demo-message" : "")} role="status">{message}</div>}
          </form>
          {status === "unavailable" && <div className="source-shortcuts"><strong>Continue with official sources</strong>{officialLinks.slice(0, 2).map((link) => <a key={link.label} href={link.url} target="_blank" rel="noreferrer">{link.label} ↗</a>)}</div>}
        </div>
      </section>

      </>}

      {reportOpen && (
        <section className="report-workspace report-fullscreen" id="report">
          <div className="report-heading">
            <div className="report-title-group"><div className="eyebrow dark-eyebrow">PARCEL REVIEW / REPORT</div><h2>Parcel review <em>report</em></h2><p>Reference {reportId} · {status === "demo" ? "Illustrative demo" : status === "checking" ? "Preparing · source checks in progress" : "Draft · source verification pending"}</p></div>
            <div className="report-actions"><button className="button button-outline" onClick={() => setReportOpen(false)}>← Back to land search</button><button className="button button-dark print-button" onClick={() => window.print()}>Print / Save PDF <Icon name="file" /></button></div>
          </div>
          <div className="report-tabs" role="tablist" aria-label="Report pages">
            {reportSections.map((item) => <button key={item.id} role="tab" aria-selected={activeReportTab === item.id} className={activeReportTab === item.id ? "active" : ""} onClick={() => setActiveReportTab(item.id)}><span>0{item.id}</span><b>{item.title}</b><small>{item.subtitle}</small></button>)}
          </div>
          <div className="report-page-preview">
            <ReportPage form={form} page={activeReportTab} status={status} reportId={reportId} satellite={satellite} selectedGeometry={selectedGeometry} />
          </div>
          <div className="print-all-pages" aria-hidden="true">
            <ReportPage form={form} page={1} status={status} reportId={reportId} satellite={satellite} selectedGeometry={selectedGeometry} />
            <ReportPage form={form} page={2} status={status} reportId={reportId} satellite={satellite} selectedGeometry={selectedGeometry} />
            <ReportPage form={form} page={3} status={status} reportId={reportId} satellite={satellite} selectedGeometry={selectedGeometry} />
          </div>
          <div className="report-footnote"><Icon name="shield" /> This dossier is a workflow preview, not a title certificate, encumbrance certificate, legal opinion or credit decision.</div>
        </section>
      )}

      {!reportOpen && <>
      <section className="platform-section" id="platform">
        <div className="platform-heading"><div className="eyebrow dark-eyebrow">02 / THE PLATFORM</div><h2>The information behind<br /><em>each parcel.</em></h2><p>Designed to help reviewers see the parcel details, the evidence available and the checks that are still outstanding.</p></div>
        <div className="platform-grid">
          <article className="feature-card feature-large"><div className="feature-icon"><Icon name="file" /></div><span className="feature-number">01 — RECORDS</span><h3>Land record intelligence</h3><p>Bring 1-B, Adangal, pattadar and survey references into one checklist. Each item shows its source and whether it has been verified.</p><div className="feature-footer">SOURCE ATTRIBUTION / RECORD STATUS</div></article>
          <article className="feature-card"><div className="feature-icon"><Icon name="map" /></div><span className="feature-number">02 — GEOSPATIAL</span><h3>Parcel mapping</h3><p>View the selected area alongside its administrative location. Confirm legal parcel boundaries against an authorised cadastral source.</p><div className="feature-footer">BOUNDARIES / MAP EVIDENCE</div></article>
          <article className="feature-card"><div className="feature-icon"><Icon name="bank" /></div><span className="feature-number">03 — BANKING</span><h3>Credit workflows</h3><p>Give review teams a consistent place to record findings and missing documents. Bank systems and audit-trail integrations are not connected in this prototype.</p><div className="feature-footer">ASSESSMENT / AUDIT TRAIL</div></article>
          <article className="feature-card feature-wide"><div className="feature-icon"><Icon name="layers" /></div><span className="feature-number">04 — AGRICULTURE</span><h3>Farm context & intelligence</h3><p>Soil, crop and other earth-observation layers are planned for future development. Satellite indicators appear only when a real observation and acquisition date are available.</p><div className="feature-footer">CROP CONTEXT / EARTH OBSERVATION</div></article>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="workflow-intro"><div className="eyebrow">03 / REVIEW WORKFLOW</div><h2>Check the evidence<br /><em>before you decide.</em></h2><p>A straightforward review: identify the area, check official records, review the map and keep the findings together.</p></div>
        <div className="workflow-list">
          {[
            ["01", "Identify the parcel", "Select the parcel boundary directly on the map and record its area coordinates."],
            ["02", "Check official records", "Open the relevant official state portal and independently compare the current 1-B / Adangal extract."],
            ["03", "Review parcel geography", "Compare cadastral map evidence and note boundary limitations."],
            ["04", "Compile the dossier", "Keep available source references, observation dates and unresolved checks visible in the draft dossier."]
          ].map((item) => <div className="workflow-item" key={item[0]}><span>{item[0]}</span><div><h3>{item[1]}</h3><p>{item[2]}</p></div><Icon name="arrow" /></div>)}
        </div>
      </section>

      <section className="banking-section" id="banking">
        <div className="banking-copy"><div className="eyebrow">04 / INSTITUTIONAL WORKSPACE</div><h2>A clearer process<br /><em>for lending teams.</em></h2><p>Give banks, NBFCs and agricultural-finance teams one place to review location details, a selected map area and the sources still to be checked.</p><a className="button button-light" href="#land-search">Explore the workflow <Icon name="arrow" /></a></div>
        <div className="banking-visual sample-deck-wrap">
          <div className="sample-deck-head"><div><span className="sample-deck-kicker">ILLUSTRATIVE PARCEL PROFILES</span><strong>Explore sample reviews</strong><small>Five demo cards · values are fictional, not live satellite observations.</small></div><span className="sample-deck-count">SLIDE <i>·</i> 01–05</span></div>
          <div className="sample-slider" aria-roledescription="carousel" aria-label="Illustrative parcel sample reviews">
            <div className="sample-slider-viewport">
              <div className="sample-slider-track" style={{ transform: `translateX(-${activeSampleIndex * 100}%)` }}>
                {[
                  { id:"01", village:"Pedakakani", district:"Guntur", survey:"142/2A", time:"28 Nov 2026 · 10:30 IST", ndvi:"0.68", ndwi:"0.12", note:"Vegetation signal visible; verify parcel outline and revenue records." },
                  { id:"02", village:"Tenali", district:"Guntur", survey:"88/1B", time:"21 Nov 2026 · 09:45 IST", ndvi:"0.74", ndwi:"0.19", note:"Illustrative crop-cover profile; confirm season and acquisition date." },
                  { id:"03", village:"Mangalagiri", district:"Guntur", survey:"56/3", time:"16 Nov 2026 · 11:05 IST", ndvi:"0.52", ndwi:"0.08", note:"Moderate vegetation signal; compare with field conditions." },
                  { id:"04", village:"Ponnur", district:"Guntur", survey:"203/2A", time:"09 Nov 2026 · 10:20 IST", ndvi:"0.81", ndwi:"0.24", note:"Higher illustrative vegetation signal; boundary remains unverified." },
                  { id:"05", village:"Tadikonda", district:"Guntur", survey:"17/4", time:"02 Nov 2026 · 09:55 IST", ndvi:"0.61", ndwi:"0.15", note:"Sample moisture indicator; cross-check with recent local observations." }
                ].map((sample) => <article className="sample-flash-card" key={sample.id} aria-label={sample.village + " demo profile"}>
                  <div className="sample-flash-top"><span>DEMO PROFILE / {sample.id}</span><span className="sample-demo-pill">SAMPLE</span></div>
                  <div className="sample-flash-place"><strong>{sample.village}</strong><small>{sample.district} · Andhra Pradesh</small></div>
                  <div className="sample-flash-survey"><small>SURVEY NUMBER</small><b>{sample.survey}</b></div>
                  <div className="sample-flash-metrics">
                    <div><small>NDVI <i>VEGETATION</i></small><b>{sample.ndvi}</b><span><em style={{width: (Number(sample.ndvi)*100)+"%"}} /></span></div>
                    <div><small>NDWI <i>MOISTURE</i></small><b>{sample.ndwi}</b><span><em style={{width: (Number(sample.ndwi)*100)+"%"}} /></span></div>
                  </div>
                  <div className="sample-flash-time"><small>OBSERVATION TIME</small><b>{sample.time}</b></div>
                  <p className="sample-flash-note">{sample.note}</p>
                </article>)}
              </div>
            </div>
            <div className="sample-slider-controls">
              <button type="button" className="sample-slider-arrow" aria-label="Previous sample" onClick={() => setActiveSampleIndex(index => (index + 4) % 5)}>←</button>
              <div className="sample-slider-dots" role="group" aria-label="Choose sample">
                {[0,1,2,3,4].map(index => <button type="button" key={index} className={activeSampleIndex === index ? "active" : ""} aria-label={`Show sample ${index + 1}`} aria-pressed={activeSampleIndex === index} onClick={() => setActiveSampleIndex(index)} />)}
              </div>
              <span className="sample-slider-position">{String(activeSampleIndex + 1).padStart(2,"0")} <i>/</i> 05</span>
              <button type="button" className="sample-slider-arrow" aria-label="Next sample" onClick={() => setActiveSampleIndex(index => (index + 1) % 5)}>→</button>
            </div>
          </div>
          <p className="sample-deck-disclaimer">Demo data only · Not a land record, verified parcel boundary, or current satellite result. Check official sources before relying on any information.</p>
        </div>
      </section>

            <section className="contact-section" id="contact">
        <div className="contact-copy">
          <div className="eyebrow">05 / CONTACT FARMLAND TECHNOLOGIES</div>
          <h2>Let’s make land review<br /><em>easier to follow.</em></h2>
          <p>For product information, institutional enquiries or partnership discussions, get in touch with the Farmland Technologies team.</p>
        </div>
        <div className="contact-card">
          <div className="contact-card-heading"><span>GET IN TOUCH</span><span className="contact-live-dot" /> <small>CONTACT DETAILS</small></div>
          <a className="contact-detail" href="mailto:mahi2008gamer@gmail.com"><span className="contact-symbol">✉</span><span><small>EMAIL ADDRESS</small><strong>mahi2008gamer@gmail.com</strong></span><b>↗</b></a>
          <a className="contact-detail" href="mailto:chellaboinasaiteja7@gmail.com"><span className="contact-symbol">✉</span><span><small>EMAIL ADDRESS</small><strong>chellaboinasaiteja7@gmail.com</strong></span><b>↗</b></a>
          <a className="contact-detail" href="tel:9030537477"><span className="contact-symbol">☎</span><span><small>PHONE</small><strong>9030537477</strong></span><b>↗</b></a>
        </div>
      </section>
      <footer className="site-footer">
        <a className="wordmark footer-mark" href="#home"><span className="mark">F</span><span className="wordmark-copy"><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span></a>
        <p>Land records · Geospatial tools · Agricultural finance</p>
        <span>© 2026 Farmland Technologies. Product prototype.</span>
      </footer>
      </>}
    </main>
  );
}


const INDIA_STATES_AND_UTS = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"
];

const stateMapCenters: Record<string, { lat: number; lon: number }> = {
  "Andhra Pradesh":{lat:16.5,lon:80.6},"Arunachal Pradesh":{lat:28.1,lon:94.5},"Assam":{lat:26.2,lon:92.9},"Bihar":{lat:25.9,lon:85.5},"Chhattisgarh":{lat:21.3,lon:82.0},"Goa":{lat:15.4,lon:74.0},"Gujarat":{lat:22.3,lon:71.7},"Haryana":{lat:29.0,lon:76.1},"Himachal Pradesh":{lat:31.8,lon:77.2},"Jharkhand":{lat:23.6,lon:85.5},"Karnataka":{lat:15.3,lon:76.0},"Kerala":{lat:10.4,lon:76.3},"Madhya Pradesh":{lat:23.5,lon:78.5},"Maharashtra":{lat:19.5,lon:75.3},"Manipur":{lat:24.7,lon:93.9},"Meghalaya":{lat:25.5,lon:91.3},"Mizoram":{lat:23.2,lon:92.8},"Nagaland":{lat:26.0,lon:94.5},"Odisha":{lat:20.5,lon:84.4},"Punjab":{lat:31.0,lon:75.4},"Rajasthan":{lat:26.8,lon:73.8},"Sikkim":{lat:27.5,lon:88.5},"Tamil Nadu":{lat:11.0,lon:78.5},"Telangana":{lat:17.9,lon:79.0},"Tripura":{lat:23.8,lon:91.3},"Uttar Pradesh":{lat:27.0,lon:80.8},"Uttarakhand":{lat:30.0,lon:79.0},"West Bengal":{lat:23.5,lon:87.7},
  "Andaman and Nicobar Islands":{lat:11.7,lon:92.7},"Chandigarh":{lat:30.7,lon:76.8},"Dadra and Nagar Haveli and Daman and Diu":{lat:20.2,lon:73.0},"Delhi":{lat:28.6,lon:77.2},"Jammu and Kashmir":{lat:33.8,lon:76.0},"Ladakh":{lat:34.2,lon:77.6},"Lakshadweep":{lat:10.5,lon:72.6},"Puducherry":{lat:11.9,lon:79.8}
};

function LocationPicker({ form, onChange, onZoom }: { form: SearchForm; onChange: (next: Partial<SearchForm>) => void; onZoom: (center: { lat: number; lon: number }, zoom: number) => void }) {
  const [states, setStates] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);
  const [subdistricts, setSubdistricts] = useState<LocationOption[]>([]);
  const [villages, setVillages] = useState<LocationOption[]>([]);
  const [stateCode, setStateCode] = useState("");
  const [districtCode, setDistrictCode] = useState("");
  const [subdistrictCode, setSubdistrictCode] = useState("");
  const [manualDistrict, setManualDistrict] = useState(false);
  const [manualSubdistrict, setManualSubdistrict] = useState(false);
  const [manualVillage, setManualVillage] = useState(false);
  const [loading, setLoading] = useState({ states: true, districts: false, subdistricts: false, villages: false });
  const [error, setError] = useState("");
  const [selectionPulse, setSelectionPulse] = useState("");
  const markSelected = (field: string) => {
    setSelectionPulse(field);
    window.setTimeout(() => setSelectionPulse(current => current === field ? "" : current), 520);
  };

  const zoomToLocation = async (level: "district" | "mandal" | "village", parts: { state?: string; district?: string; mandal?: string; village?: string }) => {
    const query = [parts.village, parts.mandal, parts.district, parts.state, "India"].filter(Boolean).join(", ");
    try {
      const response = await fetch("/api/geocode?query=" + encodeURIComponent(query) + "&level=" + level, { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json();
      const lat = Number(result?.lat), lon = Number(result?.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        const zoom = level === "district" ? 8 : level === "mandal" ? 11 : 14;
        onZoom({ lat, lon }, zoom);
      }
    } catch { /* Keep the current map view if geocoding is unavailable. */ }
  };

  const loadRows = async (url: string): Promise<LocationOption[]> => {
    const response = await fetch(url, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload?.error || "Location directory is temporarily unavailable.");
    const rows = locationRows(payload);
    if (!rows.length) throw new Error("No locations were returned for this selection.");
    return rows;
  };

  useEffect(() => {
    let alive = true;
    loadRows("/api/location?level=states").then(rows => {
      if (!alive) return;
      setStates(rows);
      const match = rows.find(row => row.name.toLowerCase() === form.state.toLowerCase()) ||
        rows.find(row => row.name.toLowerCase().replace(/&/g, "and") === form.state.toLowerCase().replace(/&/g, "and")) ||
        rows.find(row => row.name.toLowerCase() === "andhra pradesh");
      if (match) setStateCode(match.code);
      setLoading(v => ({ ...v, states: false }));
      setError("");
    }).catch(() => {
      if (!alive) return;
      const fallback = INDIA_STATES_AND_UTS.map(name => ({ code: "manual:" + name, name }));
      setStates(fallback);
      const match = fallback.find(row => row.name.toLowerCase() === form.state.toLowerCase()) || fallback[0];
      setStateCode(match.code);
      setManualDistrict(true);
      setManualSubdistrict(true);
      setManualVillage(true);
      setLoading(v => ({ ...v, states: false }));
      setError("Location directory providers are temporarily unreachable. State selection is available; district, mandal and village can be entered manually.");
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!stateCode || stateCode.startsWith("manual:")) return;
    let alive = true;
    setLoading(v => ({ ...v, districts: true }));
    setManualDistrict(false);
    loadRows("/api/location?level=districts&state=" + encodeURIComponent(stateCode)).then(rows => {
      if (!alive) return;
      setDistricts(rows);
      setManualDistrict(false);
      setError("");
    }).catch(() => {
      if (!alive) return;
      setDistricts([]);
      setManualDistrict(true);
      setError("District list could not be loaded. You can enter the district name without losing the selected state.");
    }).finally(() => { if (alive) setLoading(v => ({ ...v, districts: false })); });
    return () => { alive = false; };
  }, [stateCode]);

  useEffect(() => {
    if (!districtCode || districtCode.startsWith("manual:")) { setSubdistricts([]); setSubdistrictCode(""); setVillages([]); return; }
    let alive = true;
    setLoading(v => ({ ...v, subdistricts: true }));
    setManualSubdistrict(false);
    loadRows("/api/location?level=subdistricts&district=" + encodeURIComponent(districtCode)).then(rows => {
      if (!alive) return;
      setSubdistricts(rows);
      setManualSubdistrict(false);
      setError("");
    }).catch(() => {
      if (!alive) return;
      setSubdistricts([]);
      setManualSubdistrict(true);
      setError("Mandal / taluk list could not be loaded. Your selected district is retained.");
    }).finally(() => { if (alive) setLoading(v => ({ ...v, subdistricts: false })); });
    return () => { alive = false; };
  }, [districtCode]);

  useEffect(() => {
    if (!subdistrictCode || subdistrictCode.startsWith("manual:")) { setVillages([]); return; }
    let alive = true;
    setLoading(v => ({ ...v, villages: true }));
    setManualVillage(false);
    loadRows("/api/location?level=villages&state=" + encodeURIComponent(stateCode) + "&district=" + encodeURIComponent(districtCode) + "&subdistrict=" + encodeURIComponent(subdistrictCode)).then(rows => {
      if (!alive) return;
      setVillages(rows);
      setManualVillage(false);
      setError("");
    }).catch(() => {
      if (!alive) return;
      setVillages([]);
      setManualVillage(true);
      setError("Village list could not be loaded. Your state, district and mandal selections are retained.");
    }).finally(() => { if (alive) setLoading(v => ({ ...v, villages: false })); });
    return () => { alive = false; };
  }, [subdistrictCode]);

  const chooseState = (code: string) => {
    const item = states.find(row => row.code === code);
    setStateCode(code);
    setDistrictCode(""); setDistricts([]); setSubdistricts([]); setSubdistrictCode(""); setVillages([]);
    setManualDistrict(code.startsWith("manual:"));
    setManualSubdistrict(code.startsWith("manual:"));
    setManualVillage(code.startsWith("manual:"));
    setError("");
    const stateName = item?.name || "";
    const stateCenter = stateMapCenters[stateName];
    if (stateCenter) onZoom(stateCenter, 5);
    onChange({ state: stateName, district: "", mandal: "", village: "" });
  };
  const chooseDistrict = (code: string) => {
    const item = districts.find(row => row.code === code);
    setDistrictCode(code); setSubdistrictCode(""); setSubdistricts([]); setVillages([]);
    setManualSubdistrict(false); setManualVillage(false); setError("");
    const districtName = item?.name || "";
    void zoomToLocation("district", { state: form.state, district: districtName });
    onChange({ district: districtName, mandal: "", village: "" });
  };
  const chooseSubdistrict = (code: string) => {
    const item = subdistricts.find(row => row.code === code);
    setSubdistrictCode(code); setVillages([]); setManualVillage(false); setError("");
    const mandalName = item?.name || "";
    void zoomToLocation("mandal", { state: form.state, district: form.district, mandal: mandalName });
    onChange({ mandal: mandalName, village: "" });
  };
  const chooseVillage = (code: string) => {
    const villageName = villages.find(row => row.code === code)?.name || "";
    void zoomToLocation("village", { state: form.state, district: form.district, mandal: form.mandal, village: villageName });
    onChange({ village: villageName });
  };
  const selectOptions = (rows: LocationOption[]) => rows.map(row => <option key={row.code} value={row.code}>{row.name}</option>);

  return <div className="location-hierarchy">
    <div className="form-row">
      <label>State / Union Territory
        <select className={selectionPulse === "state" ? "location-select-selected" : "location-select"} value={stateCode} disabled={loading.states} onChange={e => { chooseState(e.target.value); markSelected("state"); }}>
          <option value="">{loading.states ? "Loading 36 States & UTs…" : "Select state / UT"}</option>{selectOptions(states)}
        </select>
      </label>
      {manualDistrict ? <label>District <input value={form.district} onChange={e => onChange({ district: e.target.value, mandal: "", village: "" })} onBlur={() => { if (form.district.trim()) void zoomToLocation("district", { state: form.state, district: form.district }); }} placeholder="Enter district name" /></label> : <label>District
        <select className={selectionPulse === "district" ? "location-select-selected" : "location-select"} value={districtCode} disabled={!stateCode || loading.districts} onChange={e => { chooseDistrict(e.target.value); markSelected("district"); }}>
          <option value="">{loading.districts ? "Loading districts…" : "Select district"}</option>{selectOptions(districts)}
        </select>
      </label>}
    </div>
    <div className="form-row">
      {manualSubdistrict ? <label>Mandal / Taluk / Tehsil <input value={form.mandal} onChange={e => onChange({ mandal: e.target.value, village: "" })} onBlur={() => { if (form.mandal.trim()) void zoomToLocation("mandal", { state: form.state, district: form.district, mandal: form.mandal }); }} placeholder="Enter mandal / taluk / tehsil" /></label> : <label>Mandal / Taluk / Tehsil
        <select className={selectionPulse === "mandal" ? "location-select-selected" : "location-select"} value={subdistrictCode} disabled={!districtCode || loading.subdistricts} onChange={e => { chooseSubdistrict(e.target.value); markSelected("mandal"); }}>
          <option value="">{loading.subdistricts ? "Loading mandals…" : "Select mandal / taluk"}</option>{selectOptions(subdistricts)}
        </select>
      </label>}
      {manualVillage ? <label>Village <input value={form.village} onChange={e => onChange({ village: e.target.value })} onBlur={() => { if (form.village.trim()) void zoomToLocation("village", { state: form.state, district: form.district, mandal: form.mandal, village: form.village }); }} placeholder="Enter village name" /></label> : <label>Village
        <select className={selectionPulse === "village" ? "location-select-selected" : "location-select"} value={villages.find(row => row.name === form.village)?.code || ""} disabled={!subdistrictCode || loading.villages} onChange={e => { chooseVillage(e.target.value); markSelected("village"); }}>
          <option value="">{loading.villages ? "Loading villages…" : "Select village"}</option>{selectOptions(villages)}
        </select>
      </label>}
    </div>
    <div className="location-data-note">Location directory data from third-party providers and fallbacks. Typed place names may be sent to OpenStreetMap Nominatim to centre the map; this does not verify land records.</div>
    {error && <div className="location-api-error" role="status">{error}</div>}
  </div>;
}

function ParcelMap({ selectedGeometry, onSelect, initialCenter, initialZoom, initialBase = "satellite", showControls = true }: {
  selectedGeometry: ParcelGeometry | null;
  onSelect: (geometry: ParcelGeometry, center: {lat:number;lon:number}) => void;
  initialCenter?: {lat:number;lon:number};
  initialZoom?: number;
  initialBase?: "satellite" | "street";
  showControls?: boolean;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 960, height: 480 });
  const [center, setCenter] = useState(initialCenter || { lat: 16.45, lon: 80.55 });
  const [zoom, setZoom] = useState(initialZoom ?? 8);
  const [base, setBase] = useState<"satellite" | "street">(initialBase);
  const [selectMode, setSelectMode] = useState(false);
  const [pointCount, setPointCount] = useState(4);
  const [vertices, setVertices] = useState<Array<{x:number;y:number}>>([]);
  const [selectionError, setSelectionError] = useState("");
  const dragMode = useRef<"pan" | "select" | null>(null);
  const lastPoint = useRef<{x:number;y:number} | null>(null);
  useEffect(() => {
    if (!initialCenter) return;
    setCenter(initialCenter);
    setZoom(initialZoom ?? 6);
    setVertices([]);
    setSelectMode(false);
    setSelectionError("");
  }, [initialCenter?.lat, initialCenter?.lon, initialZoom]);
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(entries => {
      const rect = entries[0]?.contentRect;
      if (rect) setSize({ width: Math.max(320, rect.width), height: Math.max(300, rect.height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const ring = selectedGeometry?.coordinates?.[0];
    if (!ring || ring.length < 4 || size.width < 100 || size.height < 100) return;
    const worldAtZero = 256;
    const mercator = (lat: number, lon: number) => {
      const safeLat = Math.max(-85.0511, Math.min(85.0511, lat));
      const sin = Math.sin(safeLat * Math.PI / 180);
      return {
        x: ((lon + 180) / 360) * worldAtZero,
        y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * worldAtZero
      };
    };
    const points = ring.map(([lon, lat]) => mercator(lat, lon));
    const minX = Math.min(...points.map(point => point.x));
    const maxX = Math.max(...points.map(point => point.x));
    const minY = Math.min(...points.map(point => point.y));
    const maxY = Math.max(...points.map(point => point.y));
    const spanX = Math.max(maxX - minX, 0.00001);
    const spanY = Math.max(maxY - minY, 0.00001);
    const fitScale = Math.min((size.width * 0.68) / spanX, (size.height * 0.68) / spanY);
    const fitZoom = Math.max(3, Math.min(19, Math.floor(Math.log2(Math.max(1, fitScale)))));
    const world = 256 * Math.pow(2, fitZoom);
    const centerX = ((minX + maxX) / 2) * Math.pow(2, fitZoom);
    const centerY = ((minY + maxY) / 2) * Math.pow(2, fitZoom);
    const lon = centerX / world * 360 - 180;
    const n = Math.PI - 2 * Math.PI * centerY / world;
    const lat = 180 / Math.PI * Math.atan(Math.sinh(n));
    setCenter({ lat, lon });
    setZoom(fitZoom);
  }, [selectedGeometry, size.width, size.height]);
  const world = 256 * Math.pow(2, zoom);
  const project = (lat:number, lon:number) => {
    const x = ((lon + 180) / 360) * world;
    const sin = Math.sin(lat * Math.PI / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world;
    return {x,y};
  };
  const unproject = (x:number,y:number) => {
    const lon = x / world * 360 - 180;
    const n = Math.PI - 2 * Math.PI * y / world;
    const lat = 180 / Math.PI * Math.atan(Math.sinh(n));
    return {lat,lon};
  };
  const centerPx = project(center.lat,center.lon);
  const topLeft = {x:centerPx.x-size.width/2,y:centerPx.y-size.height/2};
  const tiles = useMemo(() => {
    const countX = Math.ceil(size.width/256)+2, countY=Math.ceil(size.height/256)+2;
    const startX=Math.floor(topLeft.x/256), startY=Math.floor(topLeft.y/256);
    const arr: Array<{key:string;src:string;left:number;top:number}> = [];
    for(let row=0;row<countY;row++) for(let col=0;col<countX;col++){
      const tx=startX+col, ty=startY+row, n=Math.pow(2,zoom);
      if(ty<0 || ty>=n) continue;
      const wrappedX=((tx%n)+n)%n;
      const src=base==="satellite"
        ? `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${wrappedX}`
        : `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`;
      arr.push({key:`${zoom}-${tx}-${ty}-${base}`,src,left:col*256-(topLeft.x-startX*256),top:row*256-(topLeft.y-startY*256)});
    }
    return arr;
  },[size,topLeft.x,topLeft.y,zoom,base]);
  const pointFromEvent = (e: React.PointerEvent) => {
    const rect=mapRef.current!.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  };
  const finishSelection = () => {
    if (vertices.length !== pointCount) return;
    const geographic = vertices.map(point => unproject(centerPx.x-size.width/2+point.x, centerPx.y-size.height/2+point.y));
    let ring: Array<[number,number]>;
    if (geographic.length === 2) {
      const [a,b] = geographic;
      ring = [[a.lon,a.lat],[b.lon,a.lat],[b.lon,b.lat],[a.lon,b.lat],[a.lon,a.lat]];
    } else {
      ring = geographic.map(point => [point.lon,point.lat] as [number,number]);
      ring.push(ring[0]);
    }
    const openRing = ring.slice(0, -1);
    const signedArea = openRing.reduce((sum, point, index) => {
      const next = openRing[(index + 1) % openRing.length];
      return sum + point[0] * next[1] - next[0] * point[1];
    }, 0) / 2;
    if (!Number.isFinite(signedArea) || Math.abs(signedArea) < 1e-10) {
      setSelectionError("These points create an area that is too small or invalid. Clear the points and draw the boundary again.");
      return;
    }
    const geometry:ParcelGeometry={type:"Polygon",coordinates:[ring]};
    setSelectionError("");
    const centerPoint = geographic.reduce((acc,point)=>({lat:acc.lat+point.lat/geographic.length,lon:acc.lon+point.lon/geographic.length}),{lat:0,lon:0});
    onSelect(geometry,centerPoint);
    setSelectMode(false);
    setVertices([]);
  };
  const handleDown=(e:React.PointerEvent)=>{
    if((e.target as HTMLElement).closest("button,select,input")) return;
    const p=pointFromEvent(e);
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* pointer capture may be unavailable */ }
    if(selectMode){
      e.preventDefault();
      if(vertices.length < pointCount) setVertices(current=>[...current,p]);
      return;
    }
    dragMode.current="pan"; lastPoint.current=p;
  };
  const handleMove=(e:React.PointerEvent)=>{
    if(dragMode.current!=="pan" || !lastPoint.current) return;
    const p=pointFromEvent(e);
    const dx=p.x-lastPoint.current.x,dy=p.y-lastPoint.current.y;
    const next=unproject(centerPx.x-dx,centerPx.y-dy);
    setCenter(next);
    lastPoint.current=p;
  };
  const handleUp=()=>{
    dragMode.current=null;lastPoint.current=null;
  };
  const handleMapKeyDown=(e:React.KeyboardEvent<HTMLDivElement>)=>{
    const pan=72;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"||e.key==="ArrowUp"||e.key==="ArrowDown"){
      e.preventDefault();
      const dx=e.key==="ArrowLeft"?-pan:e.key==="ArrowRight"?pan:0;
      const dy=e.key==="ArrowUp"?-pan:e.key==="ArrowDown"?pan:0;
      setCenter(unproject(centerPx.x-dx,centerPx.y-dy));
    } else if(e.key==="+"||e.key==="="){
      e.preventDefault();setZoom(value=>Math.min(18,value+1));
    } else if(e.key==="-"){
      e.preventDefault();setZoom(value=>Math.max(3,value-1));
    } else if(e.key==="Escape"){
      setSelectMode(false);setVertices([]);setSelectionError("");
    } else if(e.key==="Enter"&&selectMode&&vertices.length<pointCount){
      e.preventDefault();setVertices(current=>[...current,{x:size.width/2,y:size.height/2}]);
    }
  };
  const selectedPoints = selectedGeometry ? selectedGeometry.coordinates[0].map(([lon,lat])=>{const p=project(lat,lon);return{x:p.x-topLeft.x,y:p.y-topLeft.y};}) : [];
  const selectedSvgPoints = selectedPoints.map(p=>`${p.x},${p.y}`).join(" ");
  const selectedPath = selectedPoints.map((point,index)=>`${index===0?"M":"L"}${point.x},${point.y}`).join(" ") + " Z";
  const draftSvgPoints = vertices.map(p=>`${p.x},${p.y}`).join(" ");
  return <div className={"parcel-map-shell " + (!showControls ? "india-overview-shell" : "")}>
    {showControls && <div className="parcel-map-toolbar map-toolbar-compact">
      <div className="map-base-toggle" role="group" aria-label="Map layer">
        <button type="button" className={base==="satellite"?"active":""} aria-pressed={base==="satellite"} onClick={()=>setBase("satellite")}><span className="map-control-icon">◈</span>Satellite</button>
        <button type="button" className={base==="street"?"active":""} aria-pressed={base==="street"} onClick={()=>setBase("street")}><span className="map-control-icon">▦</span>Street</button>
      </div>
      <div className="map-actions">
        <button type="button" className={"map-select-button "+(selectMode?"active":"")} aria-pressed={selectMode} onClick={()=>{setSelectMode(v=>!v);setVertices([]);setSelectionError("");}}><span className="map-control-icon">⌖</span><span>{selectMode?"Selecting points":"Select points"}</span></button>
        <label className="point-count-control"><span>Points</span><select aria-label="Number of boundary points" value={pointCount} onChange={e=>{setPointCount(Number(e.target.value));setVertices([]);}}><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option><option value={5}>5</option></select></label>
        {selectMode && <><span className="point-progress"><span className="point-progress-number">{vertices.length}</span><span className="point-progress-separator">/</span>{pointCount}</span><button type="button" className="map-finish-button" disabled={vertices.length!==pointCount} onClick={finishSelection}>Finish</button><button type="button" className="map-clear-button" onClick={()=>{setVertices([]);setSelectionError("");}}>Clear</button></>}
      </div>
      <div className="map-utility-actions">
        <div className="map-zoom-controls" role="group" aria-label="Map zoom controls"><button type="button" aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(18,z+1))}>+</button><button type="button" aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(3,z-1))}>−</button></div>
        <button type="button" className="map-reset-button" aria-label="Reset map view" title="Reset map view" onClick={()=>{setCenter(initialCenter || {lat:16.45,lon:80.55});setZoom(initialZoom ?? 8);}}><span>↺</span></button>
      </div>
    </div>}
    <div ref={mapRef} className={`parcel-map-canvas ${selectMode?"selecting":""}`} role="group" tabIndex={0} aria-label="Interactive map. Use arrow keys to pan, plus and minus to zoom, Enter to add a boundary point while point selection is active, and Escape to cancel." onKeyDown={handleMapKeyDown} onPointerDown={handleDown} onPointerMove={handleMove} onPointerUp={handleUp} onPointerCancel={handleUp}>
      {tiles.map(tile=><img key={tile.key} draggable={false} src={tile.src} alt="" onError={(event)=>{event.currentTarget.style.opacity="0";}} className="parcel-map-tile" style={{left:tile.left,top:tile.top}} />)}
      {(selectedPoints.length>0 || vertices.length>0) && <svg className="parcel-map-polygon-overlay" viewBox={`0 0 ${size.width} ${size.height}`} preserveAspectRatio="none"><path d={`M0 0H${size.width}V${size.height}H0Z ${selectedPath}`} className="parcel-map-outside-mask" fillRule="evenodd"/><polygon points={selectedSvgPoints} className="parcel-map-final-polygon"/>{vertices.length>1 && <polyline points={draftSvgPoints} className="parcel-map-draft-polygon"/>}</svg>}
      {selectedPoints.slice(0,-1).map((point,index)=><span key={index} className="parcel-map-vertex final-vertex" style={{left:point.x,top:point.y}}>{index+1}</span>)}
      {vertices.map((point,index)=><span key={index} className="parcel-map-vertex draft-vertex" style={{left:point.x,top:point.y}}>{index+1}</span>)}
      <div className="parcel-map-crosshair">+</div>
      <div className="parcel-map-attribution">{base==="satellite"?"Imagery © Esri, Maxar, Earthstar Geographics":"© OpenStreetMap contributors"}</div>
      {selectMode && <div className="parcel-map-instruction">Select {pointCount} boundary points · {vertices.length}/{pointCount} marked · Keyboard: Enter adds point</div>}
      {selectionError && <div className="parcel-map-instruction map-selection-error" role="alert">{selectionError}</div>}
    </div>
  </div>;
}

function ReportPage({ form, page, status, reportId, satellite, selectedGeometry }: { form: SearchForm; page: number; status: SearchStatus; reportId: string; satellite: SatelliteAnalysis | null; selectedGeometry: ParcelGeometry | null }) {
  const demo = status === "demo";
  const stateLabel = demo ? "DEMO INPUT" : "USER-ENTERED · NOT VERIFIED";
  const reportGeometry = satellite?.geometry ?? selectedGeometry;
  const mapCenter = { lat: Number(form.latitude) || 16.45, lon: Number(form.longitude) || 80.55 };
  const imageBoundaryPoints = satellite?.geometry?.coordinates?.[0] && satellite?.bbox
    ? satellite.geometry.coordinates[0].map(([lon, lat]) => {
        const [minLon, minLat, maxLon, maxLat] = satellite.bbox!;
        const x = ((lon - minLon) / Math.max(maxLon - minLon, 1e-9)) * 100;
        const y = ((maxLat - lat) / Math.max(maxLat - minLat, 1e-9)) * 100;
        return `${x},${y}`;
      }).join(" ")
    : "";
  if (page === 1) {
    return <article className="dossier-sheet"><div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div><div className="dossier-kicker">PARCEL REVIEW DOSSIER / PAGE 01</div><h3>Parcel identity<br /><em>& source context.</em></h3><div className="dossier-alert">{demo ? "ILLUSTRATIVE SAMPLE — NOT A GOVERNMENT RECORD" : "DRAFT DOSSIER — OFFICIAL RECORDS NOT YET VERIFIED"}</div><div className="dossier-fields"><div><small>STATE</small><strong>{form.state || "—"}</strong></div><div><small>DISTRICT</small><strong>{form.district || "—"}</strong></div><div><small>MANDAL / TALUK</small><strong>{form.mandal || "—"}</strong></div><div><small>VILLAGE</small><strong>{form.village || "—"}</strong></div><div><small>AREA CENTRE LATITUDE</small><strong>{form.latitude || "—"}</strong></div><div><small>AREA CENTRE LONGITUDE</small><strong>{form.longitude || "—"}</strong></div><div><small>REFERENCE NAME · OPTIONAL · NOT VERIFIED</small><strong>{form.pattadarName || "Not provided"}</strong></div></div><div className="dossier-section"><span>01</span><div><h4>Parcel reference</h4><p>The location and coordinate reference above are user-supplied search inputs. They do not establish ownership, possession, extent or legal title.</p></div></div><div className="dossier-section"><span>02</span><div><h4>Source provenance</h4><p>Reference ID: {reportId || "Pending"}<br />Input status: {stateLabel}<br />Government source response: Not received</p></div></div><div className="dossier-footer"><span>CONFIDENTIAL WORKFLOW PREVIEW · VERIFY AGAINST ORIGINAL GOVERNMENT RECORDS</span><b>01 / 03</b></div></article>;
  }
  if (page === 2) {
    const hasIndices = satellite?.ndviMean != null || satellite?.ndwiMean != null;
    const observationLabel = satellite?.observationDate ? new Date(satellite.observationDate).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" }) : "Not available";
    return <article className="dossier-sheet">
      <div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div>
      <div className="dossier-kicker">PARCEL REVIEW DOSSIER / PAGE 02</div>
      <h3>Earth observation<br /><em>& remote-sensing summary.</em></h3>
      <div className="observation-intro">
        <span className="observation-icon"><Icon name="layers" /></span>
        <div><strong>Satellite-derived indicators</strong><p>Environmental indicators for the selected map area, where source imagery and valid pixels are available.</p></div>
        <span className={"observation-state " + (hasIndices ? "is-available" : "is-pending")}>{hasIndices ? "DATA AVAILABLE" : satellite?.status === "partial" ? "PARTIAL DATA" : "NO DATA"}</span>
      </div>
      <div className="observation-metrics">
        <div className="observation-metric"><small>NDVI · VEGETATION</small><strong>{satellite?.ndviMean != null ? satellite.ndviMean.toFixed(3) : "—"}</strong><span>Normalised Difference Vegetation Index</span><i><b style={{width: satellite?.ndviMean != null ? Math.max(0,Math.min(100,satellite.ndviMean*100))+"%" : "0%"}} /></i></div>
        <div className="observation-metric"><small>NDWI · SURFACE WATER</small><strong>{satellite?.ndwiMean != null ? satellite.ndwiMean.toFixed(3) : "—"}</strong><span>Normalised Difference Water Index</span><i><b style={{width: satellite?.ndwiMean != null ? Math.max(0,Math.min(100,Math.abs(satellite.ndwiMean)*100))+"%" : "0%"}} /></i></div>
      </div>
      <div className="observation-meta-grid">
        <div><small>OBSERVATION DATE</small><strong>{observationLabel}</strong></div>
        <div><small>SCENE REFERENCE</small><strong>{satellite?.sceneId || "Not available"}</strong></div>
        <div><small>ANALYSIS AREA</small><strong>{satellite?.areaSqKm != null ? satellite.areaSqKm.toFixed(2)+" km²" : "Not available"}</strong></div>
        <div><small>CLOUD COVER</small><strong>{satellite?.cloudCover != null ? satellite.cloudCover.toFixed(1)+"%" : "Not available"}</strong></div>
        <div><small>VALID PIXELS</small><strong>{satellite?.validPixelCount ?? "Not available"}</strong></div>
        <div><small>PIXEL RESOLUTION</small><strong>{satellite?.statisticsResolutionM ? satellite.statisticsResolutionM+" m" : "Not available"}</strong></div>
      </div>
      {satellite?.observations?.length ? <div className="observation-history"><div className="observation-history-title"><strong>RECENT SCENE CATALOGUE</strong><span>{satellite.observations.length} SCENES</span></div>{satellite.observations.map(item => <div className="observation-history-row" key={item.sceneId}><span>{item.date ? new Date(item.date).toLocaleDateString("en-IN") : "—"}</span><b title={item.sceneId}>{item.sceneId}</b><small>{item.cloudCover != null ? item.cloudCover.toFixed(0)+"% CLOUD" : "CLOUD N/A"}</small></div>)}</div> : null}
      <div className="observation-method-note"><strong>INTERPRETATION & LIMITATIONS</strong><p>{satellite?.message || (hasIndices ? "Indices are calculated from available satellite pixels within the selected user-drawn area. Cloud and invalid pixels may affect coverage." : "Satellite statistics have not been returned for this selection. Values are intentionally left blank rather than estimated.")}</p><p>NDVI and NDWI are environmental indicators only. They do not establish crop ownership, land title, legal boundaries, irrigation rights or land value.</p></div>
      <div className="dossier-footer"><span>EARTH OBSERVATION ONLY · NOT A REVENUE OR OWNERSHIP RECORD</span><b>02 / 03</b></div>
    </article>;
  }
  return <article className="dossier-sheet"><div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div><div className="dossier-kicker">LAND VERIFICATION DOSSIER / PAGE 02</div><h3>Official records<br /><em>& document checklist.</em></h3><div className="dossier-alert">NO LIVE 1-B / ADANGAL CONNECTION IS CONFIGURED</div><div className="verification-table"><div className="table-head"><span>RECORD / FIELD</span><span>STATUS</span><span>SOURCE</span></div>{[["1-B / Record of Rights","Not verified","MeeBhoomi"],["Adangal / crop record","Not verified","MeeBhoomi"],["Pattadar details","Not verified","MeeBhoomi"],["Land extent","Not available","Official extract"],["Mutation / changes","Not verified","Revenue source"],["Encumbrance / mortgage","Not checked","Registration source"]].map((row) => <div className="table-row" key={row[0]}><strong>{row[0]}</strong><span className="status-unchecked">{row[1]}</span><small>{row[2]}</small></div>)}</div><div className="satellite-index-panel"><h4>Satellite catalogue indicators · selected parcel area</h4><div className="satellite-index-grid"><div><small>NDVI · VEGETATION INDEX</small><strong>{satellite?.ndviMean != null ? satellite.ndviMean.toFixed(3) : satellite?.status === "partial" ? "Pending" : "Unavailable"}</strong></div><div><small>NDWI · WATER INDEX</small><strong>{satellite?.ndwiMean != null ? satellite.ndwiMean.toFixed(3) : satellite?.status === "partial" ? "Pending" : "Unavailable"}</strong></div></div><p>{satellite?.ndviMean != null && satellite?.ndwiMean != null ? "Calculated from Sentinel-2 L2A pixels inside your selected parcel only. Cloud, cloud-shadow, cirrus and snow pixels are excluded." : satellite?.message || "Waiting for Copernicus raster statistics."}</p><small>Selected area: {satellite?.areaSqKm != null ? satellite.areaSqKm.toFixed(2)+" km²" : "Not available"} · Index period: {satellite?.indexPeriod ? new Date(satellite.indexPeriod.from).toLocaleDateString("en-IN")+" – "+new Date(satellite.indexPeriod.to).toLocaleDateString("en-IN") : "Not calculated"} · Valid pixels: {satellite?.validPixelCount ?? "—"} · Resolution: {satellite?.statisticsResolutionM ? satellite.statisticsResolutionM+" m" : "—"} · Latest scene: {satellite?.observationDate || "Not available"} · Cloud cover: {satellite?.cloudCover != null ? `${satellite.cloudCover.toFixed(1)}%` : "Not available"}</small>{satellite?.observations?.length ? <div className="satellite-history"><strong>RECENT OBSERVATIONS · DATE-WISE</strong><div className="satellite-history-head"><span>DATE</span><span>SCENE ID</span><span>CLOUD</span><span>INDEX DATA</span></div>{satellite.observations.map((item) => <div className="satellite-history-row" key={item.sceneId}><span>{item.date ? new Date(item.date).toLocaleDateString("en-IN") : "—"}</span><b title={item.sceneId}>{item.sceneId.slice(0, 18)}</b><span>{item.cloudCover != null ? `${item.cloudCover.toFixed(0)}%` : "—"}</span><span>Scene metadata</span></div>)}</div> : null}</div><div className="dossier-section"><span>03</span><div><h4>What is required to verify</h4><p>Open the official state portal, select the matching revenue jurisdiction, retrieve the current extract and compare the survey subdivision, pattadar and extent. Record the document date and source URL.</p></div></div><div className="dossier-source-links"><a href="https://meebhoomi.ap.gov.in/" target="_blank" rel="noreferrer">OPEN MEEBHOOMI ↗</a><a href="https://dilrmp.gov.in/dilrmpold/State-RoR-Web" target="_blank" rel="noreferrer">STATE RoR LINKS ↗</a></div><div className="dossier-footer"><span>NO OWNERSHIP OR LIABILITY CONCLUSION HAS BEEN DRAWN</span><b>02 / 03</b></div></article>;
  }
  return <article className="dossier-sheet"><div className="dossier-brand">FARMLAND TECHNOLOGIES <span>LAND INTELLIGENCE</span></div><div className="dossier-kicker">LAND VERIFICATION DOSSIER / PAGE 03</div><h3>Parcel map<br /><em>& spatial evidence.</em></h3><div className="satellite-image-frame">{reportGeometry ? <><ParcelMap selectedGeometry={reportGeometry} onSelect={() => undefined} initialCenter={mapCenter} initialZoom={14} initialBase="satellite" showControls={false} /><div className="radius-map-legend">SELECTED PARCEL · SATELLITE BASEMAP · {satellite?.areaSqKm != null ? satellite.areaSqKm.toFixed(2)+" KM²" : "AREA"}</div></> : <div className="map-placeholder"><div className="map-grid-lines" /><div className="map-placeholder-center"><Icon name="map" /><strong>PARCEL NOT SELECTED</strong><small>Select and finish a parcel boundary on the land-search map, then prepare the dossier.</small></div><span className="map-placeholder-tag">SELECTED MAP AREA · NOT A CADASTRAL BOUNDARY</span></div>}</div><div className="dossier-section"><span>04</span><div><h4>Satellite observation & map evidence</h4><p>Area centre: {form.latitude}, {form.longitude}. Selected geometry: {reportGeometry ? "included and outlined on the map" : "not available"}. Scene: {satellite?.sceneId || "Not available"}. Acquisition: {satellite?.observationDate || "Not available"}. The basemap is for spatial reference; it is not a Copernicus scene preview. The selected shape is user-drawn and is not an official cadastral boundary or land-record extract.</p></div></div><div className="dossier-source-links"><a href="https://bhunaksha.ap.gov.in/bhunakshalpm" target="_blank" rel="noreferrer">OPEN BHUNAKSHA AP ↗</a><a href="https://apsac.ap.gov.in/?page_id=6966" target="_blank" rel="noreferrer">APSSAC MAP SERVICES ↗</a></div><div className="dossier-disclaimer"><strong>IMPORTANT LIMITATION</strong><p>This report is a workflow draft only. It is not a title certificate, encumbrance certificate, survey sketch, legal opinion, valuation or credit recommendation. A bank must independently verify current official records and obtain required customer authorisation before any lending decision.</p></div><div className="dossier-footer"><span>END OF DOSSIER · SOURCE VERIFICATION REQUIRED</span><b>03 / 03</b></div></article>;
}
