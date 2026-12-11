"use client";

import React, { useEffect, useRef, useCallback } from "react";
import L from "@/utils/leafletFix";
import "leaflet/dist/leaflet.css";

interface ReportMapProps {
  center: [number, number];
  zoom?: number;
  mode: "studyArea" | "groundwaterStorage" | "rechargePotential" | "watershed" | "marSuitability" | "droughtRisk" | "compositeRisk";
  data?: Record<string, number | string | any[]>;
  height?: number;
  cityName?: string;
}

/* GEE-style irregular polygon around a point */
const genPoly = (lat: number, lon: number, scale = 1, seed = 0): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i * 2 * Math.PI) / 12;
    const noise = Math.sin(seed + i * 2.7) * 0.15 + Math.cos(seed * 0.5 + i * 1.3) * 0.1;
    const r = (0.35 + noise) * scale;
    pts.push([lat + r * Math.cos(a), lon + r * Math.sin(a) * 1.2]);
  }
  return pts;
};

/* Generate sub-zone polygons radiating outward from center */
const genZones = (lat: number, lon: number, count: number, seed: number): [number, number][][] =>
  Array.from({ length: count }, (_, i) => {
    const offset = ((i - Math.floor(count / 2)) * 0.12);
    const sub = genPoly(lat + offset * Math.cos(seed + i), lon + offset * Math.sin(seed + i), 0.25 + i * 0.08, seed + i * 3);
    return sub;
  });

const LEGENDS: Record<string, { items: { color: string; label: string }[]; title: string }> = {
  studyArea: { title: "Study Area", items: [{ color: "#3B82F6", label: "City Center" }, { color: "#14B8A6", label: "Watershed Boundary" }, { color: "#F59E0B", label: "Monitoring Zone" }] },
  groundwaterStorage: { title: "GW Storage Anomaly", items: [{ color: "#22C55E", label: "Gain Zone" }, { color: "#EAB308", label: "Stable Zone" }, { color: "#EF4444", label: "Loss Zone" }] },
  rechargePotential: { title: "Recharge Potential", items: [{ color: "#059669", label: "Very High" }, { color: "#22C55E", label: "High" }, { color: "#EAB308", label: "Moderate" }, { color: "#F97316", label: "Low" }, { color: "#EF4444", label: "Very Low" }] },
  watershed: { title: "Watershed Network", items: [{ color: "#3B82F6", label: "Main Stream" }, { color: "#06B6D4", label: "Tributaries" }, { color: "#14B8A620", label: "Watershed Boundary" }, { color: "#8B5CF6", label: "Sub-watersheds" }] },
  marSuitability: { title: "MAR Sites", items: [{ color: "#3B82F6", label: "Check Dam" }, { color: "#14B8A6", label: "Percolation Tank" }, { color: "#F59E0B", label: "Recharge Shaft" }, { color: "#8B5CF6", label: "Injection Well" }, { color: "#22C55E", label: "Farm Pond" }] },
  droughtRisk: { title: "Drought Risk", items: [{ color: "#22C55E", label: "Normal" }, { color: "#EAB308", label: "Moderate" }, { color: "#F97316", label: "Severe" }, { color: "#EF4444", label: "Extreme" }] },
  compositeRisk: { title: "HIGDSS Risk", items: [{ color: "#22C55E", label: "Low Risk" }, { color: "#EAB308", label: "Moderate Risk" }, { color: "#F97316", label: "High Risk" }, { color: "#EF4444", label: "Critical Risk" }] }
};

