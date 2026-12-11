"use client";

import { useMemo, useState } from "react";
import styles from "./page.module.css";

type HierarchyOption = {
  id: string;
  label: string;
};

const states: HierarchyOption[] = [
  { id: "ap", label: "Andhra Pradesh" },
  { id: "ts", label: "Telangana" }
];

const districts: Record<string, HierarchyOption[]> = {
  ap: [
    { id: "guntur", label: "Guntur district · sample" },
    { id: "ntr", label: "NTR district · sample" },
    { id: "krishna", label: "Krishna district · sample" }
  ],
  ts: [
    { id: "hyderabad", label: "Hyderabad district · sample" },
    { id: "rangareddy", label: "Rangareddy district · sample" }
  ]
};

const mandals: Record<string, HierarchyOption[]> = {
  guntur: [
    { id: "guntur-m", label: "Guntur mandal · sample" },
    { id: "tadikonda", label: "Tadikonda mandal · sample" }
  ],
  ntr: [
    { id: "vijayawada-r", label: "Vijayawada Rural mandal · sample" },
    { id: "ibrahimpatnam", label: "Ibrahimpatnam mandal · sample" }
  ],
  krishna: [
    { id: "penamaluru", label: "Penamaluru mandal · sample" },
    { id: "pamarru", label: "Pamarru mandal · sample" }
  ],
  hyderabad: [
    { id: "shaikpet", label: "Shaikpet mandal · sample" },
    { id: "ameerpet", label: "Ameerpet mandal · sample" }
  ],
  rangareddy: [
    { id: "serilingampally", label: "Serilingampally mandal · sample" },
    { id: "rajendranagar", label: "Rajendranagar mandal · sample" }
  ]
};

const villages: Record<string, HierarchyOption[]> = {
  "guntur-m": [
    { id: "sample-village-a", label: "Sample village A" },
    { id: "sample-village-b", label: "Sample village B" }
  ],
  tadikonda: [
    { id: "sample-village-c", label: "Sample village C" },
    { id: "sample-village-d", label: "Sample village D" }
  ],
  "vijayawada-r": [
    { id: "sample-village-e", label: "Sample village E" },
    { id: "sample-village-f", label: "Sample village F" }
  ],
  ibrahimpatnam: [
    { id: "sample-village-g", label: "Sample village G" },
    { id: "sample-village-h", label: "Sample village H" }
  ],
  penamaluru: [
    { id: "sample-village-i", label: "Sample village I" },
    { id: "sample-village-j", label: "Sample village J" }
  ],
  pamarru: [
    { id: "sample-village-k", label: "Sample village K" },
    { id: "sample-village-l", label: "Sample village L" }
  ],
  shaikpet: [
    { id: "sample-village-m", label: "Sample village M" },
    { id: "sample-village-n", label: "Sample village N" }
  ],
  ameerpet: [
    { id: "sample-village-o", label: "Sample village O" },
    { id: "sample-village-p", label: "Sample village P" }
  ],
  serilingampally: [
    { id: "sample-village-q", label: "Sample village Q" },
    { id: "sample-village-r", label: "Sample village R" }
  ],
  rajendranagar: [
    { id: "sample-village-s", label: "Sample village S" },
    { id: "sample-village-t", label: "Sample village T" }
  ]
};

function getLabel(options: HierarchyOption[], id: string) {
  return options.find((option) => option.id === id)?.label ?? "";
}

