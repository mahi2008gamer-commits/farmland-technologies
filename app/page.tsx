"use client";

import { useEffect, useMemo, useRef, useState } from "react";

declare global {
  interface Window {
    L?: any;
    jspdf?: any;
    html2canvas?: any;
  }
}

type Point = { lat: number; lng: number };
type LocationData = {
  districts: string[];
  mandals: Record<string, string[]>;
  villages: Record<string, string[]>;
};

const locations: LocationData = {
  districts: ["West Godavari", "Eluru", "Guntur", "East Godavari", "Konaseema"],
  mandals: {
    "West Godavari": ["Kalla"],
    Guntur: ["Pedakakani"],
    Eluru: [],
    "East Godavari": [],
    Konaseema: []
  },
  villages: {
    Kalla: ["Kalavapudi"],
    Pedakakani: ["Pedakakani"]
  }
};

const scriptPromises = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  const cached = scriptPromises.get(src);
  if (cached) return cached;
  const pending = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-farmland="' + src + '"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      if ((existing as any).dataset.loaded === "true") resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.farmland = src;
    script.onload = () => { script.dataset.loaded = "true"; resolve(); };
    script.onerror = () => reject(new Error("Unable to load mapping or PDF library."));
    document.head.appendChild(script);
  });
  scriptPromises.set(src, pending);
  return pending;
}

function polygonArea(points: Point[]) {
  if (points.length < 3) return 0;
  const radius = 6378137;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += (b.lng - a.lng) * Math.PI / 180 *
      (2 + Math.sin(a.lat * Math.PI / 180) + Math.sin(b.lat * Math.PI / 180));
  }
  return Math.abs(sum * radius * radius / 2);
}

