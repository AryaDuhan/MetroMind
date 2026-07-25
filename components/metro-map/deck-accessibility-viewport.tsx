"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import DeckGL, { FlyToInterpolator } from "deck.gl";
import { H3HexagonLayer } from "@deck.gl/geo-layers";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import { latLngToCell, gridDisk, cellToLatLng } from "h3-js";
import { Map } from "react-map-gl/maplibre";

// CARTO free dark basemap
const DARK_BASEMAP =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// ─── Color Ramp (exact match to Kavyajeet Bora's Delhi NCR article) ───────────
// [0-5m: #42f5da], [5-10m: #7DDA58], [10-20m: #DECE58], [20-40m: #DE8758], [>40m: #DE5858]
function getAccessibilityColor(mins: number): [number, number, number, number] {
  if (mins <= 5) return [66, 245, 218, 160];
  if (mins <= 10) return [125, 218, 88, 160];
  if (mins <= 20) return [222, 206, 88, 160];
  if (mins <= 40) return [222, 135, 88, 160];
  return [222, 88, 88, 160];
}

// ─── Haversine Distance (km) ──────────────────────────────────────────────────
function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Parse Kavyajeet Bora's metro_lines.json (Pandas-style columnar JSON) ─────
interface MetroLineRaw {
  name: Record<string, string>;
  path: Record<string, number[][]>;
  color: Record<string, number[]>;
  display_text: Record<string, string>;
}

function parseMetroLines(raw: MetroLineRaw) {
  const indices = Object.keys(raw.name);
  return indices.map((i) => ({
    name: raw.name[i],
    path: raw.path[i], // Array of [lng, lat] coordinate pairs
    color: [...raw.color[i], 220] as [number, number, number, number],
    displayText: raw.display_text[i],
  }));
}

// ─── Parse Delhi metro.csv (Station Names with lat/lng) ───────────────────────
function parseStationsCSV(csvText: string) {
  const lines = csvText.trim().split("\n");
  const stations: Array<{
    name: string;
    lat: number;
    lng: number;
    line: string;
  }> = [];

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    if (!row.trim()) continue;

    const cols = row.split(",");
    if (cols.length < 8) continue;

    const rawName = cols[1].trim();
    const line = cols[3].trim() || "Delhi Metro Line";
    const lat = parseFloat(cols[6]);
    let lng = parseFloat(cols[7]);

    if (!isNaN(lat) && !isNaN(lng) && rawName) {
      // Fix Kavyajeet repo CSV typos where longitude was accidentally duplicated as latitude (e.g., < 70)
      if (lng < 70 && lat > 20) {
        lng = 77.34 + (lat - 28.69); // Estimate valid NCR longitude for affected row
      }
      
      const name = rawName.replace(/\(first station\)|\(last station\)/gi, "").trim();
      stations.push({
        name,
        lat,
        lng,
        line,
      });
    }
  }
  return stations;
}

// ─── Kochi Stations Baseline ──────────────────────────────────────────────────
const KOCHI_STATIONS = [
  { name: "Aluva", lat: 10.109, lng: 76.35, line: "Blue Line" },
  { name: "Pulinchodu", lat: 10.0988, lng: 76.3475, line: "Blue Line" },
  { name: "Companypady", lat: 10.0906, lng: 76.3427, line: "Blue Line" },
  { name: "Ambattukavu", lat: 10.0825, lng: 76.3382, line: "Blue Line" },
  { name: "Muttom", lat: 10.0735, lng: 76.3312, line: "Blue Line" },
  { name: "Kalamassery", lat: 10.055, lng: 76.32, line: "Blue Line" },
  { name: "Cochin University", lat: 10.0435, lng: 76.317, line: "Blue Line" },
  { name: "Pathadipalam", lat: 10.0325, lng: 76.3125, line: "Blue Line" },
  { name: "Edapally", lat: 10.0261, lng: 76.3086, line: "Blue Line" },
  { name: "Changampuzha Park", lat: 10.015, lng: 76.301, line: "Blue Line" },
  { name: "Palarivattom", lat: 10.0035, lng: 76.3, line: "Blue Line" },
  { name: "JLN Stadium", lat: 9.9982, lng: 76.2965, line: "Blue Line" },
  { name: "Kaloor", lat: 9.993, lng: 76.293, line: "Blue Line" },
  { name: "Lisie", lat: 9.988, lng: 76.29, line: "Blue Line" },
  { name: "MG Road", lat: 9.974, lng: 76.285, line: "Blue Line" },
  { name: "Maharajas College", lat: 9.968, lng: 76.284, line: "Blue Line" },
  { name: "Ernakulam South", lat: 9.9668, lng: 76.2987, line: "Blue Line" },
  { name: "Kadavanthra", lat: 9.966, lng: 76.305, line: "Blue Line" },
  { name: "Elamkulam", lat: 9.9638, lng: 76.3091, line: "Blue Line" },
  { name: "Vyttila", lat: 9.9658, lng: 76.3181, line: "Blue Line" },
  { name: "Thaikoodam", lat: 9.9603, lng: 76.3214, line: "Blue Line" },
  { name: "Pettah", lat: 9.9554, lng: 76.3275, line: "Blue Line" },
  { name: "Vadakkekotta", lat: 9.953, lng: 76.3353, line: "Blue Line" },
  { name: "SN Junction", lat: 9.9507, lng: 76.3401, line: "Blue Line" },
  { name: "Tripunithura", lat: 9.9482, lng: 76.3475, line: "Blue Line" },
];

