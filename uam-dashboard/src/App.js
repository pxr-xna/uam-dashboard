import React, { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { Wind, AlertTriangle } from "lucide-react";

/* ---------------- FIX LEAFLET ICON ISSUE ---------------- */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* ---------------- STATIC DATA ---------------- */
const batteryData = [
  { time: "0", value: 100 },
  { time: "5", value: 92 },
  { time: "10", value: 85 },
  { time: "15", value: 74 },
  { time: "20", value: 62 },
];

// Hyderabad → Bangalore route
const route = [
  [17.385, 78.4867],
  [16.5, 80.6],
  [15.3, 79.8],
  [14.5, 78.9],
  [13.6, 77.6],
];

// Re-routed path (avoids high headwind zone)
const reroutedRoute = [
  [15.3, 79.8],   // decision point
  [15.1, 79.2],
  [14.7, 78.5],
  [14.1, 77.9],
  [13.6, 77.6],   // Bangalore
];

// Emergency diversion route
const emergencyRoute = [
  [15.3, 79.8],   // decision point
  [15.6, 79.4],   // nearest vertiport
];

// Live aircraft position
const aircraftPosition = [15.45, 79.65];

// Emergency vertiport
const vertiport = {
  name: "Vertiport-B (Emergency)",
  position: [15.6, 79.4],
};


export default function App() {
  /* ---------------- USER INPUT STATES ---------------- */
  const [windSpeed, setWindSpeed] = useState(21);
  const [altitude, setAltitude] = useState(420);
  const [payload, setPayload] = useState(320);

  /* ---------------- DERIVED FLIGHT PARAMETERS ---------------- */
  const windDirection = "NW"; // mock direction

  const energyDrainRate = Math.round(
    18 +
    windSpeed * 0.6 +
    payload * 0.02 +
    altitude * 0.005
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-slate-900 to-black text-white p-6">

      {/* ================= TOP HEADER ================= */}
      <div className="mb-6 border-b border-emerald-500/30 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold tracking-wide">
            ✈️ UAM AUTHORITY CONTROL PANEL
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Flight: UAM-204 | Route: Hyderabad → Bangalore | ⏱ LIVE
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="px-4 py-1 rounded-full bg-emerald-600/20 text-emerald-400 text-sm">
            SAFE
          </span>
          <span className="text-sm text-gray-300">
            Confidence: <b className="text-white">82%</b>
          </span>
        </div>
      </div>

      {/* ================= MAIN GRID ================= */}
      <div className="grid grid-cols-12 gap-6">

        {/* ========== LEFT PANEL ========== */}
        <div className="col-span-4 flex flex-col gap-6">

          {/* 🔋 Battery Status */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-emerald-500/20">
            <h3 className="text-sm text-emerald-400 mb-4">
              🔋 BATTERY STATUS
            </h3>
            <div className="flex items-center gap-6">
              {/* 🔋 Circular Battery Gauge */}
              <div className="relative w-28 h-28">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    stroke="#1f2937"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="48"
                    stroke="#22c55e"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={
                      2 * Math.PI * 48 * (1 - 0.62) // 👈 62%
                    }
                    strokeLinecap="round"
                  />
                </svg>

                <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold">
                  62%
                </div>
              </div>

              <div className="text-sm space-y-2 text-gray-300">
                <p>Energy Required: <b className="text-white">41%</b></p>
                <p>Safety Margin: <b className="text-emerald-400">+21%</b></p>
                <p>Estimated Range: 68 km / 24 min</p>
              </div>
            </div>
          </div>

          {/* 📊 Confidence */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-blue-500/20">
            <h3 className="text-sm text-blue-400 mb-2">
              📊 FLIGHT CONFIDENCE
            </h3>
            <div className="text-5xl font-bold">82%</div>
            <p className="text-xs text-gray-400 mt-2">
              Based on battery margin, weather volatility, and diversion access.
            </p>
          </div>

          {/* 🌦️ Environment Inputs */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-blue-500/20">
            <h3 className="text-sm text-blue-400 mb-6">
              🌦️ ENVIRONMENT INPUTS
            </h3>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Wind Speed</span>
                  <span>{windSpeed} km/h</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={windSpeed}
                  onChange={(e) => setWindSpeed(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400">Altitude (m)</label>
                <input
                  type="number"
                  value={altitude}
                  onChange={(e) => setAltitude(Number(e.target.value))}
                  className="w-full mt-1 bg-slate-800 rounded-lg p-3"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400">Payload (kg)</label>
                <input
                  type="number"
                  value={payload}
                  onChange={(e) => setPayload(Number(e.target.value))}
                  className="w-full mt-1 bg-slate-800 rounded-lg p-3"
                />
              </div>
            </div>
          </div>

          {/* 🌬️ Flight Parameters */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-cyan-500/20">
            <h3 className="text-sm text-cyan-400 mb-5 tracking-wide">
              🌬️ FLIGHT PARAMETERS
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-800 rounded-xl p-4">
                <p className="text-xs text-gray-400">Wind</p>
                <p className="text-lg font-semibold">
                  {windSpeed} km/h
                </p>
                <p className="text-xs text-cyan-400">
                  Direction: {windDirection}
                </p>
              </div>

              <div className="bg-slate-800 rounded-xl p-4">
                <p className="text-xs text-gray-400">Payload</p>
                <p className="text-lg font-semibold">
                  {payload} kg
                </p>
              </div>

              <div className="bg-slate-800 rounded-xl p-4">
                <p className="text-xs text-gray-400">Altitude</p>
                <p className="text-lg font-semibold">
                  {altitude} m
                </p>
              </div>

              <div className="bg-slate-800 rounded-xl p-4 border border-red-500/30">
                <p className="text-xs text-gray-400">
                  Energy Drain Rate
                </p>
                <p className="text-lg font-semibold text-red-400">
                  {energyDrainRate} W/min
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* ========== MAP VIEW ========== */}
        {/* ========== MAP VIEW (ENHANCED ROUTING INTELLIGENCE) ========== */}
<div className="col-span-5 bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 relative">

<MapContainer
  center={[15.3, 79.2]}
  zoom={6}
  className="h-[520px] w-full"
>
  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

  {/* 🟦 Planned Route */}
  <Polyline positions={route} color="#3b82f6" weight={4} />

  {/* 🟧 Re-routed Path */}
  <Polyline
    positions={reroutedRoute}
    color="#f97316"
    weight={4}
    dashArray="8 8"
  />

  {/* 🟥 Emergency Diversion */}
  <Polyline
    positions={emergencyRoute}
    color="#ef4444"
    weight={5}
  />

  {/* ✈️ Aircraft Live Position */}
  <Marker position={aircraftPosition}>
    <Popup>
      ✈️ Aircraft Live<br />
      Battery: 62%
    </Popup>
  </Marker>

  {/* 🅷 Emergency Vertiport */}
  <Marker position={vertiport.position}>
    <Popup>{vertiport.name}</Popup>
  </Marker>

  {/* Start & Destination */}
  <Marker position={route[0]}>
    <Popup>Hyderabad (Start)</Popup>
  </Marker>

  <Marker position={route[route.length - 1]}>
    <Popup>Bangalore (Destination)</Popup>
  </Marker>

</MapContainer>

{/* 📍 MAP LEGEND */}
<div className="absolute bottom-4 left-4 bg-black/70 p-3 rounded text-xs space-y-1">
  <p className="text-blue-400">■ Planned Route</p>
  <p className="text-orange-400">■ Re-routed Path</p>
  <p className="text-red-400">■ Emergency Diversion</p>
  <p className="text-emerald-400">● Aircraft</p>
  <p className="text-gray-300">🅷 Vertiport</p>
</div>

</div>


        {/* ========== RIGHT PANEL ========== */}
        {/* ========== RIGHT PANEL — RISK & WEATHER INTELLIGENCE ========== */}
        <div className="col-span-3 flex flex-col gap-6">

          {/* 🌦️ WEATHER IMPACT CARD */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-cyan-500/30">
            <h3 className="text-sm text-cyan-400 mb-4 tracking-wide">
              🌦️ WEATHER IMPACT
            </h3>

            <p className="text-sm text-gray-300 mb-2">
              Wind Trend:
              <span className="ml-2 font-semibold text-yellow-400">
                {windSpeed > 20 ? "Increasing ↑" : "Stable →"}
              </span>
            </p>

            <p className="text-sm text-gray-300 mb-2">
              Wind Type:
              <span className={`ml-2 font-semibold ${windSpeed > 15 ? "text-red-400" : "text-emerald-400"
                }`}>
                {windSpeed > 15 ? "Headwind" : "Tailwind"}
              </span>
            </p>

            <p className="text-sm text-gray-400 mt-3">
              Predicted Battery Impact (next 10 min)
            </p>

            <p className="text-2xl font-bold text-orange-400">
              −{Math.min(15, Math.round(energyDrainRate / 20))}%
            </p>
          </div>

          {/* ⚠️ OPERATIONAL RISK INDEX */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-yellow-500/30">
            <h3 className="text-sm text-yellow-400 mb-4 tracking-wide">
              ⚠️ RISK INDEX
            </h3>

            <div className="flex items-center gap-3">
              <div
                className={`w-4 h-4 rounded-full ${energyDrainRate > 45
                  ? "bg-red-500"
                  : energyDrainRate > 30
                    ? "bg-yellow-400"
                    : "bg-emerald-500"
                  }`}
              />
              <span className="text-2xl font-bold">
                {energyDrainRate > 45
                  ? "HIGH"
                  : energyDrainRate > 30
                    ? "MEDIUM"
                    : "LOW"}
              </span>
            </div>

            <p className="text-xs text-gray-400 mt-3">
              Based on battery anomaly, weather severity, and terrain elevation
            </p>

            {/* 🚨 ALERTS & DECISIONS */}
            <div className="bg-slate-900 rounded-2xl p-6 border border-red-500/30">
              <h3 className="text-sm text-red-400 mb-4 tracking-wide">
                🚨 ALERTS & DECISIONS
              </h3>

              <div className="space-y-4 text-sm">

                {/* ⚠️ WARNING */}
                <div className="flex gap-3 items-start">
                  <span className="text-yellow-400 text-lg">⚠️</span>
                  <p className="text-gray-300">
                    <b className="text-yellow-400">Warning:</b>
                    Headwind increased by <b>22%</b>, causing higher energy drain.
                  </p>
                </div>

                {/* 🔁 ACTION */}
                <div className="flex gap-3 items-start">
                  <span className="text-blue-400 text-lg">🔁</span>
                  <p className="text-gray-300">
                    <b className="text-blue-400">Action Taken:</b>
                    Route recalculated to minimize exposure to high headwind zones.
                  </p>
                </div>

                {/* 🚨 EMERGENCY */}
                <div className="flex gap-3 items-start">
                  <span className="text-red-500 text-lg">🚨</span>
                  <p className="text-gray-300">
                    <b className="text-red-500">Emergency Option:</b>
                    Vertiport-B available at <b>2.1 km</b> if battery drops below safe margin.
                  </p>
                </div>

              </div>
            </div>

          </div>

          {/* 🔋 BATTERY TREND (UNCHANGED, STILL GOOD) */}
          <div className="bg-slate-900 rounded-2xl p-4 border border-slate-700">
            <h3 className="text-sm text-gray-400 mb-2">
              🔋 Battery Trend
            </h3>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={batteryData}>
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#22c55e"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

        </div>

      </div>
    </div>
  );
}