export default function LiveLocationHierarchyV2() {
  const [stateId, setStateId] = useState("ap");
  const [districtId, setDistrictId] = useState("");
  const [mandalId, setMandalId] = useState("");
  const [villageId, setVillageId] = useState("");
  const [surveyNumber, setSurveyNumber] = useState("");
  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [locationStatus, setLocationStatus] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [copied, setCopied] = useState(false);

  const districtOptions = districts[stateId] ?? [];
  const mandalOptions = mandals[districtId] ?? [];
  const villageOptions = villages[mandalId] ?? [];

  const selectedPath = useMemo(
    () =>
      [
        getLabel(states, stateId),
        getLabel(districtOptions, districtId),
        getLabel(mandalOptions, mandalId),
        getLabel(villageOptions, villageId)
      ].filter(Boolean),
    [stateId, districtOptions, districtId, mandalOptions, mandalId, villageOptions, villageId]
  );

  function captureDeviceLocation() {
    if (!("geolocation" in navigator)) {
      setLocationStatus("This browser does not support device location.");
      return;
    }

    setIsLocating(true);
    setLocationStatus("Waiting for browser location permission…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
        setLocationStatus("Coordinates captured in this page only.");
        setIsLocating(false);
      },
      (error) => {
        const messages: Record<number, string> = {
          1: "Location permission was denied. You can still complete the hierarchy manually.",
          2: "Your device could not determine a location. Try again or continue manually.",
          3: "The location request timed out. Please try again."
        };
        setLocationStatus(messages[error.code] ?? "Unable to access device location.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  function clearCoordinates() {
    setCoordinates(null);
    setLocationStatus("Captured coordinates cleared from this page.");
  }

  async function copySummary() {
    const summary = [
      ...selectedPath,
      surveyNumber.trim() ? `Survey / parcel reference: ${surveyNumber.trim()}` : "",
      coordinates
        ? `Coordinates: ${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`
        : ""
    ].filter(Boolean).join("\n");

    try {
      await navigator.clipboard.writeText(summary || "No location details selected.");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setLocationStatus("Clipboard access is unavailable in this browser.");
    }
  }

  return (
    <main className={styles.shell}>
      <header className={styles.topbar}>
        <a className={styles.brand} href="/#overview" aria-label="Farmland Technologies home">
          <span className={styles.brandMark}>F</span>
          <span className={styles.brandWords}>
            <strong>FARMLAND</strong>
            <small>TECHNOLOGIES</small>
          </span>
        </a>
        <nav className={styles.topNav} aria-label="Primary navigation">
          <a href="/#overview">Platform</a>
          <a href="/#assessments">Assessments</a>
          <span className={styles.navCurrent}>Location intelligence</span>
        </nav>
        <a className={styles.backLink} href="/#overview">← Dashboard</a>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.breadcrumb}>WORKSPACE <span>/</span> LOCATION INTELLIGENCE</div>
          <div className={styles.kicker}><span /> FIELD-TO-PARCEL WORKSPACE</div>
          <h1>Every parcel starts<br />with <em>place.</em></h1>
          <p className={styles.heroText}>
            Build a structured location profile from state to village, then attach
            an optional device coordinate to support the next stage of parcel verification.
          </p>
          <div className={styles.heroMeta}>
            <span><i className={styles.metaDot} /> Guided location intake</span>
            <span>Prototype · v2</span>
          </div>
        </div>
        <div className={styles.heroArt} aria-label="Abstract cartographic illustration" role="img">
          <div className={styles.artTopline}><span>LANDSCAPE INDEX</span><span>INDIA · SOUTH</span></div>
          <svg viewBox="0 0 560 360" className={styles.mapArt} aria-hidden="true">
            <defs>
              <pattern id="fieldGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M30 0H0V30" fill="none" stroke="#d6c9a7" strokeWidth=".7" opacity=".55" />
              </pattern>
              <linearGradient id="fieldFill" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0" stopColor="#8eaa83" />
                <stop offset="1" stopColor="#476e59" />
              </linearGradient>
            </defs>
            <path d="M38 68 174 28 255 59 347 20 501 75 523 190 457 305 322 332 211 292 81 318 24 207Z" fill="url(#fieldGrid)" />
            <path d="m63 95 100-38 73 23 53-39 101 26 33 85-52 91-113 24-87-42-85 22-49-65Z" fill="#d8d0b8" opacity=".46" />
            <path d="m106 106 85-31 67 20 64-34 78 25 26 67-43 74-91 22-75-34-70 19-40-55Z" fill="url(#fieldFill)" opacity=".94" />
            <path d="m106 106 85-31 67 20 64-34 78 25 26 67-43 74-91 22-75-34-70 19-40-55Z" fill="none" stroke="#f3e9cf" strokeWidth="2" strokeDasharray="5 5" />
            <path d="M30 245 154 190 270 211 379 151 526 183" fill="none" stroke="#c6a86e" strokeWidth="2" opacity=".8" />
            <path d="M147 25 179 111 171 195 209 295M342 22 319 99 347 184 324 331M475 72 418 143 451 222 455 304" fill="none" stroke="#f6f0e3" strokeWidth="1.2" opacity=".8" />
            <circle cx="282" cy="151" r="22" fill="#f4e8c9" opacity=".25" />
            <circle cx="282" cy="151" r="8" fill="#c8a86c" stroke="#fff5dd" strokeWidth="3" />
            <path d="M282 116V99M282 203V186M247 151H230M334 151H317" stroke="#f8f2e5" strokeWidth="1.5" />
            <text x="304" y="141" fill="#fff9eb" fontSize="10" letterSpacing="2">PARCEL</text>
            <text x="304" y="155" fill="#fff9eb" fontSize="8" opacity=".75">REFERENCE POINT</text>
          </svg>
          <div className={styles.artCaption}><span>01 / 04</span><span>ADMINISTRATIVE HIERARCHY</span></div>
        </div>
      </section>

      <section className={styles.workspace}>
        <div className={styles.sectionIntro}>
          <div>
            <div className={styles.sectionEyebrow}>LOCATION BUILDER</div>
            <h2>Define the administrative path</h2>
            <p>Choose each level in sequence. Changing an upper level resets the selections below it.</p>
          </div>
          <span className={styles.demoBadge}>ILLUSTRATIVE DATASET</span>
        </div>

        <div className={styles.workspaceGrid}>
          <section className={styles.builderCard} aria-labelledby="builder-title">
            <div className={styles.cardHead}>
              <div className={styles.stepNumber}>01</div>
              <div><h3 id="builder-title">Administrative hierarchy</h3><p>Four levels · guided selection</p></div>
            </div>

            <div className={styles.pathRail}>
              <label className={styles.field}>
                <span><b>01</b> State</span>
                <select value={stateId} onChange={(event) => {
                  setStateId(event.target.value);
                  setDistrictId(""); setMandalId(""); setVillageId("");
                }}>
                  {states.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span><b>02</b> District</span>
                <select value={districtId} disabled={!districtOptions.length} onChange={(event) => {
                  setDistrictId(event.target.value);
                  setMandalId(""); setVillageId("");
                }}>
                  <option value="">Select district</option>
                  {districtOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span><b>03</b> Mandal / Taluk</span>
                <select value={mandalId} disabled={!districtId} onChange={(event) => {
                  setMandalId(event.target.value);
                  setVillageId("");
                }}>
                  <option value="">Select mandal</option>
                  {mandalOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
              <label className={styles.field}>
                <span><b>04</b> Village</span>
                <select value={villageId} disabled={!mandalId} onChange={(event) => setVillageId(event.target.value)}>
                  <option value="">Select village</option>
                  {villageOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </label>
            </div>

            <div className={styles.referenceField}>
              <label htmlFor="survey-reference">Survey number / parcel reference <small>OPTIONAL</small></label>
              <input id="survey-reference" value={surveyNumber} onChange={(event) => setSurveyNumber(event.target.value)} placeholder="e.g. 142/2A" />
              <span>Enter the reference exactly as shown in the documents you are working from.</span>
            </div>

            <div className={styles.pathPreview}>
              <div className={styles.previewLabel}>CURRENT LOCATION PATH</div>
              <div className={styles.crumbs}>
                {selectedPath.map((item, index) => (
                  <span key={item}>{index > 0 && <i>›</i>}{item.replace(" · sample", "")}</span>
                ))}
              </div>
              <div className={styles.pathFoot}>{selectedPath.length}/4 levels selected <span>·</span> {villageId ? "Village path complete" : "Continue to village level"}</div>
            </div>
          </section>

          <aside className={styles.sideColumn}>
            <section className={styles.coordinateCard} aria-labelledby="coordinate-title">
              <div className={styles.cardHead}>
                <div className={styles.stepNumberGold}>02</div>
                <div><h3 id="coordinate-title">Device coordinates</h3><p>Optional location capture</p></div>
              </div>
              <div className={styles.coordinateVisual}>
                <div className={styles.crosshair}><span /><i /></div>
                <div className={styles.coordinateState}>
                  <strong>{coordinates ? "Coordinate captured" : "No coordinate attached"}</strong>
                  <span>{coordinates ? "Browser-provided location" : "Your permission is required"}</span>
                </div>
              </div>
              {coordinates ? (
                <div className={styles.coordinateValues}>
                  <div><span>LATITUDE</span><strong>{coordinates.latitude.toFixed(6)}</strong></div>
                  <div><span>LONGITUDE</span><strong>{coordinates.longitude.toFixed(6)}</strong></div>
                  <div><span>ESTIMATED ACCURACY</span><strong>±{Math.round(coordinates.accuracy)} m</strong></div>
                </div>
              ) : (
                <p className={styles.permissionNote}>Your browser will ask before sharing a location with this page. Nothing is captured automatically.</p>
              )}
              <button className={styles.primaryButton} onClick={captureDeviceLocation} disabled={isLocating}>
                {isLocating ? "Requesting permission…" : coordinates ? "Refresh device location" : "Use device location"}
                <span>↗</span>
              </button>
              {coordinates && <button className={styles.textButton} onClick={clearCoordinates}>Clear captured coordinates</button>}
              {locationStatus && <p className={styles.statusMessage} role="status">{locationStatus}</p>}
            </section>

            <section className={styles.verificationCard}>
              <div className={styles.verificationIcon}>✓</div>
              <div><strong>Verify before you rely</strong><p>Administrative labels here are demo options. Confirm the official district, mandal and village against an authoritative record before operational use.</p></div>
            </section>
          </aside>
        </div>

        <div className={styles.actionBar}>
          <div><span className={styles.actionDot} /><div><strong>Location profile preview</strong><small>Copy the selected hierarchy and any captured coordinates.</small></div></div>
          <button className={styles.secondaryButton} onClick={copySummary}>{copied ? "Copied" : "Copy location summary"} <span>↗</span></button>
        </div>
      </section>

      <section className={styles.sourceStrip}>
        <div className={styles.sourceMark}>i</div>
        <div><strong>Data and privacy note</strong><p>This page uses a small illustrative hierarchy dataset. It is not connected to live government land records, cadastral maps or a reverse-geocoding service. Device coordinates are requested only after you press the location button, remain in this page's memory, and are not sent to a server by this page.</p></div>
      </section>

      <footer className={styles.footer}>
        <a className={styles.footerBrand} href="/#overview">FARMLAND <span>TECHNOLOGIES</span></a>
        <span>Land intelligence, grounded in verification.</span>
        <a href="/#overview">Return to platform ↗</a>
      </footer>
    </main>
  );
}