/** Draw mode-specific overlays onto a layer group */
function drawOverlays(group: L.LayerGroup, center: [number, number], mode: string, data: Record<string, any>, cityName: string) {
  group.clearLayers();
  const [lat, lon] = center;
  const seed = Math.abs(lat * 7.3 + lon * 3.1);
  const gwStorage = Number(data.gwStorage ?? -8);
  const spi = Number(data.spi ?? 0);
  const overallRisk = Number(data.overallRisk ?? 50);

  if (mode === "studyArea") {
    L.circleMarker(center, { radius: 8, color: "#3B82F6", fillColor: "#3B82F6", fillOpacity: 0.9, weight: 2 }).addTo(group).bindPopup(`<b>${cityName || "Study Area"}</b><br/>Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`);
    const boundary = genPoly(lat, lon, 1.2, seed);
    L.polygon(boundary, { color: "#14B8A6", weight: 2, fillColor: "#14B8A6", fillOpacity: 0.08, dashArray: "8 4" }).addTo(group);
    L.circle(center, { radius: 15000, color: "#F59E0B", weight: 1.5, fillColor: "#F59E0B", fillOpacity: 0.06, dashArray: "5 3" }).addTo(group);
    for (let i = -2; i <= 2; i++) {
      L.polyline([[lat + i * 0.1, lon - 0.5], [lat + i * 0.1, lon + 0.5]], { color: "#ffffff10", weight: 0.5 }).addTo(group);
      L.polyline([[lat - 0.5, lon + i * 0.1], [lat + 0.5, lon + i * 0.1]], { color: "#ffffff10", weight: 0.5 }).addTo(group);
    }
  } else if (mode === "groundwaterStorage") {
    const zones = genZones(lat, lon, 3, seed);
    const colors = gwStorage < -10 ? ["#EF4444", "#EAB308", "#EF4444"] : gwStorage < -5 ? ["#EAB308", "#22C55E", "#EF4444"] : ["#22C55E", "#22C55E", "#EAB308"];
    const labels = gwStorage < -10 ? ["Loss Zone", "Stable Zone", "Loss Zone"] : gwStorage < -5 ? ["Stable Zone", "Gain Zone", "Loss Zone"] : ["Gain Zone", "Gain Zone", "Stable Zone"];
    zones.forEach((z, i) => {
      L.polygon(z, { color: colors[i], weight: 1.5, fillColor: colors[i], fillOpacity: 0.25 }).addTo(group).bindPopup(`<b>${labels[i]}</b><br/>GW Anomaly: ${(gwStorage + (i - 1) * 3).toFixed(1)} cm`);
    });
    L.circleMarker(center, { radius: 5, color: "#fff", fillColor: "#fff", fillOpacity: 1, weight: 1 }).addTo(group);
  } else if (mode === "rechargePotential") {
    const zoneColors = ["#059669", "#22C55E", "#EAB308", "#F97316", "#EF4444"];
    const zoneLabels = ["Very High", "High", "Moderate", "Low", "Very Low"];
    const rechargeZones = data.rechargeZones as any[] ?? [];
    const zones = genZones(lat, lon, 5, seed + 10);
    zones.forEach((z, i) => {
      const area = rechargeZones[i]?.area ?? (20 - i * 3);
      L.polygon(z, { color: zoneColors[i], weight: 1.5, fillColor: zoneColors[i], fillOpacity: 0.3 }).addTo(group).bindPopup(`<b>${zoneLabels[i]} Recharge</b><br/>Area: ${area}%`);
    });
    L.circleMarker(center, { radius: 4, color: "#fff", fillColor: "#fff", fillOpacity: 1, weight: 1 }).addTo(group);
  } else if (mode === "watershed") {
    const wsBoundary = genPoly(lat, lon, 1.3, seed + 20);
    L.polygon(wsBoundary, { color: "#14B8A6", weight: 2, fillColor: "#14B8A6", fillOpacity: 0.08, dashArray: "10 5" }).addTo(group);
    const streamPts: [number, number][] = Array.from({ length: 8 }, (_, i) => [lat - 0.3 + i * 0.08 + Math.sin(seed + i) * 0.02, lon - 0.15 + i * 0.04 + Math.cos(seed + i * 1.5) * 0.03]);
    L.polyline(streamPts, { color: "#3B82F6", weight: 3, opacity: 0.9 }).addTo(group);
    for (let t = 0; t < 4; t++) {
      const base = streamPts[t * 2] || streamPts[0];
      const trib: [number, number][] = Array.from({ length: 4 }, (_, i) => [base[0] + (i * 0.04) * Math.cos(seed + t * 2), base[1] + (i * 0.05) * Math.sin(seed + t * 1.5)]);
      L.polyline(trib, { color: "#06B6D4", weight: 1.5, opacity: 0.7 }).addTo(group);
    }
    const subWs = genZones(lat, lon, 3, seed + 30);
    subWs.forEach((z) => L.polygon(z, { color: "#8B5CF6", weight: 1, fillColor: "#8B5CF6", fillOpacity: 0.1, dashArray: "4 4" }).addTo(group));
    L.circleMarker(center, { radius: 5, color: "#fff", fillColor: "#3B82F6", fillOpacity: 1, weight: 2 }).addTo(group);
  } else if (mode === "marSuitability") {
    const marTypes = [
      { name: "Check Dam", color: "#3B82F6", offset: [0.08, -0.06] },
      { name: "Percolation Tank", color: "#14B8A6", offset: [-0.05, 0.08] },
      { name: "Recharge Shaft", color: "#F59E0B", offset: [0.06, 0.07] },
      { name: "Injection Well", color: "#8B5CF6", offset: [-0.07, -0.04] },
      { name: "Farm Pond", color: "#22C55E", offset: [0.02, -0.09] }
    ];
    const boundary = genPoly(lat, lon, 0.8, seed);
    L.polygon(boundary, { color: "#94A3B8", weight: 1.5, fillColor: "#94A3B8", fillOpacity: 0.05, dashArray: "6 3" }).addTo(group);
    marTypes.forEach((m, i) => {
      const pos: [number, number] = [lat + m.offset[0] + Math.sin(seed + i) * 0.02, lon + m.offset[1] + Math.cos(seed + i) * 0.02];
      L.circleMarker(pos, { radius: 8, color: m.color, fillColor: m.color, fillOpacity: 0.8, weight: 2 }).addTo(group).bindPopup(`<b>${m.name}</b><br/>Recommended Site`);
      L.circle(pos, { radius: 3000, color: m.color, weight: 0.5, fillColor: m.color, fillOpacity: 0.08 }).addTo(group);
    });
  } else if (mode === "droughtRisk") {
    const severity = spi < -1.5 ? 3 : spi < -1 ? 2 : spi < -0.5 ? 1 : 0;
    const dColors = ["#22C55E", "#EAB308", "#F97316", "#EF4444"];
    const dLabels = ["Normal", "Moderate", "Severe", "Extreme"];
    const zones = genZones(lat, lon, 4, seed + 40);
    zones.forEach((z, i) => {
      const zSev = Math.min(3, Math.max(0, severity + (i === 0 ? -1 : i === 3 ? 1 : 0)));
      L.polygon(z, { color: dColors[zSev], weight: 1.5, fillColor: dColors[zSev], fillOpacity: 0.25 }).addTo(group).bindPopup(`<b>${dLabels[zSev]} Drought</b>`);
    });
    L.circleMarker(center, { radius: 5, color: "#fff", fillColor: dColors[severity], fillOpacity: 1, weight: 2 }).addTo(group);
  } else if (mode === "compositeRisk") {
    const riskLevel = overallRisk > 70 ? 3 : overallRisk > 50 ? 2 : overallRisk > 30 ? 1 : 0;
    const rColors = ["#22C55E", "#EAB308", "#F97316", "#EF4444"];
    const rLabels = ["Low", "Moderate", "High", "Critical"];
    const mainZone = genPoly(lat, lon, 0.9, seed + 50);
    L.polygon(mainZone, { color: rColors[riskLevel], weight: 2, fillColor: rColors[riskLevel], fillOpacity: 0.2 }).addTo(group);
    const subZones = genZones(lat, lon, 3, seed + 55);
    subZones.forEach((z, i) => {
      const subRisk = Math.min(3, Math.max(0, riskLevel + (i - 1)));
      L.polygon(z, { color: rColors[subRisk], weight: 1, fillColor: rColors[subRisk], fillOpacity: 0.15 }).addTo(group).bindPopup(`<b>${rLabels[subRisk]} Risk Zone</b><br/>Score: ${Math.round(overallRisk + (i - 1) * 10)}`);
    });
    L.circleMarker(center, { radius: 6, color: "#fff", fillColor: rColors[riskLevel], fillOpacity: 1, weight: 2 }).addTo(group).bindPopup(`<b>${cityName}</b><br/>Risk: ${rLabels[riskLevel]} (${Math.round(overallRisk)})`);
  }
}

