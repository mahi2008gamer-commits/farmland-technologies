
"use client";

import { useMemo, useState } from "react";
import SatelliteAnalysis from "./components/SatelliteAnalysis";
import { getLandProvider } from "./lib/land-providers";
type Assessment = {
  id: number;
  survey: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  owner: string;
  extent: string;
  score: number;
  status: string;
};

const initialAssessments: Assessment[] = [
  {
    id: 1,
    survey: "142/2A",
    village: "Demo Village",
    mandal: "Demo Mandal",
    district: "Guntur",
    state: "Andhra Pradesh",
    owner: "Ravi Kumar",
    extent: "2.50 acres",
    score: 782,
    status: "Demo data"
  },
  {
    id: 2,
    survey: "88/1B",
    village: "Demo Village",
    mandal: "Demo Mandal",
    district: "Guntur",
    state: "Andhra Pradesh",
    owner: "Lakshmi Devi",
    extent: "1.75 acres",
    score: 694,
    status: "Demo data"
  },
  {
    id: 3,
    survey: "210/3",
    village: "Demo Village",
    mandal: "Demo Mandal",
    district: "Guntur",
    state: "Andhra Pradesh",
    owner: "Suresh Reddy",
    extent: "3.20 acres",
    score: 825,
    status: "Demo data"
  }
];

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);