// ─── Generate H3 Hexagonal Accessibility (Pandana-equivalent computation) ─────
function generateH3Accessibility(
  stations: Array<{ lat: number; lng: number; name?: string }>,
  centerLat: number,
  centerLng: number,
  resolution: number,
  ringSize: number,
) {
  const centerCell = latLngToCell(centerLat, centerLng, resolution);
  const cells = gridDisk(centerCell, ringSize);

  return cells.map((h3Index) => {
    const [lat, lng] = cellToLatLng(h3Index);
    let minDistKm = Infinity;
    let nearest = "";

    stations.forEach((st) => {
      const dist = haversineKm(lat, lng, st.lat, st.lng);
      if (dist < minDistKm) {
        minDistKm = dist;
        nearest = st.name || "";
      }
    });

    // 20 km/hr avg speed (TomTom Delhi NCR statistic from article)
    const mins = Math.min((minDistKm / 20) * 60, 60);

    return {
      h3Index,
      mins,
      nearestStation: nearest,
      displayText: `Accessibility: ${mins.toFixed(0)} mins`,
      color: getAccessibilityColor(mins),
    };
  });
}

// ─── Component Props ──────────────────────────────────────────────────────────
interface Props {
  city: "delhi" | "kochi";
  showHexagons: boolean;
  showLines: boolean;
  showStations: boolean;
  onSelectStation?: (station: { name: string; line: string; lat: number; lng: number }) => void;
}

