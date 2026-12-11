
"use client";

import { useMemo, useState } from "react";
import LandMap from "./components/LandMap";
import SatelliteInsights from "./components/SatelliteInsights";
type Assessment = {
  id: number;
  survey: string;
  village: string;
  district: string;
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
    district: "Guntur",
    owner: "Ravi Kumar",
    extent: "2.50 acres",
    score: 782,
    status: "Demo data"
  },
  {
    id: 2,
    survey: "88/1B",
    village: "Demo Village",
    district: "Guntur",
    owner: "Lakshmi Devi",
    extent: "1.75 acres",
    score: 694,
    status: "Demo data"
  },
  {
    id: 3,
    survey: "210/3",
    village: "Demo Village",
    district: "Guntur",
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
  const [village, setVillage] = useState("Demo Village");
  const [district, setDistrict] = useState("Guntur");
  const [owner, setOwner] = useState("");
  const [extent, setExtent] = useState("");
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const filtered = useMemo(
    () =>
      assessments.filter((item) =>
        `${item.survey} ${item.owner} ${item.village}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [assessments, search]
  );

  function createAssessment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!survey.trim() || !owner.trim() || !extent.trim()) {
      setNotice("Please fill in all required fields.");
      return;
    }

    const next: Assessment = {
      id: Date.now(),
      survey: survey.trim(),
      village: village.trim(),
      district: district.trim(),
      owner: owner.trim(),
      extent: extent.trim(),
      score: 650 + Math.floor(Math.random() * 220),
      status: "Manual demo entry"
    };

    setAssessments((old) => [next, ...old]);
    setActive(next);
    setSurvey("");
    setOwner("");
    setExtent("");
    setNotice("Demo assessment created successfully.");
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
      {menuOpen && (<div className="menu-overlay" role="dialog" aria-modal="true" aria-label="Site navigation"><button className="menu-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">×</button><div className="menu-overlay-brand"><div className="brand-icon">F</div><div><strong>FARMLAND</strong><span>TECHNOLOGIES</span></div></div><nav className="menu-overlay-links"><a href="#overview" onClick={() => setMenuOpen(false)}>▦ Dashboard</a><a href="#assessments" onClick={() => setMenuOpen(false)}>▤ Assessments</a><a href="#new-assessment" onClick={() => setMenuOpen(false)}>＋ New assessment</a><a href="#satellite" onClick={() => setMenuOpen(false)}>◎ Satellite insights</a><a href="#report" onClick={() => setMenuOpen(false)}>▧ Reports</a></nav><div className="menu-overlay-footer">Land intelligence for smarter agricultural finance.</div></div>)}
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
        <a className="nav-item" href="#satellite">◎ Satellite insights</a>
        <a className="nav-item" href="#report">▧ Reports</a>

        <div className="sidebar-bottom">
          <div className="demo-tag">DEMO ENVIRONMENT</div>
          <p>Land intelligence for smarter agricultural finance.</p>
          <span>Version 1.0 · Prototype</span>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}><span></span><span></span><span></span></button>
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
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="hero-kicker-dot" /> LAND INTELLIGENCE, REIMAGINED</div>
              <h2 id="hero-title">See the true potential <em>of every acre.</em></h2>
              <p className="hero-description">Bring land information, satellite insights and smarter agricultural decisions into one clear workspace.</p>
              <div className="hero-actions">
                <a className="hero-primary" href="#land-search">Explore land search <span>↗</span></a>
                <a className="hero-secondary" href="#overview">View platform <span>↓</span></a>
              </div>
              <div className="hero-proof"><span className="hero-proof-icon">✳</span><span><strong>One workspace.</strong> A clearer view of agricultural land.</span></div>
            </div>
            <div className="hero-visual">
              <div className="hero-image" role="img" aria-label="Aerial view of green agricultural fields">
                <div className="hero-image-shade" />
                <div className="hero-image-caption"><span className="hero-caption-dot" /> LANDSCAPE INTELLIGENCE <span>01 / 03</span></div>
              </div>
              <div className="hero-float-card">
                <div className="hero-float-icon">⌖</div>
                <div><span>BUILT AROUND THE LAND</span><strong>From parcel to perspective</strong></div>
                <span className="hero-float-arrow">↗</span>
              </div>
              <div className="hero-vertical-label">FARMLAND TECHNOLOGIES · LAND INSIGHTS</div>
            </div>
            <div className="hero-bottom-line"><span>01</span><span>LAND SEARCH</span><span className="hero-line" /><span>EXPLORE THE PLATFORM ↓</span></div>
          </section>
          <div className="notice">
            <strong>DEMO DATA:</strong> This prototype uses illustrative
            records. No government land records or bank databases are connected. The open Copernicus satellite catalogue is available in Satellite Insights; results depend on parcel GPS coordinates and image availability.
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
                <strong>1</strong>
                <small>Open satellite catalogue integrated</small>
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
                <div><span>District</span><strong>{active.district}</strong></div>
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

          <section className="two-column" id="satellite">
            <SatelliteInsights />

            <div className="panel">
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
                No bank or cross-bank database is connected. These are
                not verified debts or liens.
              </div>
            </div>
          </section>

          <section className="panel create-panel" id="new-assessment"><span id="land-search" className="anchor-target" />
            <div className="panel-heading">
              <div>
                <h2>Create a land assessment</h2>
                <p>Enter a sample parcel to add it to the dashboard.</p>
              </div>
              <span className="status-pill">MANUAL DEMO ENTRY</span>
            </div>

            <form onSubmit={createAssessment}>
              <div className="form-grid">
                <label>
                  Survey number *
                  <input value={survey} onChange={(e) => setSurvey(e.target.value)} placeholder="e.g. 142/2A" required />
                </label>
                <label>
                  Owner name *
                  <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Enter sample owner name" required />
                </label>
                <label>
                  Land extent *
                  <input value={extent} onChange={(e) => setExtent(e.target.value)} placeholder="e.g. 2.5 acres" required />
                </label>
                <label>
                  Village
                  <input value={village} onChange={(e) => setVillage(e.target.value)} required />
                </label>
                <label>
                  District
                  <input value={district} onChange={(e) => setDistrict(e.target.value)} required />
                </label>
              </div>
              <button className="primary-btn" type="submit">Create demo assessment</button>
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
              <p><b>Survey number:</b> {active.survey}</p>
              <p><b>Owner entered:</b> {active.owner}</p>
              <p><b>Extent entered:</b> {active.extent}</p>
              <p><b>Village / District:</b> {active.village}, {active.district}</p>
              <h2>2. Title and ownership verification</h2>
              <p>Verification status: <b>Not connected / Not verified</b></p>
              <p>Official land records and cadastral maps have not been accessed. Ownership details above are manual demo entries.</p>
              <h2>3. Parcel boundary</h2>
              <p>Boundary status: illustrative sample geometry only. Not suitable for legal, lending or surveying purposes.</p>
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
              <p>This prototype dossier contains manually entered and illustrative information. It does not establish land ownership, legal title, boundaries, debt exposure, crop status or land-use classification. Independent verification is required before any financial or legal decision.</p>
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