export default function Home() {
  const [assessments, setAssessments] =
    useState<Assessment[]>(initialAssessments);
  const [active, setActive] = useState<Assessment>(initialAssessments[0]);
  const [search, setSearch] = useState("");
  const [survey, setSurvey] = useState("");
  const [village, setVillage] = useState("");
  const [mandal, setMandal] = useState("");
  const [district, setDistrict] = useState("Guntur");
  const [stateName, setStateName] = useState("Andhra Pradesh");
  const [owner, setOwner] = useState("");
  const [extent, setExtent] = useState("");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(
    () =>
      assessments.filter((item) =>
        `${item.survey} ${item.owner} ${item.village}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [assessments, search]
  );

  const selectedProvider = getLandProvider(stateName);
  const identifierLabel = selectedProvider?.identifierLabel ?? "State-specific parcel ID (survey / khasra / khata / dag / ULPIN)";

  function createAssessment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!survey.trim() || !village.trim() || !mandal.trim() || !district.trim() || !stateName.trim()) {
      setNotice("Please enter the parcel identifier, village, sub-district and district.");
      return;
    }

    const next: Assessment = {
      id: Date.now(),
      survey: survey.trim(),
      village: village.trim(),
      mandal: mandal.trim(),
      district: district.trim(),
      state: stateName,
      owner: owner.trim() || "Not provided",
      extent: extent.trim() || "Not provided",
      score: 650 + Math.floor(Math.random() * 220),
      status: "Manual demo entry"
    };

    setAssessments((old) => [next, ...old]);
    setActive(next);
    setSurvey("");
    setOwner("");
    setExtent("");
    setVillage("");
    setMandal("");
    setNotice("Land details saved as a manual intake record. Government parcel lookup is not connected; use the map-coordinate picker below if you need satellite analysis.");
    document.getElementById("overview")?.scrollIntoView({
      behavior: "smooth"
    });
  }

  function downloadDossier() {
    window.print();
  }

  const scoreLabel =
    active.score >= 750
      ? "Higher demo score"
      : active.score >= 600
      ? "Moderate demo score"
      : "Lower demo score";

  return (
    <main>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">F</div>
          <div>
            <strong>FARMLAND</strong>
            <span>TECHNOLOGIES</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <a className="nav-item selected" href="#overview">▦ Dashboard</a>
        <a className="nav-item" href="#assessments">▤ Assessments</a>
        <a className="nav-item" href="#new-assessment">＋ New assessment</a>
        <a className="nav-item" href="#satellite-live">◎ Satellite insights</a>
        <a className="nav-item" href="#report">▧ Reports</a>

        <div className="sidebar-bottom">
          <div className="demo-tag">DEMO ENVIRONMENT</div>
          <p>Land intelligence for smarter agricultural finance.</p>
          <span>Version 1.0 · Prototype</span>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <div>
            <div className="eyebrow">FARMLAND INTELLIGENCE PLATFORM</div>
            <h1>Land Assessment Dashboard</h1>
          </div>
          <div className="top-right">
            <span className="live-dot"></span>
            Prototype mode
          </div>
        </header>

        <div className="content">
          <div className="notice">
            <strong>DEMO DATA:</strong> This prototype uses illustrative
            records. No government land records, bank databases or live
            satellite services are connected.
          </div>

          <section id="overview">
            <div className="section-heading">
              <div>
                <h2>Overview</h2>
                <p>Your agricultural land intelligence at a glance.</p>
              </div>
              <a className="primary-btn" href="#new-assessment">
                + New assessment
              </a>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span>Total assessments</span>
                <strong>{assessments.length}</strong>
                <small>Illustrative records</small>
              </div>
              <div className="stat-card">
                <span>Average farmland score</span>
                <strong>
                  {Math.round(
                    assessments.reduce((a, b) => a + b.score, 0) /
                      assessments.length
                  )}
                </strong>
                <small>Experimental score / 900</small>
              </div>
              <div className="stat-card">
                <span>Total land assessed</span>
                <strong>
                  {assessments
                    .reduce(
                      (sum, item) =>
                        sum + (parseFloat(item.extent) || 0),
                      0
                    )
                    .toFixed(2)}
                </strong>
                <small>Acres · based on demo entries</small>
              </div>
              <div className="stat-card">
                <span>Data connections</span>
                <strong>0</strong>
                <small>Live integrations pending</small>
              </div>
            </div>
          </section>

          <section className="two-column" id="assessments">
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Land assessments</h2>
                  <p>Search and select a sample land parcel.</p>
                </div>
              </div>
              <input
                className="search-input"
                placeholder="Search survey number or owner..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="assessment-list">
                {filtered.map((item) => (
                  <button
                    key={item.id}
                    className={`assessment-row ${
                      active.id === item.id ? "active-row" : ""
                    }`}
                    onClick={() => setActive(item)}
                  >
                    <div className="parcel-icon">⌂</div>
                    <div className="parcel-info">
                      <strong>Survey No. {item.survey}</strong>
                      <span>{item.owner} · {item.extent}</span>
                    </div>
                    <div className="row-score">{item.score}</div>
                  </button>
                ))}
                {filtered.length === 0 && (
                  <p className="empty">No matching assessments found.</p>
                )}
              </div>
            </div>

            <div className="panel selected-panel">
              <div className="panel-heading">
                <div>
                  <h2>Selected parcel</h2>
                  <p>Illustrative parcel information</p>
                </div>
                <span className="status-pill">DEMO</span>
              </div>

              <div className="parcel-title">
                <div>
                  <span className="muted">SURVEY NUMBER</span>
                  <h2>{active.survey}</h2>
                </div>
                <div className="score-circle">
                  <strong>{active.score}</strong>
                  <span>/ 900</span>
                </div>
              </div>

              <div className="details-grid">
                <div><span>Owner</span><strong>{active.owner}</strong></div>
                <div><span>Extent</span><strong>{active.extent}</strong></div>
                <div><span>Village</span><strong>{active.village}</strong></div>
                <div><span>Mandal</span><strong>{active.mandal}</strong></div>
                <div><span>District</span><strong>{active.district}</strong></div>
                <div><span>State</span><strong>{active.state}</strong></div>
              </div>

              <div className="score-description">
                <strong>{scoreLabel}</strong>
                <p>
                  Experimental prototype indicator only. Not a credit
                  rating, title certification or lending recommendation.
                </p>
              </div>

              <button className="primary-btn full-btn" onClick={downloadDossier}>
                ↓ Generate 3-page dossier (Print / PDF)
              </button>
            </div>
          </section>

          <section className="panel map-panel">
            <div className="panel-heading">
              <div>
                <h2>Parcel boundary preview</h2>
                <p>Illustrative boundary — not a cadastral survey map.</p>
              </div>
              <span className="status-pill">SAMPLE GEOMETRY</span>
            </div>

            <div className="map">
              <div className="map-label">DEMO LAND PARCEL</div>
              <svg viewBox="0 0 800 300" role="img" aria-label="Illustrative land parcel boundary">
                <path d="M0 80 L800 35 M0 220 L800 250 M130 0 L170 300 M600 0 L560 300" className="map-road"/>
                <path d="M230 75 L480 55 L560 190 L340 240 L205 170 Z" className="parcel-shape"/>
                <path d="M230 75 L480 55 L560 190 L340 240 L205 170 Z" className="parcel-outline"/>
                <text x="365" y="145" className="map-text">SURVEY {active.survey}</text>
                <text x="365" y="165" className="map-subtext">Illustrative boundary</text>
              </svg>
              <div className="map-legend"><span></span> Sample parcel boundary</div>
            </div>
          </section>

          <SatelliteAnalysis />

          <section className="panel" id="financial-exposure">
            <div className="panel-heading">
              <div>
                <h2>Financial exposure</h2>
                <p>Example loan and encumbrance entries.</p>
              </div>
              <span className="status-pill">DEMO</span>
            </div>
            <div className="loan-row">
              <div><strong>Sample crop loan</strong><span>Illustrative bank record</span></div>
              <strong>{money(85000)}</strong>
            </div>
            <div className="loan-row">
              <div><strong>Sample agricultural loan</strong><span>Illustrative bank record</span></div>
              <strong>{money(40000)}</strong>
            </div>
            <div className="loan-total">
              <span>Total sample exposure</span>
              <strong>{money(125000)}</strong>
            </div>
            <div className="data-note">
              No bank or cross-bank database is connected. These are not verified debts or liens.
            </div>
          </section>

          <section className="panel create-panel" id="new-assessment">
            <div className="panel-heading">
              <div>
                <h2>India-wide land details</h2>
                <p>Enter the state-specific parcel identifier and location. If an official parcel lookup is unavailable, draw the land outline on the satellite map below.</p>
              </div>
              <span className="status-pill">PAN-INDIA INTAKE</span>
            </div>


            <div className="ap-source-links">
              <strong>{selectedProvider ? `State integration documented: ${selectedProvider.code}` : "State land-record portal"}</strong>
              <p>{selectedProvider?.note ?? "A state-specific official land-record portal may be available. This app has not connected an automatic API for this state."}</p>
              <p>Provider documentation is not an active connection. No government record is fetched or verified by this form.</p>
              <div className="ap-source-actions">
                {stateName === "Andhra Pradesh" && <>
                  <a href="https://bhunaksha.ap.gov.in/bhunakshalpm/28/index.jsp" target="_blank" rel="noreferrer">AP Bhunaksha cadastral map ↗</a>
                  <a href="https://meebhoomi.ap.gov.in/" target="_blank" rel="noreferrer">AP MeeBhoomi records ↗</a>
                </>}
                <a href="https://www.dilrmp.gov.in/dilrmpold/State-RoR-Web" target="_blank" rel="noreferrer">Government state/UT land-record directory ↗</a>
                <a href="https://docs.rbihub.in/unified-lending-interface/next-gen/land-records" target="_blank" rel="noreferrer">RBIH Land Records Service documentation ↗</a>
              </div>
            </div>
            <form onSubmit={createAssessment}>
              <div className="form-grid">
                <label>
                  State / Union Territory *
                  <select value={stateName} onChange={(e) => setStateName(e.target.value)} required>
                    {["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"].map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
                <label>
                  {identifierLabel} *
                  <input value={survey} onChange={(e) => setSurvey(e.target.value)} placeholder={`Enter ${identifierLabel.toLowerCase()}`} required />
                </label>
                <label>
                  Owner name (optional)
                  <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Optional — avoid entering sensitive IDs" />
                </label>
                <label>
                  Land extent (optional)
                  <input value={extent} onChange={(e) => setExtent(e.target.value)} placeholder="e.g. 2.5 acres" />
                </label>
                <label>
                  Village *
                  <input value={village} onChange={(e) => setVillage(e.target.value)} placeholder="Enter revenue village" required />
                </label>
                <label>
                  Mandal *
                  <input value={mandal} onChange={(e) => setMandal(e.target.value)} placeholder="Enter mandal" required />
                </label>
                <label>
                  District *
                  <input value={district} onChange={(e) => setDistrict(e.target.value)} required />
                </label>
              </div>
              <button className="primary-btn" type="submit">Save land details</button>
              {notice && <p className="form-notice">{notice}</p>}
            </form>
          </section>

          <section className="report-print" id="report">
            <div className="report-page">
              <div className="report-brand">FARMLAND TECHNOLOGIES</div>
              <h1>AGRICULTURAL LAND UNDERWRITING DOSSIER</h1>
              <p className="report-subtitle">Page 1 of 3 · Digital land profile</p>
              <div className="report-warning">DEMO REPORT — NOT AN OFFICIAL LAND RECORD OR TITLE CERTIFICATE</div>
              <h2>1. Parcel identification</h2>
              <p><b>State:</b> {active.state}</p>
              <p><b>District / Mandal / Village:</b> {active.district} / {active.mandal} / {active.village}</p>
              <p><b>Survey number:</b> {active.survey}</p>
              <p><b>Owner entered:</b> {active.owner}</p>
              <p><b>Extent entered:</b> {active.extent}</p>
              <h2>2. Title and ownership verification</h2>
              <p>Verification status: <b>Not connected / Not verified</b></p>
              <p>Official land records have not been retrieved by this prototype. Verify the parcel through the relevant state/UT land-record portal before relying on it.</p>
              <h2>3. Parcel boundary</h2>
              <p>Boundary status: not yet linked to a verified cadastral polygon. Survey number and village details alone do not prove the parcel outline. Do not use this report for legal, lending or surveying decisions.</p>
              <div className="report-footer">Farmland Technologies · Prototype report · {new Date().toLocaleDateString("en-IN")}</div>
            </div>

            <div className="report-page">
              <div className="report-brand">FARMLAND TECHNOLOGIES</div>
              <h1>FINANCIAL EXPOSURE PROFILE</h1>
              <p className="report-subtitle">Page 2 of 3 · Illustrative financial entries</p>
              <div className="report-warning">DEMO REPORT — NO BANK DATA CONNECTION</div>
              <h2>4. Sample loan records</h2>
              <table>
                <tbody>
                  <tr><th>Record</th><th>Illustrative amount</th></tr>
                  <tr><td>Sample crop loan</td><td>{money(85000)}</td></tr>
                  <tr><td>Sample agricultural loan</td><td>{money(40000)}</td></tr>
                  <tr><th>Total sample exposure</th><th>{money(125000)}</th></tr>
                </tbody>
              </table>
              <h2>5. Encumbrance review</h2>
              <p>Status: <b>Not verified</b></p>
              <p>No institutional loan, lien, mortgage or cross-bank database has been queried. The sample entries above must not be interpreted as actual liabilities.</p>
              <h2>6. Data limitations</h2>
              <p>Bank records require authorized institutional access or verified documents supplied through an approved workflow.</p>
              <div className="report-footer">Farmland Technologies · Prototype report · {new Date().toLocaleDateString("en-IN")}</div>
            </div>

            <div className="report-page">
              <div className="report-brand">FARMLAND TECHNOLOGIES</div>
              <h1>SATELLITE INDICATORS & EXPERIMENTAL SCORE</h1>
              <p className="report-subtitle">Page 3 of 3 · Illustrative analysis</p>
              <div className="report-warning">DEMO REPORT — NO SATELLITE PROCESSING PERFORMED</div>
              <h2>7. Sample earth observation indicators</h2>
              <p><b>NDVI:</b> 0.72 — illustrative value, not a measured observation.</p>
              <p><b>NDWI:</b> 0.31 — illustrative value, not a measured observation.</p>
              <p><b>Observation date:</b> Not available.</p>
              <h2>8. Experimental Farmland Score</h2>
              <div className="report-score">{active.score} <span>/ 900</span></div>
              <p>This score is randomly generated for demonstration. It is not a validated model, credit rating, risk decision or lending recommendation.</p>
              <h2>9. Important disclaimer</h2>
              <p>This prototype dossier contains manually entered information and illustrative indicators. It does not establish ownership, legal title, exact boundaries, debt exposure, crop status or land-use classification. Independent verification is required before any financial or legal decision.</p>
              <div className="report-footer">Farmland Technologies · Prototype report · {new Date().toLocaleDateString("en-IN")}</div>
            </div>
          </section>

          <footer className="footer">
            © 2026 Farmland Technologies · Investor demo prototype · All sample data is illustrative.
          </footer>
        </div>
      </section>
    </main>
  );
}
