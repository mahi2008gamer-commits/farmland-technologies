"use client";

import { useEffect, useRef, useState } from "react";
import type { Feature, Polygon } from "geojson";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";

type Position = [number, number];

type Props = {
  onChange: (geometry: Feature<Polygon> | null) => void;
};

export default function CoordinateBoundaryPicker({ onChange }: Props) {
  const mapElement = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const pointsRef = useRef<Position[]>([]);
  const [points, setPoints] = useState<Position[]>([]);

  useEffect(() => {
    let disposed = false;
    let clickHandler: ((event: Leaflet.LeafletMouseEvent) => void) | undefined;

    async function initialize() {
      const L = await import("leaflet");
      if (disposed || !mapElement.current || mapRef.current) return;

      const map = L.map(mapElement.current, { scrollWheelZoom: true }).setView([20.6, 78.9], 5);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      const layers = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerRef.current = layers;

      clickHandler = (event) => {
        const next: Position[] = [...pointsRef.current, [event.latlng.lng, event.latlng.lat]];
        if (next.length > 80) return;
        pointsRef.current = next;
        setPoints(next);
      };
      map.on("click", clickHandler);
    }

    void initialize();
    return () => {
      disposed = true;
      if (mapRef.current && clickHandler) mapRef.current.off("click", clickHandler);
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = requireLeaflet();
    const layers = layerRef.current;
    if (!L || !layers) return;
    layers.clearLayers();

    points.forEach(([lng, lat]) => {
      L.circleMarker([lat, lng], {
        radius: 5,
        color: "#145b3b",
        weight: 2,
        fillColor: "#ffffff",
        fillOpacity: 1
      }).addTo(layers);
    });

    if (points.length >= 2) {
      const latLngs = points.map(([lng, lat]) => [lat, lng] as [number, number]);
      if (points.length >= 3) {
        L.polygon(latLngs, {
          color: "#176b45",
          weight: 3,
          fillColor: "#4b9a67",
          fillOpacity: 0.22
        }).addTo(layers);
        const ring = [...points, points[0]];
        onChange({
          type: "Feature",
          properties: { source: "user-drawn-map-outline", boundaryStatus: "user-drawn-unverified" },
          geometry: { type: "Polygon", coordinates: [ring] }
        });
      } else {
        L.polyline(latLngs, { color: "#176b45", dashArray: "5 5" }).addTo(layers);
        onChange(null);
      }
    } else {
      onChange(null);
    }
  }, [points, onChange]);

  function undoPoint() {
    const next = pointsRef.current.slice(0, -1);
    pointsRef.current = next;
    setPoints(next);
  }

  function clearPoints() {
    pointsRef.current = [];
    setPoints([]);
  }

  return (
    <div className="coordinate-picker">
      <div className="coordinate-picker-help">
        <strong>Map-coordinate fallback</strong>
        <span>Click at least 3 points around the land boundary to draw an outline. The outline is user-drawn and is not an official cadastral boundary.</span>
      </div>
      <div ref={mapElement} className="coordinate-map" aria-label="Map for drawing a land boundary" />
      <div className="coordinate-picker-actions">
        <span>{points.length} boundary points selected</span>
        <div>
          <button type="button" className="secondary-btn" onClick={undoPoint} disabled={!points.length}>Undo last point</button>
          <button type="button" className="secondary-btn" onClick={clearPoints} disabled={!points.length}>Clear map</button>
        </div>
      </div>
      {points.length > 0 && (
        <p className="coordinate-list">Last point: {points[points.length - 1][1].toFixed(6)}, {points[points.length - 1][0].toFixed(6)} (latitude, longitude)</p>
      )}
    </div>
  );
}

function requireLeaflet(): typeof import("leaflet") | null {
  // Leaflet is loaded by the map effect; the module is cached by the browser.
  return (globalThis as typeof globalThis & { L?: typeof import("leaflet") }).L ?? null;
}
