
"use client";

import { useState } from "react";

export default function LandMap() {
  const [zoom, setZoom] = useState(1);

  return (
    <section className="land-map-card">
      <h2>Interactive Land Map</h2>
      <p>Sample agricultural parcel visualization</p>

      <div className="land-map-container">
        <div
          style={{
            width: "100%",
            height: "100%",
            transform: `scale(${zoom})`,
            transition: "transform 0.2s",
            display: "grid",
            placeItems: "center",
          }}
        >
          <svg viewBox="0 0 400 280" width="100%" height="100%">
            <rect width="400" height="280" fill="#e8f0e9" />
            <path
              d="M45 45 L340 35 L365 230 L65 245 Z"
              fill="#d5e8cf"
              stroke="#ffffff"
              strokeWidth="4"
            />
            <path
              d="M110 75 L285 65 L315 195 L125 210 Z"
              fill="#72bd7b"
              fillOpacity="0.5"
              stroke="#176b45"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <text x="210" y="135" textAnchor="middle"
              fontSize="15" fill="#145c37" fontWeight="bold">
              SAMPLE PARCEL
            </text>
            <text x="210" y="155" textAnchor="middle"
              fontSize="10" fill="#145c37">
              Illustrative boundary
            </text>
          </svg>
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button onClick={() => setZoom(Math.min(zoom + 0.15, 1.8))}>
          + Zoom
        </button>
        <button onClick={() => setZoom(Math.max(zoom - 0.15, 0.7))}>
          - Zoom
        </button>
        <button onClick={() => setZoom(1)}>
          Reset
        </button>
      </div>

      <p className="land-map-note">
        Demo visualization only. Not an actual GPS location
        or government-verified survey boundary.
      </p>
    </section>
  );
}

