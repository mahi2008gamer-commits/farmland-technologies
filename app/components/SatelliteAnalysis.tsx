"use client";

import { useCallback, useMemo, useState } from "react";
import type { Feature, Polygon } from "geojson";
import CoordinateBoundaryPicker from "./CoordinateBoundaryPicker";

type Observation = {
  from: string | null;
  to: string | null;
  ndviMean: number | null;
  ndwiMean: number | null;
  validPixels: number | null;
  sceneId?: string;
  cloudCover?: number | null;
};

type SatelliteResult = {
  mode: "live";
  provider: string;
  collection: string;
  cloudCoverageLimit: number;
  geometryPixelCount: number | null;
  observations: Observation[];
  message: string;
};

export default function SatelliteAnalysis() {
  const today = new Date().toISOString().slice(0, 10);
  const yearAgo = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
  const [geometry, setGeometry] = useState<Feature<Polygon> | null>(null);
  const [from, setFrom] = useState(yearAgo);
  const [to, setTo] = useState(today);
  const [result, setResult] = useState<SatelliteResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onBoundaryChange = useCallback((next: Feature<Polygon> | null) => {
    setGeometry(next);
    setResult(null);
    setError("");
  }, []);

  const latest = useMemo(() => {
    if (!result?.observations?.length) return null;
    return result.observations.find((item) =>
      item.ndviMean !== null || item.ndwiMean !== null
    ) ?? null;
  }, [result]);

  async function runAnalysis(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    if (!geometry) {
      setError("Draw a land outline on the map using at least 3 points first.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/satellite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geometry: geometry.geometry, from, to })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.message ?? data?.error ?? "Satellite analysis could not be completed.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Could not reach the satellite analysis endpoint. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel satellite-integration" id="satellite-live">
      <div className="panel-heading">
        <div>
          <h2>Satellite analysis</h2>
          <p>Sentinel-2 L2A · NDVI vegetation and NDWI water indicators</p>
        </div>
        <span className="status-pill">LIVE PUBLIC DATA</span>
      </div>

      <div className="satellite-callout">
        <strong>Use survey boundary data if an authorized source provides it, or draw an outline using map coordinates.</strong>
        <span>The map fallback lets you mark the land yourself. It is not a verified cadastral boundary, and satellite results apply only to the outline you draw. Sentinel-2 scenes can be searched across the last 365 days; available dates depend on satellite acquisitions and cloud cover.</span>
      </div>

      <form onSubmit={runAnalysis}>
        <CoordinateBoundaryPicker onChange={onBoundaryChange} />
        <div className="satellite-dates">
          <label className="satellite-field">
            Start date
            <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} required />
          </label>
          <label className="satellite-field">
            End date
            <input type="date" value={to} min={from} max={today} onChange={(event) => setTo(event.target.value)} required />
          </label>
        </div>
        <button className="primary-btn" type="submit" disabled={loading || !geometry}>
          {loading ? "Processing satellite data…" : "Analyze selected area with Sentinel-2"}
        </button>
      </form>

      {geometry && <p className="satellite-message">Outline captured: {geometry.geometry.coordinates[0].length - 1} points. Boundary verification: not verified.</p>}
      {error && <div className="satellite-error" role="alert">{error}</div>}

      {result && (
        <div className="satellite-results" aria-live="polite">
          <div className="satellite-result-header">
            <strong>{result.provider} · {result.collection}</strong>
            <span className="satellite-live-pill">LIVE OBSERVATIONS</span>
          </div>
          <p className="satellite-message">{result.message}</p>
          {latest ? (
            <div className="satellite-metric-grid">
              <div className="satellite-metric">
                <span>Latest NDVI mean</span>
                <strong>{latest.ndviMean === null ? "N/A" : latest.ndviMean.toFixed(3)}</strong>
                <small>Vegetation index · unitless</small>
              </div>
              <div className="satellite-metric">
                <span>Latest NDWI mean</span>
                <strong>{latest.ndwiMean === null ? "N/A" : latest.ndwiMean.toFixed(3)}</strong>
                <small>Water index · unitless</small>
              </div>
              <div className="satellite-metric">
                <span>Area pixels</span>
                <strong>{result.geometryPixelCount ?? "N/A"}</strong>
                <small>10 m sampling resolution</small>
              </div>
            </div>
          ) : (
            <p className="satellite-message">No clear observations were found in this period. Try a different date range.</p>
          )}
          {result.observations.length > 0 && (
            <div className="satellite-table-wrap">
              <table className="satellite-table">
                <thead><tr><th>Acquisition date</th><th>NDVI mean</th><th>NDWI mean</th><th>Valid pixels</th><th>Cloud cover</th></tr></thead>
                <tbody>
                  {result.observations.map((item, index) => (
                    <tr key={item.sceneId ?? item.from ?? index}>
                      <td>{item.from ? new Date(item.from).toLocaleDateString("en-IN") : "—"} – {item.to ? new Date(item.to).toLocaleDateString("en-IN") : "—"}</td>
                      <td>{item.ndviMean === null ? "—" : item.ndviMean.toFixed(3)}</td>
                      <td>{item.ndwiMean === null ? "—" : item.ndwiMean.toFixed(3)}</td>
                      <td>{item.validPixels ?? "—"}</td>
                      <td>{item.cloudCover == null ? "—" : `${item.cloudCover.toFixed(1)}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="satellite-footnote">Scene-level cloud cover is limited to 35%; residual clouds or haze may still affect pixels because this first version does not apply a per-pixel cloud mask. Index values are environmental indicators, not crop health certification, land ownership, irrigation status or lending suitability.</p>
        </div>
      )}
    </section>
  );
}
