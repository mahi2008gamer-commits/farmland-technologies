"use client";

import { useState } from "react";

type Scene = {
  id: string;
  date: string | null;
  cloudCover: number | null;
  platform: string;
  tile: string | null;
  previewUrl: string | null;
};

type SearchResult = {
  source: string;
  collection: string;
  latitude: number;
  longitude: number;
  scenes: Scene[];
};

export default function SatelliteInsights() {
  const [latitude, setLatitude] = useState("16.3067");
  const [longitude, setLongitude] = useState("80.4365");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function searchScenes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/satellite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: Number(latitude),
          longitude: Number(longitude)
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Satellite search failed.");
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Satellite search failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel satellite-panel">
      <div className="panel-heading">
        <div>
          <h2>Live satellite catalogue</h2>
          <p>Search real Sentinel-2 Level-2A observations by GPS coordinates.</p>
        </div>
        <span className="status-pill satellite-source-pill">OPEN DATA</span>
      </div>

      <div className="satellite-source">
        <span className="satellite-source-dot" />
        Copernicus Data Space · Sentinel-2 L2A · STAC API
      </div>

      <form className="satellite-search-form" onSubmit={searchScenes}>
        <label>
          Latitude
          <input
            type="number"
            step="any"
            min="-90"
            max="90"
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            required
          />
        </label>
        <label>
          Longitude
          <input
            type="number"
            step="any"
            min="-180"
            max="180"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            required
          />
        </label>
        <button className="primary-btn" type="submit" disabled={loading}>
          {loading ? "Searching catalogue..." : "Find satellite images"}
        </button>
      </form>

      <p className="satellite-hint">
        Sample search point near Guntur, Andhra Pradesh. Replace these coordinates
        with the actual GPS location of your parcel for parcel-specific results.
      </p>

      {error && <div className="satellite-error" role="alert">{error}</div>}

      {result && (
        <div className="satellite-results">
          <div className="satellite-result-summary">
            <strong>{result.scenes.length} observations found</strong>
            <span>
              {result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}
            </span>
          </div>

          {result.scenes.length === 0 ? (
            <div className="data-note">
              No matching Sentinel-2 scenes with 50% cloud cover or less were
              returned for the last 12 months. Try another nearby coordinate.
            </div>
          ) : (
            <div className="satellite-scene-list">
              {result.scenes.map((scene) => (
                <article className="satellite-scene" key={scene.id}>
                  {scene.previewUrl ? (
                    // The catalogue may expose a preview asset for some scenes.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={scene.previewUrl} alt="Satellite scene preview" />
                  ) : (
                    <div className="satellite-scene-placeholder">
                      <span>Sentinel-2</span>
                      <small>Preview asset not supplied</small>
                    </div>
                  )}
                  <div className="satellite-scene-details">
                    <strong>
                      {scene.date
                        ? new Date(scene.date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            timeZone: "UTC"
                          })
                        : "Acquisition date unavailable"}
                    </strong>
                    <span>{scene.platform}</span>
                    <span>
                      Cloud cover:{" "}
                      {typeof scene.cloudCover === "number"
                        ? `${scene.cloudCover.toFixed(1)}%`
                        : "Not reported"}
                    </span>
                    {scene.tile && <span>Tile: {scene.tile}</span>}
                    <small title={scene.id}>{scene.id}</small>
                  </div>
                </article>
              ))}
            </div>
          )}

          <p className="satellite-disclaimer">
            These are catalogue observations, not continuously live imagery.
            Cloud cover is scene-level metadata and does not guarantee a
            cloud-free parcel. NDVI/NDWI raster processing is not enabled yet.
          </p>
        </div>
      )}

      {!result && !error && (
        <div className="satellite-empty">
          <strong>Ready to search open satellite data</strong>
          <span>
            Searches the previous 12 months and filters scenes to 50% cloud
            cover or less. No API key is needed for this catalogue search.
          </span>
        </div>
      )}

      <div className="satellite-api-footer">
        <a
          href="https://browser.stac.dataspace.copernicus.eu/"
          target="_blank"
          rel="noreferrer"
        >
          Open Copernicus STAC Browser ↗
        </a>
        <span>Open catalogue search · no paid subscription</span>
      </div>
    </section>
  );
}
