"use client";

import { useEffect, useState } from "react";

type LocationItem = { code: string; name: string; stateCode?: string; districtCode?: string; subdistrictCode?: string };
type LocationResponse = { data?: LocationItem[]; pagination?: { page: number; pages: number; total: number }; error?: string };
type GeocodeResult = { lat: string; lon: string; display_name: string };

async function loadLocations(level: string, params: Record<string, string> = {}) {
  const query = new URLSearchParams({ level, ...params });
  const response = await fetch(`/api/locations?${query.toString()}`);
  const payload = (await response.json()) as LocationResponse;
  if (!response.ok) throw new Error(payload.error || "Could not load location data.");
  return payload;
}

export default function LocationSelector() {
  const [states, setStates] = useState<LocationItem[]>([]);
  const [districts, setDistricts] = useState<LocationItem[]>([]);
  const [subdistricts, setSubdistricts] = useState<LocationItem[]>([]);
  const [villages, setVillages] = useState<LocationItem[]>([]);
  const [stateCode, setStateCode] = useState("");
  const [districtCode, setDistrictCode] = useState("");
  const [subdistrictCode, setSubdistrictCode] = useState("");
  const [villageCode, setVillageCode] = useState("");
  const [villagePage, setVillagePage] = useState(1);
  const [villagePages, setVillagePages] = useState(1);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [mapError, setMapError] = useState("");
  const [mapLocation, setMapLocation] = useState<GeocodeResult | null>(null);

  const selectedState = states.find((item) => item.code === stateCode);
  const selectedDistrict = districts.find((item) => item.code === districtCode);
  const selectedSubdistrict = subdistricts.find((item) => item.code === subdistrictCode);
  const selectedVillage = villages.find((item) => item.code === villageCode);

  useEffect(() => {
    let cancelled = false;
    setLoading("states");
    loadLocations("states", { limit: "100" })
      .then((result) => { if (!cancelled) setStates(result.data || []); })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(""); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!stateCode) return;
    let cancelled = false;
    setLoading("districts");
    setDistricts([]);
    setSubdistricts([]);
    setVillages([]);
    setDistrictCode("");
    setSubdistrictCode("");
    setVillageCode("");
    setMapLocation(null);
    loadLocations("districts", { stateCode, limit: "100" })
      .then((result) => { if (!cancelled) setDistricts(result.data || []); })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(""); });
    return () => { cancelled = true; };
  }, [stateCode]);

  useEffect(() => {
    if (!districtCode) return;
    let cancelled = false;
    setLoading("subdistricts");
    setSubdistricts([]);
    setVillages([]);
    setSubdistrictCode("");
    setVillageCode("");
    setMapLocation(null);
    loadLocations("subdistricts", { districtCode, limit: "100" })
      .then((result) => { if (!cancelled) setSubdistricts(result.data || []); })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(""); });
    return () => { cancelled = true; };
  }, [districtCode]);

  useEffect(() => {
    if (!subdistrictCode) return;
    let cancelled = false;
    setLoading("villages");
    setVillages([]);
    setVillagePage(1);
    setVillagePages(1);
    setVillageCode("");
    setMapLocation(null);
    loadLocations("villages", { subdistrictCode, page: "1", limit: "100" })
      .then((result) => {
        if (!cancelled) {
          setVillages(result.data || []);
          setVillagePages(result.pagination?.pages || 1);
          if (!result.data?.length) setError(result.error || "Village list is not available for this area in the current data source.");
        }
      })
      .catch((err: Error) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(""); });
    return () => { cancelled = true; };
  }, [subdistrictCode]);

  useEffect(() => {
    if (!selectedVillage || !selectedSubdistrict || !selectedDistrict || !selectedState) return;
    let cancelled = false;
    const query = [selectedVillage.name, selectedSubdistrict.name, selectedDistrict.name, selectedState.name, "India"].join(", ");
    setLoading("map");
    setMapError("");
    setMapLocation(null);
    fetch(`/api/geocode?q=${encodeURIComponent(query)}`)
      .then(async (response) => {
        const payload = (await response.json()) as GeocodeResult[] | { error?: string };
        if (!response.ok || !Array.isArray(payload) || !payload[0]) {
          throw new Error(!Array.isArray(payload) ? payload.error || "Village coordinates were not found." : "Village coordinates were not found in the map index.");
        }
        if (!cancelled) setMapLocation(payload[0]);
      })
      .catch((err: Error) => { if (!cancelled) setMapError(err.message); })
      .finally(() => { if (!cancelled) setLoading(""); });
    return () => { cancelled = true; };
  }, [villageCode, selectedVillage, selectedSubdistrict, selectedDistrict, selectedState]);

  async function loadMoreVillages() {
    if (!subdistrictCode || villagePage >= villagePages) return;
    const nextPage = villagePage + 1;
    setLoading("more-villages");
    try {
      const result = await loadLocations("villages", { subdistrictCode, page: String(nextPage), limit: "100" });
      setVillages((current) => [...current, ...(result.data || [])]);
      setVillagePage(nextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load more villages.");
    } finally {
      setLoading("");
    }
  }

  const mapSrc = mapLocation
    ? (() => {
        const lat = Number(mapLocation.lat);
        const lon = Number(mapLocation.lon);
        const delta = 0.035;
        const bbox = [lon - delta, lat - delta, lon + delta, lat + delta].join(",");
        return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
      })()
    : "";

  return (
    <section className="panel location-panel" id="location-map">
      <div className="panel-heading">
        <div>
          <h2>Explore a village on the map</h2>
          <p>Select the administrative location to zoom to its village centre.</p>
        </div>
        <span className="status-pill">ALL INDIA</span>
      </div>
      <div className="location-select-grid">
        <label>
          State / Union Territory
          <select value={stateCode} onChange={(event) => { setError(""); setStateCode(event.target.value); }}>
            <option value="">Select state</option>
            {states.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
        <label>
          District
          <select value={districtCode} disabled={!stateCode || loading === "districts"} onChange={(event) => { setError(""); setDistrictCode(event.target.value); }}>
            <option value="">Select district</option>
            {districts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
        <label>
          Mandal / Tehsil / Taluk
          <select value={subdistrictCode} disabled={!districtCode || loading === "subdistricts"} onChange={(event) => { setError(""); setSubdistrictCode(event.target.value); }}>
            <option value="">Select mandal / tehsil</option>
            {subdistricts.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
        <label>
          Village
          <select value={villageCode} disabled={!subdistrictCode || loading === "villages"} onChange={(event) => { setError(""); setVillageCode(event.target.value); }}>
            <option value="">Select village</option>
            {villages.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
      </div>
      {villagePage < villagePages && (
        <button className="location-more-btn" type="button" onClick={loadMoreVillages} disabled={loading === "more-villages"}>
          {loading === "more-villages" ? "Loading..." : "Load more villages"}
        </button>
      )}
      {(loading === "states" || loading === "districts" || loading === "subdistricts" || loading === "villages") && <p className="location-status">Loading {loading}…</p>}
      {loading === "map" && <p className="location-status">Finding village coordinates and moving the map…</p>}
      {error && <p className="location-error" role="alert">{error}</p>}
      {mapError && <p className="location-error" role="status">{mapError} You can still use the selected village details; map coverage varies by place.</p>}
      <div className="location-map-frame">
        {mapLocation ? (
          <iframe title={`OpenStreetMap view of ${selectedVillage?.name || "selected village"}`} src={mapSrc} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        ) : (
          <div className="location-map-placeholder">
            <span className="location-map-pin">⌖</span>
            <strong>{selectedVillage ? "Locating village…" : "Your selected village will appear here"}</strong>
            <span>Choose State → District → Mandal / Tehsil → Village.</span>
          </div>
        )}
      </div>
      {mapLocation && selectedVillage && (
        <div className="location-result">
          <div>
            <strong>{selectedVillage.name}</strong>
            <span>{selectedSubdistrict?.name}, {selectedDistrict?.name}, {selectedState?.name}</span>
            <small>{mapLocation.display_name}</small>
            <small>Approximate village centre · {Number(mapLocation.lat).toFixed(5)}, {Number(mapLocation.lon).toFixed(5)}</small>
          </div>
          <a href={`https://www.openstreetmap.org/?mlat=${mapLocation.lat}&mlon=${mapLocation.lon}#map=14/${mapLocation.lat}/${mapLocation.lon}`} target="_blank" rel="noreferrer">Open larger map ↗</a>
        </div>
      )}
      <p className="location-attribution">Map © OpenStreetMap contributors. Village coordinates are approximate geocoded locations, not official survey boundaries or parcel outlines.</p>
    </section>
  );
}