export default function ReportMapPanel({ center, zoom = 11, mode, data = {}, height = 280, cityName = "" }: ReportMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroup = useRef<L.LayerGroup | null>(null);

  // Track previous values to avoid unnecessary updates
  const prevCenter = useRef<string>("");
  const prevMode = useRef<string>("");
  const prevDataKey = useRef<string>("");
  const prevCityName = useRef<string>("");

  // Serialize data for comparison (only numeric/string values matter)
  const dataKey = JSON.stringify(data, (_, v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v));

  // Initialize map ONCE
  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) return; // Already initialized

    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: false,
      scrollWheelZoom: true,
      dragging: true,
      doubleClickZoom: true,
      touchZoom: true
    }).setView(center, zoom);

    // Satellite tiles
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18 }).addTo(map);
    // Label overlay
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png", { maxZoom: 18, opacity: 0.7 }).addTo(map);

    overlayGroup.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Draw initial overlays
    drawOverlays(overlayGroup.current, center, mode, data, cityName);
    prevCenter.current = `${center[0]},${center[1]}`;
    prevMode.current = mode;
    prevDataKey.current = dataKey;
    prevCityName.current = cityName;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        overlayGroup.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update overlays when center, mode, data, or cityName ACTUALLY change (by value)
  useEffect(() => {
    if (!mapRef.current || !overlayGroup.current) return;

    const centerKey = `${center[0]},${center[1]}`;
    const centerChanged = centerKey !== prevCenter.current;
    const modeChanged = mode !== prevMode.current;
    const dataChanged = dataKey !== prevDataKey.current;
    const cityChanged = cityName !== prevCityName.current;

    if (!centerChanged && !modeChanged && !dataChanged && !cityChanged) return;

    // Only pan map if center actually changed
    if (centerChanged) {
      mapRef.current.setView(center, zoom, { animate: true, duration: 0.5 });
    }

    // Redraw overlays
    drawOverlays(overlayGroup.current, center, mode, data, cityName);

    prevCenter.current = centerKey;
    prevMode.current = mode;
    prevDataKey.current = dataKey;
    prevCityName.current = cityName;
  }, [center, zoom, mode, dataKey, cityName, data]);

  const legend = LEGENDS[mode];

  return (
    <div className="relative rounded-lg overflow-hidden border border-white/10">
      <div ref={containerRef} style={{ height, width: "100%" }} />
      {legend && (
        <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm rounded-lg p-2 border border-white/10 z-[1000]">
          <div className="text-[9px] font-bold text-slate-300 uppercase mb-1">{legend.title}</div>
          {legend.items.map((item, i) => (
            <div key={i} className="flex items-center gap-1.5 text-[9px] text-slate-400">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
              {item.label}
            </div>
          ))}
        </div>
      )}
      <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-sm rounded px-2 py-1 border border-white/10 z-[1000]">
        <span className="text-[9px] text-slate-400">{cityName} — {legend?.title}</span>
      </div>
    </div>
  );
}