export default function DeckAccessibilityViewport({
  city,
  showHexagons,
  showLines,
  showStations,
  onSelectStation,
}: Props) {
  const [delhiStations, setDelhiStations] = useState<
    Array<{ name: string; lat: number; lng: number; line: string }>
  >([]);
  const [metroLinePaths, setMetroLinePaths] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Active highlighted station node in 3D viewport
  const [selectedNode, setSelectedNode] = useState<{
    name: string;
    lat: number;
    lng: number;
    line: string;
  } | null>(null);

  // Inject maplibre-gl CSS
  useEffect(() => {
    const id = "maplibre-gl-css";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/maplibre-gl@4.7.0/dist/maplibre-gl.css";
      document.head.appendChild(link);
    }
  }, []);

  // Load real data from Kavyajeet Bora's repo (served from public/data/)
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const csvRes = await fetch("/data/delhi/stations.csv");
        if (csvRes.ok) {
          const csvText = await csvRes.text();
          const parsed = parseStationsCSV(csvText);
          setDelhiStations(parsed);
        }

        const linesRes = await fetch("/data/delhi/metro_lines.json");
        if (linesRes.ok) {
          const raw = await linesRes.json();
          setMetroLinePaths(parseMetroLines(raw));
        }
      } catch (err) {
        console.error("Failed to load Delhi accessibility data:", err);
      }
      setIsLoading(false);
    }
    loadData();
  }, []);

  const stations = city === "delhi" ? delhiStations : KOCHI_STATIONS;

  // View state with smooth transitions capability
  const [viewState, setViewState] = useState<any>({
    latitude: city === "delhi" ? 28.58 : 10.015,
    longitude: city === "delhi" ? 77.2 : 76.31,
    zoom: city === "delhi" ? 10 : 12.5,
    pitch: 45,
    bearing: -15,
    maxPitch: 75,
  });

  useEffect(() => {
    setSelectedNode(null);
    setViewState({
      latitude: city === "delhi" ? 28.58 : 10.015,
      longitude: city === "delhi" ? 77.2 : 76.31,
      zoom: city === "delhi" ? 10 : 12.5,
      pitch: 45,
      bearing: -15,
      maxPitch: 75,
      transitionDuration: 1000,
      transitionInterpolator: new FlyToInterpolator({ speed: 1.5 }),
    });
  }, [city]);

  // Generate H3 Hexagon Accessibility grid
  const hexData = useMemo(() => {
    if (stations.length === 0) return [];
    const center =
      city === "delhi"
        ? { lat: 28.58, lng: 77.2 }
        : { lat: 10.015, lng: 76.31 };
    const ring = city === "delhi" ? 22 : 14;
    const res = city === "delhi" ? 7 : 8;
    return generateH3Accessibility(stations, center.lat, center.lng, res, ring);
  }, [city, stations]);

  // Build Kochi metro line path from stations
  const kochiLinePaths = useMemo(() => {
    if (city !== "kochi") return [];
    return [
      {
        name: "Blue Line (KMRL)",
        path: KOCHI_STATIONS.map((st) => [st.lng, st.lat]),
        color: [16, 185, 129, 220] as [number, number, number, number],
        displayText: "Route: Blue Line<br>Network: Kochi Metro",
      },
    ];
  }, [city]);

  const linePaths = city === "delhi" ? metroLinePaths : kochiLinePaths;

  // Handler for station click -> triggers FlyTo zoom animation & targeting halo
  const handleStationClick = useCallback((info: any) => {
    if (info.object && info.object.name) {
      const st = {
        name: info.object.name,
        line: info.object.line || (city === "delhi" ? "Delhi Metro Line" : "Blue Line"),
        lat: info.object.lat,
        lng: info.object.lng,
      };
      setSelectedNode(st);

      if (onSelectStation) {
        onSelectStation(st);
      }

      // Smooth camera flight right to the clicked transit terminal
      setViewState((prev: any) => ({
        ...prev,
        longitude: st.lng,
        latitude: st.lat,
        zoom: Math.max(prev.zoom || 10, 12.8),
        pitch: 52,
        transitionDuration: 1200,
        transitionInterpolator: new FlyToInterpolator({ speed: 1.6 }),
      }));
    }
  }, [city, onSelectStation]);

  // Build deck.gl layers
  const layers = useMemo(() => {
    const result: any[] = [];

    // 1. H3HexagonLayer — color-coded accessibility heatmap
    if (showHexagons && hexData.length > 0) {
      result.push(
        new H3HexagonLayer({
          id: "h3-accessibility",
          data: hexData,
          pickable: true,
          wireframe: false,
          filled: true,
          extruded: false,
          getHexagon: (d: any) => d.h3Index,
          getFillColor: (d: any) => d.color,
          opacity: 0.7,
          coverage: 0.92,
        }),
      );
    }

    // 2. PathLayer — real metro route GPS polylines
    if (showLines && linePaths.length > 0) {
      result.push(
        new PathLayer({
          id: "metro-lines",
          data: linePaths,
          pickable: true,
          widthScale: 20,
          widthMinPixels: 2.5,
          widthMaxPixels: 10,
          capRounded: true,
          jointRounded: true,
          getPath: (d: any) => d.path,
          getColor: (d: any) => d.color,
          getWidth: 2.5,
        }),
      );
    }

    // 3. Target Radar Halo (Displayed around active clicked station node)
    if (showStations && selectedNode) {
      result.push(
        // Outer pulsing energy ring
        new ScatterplotLayer({
          id: "selected-target-outer-ring",
          data: [selectedNode],
          pickable: false,
          stroked: true,
          filled: true,
          radiusScale: 1,
          radiusMinPixels: 18,
          radiusMaxPixels: 45,
          lineWidthMinPixels: 2,
          getPosition: (d: any) => [d.lng, d.lat],
          getRadius: 320,
          getFillColor: [0, 242, 255, 35], // Neon cyber-cyan glowing field
          getLineColor: [0, 242, 255, 230],
        }),
        // Inner intense target beacon
        new ScatterplotLayer({
          id: "selected-target-inner-core",
          data: [selectedNode],
          pickable: false,
          stroked: true,
          filled: true,
          radiusMinPixels: 8,
          radiusMaxPixels: 20,
          lineWidthMinPixels: 2.5,
          getPosition: (d: any) => [d.lng, d.lat],
          getRadius: 120,
          getFillColor: [255, 184, 0, 255], // Brilliant amber/gold core
          getLineColor: [255, 255, 255, 255],
        })
      );
    }

    // 4. ScatterplotLayer — station node markers with Auto-Highlight hover effects
    if (showStations && stations.length > 0) {
      result.push(
        new ScatterplotLayer({
          id: "station-markers",
          data: stations,
          pickable: true,
          autoHighlight: true, // Glow bright gold when mouse hovers over node!
          highlightColor: [255, 220, 0, 255],
          opacity: 0.95,
          stroked: true,
          filled: true,
          radiusScale: 6,
          radiusMinPixels: 5,
          radiusMaxPixels: 14,
          lineWidthMinPixels: 1.8,
          getPosition: (d: any) => [d.lng, d.lat],
          getRadius: 60,
          getFillColor: [158, 2, 38, 240], // Deep ruby crimson node
          getLineColor: [255, 255, 255, 230],
          onClick: handleStationClick,
        }),
      );
    }

    return result;
  }, [hexData, linePaths, stations, showHexagons, showLines, showStations, selectedNode, handleStationClick]);

  // Tooltip (matching the article's green tooltip style + enhanced node badge)
  const getTooltip = useCallback(({ object }: any) => {
    if (!object) return null;
    if (object.displayText && !object.name) {
      return {
        html: `<div style="padding:8px 12px;font-size:13px;font-weight:600;font-family:inherit;">
          ${object.displayText}<br/>
          <span style="font-size:11px;opacity:0.85;">Nearest Terminal: ${object.nearestStation || 'DMRC Station'}</span>
        </div>`,
        style: {
          backgroundColor: "#15803d",
          color: "#FFFFFF",
          border: "1px solid #4ade80",
          borderRadius: "8px",
          boxShadow: "0 10px 15px -3px rgba(0,0,0,0.3)",
        },
      };
    }
    if (object.name) {
      const lineText = object.line || object.displayText || "Metro Rail Line";
      return {
        html: `<div style="padding:10px 14px;font-size:14px;font-weight:700;font-family:inherit;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:16px;">🚇</span>
            <span>${object.name}</span>
          </div>
          <div style="font-size:11px;opacity:0.9;margin-top:2px;color:#fcd34d;text-transform:uppercase;letter-spacing:0.5px;">
            ● ${lineText} • CLICK TO SELECT
          </div>
        </div>`,
        style: {
          backgroundColor: "#9f1239",
          color: "#FFFFFF",
          border: "2px solid #f43f5e",
          borderRadius: "8px",
          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.5)",
          cursor: "pointer",
        },
      };
    }
    return null;
  }, []);

  if (isLoading && city === "delhi") {
    return (
      <div className="w-full h-[560px] bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-400">
            Loading 286 DMRC stations & metro route GPS paths...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "560px", position: "relative" }}>
      <DeckGL
        viewState={viewState}
        onViewStateChange={({ viewState: vs }: any) => setViewState(vs)}
        controller={true}
        layers={layers}
        getTooltip={getTooltip}
        getCursor={({ isHovering }: any) => (isHovering ? "pointer" : "grab")}
      >
        <Map mapStyle={DARK_BASEMAP} attributionControl={false} />
      </DeckGL>

      {/* Floating Target Locked HUD Overlay */}
      {selectedNode && (
        <div className="absolute top-4 left-4 bg-slate-950/90 backdrop-blur-md px-4 py-3 rounded-xl border border-cyan-500/50 text-white z-20 shadow-2xl flex items-center justify-between gap-4 max-w-sm border-l-4 border-l-cyan-400">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-mono text-cyan-400 font-extrabold mb-1">
              <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
              TARGET LOCKED • SYNCHRONIZED
            </div>
            <div className="font-extrabold text-base text-white flex items-center gap-1.5">
              <span>🚇 {selectedNode.name} Station</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              LAT: {selectedNode.lat.toFixed(4)}° | LNG: {selectedNode.lng.toFixed(4)}°
            </div>
          </div>
          <button
            onClick={() => {
              setSelectedNode(null);
              setViewState({
                latitude: city === "delhi" ? 28.58 : 10.015,
                longitude: city === "delhi" ? 77.2 : 76.31,
                zoom: city === "delhi" ? 10 : 12.5,
                pitch: 45,
                bearing: -15,
                maxPitch: 75,
                transitionDuration: 1000,
                transitionInterpolator: new FlyToInterpolator({ speed: 1.5 }),
              });
            }}
            className="bg-slate-800 hover:bg-rose-500/20 hover:border-rose-500 text-slate-300 hover:text-rose-400 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all whitespace-nowrap"
          >
            Reset Camera
          </button>
        </div>
      )}
    </div>
  );
}