export default function Home() {
  const mapNode = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<any>(null);
  const polygonLayer = useRef<any>(null);
  const markerLayer = useRef<any>(null);
  const pointsRef = useRef<Point[]>([]);
  const [country, setCountry] = useState("India");
  const [district, setDistrict] = useState("");
  const [mandal, setMandal] = useState("");
  const [village, setVillage] = useState("");
  const [surveyNumber, setSurveyNumber] = useState("");
  const [mapSnapshot, setMapSnapshot] = useState("");
  const [points, setPoints] = useState<Point[]>([]);
  const [mapStatus, setMapStatus] = useState("Map loading");
  const [mapError, setMapError] = useState("");
  const [geocodeStatus, setGeocodeStatus] = useState("");
  const [dossierReady, setDossierReady] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const areaSqm = useMemo(() => polygonArea(points), [points]);
  const acres = areaSqm / 4046.8564224;
  const hectares = areaSqm / 10000;

  useEffect(() => {
    let alive = true;
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(css);
    loadScript("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js")
      .then(() => {
        if (!alive || !mapNode.current || !window.L || mapInstance.current) return;
        const L = window.L;
        const map = L.map(mapNode.current, { zoomControl: true, scrollWheelZoom: true }).setView([16.45, 80.45], 8);
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
          attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
          maxZoom: 19
        }).addTo(map);
        L.control.scale({ imperial: false }).addTo(map);
        polygonLayer.current = L.layerGroup().addTo(map);
        markerLayer.current = L.layerGroup().addTo(map);
        map.on("click", (event: any) => {
          const current = pointsRef.current;
          if (current.length >= 5) {
            setMapError("Five points are already set. Reset the boundary to start again.");
            return;
          }
          const next = [...current, { lat: event.latlng.lat, lng: event.latlng.lng }];
          pointsRef.current = next;
          setPoints(next);
          setMapError("");
          drawBoundary(next);
        });
        mapInstance.current = map;
        setMapStatus("Esri World Imagery connected");
        setTimeout(() => map.invalidateSize(), 150);
      })
      .catch(() => {
        if (alive) {
          setMapStatus("Map unavailable");
          setMapError("The map library could not be loaded. Check your connection and reload.");
        }
      });
    return () => {
      alive = false;
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  function drawBoundary(next: Point[]) {
    const L = window.L;
    if (!L || !mapInstance.current) return;
    polygonLayer.current.clearLayers();
    markerLayer.current.clearLayers();
    next.forEach((point, index) => {
      L.circleMarker([point.lat, point.lng], {
        radius: 6, color: "#ffffff", weight: 2, fillColor: "#059669", fillOpacity: 1
      }).bindTooltip("Point " + (index + 1)).addTo(markerLayer.current);
    });
    if (next.length >= 2) {
      const coords = next.map((point) => [point.lat, point.lng]);
      if (next.length >= 3) {
        L.polygon(coords, { color: "#34d399", weight: 2, fillColor: "#10b981", fillOpacity: 0.22 }).addTo(polygonLayer.current);
      } else {
        L.polyline(coords, { color: "#34d399", weight: 2, dashArray: "6 5" }).addTo(polygonLayer.current);
      }
    }
  }

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? window.scrollY / max : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const canvas = document.getElementById("orbit-canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let raf = 0;
    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.53;
      const cy = height * 0.54;
      const radius = Math.min(width, height) * 0.31;
      const gradient = ctx.createRadialGradient(cx - radius * .35, cy - radius * .35, 5, cx, cy, radius * 1.3);
      gradient.addColorStop(0, "#1e6a55");
      gradient.addColorStop(.65, "#12473f");
      gradient.addColorStop(1, "#071b2b");
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = "rgba(110,231,183,.24)";
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, radius * Math.sqrt(Math.max(.05, 1 - i * i * .035)), radius * .25, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * .43, radius, -.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, radius * .72, radius, -.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      const angle = frame * .012;
      const sx = cx + Math.cos(angle) * radius * 1.42;
      const sy = cy + Math.sin(angle) * radius * .63;
      const ex = cx + Math.cos(angle + 1.05) * radius * .88;
      const ey = cy + Math.sin(angle + 1.05) * radius * .8;
      const beam = ctx.createLinearGradient(sx, sy, ex, ey);
      beam.addColorStop(0, "rgba(52,211,153,0)");
      beam.addColorStop(.5, "rgba(52,211,153,.12)");
      beam.addColorStop(1, "rgba(110,231,183,.85)");
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = beam;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle + .4);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-5, -3, 10, 6);
      ctx.fillStyle = "#34d399";
      ctx.fillRect(-23, -6, 13, 12);
      ctx.fillRect(10, -6, 13, 12);
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 1;
      ctx.strokeRect(-23, -6, 13, 12);
      ctx.strokeRect(10, -6, 13, 12);
      ctx.restore();
      ctx.fillStyle = "rgba(148,163,184,.65)";
      ctx.font = "10px monospace";
      ctx.fillText("SENTINEL-2 / EO ORBIT", 20, height - 22);
      ctx.fillText("AP COASTAL SECTOR", 20, 22);
      frame++;
      raf = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(raf);
  }, []);

  async function flyToVillage(nextVillage: string, nextMandal: string, nextDistrict: string) {
    if (!nextVillage) return;
    setGeocodeStatus("Resolving village location…");
    try {
      const query = encodeURIComponent([nextVillage, nextMandal, nextDistrict, "Andhra Pradesh", "India"].filter(Boolean).join(", "));
      const response = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + query);
      const results = await response.json();
      if (results[0] && mapInstance.current) {
        const lat = Number(results[0].lat);
        const lon = Number(results[0].lon);
        mapInstance.current.flyTo([lat, lon], 16, { duration: 2.2 });
        setGeocodeStatus("Map centered on geocoded place name. Confirm the parcel location before drawing.");
      } else {
        setGeocodeStatus("No geocoding match returned. Search the map manually; no coordinates have been assumed.");
      }
    } catch {
      setGeocodeStatus("Village lookup unavailable. Use the map controls to locate the parcel manually.");
    }
  }

  function chooseDistrict(value: string) {
    setDistrict(value); setMandal(""); setVillage(""); setGeocodeStatus("");
  }
  function chooseMandal(value: string) {
    setMandal(value); setVillage(""); setGeocodeStatus("");
  }
  function chooseVillage(value: string) {
    setVillage(value); flyToVillage(value, mandal, district);
  }
  function resetPolygon() {
    pointsRef.current = [];
    setPoints([]);
    setMapError("");
    if (polygonLayer.current) polygonLayer.current.clearLayers();
    if (markerLayer.current) markerLayer.current.clearLayers();
  }

  async function prepareDossier() {
    if (mapNode.current && points.length >= 3) {
      try {
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
        const snapshot = await window.html2canvas(mapNode.current, { scale: 1.3, backgroundColor: "#ffffff", useCORS: true, logging: false });
        setMapSnapshot(snapshot.toDataURL("image/jpeg", .9));
      } catch {
        setMapSnapshot("");
      }
    }
    setDossierReady(true);
    setTimeout(() => document.getElementById("dossier-preview")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  async function downloadDossier() {
    setPdfBusy(true);
    try {
      await Promise.all([
        loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"),
        loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js")
      ]);
      const JsPDF = window.jspdf?.jsPDF;
      if (!JsPDF) throw new Error("PDF library is unavailable.");
      const pdf = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pages = Array.from(document.querySelectorAll(".dossier-page")) as HTMLElement[];
      for (let i = 0; i < pages.length; i++) {
        if (i > 0) pdf.addPage();
        const canvas = await window.html2canvas(pages[i], { scale: 1.5, backgroundColor: "#ffffff", useCORS: true, logging: false });
        pdf.addImage(canvas.toDataURL("image/jpeg", .92), "JPEG", 0, 0, 210, 297, undefined, "FAST");
      }
      pdf.save("farmland-institutional-audit-dossier.pdf");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to generate the PDF. Please retry.");
    } finally {
      setPdfBusy(false);
    }
  }

  const formattedCoords = points.map((point) => point.lat.toFixed(6) + ", " + point.lng.toFixed(6));

  return (
    <main className="site-shell" id="home">
      <header className="site-nav">
        <a className="brand-lockup" href="#home" aria-label="Farmland Technologies home">
          <span className="brand-mark">F</span>
          <span><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span>
        </a>
        <nav>
          <a href="#platform">Platform</a>
          <a href="#workflow">Workflow</a>
          <a href="#new-assessment">Assessment workspace</a>
          <a href="#institutional">Institutional pilots</a>
        </nav>
        <a className="nav-action" href="#new-assessment">Open workspace <span>↗</span></a>
      </header>

      <section className="hero-section">
        <div className="hero-grid"></div>
        <div className="hero-copy">
          <div className="eyebrow light"><span className="eyebrow-dot"></span> AGRICULTURAL CREDIT UNDERWRITING / ANDHRA PRADESH</div>
          <h1>Pre-disbursement agricultural land verification for rural lenders.</h1>
          <p>Cross-check revenue-record references, delineate a user-selected parcel on satellite basemaps, and compile a traceable review dossier for branch-level credit assessment.</p>
          <div className="hero-actions">
            <a className="button-primary" href="#new-assessment">Start parcel assessment <span>→</span></a>
            <a className="button-quiet" href="#platform">Review platform capabilities</a>
          </div>
          <div className="metric-strip">
            <div><strong>360 hrs <span>→</span> &lt; 1 hr</strong><small>Target preliminary verification turnaround*</small></div>
            <div><strong>96% cost reduction*</strong><small>₹40 digital workflow vs ₹1,000 field-visit assumption</small></div>
            <div><strong>10m multispectral</strong><small>Sentinel-2 resolution · nominal 5-day revisit at the equator</small></div>
          </div>
          <p className="hero-footnote">*Planning assumptions, not measured pilot outcomes. Actual turnaround and cost depend on data availability and institutional process.</p>
        </div>
        <div className="orbit-visual">
          <canvas id="orbit-canvas" aria-label="Animated Earth observation satellite orbit visualization"></canvas>
          <div className="orbit-caption"><span>EO TELEMETRY</span><strong>INDIAN EAST COAST</strong><small>Concept visualization · not a live spacecraft feed</small></div>
          <div className="orbit-readout"><span>MISSION</span><b>SENTINEL-2</b><span>SECTOR</span><b>AP / BAY OF BENGAL</b><span>PAYLOAD</span><b>MULTISPECTRAL IMAGER</b></div>
        </div>
        <div className="hero-bottomline"><span>LAND RECORDS</span><i></i><span>PARCEL GEOMETRY</span><i></i><span>EARTH OBSERVATION</span><i></i><span>CREDIT REVIEW</span></div>
      </section>

      <section className="trust-band">
        <div><span className="trust-icon">01</span><p><strong>Source attribution</strong><small>Every data field carries a source and verification state.</small></p></div>
        <div><span className="trust-icon">02</span><p><strong>Geospatial evidence</strong><small>Map-selected geometry with WGS84 coordinates.</small></p></div>
        <div><span className="trust-icon">03</span><p><strong>Audit documentation</strong><small>Reviewer notes, limitations and sign-off fields.</small></p></div>
      </section>

      <section className="section light-section" id="platform">
        <div className="section-kicker">CORE CAPABILITIES</div>
        <div className="section-intro">
          <h2>Evidence assembly for agricultural credit operations.</h2>
          <p>A structured workspace for preliminary land checks. It supports officer review; it does not replace official title verification, cadastral survey or the lender’s credit policy.</p>
        </div>
        <div className="capability-grid">
          <article className="capability-card"><span className="card-index">REVENUE RECORDS</span><h3>Revenue-record cross-check</h3><p>Capture 1-B, Adangal, pattadar and survey references with source URL, retrieval date and field-level verification status.</p><div className="card-meta">SOURCE / RECORD STATUS / EXCEPTIONS</div></article>
          <article className="capability-card"><span className="card-index">GEOSPATIAL REVIEW</span><h3>Parcel boundary delineation</h3><p>Draw a review polygon over Esri World Imagery, calculate its mapped area and retain WGS84 vertex coordinates for reconciliation.</p><div className="card-meta">POLYGON / AREA / COORDINATES</div></article>
          <article className="capability-card"><span className="card-index">EARTH OBSERVATION</span><h3>Crop and moisture indicators</h3><p>Prepare the parcel geometry for Sentinel-2 analysis. NDVI and NDWI remain unavailable until a dated raster-processing pipeline is connected.</p><div className="card-meta">SCENE DATE / CLOUD COVER / INDEX STATUS</div></article>
          <article className="capability-card"><span className="card-index">CREDIT OPERATIONS</span><h3>Branch-level review dossier</h3><p>Compile parcel details, evidence references, data gaps and authorized reviewer sign-off fields into a printable three-page record.</p><div className="card-meta">REVIEW QUEUE / AUDIT TRAIL / SIGN-OFF</div></article>
        </div>
      </section>

      <section className="workflow-section" id="workflow">
        <div className="section-kicker">STANDARD OPERATING WORKFLOW</div>
        <div className="workflow-layout">
          <div><h2>From parcel identification to documented review.</h2><p>Each stage records what was checked, which source was used and what remains unresolved.</p></div>
          <ol className="workflow-list">
            <li><span>01</span><div><strong>Identify the revenue parcel</strong><p>Enter district, mandal, village and survey reference. Confirm the administrative hierarchy against the current LGD and state revenue portals.</p></div></li>
            <li><span>02</span><div><strong>Delimit the map geometry</strong><p>Place three to five vertices on the satellite basemap. Record mapped area and WGS84 coordinates for comparison with cadastral evidence.</p></div></li>
            <li><span>03</span><div><strong>Review source evidence</strong><p>Check 1-B and Adangal records independently. Record consent, source timestamp, unavailable fields and boundary discrepancies.</p></div></li>
            <li><span>04</span><div><strong>Compile and sign the dossier</strong><p>Generate the review copy and route it to the authorized Branch Manager or PACS Officer for verification and sign-off.</p></div></li>
          </ol>
        </div>
      </section>

      <section className="workspace-section" id="new-assessment">
        <div className="workspace-top">
          <div>
            <div className="section-kicker">CREDIT UNDERWRITING WORKSPACE</div>
            <h2>New parcel assessment</h2>
            <p>Define the administrative location, draw the parcel and prepare a review dossier.</p>
          </div>
          <div className="telemetry-badge" style={{ transform: "rotate(" + (scrollProgress * 360).toFixed(1) + "deg)" }} aria-label="Scroll-linked telemetry indicator"><span>EO</span></div>
        </div>
        <div className="workspace-grid">
          <div className="workspace-panel location-panel">
            <div className="panel-title"><span>LOCATION HIERARCHY</span><b>LOCAL SEED DATA</b></div>
            <div className="select-grid">
              <label>Country<select value={country} onChange={(e) => setCountry(e.target.value)}><option>India</option></select></label>
              <label>State<select value="Andhra Pradesh" disabled><option>Andhra Pradesh</option></select></label>
              <label>District<select value={district} onChange={(e) => chooseDistrict(e.target.value)}><option value="">Select district</option>{locations.districts.map((name) => <option key={name}>{name}</option>)}</select></label>
              <label>Mandal<select value={mandal} onChange={(e) => chooseMandal(e.target.value)} disabled={!district}><option value="">Select mandal</option>{(locations.mandals[district] || []).map((name) => <option key={name}>{name}</option>)}</select></label>
              <label className="full-field">Village<select value={village} onChange={(e) => chooseVillage(e.target.value)} disabled={!mandal}><option value="">Select village</option>{(locations.villages[mandal] || []).map((name) => <option key={name}>{name}</option>)}</select></label>
              <label className="full-field">Survey number<input className="survey-input" value={surveyNumber} onChange={(e) => setSurveyNumber(e.target.value)} placeholder="Enter revenue survey number (e.g. 142/2A)" /></label>
            </div>
            <p className="field-note">Preloaded examples: Kalavapudi, Kalla Mandal (West Godavari); Pedakakani, Pedakakani Mandal (Guntur). This is a limited local seed list, not a live LGD directory. Other mandals and villages require an official directory sync.</p>
            {geocodeStatus && <div className="inline-status">{geocodeStatus}</div>}
            <div className="panel-divider"></div>
            <div className="panel-title"><span>PARCEL GEOMETRY</span><b>WGS84 · USER-DEFINED</b></div>
            <p className="map-instruction">Click three to five points on the satellite map to delineate the parcel boundary. The polygon is a review geometry and is not an official cadastral boundary.</p>
            <div className="map-status"><span className="status-dot"></span>{mapStatus}<span className="map-count">{points.length} / 5 VERTICES</span></div>
            <div className="map-frame"><div ref={mapNode} id="parcel-map" className="parcel-map"></div><div className="map-overlay-label">ESRI WORLD IMAGERY</div></div>
            {mapError && <div className="map-error">{mapError}</div>}
            <div className="map-controls"><button type="button" className="button-outline" onClick={resetPolygon}>Reset boundary</button><span>Minimum 3 points · Maximum 5 points</span></div>
            <div className="area-grid">
              <div><small>PARCEL AREA</small><strong>{points.length >= 3 ? acres.toFixed(3) : "—"} <em>acres</em></strong></div>
              <div><small>METRIC AREA</small><strong>{points.length >= 3 ? hectares.toFixed(3) : "—"} <em>hectares</em></strong></div>
            </div>
            <div className="spectral-grid">
              <div><small>NDVI · VEGETATION</small><strong>Not calculated</strong><span>Requires calibrated Sentinel-2 red / NIR bands.</span></div>
              <div><small>NDWI · MOISTURE</small><strong>Not calculated</strong><span>Requires calibrated green / NIR bands.</span></div>
              <div><small>UNDERWRITING SCORE</small><strong>Not issued</strong><span>No validated and governed scoring model is connected.</span></div>
            </div>
            <div className="data-integrity-note">The Esri basemap is visual context only. It does not provide multispectral reflectance, official survey boundaries, ownership records or a credit score. Do not use this prototype as a lending decision engine.</div>
            <div className="coordinate-box"><div className="panel-title"><span>BOUNDARY VERTICES</span><b>LATITUDE, LONGITUDE</b></div>{formattedCoords.length ? formattedCoords.map((coordinate, index) => <div key={coordinate}><span>V{index + 1}</span><code>{coordinate}</code></div>) : <p>No vertices selected.</p>}</div>
            <button className="button-primary dossier-cta" type="button" onClick={prepareDossier} disabled={points.length < 3}>Prepare verification dossier <span>→</span></button>
            <button className="button-text" type="button" onClick={prepareDossier}>Load sample preview</button>
            {points.length < 3 && <small className="validation-note">Select at least three map points to prepare a parcel-specific dossier. Sample preview can be loaded without a polygon.</small>}
          </div>

          <aside className="workspace-panel evidence-panel">
            <div className="panel-title"><span>EVIDENCE REGISTER</span><b>REVIEW STATUS</b></div>
            <div className="evidence-row"><span className="evidence-icon">01</span><div><strong>1-B / Adangal record</strong><small>Manual verification required</small></div><span className="state-pending">PENDING</span></div>
            <div className="evidence-row"><span className="evidence-icon">02</span><div><strong>Survey / cadastral map</strong><small>Boundary reconciliation required</small></div><span className="state-pending">PENDING</span></div>
            <div className="evidence-row"><span className="evidence-icon">03</span><div><strong>AgriStack consent</strong><small>No consent API connected</small></div><span className="state-neutral">NOT CAPTURED</span></div>
            <div className="evidence-row"><span className="evidence-icon">04</span><div><strong>Sentinel-2 observation</strong><small>Catalogue query available separately</small></div><span className="state-neutral">NOT QUERIED</span></div>
            <div className="panel-divider"></div>
            <div className="panel-title"><span>ASSESSMENT METADATA</span><b>USER INPUT</b></div>
            <div className="metadata-row"><span>Country / State</span><strong>India / Andhra Pradesh</strong></div>
            <div className="metadata-row"><span>District</span><strong>{district || "Not selected"}</strong></div>
            <div className="metadata-row"><span>Mandal</span><strong>{mandal || "Not selected"}</strong></div>
            <div className="metadata-row"><span>Village</span><strong>{village || "Not selected"}</strong></div>
            <div className="metadata-row"><span>Survey number</span><strong>{surveyNumber || "Not entered"}</strong></div>
            <div className="review-disclaimer"><strong>UNDERWRITING CONTROL</strong><p>All evidence must be reconciled against current official sources by an authorized reviewer. No ownership, consent, crop condition or creditworthiness conclusion is generated by this interface.</p></div>
          </aside>
        </div>
      </section>

      {dossierReady && <section className="dossier-section" id="dossier-preview">
        <div className="dossier-heading"><div><div className="section-kicker">INSTITUTIONAL REVIEW DOCUMENT</div><h2>Three-page audit dossier preview</h2><p>Preview contains user-selected geometry and explicitly marked unavailable evidence.</p></div><button className="button-primary" onClick={downloadDossier} disabled={pdfBusy}>{pdfBusy ? "Preparing PDF…" : "Download 3-page audit dossier (PDF)"}</button></div>
        <div className="dossier-pages">
          <article className="dossier-page">
            <div className="dossier-brand"><span className="brand-mark">F</span><div><strong>FARMLAND TECHNOLOGIES</strong><small>AGRICULTURAL CREDIT UNDERWRITING</small></div></div>
            <div className="dossier-topline">INSTITUTIONAL REVIEW COPY <span>PAGE 01 / 03</span></div>
            <h3>Parcel summary and verification status</h3>
            <p className="dossier-lead">Pre-disbursement land evidence register for branch-level review.</p>
            <div className="dossier-alert">PRELIMINARY REVIEW DOCUMENT — NOT A TITLE CERTIFICATE, GOVERNMENT RECORD OR CREDIT SANCTION.</div>
            <div className="dossier-data-grid">
              <div><small>COUNTRY / STATE</small><strong>India / Andhra Pradesh</strong></div>
              <div><small>DISTRICT</small><strong>{district || "Not selected"}</strong></div>
              <div><small>MANDAL</small><strong>{mandal || "Not selected"}</strong></div>
              <div><small>VILLAGE</small><strong>{village || "Not selected"}</strong></div>
              <div><small>SURVEY NUMBER</small><strong>{surveyNumber || "Not entered"}</strong></div>
              <div><small>MAPPED EXTENT</small><strong>{points.length >= 3 ? acres.toFixed(3) + " acres" : "Not available"}</strong></div>
              <div><small>AGRIStack CONSENT</small><strong>Not captured / API not connected</strong></div>
              <div><small>FARMLAND SCORE</small><strong>Not issued / model not validated</strong></div>
            </div>
            <h4>Verification register</h4>
            <table><tbody><tr><th>Evidence item</th><th>Current status</th></tr><tr><td>1-B / Adangal</td><td>Manual verification required</td></tr><tr><td>Survey boundary</td><td>Reconciliation required</td></tr><tr><td>AgriStack consent</td><td>Not captured</td></tr><tr><td>Credit / encumbrance data</td><td>No institutional connection</td></tr></tbody></table>
            <div className="dossier-footer"><span>Farmland Technologies · Prototype review record</span><span>WGS84 · Generated in browser</span></div>
          </article>
          <article className="dossier-page">
            <div className="dossier-brand"><span className="brand-mark">F</span><div><strong>FARMLAND TECHNOLOGIES</strong><small>GEOSPATIAL EVIDENCE SHEET</small></div></div>
            <div className="dossier-topline">PARCEL GEOMETRY <span>PAGE 02 / 03</span></div>
            <h3>Satellite basemap and boundary coordinates</h3>
            <p className="dossier-lead">User-defined polygon over Esri World Imagery. This is not a cadastral demarcation.</p>
            <div className="dossier-map-box">{mapSnapshot ? <img src={mapSnapshot} alt="Captured Esri World Imagery map with the user-selected parcel boundary" /> : points.length >= 3 ? <svg viewBox="0 0 560 250" role="img" aria-label="Schematic of selected parcel vertices"><rect width="560" height="250" fill="#e8efe9"/><path d="M0 80 L560 22 M0 210 L560 190 M150 0 L185 250 M410 0 L390 250" stroke="#c4d4c9" strokeWidth="12" fill="none"/><polygon points={points.map((point) => {
              const xs = points.map((p) => p.lng), ys = points.map((p) => p.lat);
              const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
              const x = 90 + ((point.lng - minX) / (maxX - minX || 1)) * 380;
              const y = 35 + ((maxY - point.lat) / (maxY - minY || 1)) * 180;
              return x + "," + y;
            }).join(" ")} fill="#059669" fillOpacity=".22" stroke="#047857" strokeWidth="3"/>{points.map((point, index) => <circle key={index} cx={90 + ((point.lng - Math.min(...points.map((p) => p.lng))) / (Math.max(...points.map((p) => p.lng)) - Math.min(...points.map((p) => p.lng)) || 1)) * 380} cy={35 + ((Math.max(...points.map((p) => p.lat)) - point.lat) / (Math.max(...points.map((p) => p.lat)) - Math.min(...points.map((p) => p.lat)) || 1)) * 180} r="5" fill="#047857"/>)}</svg> : <div className="no-geometry">No parcel polygon supplied. Use the sample preview only as a document-layout example.</div>}</div>
            <div className="dossier-index-grid"><div><small>NDVI · VEGETATION</small><strong>Not calculated</strong><span>Calibrated Sentinel-2 raster required</span></div><div><small>NDWI · SURFACE MOISTURE</small><strong>Not calculated</strong><span>Calibrated Sentinel-2 raster required</span></div><div><small>PARCEL AREA</small><strong>{points.length >= 3 ? acres.toFixed(3) + " acres" : "Not available"}</strong><span>{points.length >= 3 ? hectares.toFixed(3) + " hectares" : "Awaiting polygon"}</span></div></div>
            <h4>WGS84 vertex register</h4>
            <div className="dossier-coordinates">{formattedCoords.length ? formattedCoords.map((coord, index) => <p key={coord}><b>V{index + 1}</b><code>{coord}</code></p>) : <p>No coordinates supplied.</p>}</div>
            <div className="dossier-footer"><span>Imagery attribution: Esri, Maxar, Earthstar Geographics</span><span>Page 02 / 03</span></div>
          </article>
          <article className="dossier-page">
            <div className="dossier-brand"><span className="brand-mark">F</span><div><strong>FARMLAND TECHNOLOGIES</strong><small>REVIEW AND SIGN-OFF</small></div></div>
            <div className="dossier-topline">CROP CONTEXT AND REVIEW <span>PAGE 03 / 03</span></div>
            <h3>Seasonal review and officer sign-off</h3>
            <p className="dossier-lead">Record crop-season evidence only after dated observations and official documents are available.</p>
            <h4>Multi-season cropping history</h4>
            <table><tbody><tr><th>Season</th><th>Observation window</th><th>Current evidence status</th></tr><tr><td>Kharif</td><td>June – October</td><td>No historical raster series connected</td></tr><tr><td>Rabi</td><td>November – March</td><td>No historical raster series connected</td></tr></tbody></table>
            <div className="dossier-alert neutral">Crop rotation, paddy consistency and irrigation status have not been inferred. A multi-year, cloud-screened Sentinel-2 time series is required.</div>
            <h4>Review observations and exceptions</h4>
            <div className="review-lines"><span></span><span></span><span></span><span></span></div>
            <h4>Authorized review and sign-off</h4>
            <div className="signature-grid"><div><strong>Branch Manager</strong><span>Name / signature / date</span><i>Official seal, if applicable</i></div><div><strong>PACS Officer</strong><span>Name / signature / date</span><i>Official seal, if applicable</i></div></div>
            <div className="dossier-disclaimer">This dossier is a preliminary evidence-assembly aid. It does not certify title, possession, land classification, survey limits, crop status, AgriStack consent, liabilities or borrower creditworthiness. All fields require independent verification.</div>
            <div className="dossier-footer"><span>Farmland Technologies · Institutional pilot concept</span><span>Page 03 / 03</span></div>
          </article>
        </div>
      </section>}

      <section className="institutional-section" id="institutional">
        <div className="section-kicker">INSTITUTIONAL PILOTS</div>
        <div className="institutional-grid">
          <div><h2>Designed for cooperative and rural credit workflows.</h2><p>Potential pilot users include PACS, DCCBs, regional rural banks and agricultural finance teams. Any deployment requires formal institutional approval, data-sharing agreements, security review and operational validation.</p><div className="pilot-note">Pilot positioning: exploring interoperability with RBI Innovation Hub ULI and AgriStack UFSI. No formal partnership, endorsement or production integration is represented here.</div></div>
          <div className="institutional-facts"><div><small>PRIMARY WORKFLOW</small><strong>Pre-disbursement land evidence review</strong></div><div><small>INTENDED USERS</small><strong>PACS / DCCB / RRB credit officers</strong></div><div><small>DATA GOVERNANCE</small><strong>Consent, provenance and reviewer audit trail</strong></div></div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-main">
          <div><a className="brand-lockup footer-brand" href="#home"><span className="brand-mark">F</span><span><strong>FARMLAND</strong><small>TECHNOLOGIES</small></span></a><p>Geospatial evidence assembly for agricultural finance.</p><small className="footer-location">Bhimavaram, Andhra Pradesh · Reg ID: HSC|AP|00101</small></div>
          <div className="footer-contact"><small>FOUNDING TEAM</small><strong>CH. Shanmukha Sai Teja</strong><strong>P. Mahesh</strong><small>INSTITUTIONAL ENQUIRIES</small><a href="mailto:chellaboinasaiteja7@gmail.com">chellaboinasaiteja7@gmail.com</a><a href="mailto:mahi2008gamer@gmail.com">mahi2008gamer@gmail.com</a><a href="tel:+919030537477">+91 90305 37477</a></div>
          <div className="footer-sources"><small>DATA ATTRIBUTION</small><p>ESA Copernicus Sentinel-2 · Esri World Imagery · ISRO Bhuvan · Government of India Local Government Directory (LGD).</p><small>DATA STATUS</small><p>Sources are attributed for reference. No official records, AgriStack consent service, Bhuvan service or bank system is represented as connected unless explicitly shown as such in the application.</p></div>
        </div>
        <div className="footer-bottom"><span>© 2026 Farmland Technologies. Prototype and institutional pilot concept.</span><span>Privacy-first data handling · Independent verification required</span></div>
      </footer>
    </main>
  );
}
