"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useStore } from "@/store/useStore";
import {
  Layers, MapPin, Eye, Compass, Info, ShieldAlert, CheckCircle, AlertTriangle,
  ChevronRight, Database, Droplets, Leaf, CloudRain, Sun, Thermometer, Wind,
  Satellite, Waves, Mountain, Target, Activity, Globe, BrainCircuit,
  Sparkles, TrendingUp, TrendingDown, X, Zap, BarChart2, CircleDot, Search, Loader2,
  RefreshCw
} from "lucide-react";
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts";
import dynamic from "next/dynamic";

const MapComponent = dynamic(() => import("@/components/MapComponent"), { ssr: false });
import CitySearch from "@/components/CitySearch";

type OverlayMode = "none" | "rechargePotential" | "vulnerability" | "watershed"
  | "temperature" | "rainfall" | "humidity" | "wind" | "solar"
  | "ndvi" | "soilMoisture" | "lst" | "surfaceWater" | "evapotranspiration";

// ─── District Intelligence Database ───
const districtsData = [
  { name: "Jaisalmer, Rajasthan", lat: 26.9157, lon: 70.9083, risk: "Critical", score: 92, level: 9.38, quality: "Saline (TDS 820)",
    temp: 35.6, rain: 1.2, humidity: 22, gwStorage: -22.5, rechargeScore: 15, ndvi: 0.15, surfaceWater: 0.8, droughtRisk: "Severe", aiForcast: "-0.82m" },
  { name: "Banaskantha, Gujarat", lat: 24.2384, lon: 72.4346, risk: "Critical", score: 88, level: 10.45, quality: "Good",
    temp: 33.8, rain: 3.4, humidity: 35, gwStorage: -18.2, rechargeScore: 22, ndvi: 0.22, surfaceWater: 1.2, droughtRisk: "High", aiForcast: "-0.65m" },
  { name: "Delhi West, NCR", lat: 28.6139, lon: 77.2090, risk: "Critical", score: 85, level: 9.22, quality: "Hard (TDS 680)",
    temp: 33.4, rain: 2.1, humidity: 41, gwStorage: -28.4, rechargeScore: 18, ndvi: 0.28, surfaceWater: 1.5, droughtRisk: "High", aiForcast: "-0.91m" },
  { name: "Ahmedabad, Gujarat", lat: 23.0225, lon: 72.5714, risk: "High", score: 78, level: 14.36, quality: "Excellent",
    temp: 32.1, rain: 5.2, humidity: 48, gwStorage: -12.5, rechargeScore: 38, ndvi: 0.35, surfaceWater: 1.8, droughtRisk: "Moderate", aiForcast: "-0.32m" },
  { name: "Lucknow, UP", lat: 26.8467, lon: 80.9462, risk: "Moderate", score: 55, level: 13.91, quality: "Poor (pH 6.2)",
    temp: 31.5, rain: 3.4, humidity: 52, gwStorage: -8.5, rechargeScore: 45, ndvi: 0.42, surfaceWater: 2.4, droughtRisk: "Mild", aiForcast: "-0.18m" },
  { name: "Hamirpur, HP", lat: 31.6862, lon: 76.5212, risk: "Low", score: 18, level: 18.45, quality: "Excellent",
    temp: 25.8, rain: 14.2, humidity: 65, gwStorage: 2.5, rechargeScore: 82, ndvi: 0.58, surfaceWater: 4.2, droughtRisk: "Low", aiForcast: "+0.35m" },
  { name: "Chennai South, TN", lat: 13.0827, lon: 80.2707, risk: "High", score: 72, level: 12.05, quality: "Brackish",
    temp: 30.5, rain: 8.5, humidity: 72, gwStorage: -15.2, rechargeScore: 35, ndvi: 0.32, surfaceWater: 2.8, droughtRisk: "Moderate", aiForcast: "-0.42m" },
  { name: "Bhopal, MP", lat: 23.2599, lon: 77.4126, risk: "Low", score: 24, level: 14.12, quality: "Good",
    temp: 30.2, rain: 8.5, humidity: 55, gwStorage: -5.2, rechargeScore: 62, ndvi: 0.48, surfaceWater: 3.5, droughtRisk: "Low", aiForcast: "+0.12m" },
  { name: "Roorkee, Uttarakhand", lat: 29.8543, lon: 77.8880, risk: "Low", score: 15, level: 18.92, quality: "Excellent",
    temp: 29.5, rain: 12.8, humidity: 62, gwStorage: 1.8, rechargeScore: 85, ndvi: 0.55, surfaceWater: 5.1, droughtRisk: "Low", aiForcast: "+0.42m" },
  { name: "Guwahati, Assam", lat: 26.1445, lon: 91.7362, risk: "Low", score: 12, level: 19.85, quality: "Excellent",
    temp: 28.2, rain: 18.5, humidity: 78, gwStorage: 5.2, rechargeScore: 92, ndvi: 0.62, surfaceWater: 8.5, droughtRisk: "Low", aiForcast: "+0.55m" }
];

export default function GisAnalytics() {
  const {
    stations, selectedStation, customLocation: storeCustomLocation, setCustomLocation: setStoreCustomLocation,
    geeHistory, geeLoading, fetchGeeData,
    smapData, smapLoading, fetchSmapData,
    graceData, graceLoading, fetchGraceData,
    nasaData, nasaLoading, fetchNasaPower
  } = useStore();

  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [overlayMode, setOverlayMode] = useState<OverlayMode>("none");
  const [activeLayers, setActiveLayers] = useState({
    stations: true,
    boundaries: true,
    rivers: false,
    waterQuality: false,
    groundwaterIndex: true,
    heatmaps: false,
  });
  const [selectedDistrict, setSelectedDistrict] = useState("Ahmedabad, Gujarat");
  const [basemapStyle, setBasemapStyle] = useState<"satellite" | "dark">("satellite");
  const [mounted, setMounted] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [nasaLiveData, setNasaLiveData] = useState<Record<string, number> | null>(null);
  const [nasaFetching, setNasaFetching] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const toggleLayer = (layerName: keyof typeof activeLayers) => {
    setActiveLayers(prev => ({ ...prev, [layerName]: !prev[layerName] }));
  };

  const currentDistrict = districtsData.find(d => d.name === selectedDistrict) || districtsData[3];

  // Active location: custom search or selected station or selected district
  const activeLocation = useMemo(() => {
    if (storeCustomLocation) {
      return { lat: storeCustomLocation.latitude, lon: storeCustomLocation.longitude, name: storeCustomLocation.name };
    }
    const station = stations.find(s => s.station_id === selectedStation);
    if (station && station.station_id !== "GW001") {
      return { lat: station.latitude, lon: station.longitude, name: station.location };
    }
    return { lat: currentDistrict.lat, lon: currentDistrict.lon, name: currentDistrict.name };
  }, [storeCustomLocation, selectedStation, selectedDistrict, stations, currentDistrict]);

  // ─── Fetch satellite data when location changes ───
  const fetchAllData = useCallback(async (lat: number, lon: number, name: string) => {
    fetchGeeData(name, lat, lon);
    fetchSmapData(lat, lon);
    fetchGraceData(lat, lon);
    fetchNasaPower(lat, lon);

    // Also fetch direct NASA POWER data for real-time display
    setNasaFetching(true);
    try {
      const end = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const start = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10).replace(/-/g, "");
      const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,RH2M,WS2M,ALLSKY_SFC_SW_DWN&community=RE&longitude=${lon}&latitude=${lat}&start=${start}&end=${end}&format=JSON`;
      const res = await fetch(url);
      const data = await res.json();
      if (data?.properties?.parameter) {
        const params = data.properties.parameter;
        const getLatest = (obj: Record<string, number>) => {
          const vals = Object.values(obj).filter(v => v !== -999);
          return vals.length > 0 ? vals[vals.length - 1] : null;
        };
        setNasaLiveData({
          temperature: getLatest(params.T2M) ?? currentDistrict.temp,
          rainfall: getLatest(params.PRECTOTCORR) ?? currentDistrict.rain,
          humidity: getLatest(params.RH2M) ?? currentDistrict.humidity,
          wind: getLatest(params.WS2M) ?? 3.5,
          solar: getLatest(params.ALLSKY_SFC_SW_DWN) ?? 5.2,
        });
      }
    } catch {
      setNasaLiveData(null);
    } finally {
      setNasaFetching(false);
    }
  }, [fetchGeeData, fetchSmapData, fetchGraceData, fetchNasaPower, currentDistrict]);

  useEffect(() => {
    if (!mounted) return;
    fetchAllData(activeLocation.lat, activeLocation.lon, activeLocation.name);
  }, [mounted, activeLocation.lat, activeLocation.lon, activeLocation.name, fetchAllData]);

  // Sync nasaLiveData if store nasaData updates
  useEffect(() => {
    if (nasaData?.latest) {
      setNasaLiveData({
        temperature: nasaData.latest.temperature ?? currentDistrict.temp,
        rainfall: nasaData.latest.rainfall ?? currentDistrict.rain,
        humidity: nasaData.latest.humidity ?? currentDistrict.humidity,
        wind: nasaData.latest.wind_speed ?? 3.5,
        solar: nasaData.latest.solar_radiation ?? 5.2,
      });
    }
  }, [nasaData, currentDistrict]);

  // ─── District Select Handler ───
  const handleDistrictSelect = (name: string) => {
    setSelectedDistrict(name);
    setStoreCustomLocation(null);  // Clear custom search so map snaps to district
  };

  const handleSelectStation = (stationId: string) => {
    const matched = stations.find(s => s.station_id === stationId);
    if (matched) {
      const district = districtsData.find(d => d.name.includes(matched.location.split(",")[0]));
      if (district) {
        handleDistrictSelect(district.name);
      } else {
        useStore.getState().setSelectedStation(stationId);
      }
    }
  };

  // ─── Computed Satellite Values (reactive to store changes) ───
  const latestGee = geeHistory[geeHistory.length - 1];
  const liveTemp = nasaLiveData?.temperature ?? currentDistrict.temp;
  const liveRain = nasaLiveData?.rainfall ?? currentDistrict.rain;
  const liveHumidity = nasaLiveData?.humidity ?? currentDistrict.humidity;
  const liveWind = nasaLiveData?.wind ?? 3.5;
  const liveSolar = nasaLiveData?.solar ?? 5.2;
  const liveNdvi = latestGee?.ndvi ?? currentDistrict.ndvi;
  const liveSoilMoisture = (latestGee?.soil_moisture ?? currentDistrict.humidity * 0.005) * 100;
  const liveGrace = latestGee?.grace_gw_storage ?? currentDistrict.gwStorage;
  const liveSmapSurface = smapData?.surface_moisture ?? (currentDistrict.humidity * 0.45);
  const liveSmapRoot = smapData?.root_zone_moisture ?? (currentDistrict.humidity * 0.38);
  const liveGraceAnomaly = graceData?.storage_anomaly ?? liveGrace;
  const liveSurfaceWater = latestGee?.surface_water ?? currentDistrict.surfaceWater;

  const isLoading = geeLoading || smapLoading || graceLoading || nasaFetching;

  // ─── Radar chart data ───
  const radarData = useMemo(() => [
    { metric: "Rainfall", value: Math.min(100, liveRain * 5), fullMark: 100 },
    { metric: "Soil M.", value: Math.min(100, liveSoilMoisture), fullMark: 100 },
    { metric: "NDVI", value: Math.min(100, liveNdvi * 100), fullMark: 100 },
    { metric: "Recharge", value: currentDistrict.rechargeScore, fullMark: 100 },
    { metric: "GW Health", value: Math.max(0, Math.min(100, 100 + liveGrace * 2)), fullMark: 100 },
    { metric: "Srf. Water", value: Math.min(100, liveSurfaceWater * 10), fullMark: 100 }
  ], [liveRain, liveSoilMoisture, liveNdvi, currentDistrict.rechargeScore, liveGrace, liveSurfaceWater]);

  // ─── Hydrological Intelligence Layer Score ───
  const hydroIntelScore = useMemo(() => {
    const r = Math.min(100, liveRain * 5);
    const sm = Math.min(100, liveSoilMoisture);
    const gw = Math.max(0, Math.min(100, 100 + liveGrace * 2));
    const nd = Math.min(100, liveNdvi * 100);
    const sw = Math.min(100, liveSurfaceWater * 10);
    return Math.round(r * 0.25 + sm * 0.2 + gw * 0.25 + nd * 0.15 + sw * 0.15);
  }, [liveRain, liveSoilMoisture, liveGrace, liveNdvi, liveSurfaceWater]);

  const getHydroLabel = (s: number) => {
    if (s >= 70) return { label: "Healthy", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" };
    if (s >= 45) return { label: "Moderate", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" };
    return { label: "Critical", color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20" };
  };

  const getAiInsight = () => {
    if (currentDistrict.score >= 80) return "Severe groundwater depletion detected. Immediate intervention: reduce extraction, deploy MAR (Managed Aquifer Recharge) structures, enforce pumping regulations.";
    if (currentDistrict.score >= 60) return "Elevated groundwater stress. Recommended: increase percolation ponds, promote rainwater harvesting, monitor extraction wells quarterly.";
    if (currentDistrict.score >= 30) return "Moderate conditions. Continue seasonal monitoring. Maintain existing recharge structures. Monitor GRACE trends for early-warning signals.";
    return "Aquifer conditions stable. Water levels above regional baseline. Continue routine monitoring and maintain current conservation protocols.";
  };

  if (!mounted) return null;

  const hydroLabel = getHydroLabel(hydroIntelScore);
  const mapCenter: [number, number] = [activeLocation.lat, activeLocation.lon];
  const mapLocationName = activeLocation.name;

  return (
    <div className="space-y-5">

      {/* ═══ HEADER ═══ */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            GIS Spatial Analytics Dashboard
          </h2>
          <p className="text-xs text-slate-400">NASA · SMAP · GRACE · Google Earth Engine · ISRO Bhuvan · AI Hydrology</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { l: "NASA", c: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
            { l: "GEE", c: "bg-green-500/10 text-green-400 border-green-500/20" },
            { l: "ISRO", c: "bg-orange-500/10 text-orange-400 border-orange-500/20" },
            { l: "AI", c: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
          ].map(b => (
            <span key={b.l} className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider border ${b.c}`}>{b.l}</span>
          ))}
          {isLoading && <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />}
          <div className="flex bg-slate-900 border border-slate-800 p-0.5 rounded-lg ml-1">
            <button onClick={() => setViewMode("2d")}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1 ${viewMode === "2d" ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-white"}`}>
              <Compass className="w-3.5 h-3.5" /> 2D Map
            </button>
            <button onClick={() => setViewMode("3d")}
              className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1 ${viewMode === "3d" ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-white"}`}>
              <Mountain className="w-3.5 h-3.5" /> 3D Terrain
            </button>
          </div>
        </div>
      </div>

      <div className="w-full max-w-lg">
        <CitySearch />
      </div>
      {storeCustomLocation && (
        <div className="flex items-center gap-2 text-xs -mt-2">
          <MapPin className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-slate-400">Live satellite data for:</span>
          <strong className="text-white">{storeCustomLocation.name}</strong>
          <span className="text-slate-600">({storeCustomLocation.latitude.toFixed(4)}, {storeCustomLocation.longitude.toFixed(4)})</span>
          {nasaLiveData && <span className="text-[9px] px-1.5 py-0.5 rounded bg-green-500/10 border border-green-500/20 text-green-400 font-bold">NASA POWER ✓</span>}
        </div>
      )}

      {/* ═══ LIVE DATA STRIP (shows after search) ═══ */}
      {(nasaLiveData || nasaData) && (
        <div className="grid grid-cols-5 gap-3">
          {[
            { label: "Temperature", value: `${liveTemp.toFixed(1)}°C`, icon: Thermometer, color: "text-orange-400", border: "border-orange-500/20" },
            { label: "Rainfall", value: `${liveRain.toFixed(1)} mm`, icon: CloudRain, color: "text-blue-400", border: "border-blue-500/20" },
            { label: "Humidity", value: `${liveHumidity.toFixed(0)}%`, icon: Droplets, color: "text-emerald-400", border: "border-emerald-500/20" },
            { label: "Wind Speed", value: `${liveWind.toFixed(1)} m/s`, icon: Wind, color: "text-sky-400", border: "border-sky-500/20" },
            { label: "Solar Radiation", value: `${liveSolar.toFixed(1)} kWh`, icon: Sun, color: "text-amber-400", border: "border-amber-500/20" },
          ].map(item => {
            const Icon = item.icon;
            return (
              <div key={item.label} className={`glassmorphism p-3 rounded-lg border ${item.border} flex items-center gap-3`}>
                <Icon className={`w-5 h-5 ${item.color} shrink-0`} />
                <div>
                  <p className="text-[8px] text-slate-500 uppercase font-bold">{item.label}</p>
                  <p className={`text-sm font-extrabold font-outfit ${item.color}`}>{item.value}</p>
                </div>
                <span className="text-[7px] text-slate-700 ml-auto">NASA POWER</span>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══ MAIN 3-COLUMN GRID ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* ─── LEFT: LAYER CONTROLS ─── */}
        <div className="glassmorphism p-4 rounded-xl lg:col-span-3 space-y-3 max-h-[580px] overflow-y-auto">
          <h3 className="text-sm font-bold text-white font-outfit border-b border-white/5 pb-2">Layer Controls</h3>

          {/* Operational Layers */}
          <div className="space-y-2">
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Operational Layers</span>
            {[
              { id: "stations", label: "IoT Telemetry Stations", badge: "SIMULATION", badgeColor: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
              { id: "boundaries", label: "District Boundaries" },
              { id: "rivers", label: "River Basins & Flows" },
              { id: "waterQuality", label: "Water Quality Heat-Zones" },
              { id: "groundwaterIndex", label: "Aquifer Storage Anomalies" },
              { id: "heatmaps", label: "Interpolated Heatmaps" }
            ].map(layer => (
              <label key={layer.id} className="flex items-center justify-between text-[11px] text-slate-300 font-semibold cursor-pointer hover:text-white transition-colors">
                <span className="flex items-center gap-1.5">
                  {layer.label}
                  {"badge" in layer && layer.badge && (
                    <span className={`text-[7px] px-1 py-px rounded border font-bold uppercase ${layer.badgeColor}`}>{layer.badge}</span>
                  )}
                </span>
                <input type="checkbox" checked={activeLayers[layer.id as keyof typeof activeLayers]}
                  onChange={() => toggleLayer(layer.id as keyof typeof activeLayers)}
                  className="rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 w-3.5 h-3.5" />
              </label>
            ))}
          </div>

          {/* NASA Hydrology Layers */}
          <div className="pt-2 border-t border-white/5 space-y-2">
            <span className="text-[9px] text-purple-400 font-bold uppercase tracking-wider block">NASA Hydrology Layers</span>
            {[
              { id: "soilMoisture" as OverlayMode, label: "SMAP Soil Moisture", src: "NASA SMAP" },
              { id: "rechargePotential" as OverlayMode, label: "GRACE GW Storage", src: "NASA GRACE" },
              { id: "evapotranspiration" as OverlayMode, label: "Evapotranspiration", src: "NASA MODIS" },
              { id: "rainfall" as OverlayMode, label: "Precipitation (GPM)", src: "NASA GPM" },
            ].map(layer => (
              <label key={layer.id} className="flex items-center justify-between text-[11px] text-slate-300 font-semibold cursor-pointer hover:text-white transition-colors">
                <span className="flex flex-col leading-tight">
                  <span>{layer.label}</span>
                  <span className="text-[7px] text-slate-600 font-mono">{layer.src}</span>
                </span>
                <input type="checkbox" checked={overlayMode === layer.id}
                  onChange={() => setOverlayMode(overlayMode === layer.id ? "none" : layer.id)}
                  className="rounded border-slate-800 bg-slate-950 text-purple-600 focus:ring-0 w-3.5 h-3.5" />
              </label>
            ))}
          </div>

          {/* GEE Layers */}
          <div className="pt-2 border-t border-white/5 space-y-2">
            <span className="text-[9px] text-green-400 font-bold uppercase tracking-wider block">Google Earth Engine</span>
            {[
              { id: "ndvi" as OverlayMode, label: "NDVI Vegetation Health", src: "Sentinel-2" },
              { id: "surfaceWater" as OverlayMode, label: "Surface Water (NDWI)", src: "Sentinel-2 / Landsat" },
              { id: "lst" as OverlayMode, label: "Land Use / Land Cover", src: "Dynamic World" },
              { id: "watershed" as OverlayMode, label: "Watershed Delineation", src: "SRTM DEM" },
              { id: "vulnerability" as OverlayMode, label: "GW Vulnerability", src: "AI + GEE" },
            ].map(layer => (
              <label key={layer.id} className="flex items-center justify-between text-[11px] text-slate-300 font-semibold cursor-pointer hover:text-white transition-colors">
                <span className="flex flex-col leading-tight">
                  <span>{layer.label}</span>
                  <span className="text-[7px] text-slate-600 font-mono">{layer.src}</span>
                </span>
                <input type="checkbox" checked={overlayMode === layer.id}
                  onChange={() => setOverlayMode(overlayMode === layer.id ? "none" : layer.id)}
                  className="rounded border-slate-800 bg-slate-950 text-green-600 focus:ring-0 w-3.5 h-3.5" />
              </label>
            ))}
          </div>

          {/* ISRO Layers */}
          <div className="pt-2 border-t border-white/5 space-y-2">
            <span className="text-[9px] text-orange-400 font-bold uppercase tracking-wider block">ISRO Bhuvan Layers</span>
            {[
              { id: "watershed" as OverlayMode, label: "Watershed Boundaries", src: "ISRO Bhuvan" },
              { id: "surfaceWater" as OverlayMode, label: "Reservoir Monitoring", src: "ISRO IRS" },
              { id: "ndvi" as OverlayMode, label: "Indian Land Cover", src: "ISRO Resourcesat" },
              { id: "rainfall" as OverlayMode, label: "Flood Monitoring", src: "ISRO INSAT" },
            ].map((layer, i) => (
              <label key={`isro-${i}`} className="flex items-center justify-between text-[11px] text-slate-300 font-semibold cursor-pointer hover:text-white transition-colors">
                <span className="flex flex-col leading-tight">
                  <span>{layer.label}</span>
                  <span className="text-[7px] text-slate-600 font-mono">{layer.src}</span>
                </span>
                <input type="checkbox" checked={overlayMode === layer.id}
                  onChange={() => setOverlayMode(overlayMode === layer.id ? "none" : layer.id)}
                  className="rounded border-slate-800 bg-slate-950 text-orange-600 focus:ring-0 w-3.5 h-3.5" />
              </label>
            ))}
          </div>

          {/* Intelligence Layers */}
          <div className="pt-2 border-t border-white/5 space-y-2">
            <span className="text-[9px] text-blue-400 font-bold uppercase tracking-wider block">Intelligence Layers</span>
            {[
              { id: "rechargePotential" as OverlayMode, label: "Aquifer Recharge Potential", src: "NASA + GEE + AI" },
              { id: "vulnerability" as OverlayMode, label: "Surface ↔ GW Interaction", src: "GEE + GRACE" },
            ].map((layer, i) => (
              <label key={`intel-${i}`} className="flex items-center justify-between text-[11px] text-slate-300 font-semibold cursor-pointer hover:text-white transition-colors">
                <span className="flex flex-col leading-tight">
                  <span className="font-bold">{layer.label}</span>
                  <span className="text-[7px] text-slate-600 font-mono">{layer.src}</span>
                </span>
                <input type="checkbox" checked={overlayMode === layer.id}
                  onChange={() => setOverlayMode(overlayMode === layer.id ? "none" : layer.id)}
                  className="rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 w-3.5 h-3.5" />
              </label>
            ))}
          </div>

          {/* Future IoT */}
          <div className="pt-2 border-t border-white/5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] text-amber-400 font-bold uppercase tracking-wider">Future IoT Sensors</span>
              <span className="text-[7px] px-1 py-px rounded border bg-amber-500/10 text-amber-400 border-amber-500/20 font-bold">DEPLOYMENT READY</span>
            </div>
            <div className="text-[9px] text-slate-600 space-y-0.5">
              {["Water Level (ESP32)", "pH Probe", "TDS Sensor", "Rain Gauge", "Temperature"].map(s => (
                <div key={s} className="flex items-center gap-1.5">
                  <CircleDot className="w-2 h-2 text-slate-700" />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Basemaps */}
          <div className="pt-2 border-t border-white/5 space-y-1.5">
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Basemaps</span>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setBasemapStyle("satellite")}
                className={`p-1.5 text-center rounded font-bold text-[10px] transition ${basemapStyle === "satellite" ? "bg-blue-600/10 border border-blue-500 text-white" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"}`}>
                Satellite
              </button>
              <button onClick={() => setBasemapStyle("dark")}
                className={`p-1.5 text-center rounded font-bold text-[10px] transition ${basemapStyle === "dark" ? "bg-blue-600/10 border border-blue-500 text-white" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"}`}>
                Dark Vector
              </button>
            </div>
          </div>
        </div>

        {/* ─── CENTER: MAP CANVAS ─── */}
        <div className={`glassmorphism rounded-xl lg:col-span-5 flex flex-col relative ${viewMode === "3d" ? "h-[620px]" : "h-[580px]"}`}
          style={{ overflow: viewMode === "3d" ? "visible" : "hidden" }}>
          <div className="flex justify-between items-center z-10 p-4 pb-2">
            <span className="text-xs text-slate-400 font-semibold flex items-center gap-1.5">
              {viewMode === "3d" ? <Mountain className="w-3.5 h-3.5 text-purple-400" /> : <Compass className="w-3.5 h-3.5 animate-spin" />}
              {viewMode === "3d" ? "3D Terrain Topology" : "Orthographic Map Projection"}
            </span>
            <div className="flex items-center gap-2">
              {viewMode === "3d" && (
                <span className="text-[8px] px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold uppercase animate-pulse">
                  3D ACTIVE
                </span>
              )}
              {overlayMode !== "none" && (
                <span className="text-[8px] px-1.5 py-0.5 rounded bg-green-500/10 border border-green-500/20 text-green-400 font-bold uppercase">
                  {overlayMode}
                </span>
              )}
              <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-green-400 px-1.5 py-0.5 rounded font-bold uppercase">
                LIVE
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 relative z-0 px-4" style={
            viewMode === "3d" ? { perspective: "1000px", perspectiveOrigin: "50% 30%" } : undefined
          }>
            <div className="w-full h-full rounded-lg overflow-hidden" style={
              viewMode === "3d" ? {
                transform: "rotateX(50deg) scale(1.05)",
                transformOrigin: "50% 100%",
                transition: "transform 0.7s cubic-bezier(0.22,1,0.36,1)",
                boxShadow: "0 40px 80px -20px rgba(59,130,246,0.3), 0 0 0 1px rgba(59,130,246,0.1)",
                borderRadius: "12px",
              } : {
                transform: "rotateX(0deg) scale(1)",
                transition: "transform 0.7s cubic-bezier(0.22,1,0.36,1)",
              }
            }>
              <MapComponent
                center={mapCenter}
                zoom={viewMode === "3d" ? 9 : 7}
                stations={stations.map(s => ({
                  station_id: s.station_id,
                  location: s.location,
                  latitude: s.latitude,
                  longitude: s.longitude,
                  status: s.status,
                  water_level: s.station_id === "GW002" || s.station_id === "GW008" ? 9.38 : 14.36,
                  ph: 7.2,
                  tds: 320
                }))}
                selectedStationId={stations.find(s => s.location.includes(currentDistrict.name.split(",")[0]))?.station_id}
                onSelectStation={handleSelectStation}
                mapStyle={basemapStyle}
                activeLayers={activeLayers}
                overlayMode={overlayMode}
                overlayValue={100}
                searchedLocationName={mapLocationName}
              />
            </div>
          </div>

          <div className="z-10 flex justify-between items-center text-[10px] text-slate-400 bg-slate-950/80 p-2 mx-4 mb-3 mt-2 rounded border border-white/5">
            <span>WGS 84 / EPSG:4326</span>
            <span className="font-bold text-white">{mapLocationName.split(",")[0]}</span>
            <span>{viewMode === "3d" ? "3D Terrain" : "2D Flat"}</span>
          </div>
        </div>

        {/* ─── RIGHT: DISTRICT ANALYTICS ─── */}
        <div className="glassmorphism p-4 rounded-xl lg:col-span-4 space-y-3 max-h-[580px] overflow-y-auto">
          <h3 className="text-sm font-bold text-white font-outfit border-b border-white/5 pb-2 flex justify-between items-center">
            <span>District Analytics</span>
            <span className="text-[10px] text-slate-500 uppercase">Risk</span>
          </h3>

          {/* District list */}
          <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
            {districtsData.map((d, i) => (
              <button key={i} onClick={() => handleDistrictSelect(d.name)}
                className={`w-full p-2 rounded text-left border flex justify-between items-center transition-all ${
                  selectedDistrict === d.name && !storeCustomLocation
                    ? "bg-blue-600/10 border-blue-500 text-white font-bold"
                    : "bg-slate-900/50 border-slate-800 text-slate-400 hover:text-white"
                }`}>
                <span className="text-[11px] truncate">{d.name.split(",")[0]}</span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                  d.risk === "Critical" ? "bg-rose-500/10 text-rose-400"
                  : d.risk === "High" ? "bg-amber-500/10 text-amber-400"
                  : d.risk === "Moderate" ? "bg-yellow-500/10 text-yellow-400"
                  : "bg-green-500/10 text-green-400"
                }`}>{d.risk}</span>
              </button>
            ))}
          </div>

          {/* Live Satellite Metrics */}
          <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-2">
            <div className="flex justify-between items-center">
              <h4 className="text-[10px] font-bold text-white uppercase tracking-wider">{mapLocationName}</h4>
              <button onClick={() => setShowReport(true)}
                className="text-[8px] px-1.5 py-0.5 rounded border bg-blue-500/10 text-blue-400 border-blue-500/20 font-bold uppercase hover:bg-blue-500/20 transition">
                Full Report
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
              <div className="flex justify-between text-slate-300"><span>Drought Risk</span> <strong className="text-rose-400 font-mono">{currentDistrict.score}/100</strong></div>
              <div className="flex justify-between text-slate-300"><span>GW Level</span> <strong className="text-white font-mono">{currentDistrict.level}m</strong></div>
              <div className="flex justify-between text-slate-300"><span>Recharge</span> <strong className={`font-mono ${currentDistrict.rechargeScore > 60 ? "text-emerald-400" : currentDistrict.rechargeScore > 30 ? "text-amber-400" : "text-rose-400"}`}>{currentDistrict.rechargeScore}/100</strong></div>
              <div className="flex justify-between text-slate-300"><span>GW Stress</span> <strong className={liveGrace < -15 ? "text-rose-400" : liveGrace < -5 ? "text-amber-400" : "text-emerald-400"}>{liveGrace < -15 ? "Critical" : liveGrace < -5 ? "Moderate" : "Stable"}</strong></div>
              <div className="flex justify-between text-slate-300"><span>Soil Moisture</span> <strong className="text-sky-400 font-mono">{liveSoilMoisture.toFixed(1)}%</strong></div>
              <div className="flex justify-between text-slate-300"><span>NDVI</span> <strong className="text-green-400 font-mono">{liveNdvi.toFixed(3)}</strong></div>
              <div className="flex justify-between text-slate-300"><span>GRACE GW</span> <strong className={`font-mono ${liveGrace < -10 ? "text-rose-400" : "text-emerald-400"}`}>{liveGrace.toFixed(1)} cm</strong></div>
              <div className="flex justify-between text-slate-300"><span>Surface Water</span> <strong className="text-blue-400 font-mono">{liveSurfaceWater.toFixed(1)}%</strong></div>
            </div>
          </div>

          {/* AI Insight */}
          <div className="p-2 rounded bg-slate-950/60 border border-white/5 text-[9px] text-slate-400 flex gap-1.5 items-start">
            <BrainCircuit className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
            <span>{getAiInsight()}</span>
          </div>

          {/* Hydrological Intelligence Score */}
          <div className={`p-3 rounded-lg border ${hydroLabel.bg} space-y-2`}>
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Hydrological Intelligence
              </span>
              <span className={`text-lg font-extrabold font-outfit ${hydroLabel.color}`}>{hydroIntelScore}</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-2">
              <div className={`h-2 rounded-full transition-all duration-700 ${hydroIntelScore >= 70 ? "bg-emerald-500" : hydroIntelScore >= 45 ? "bg-amber-500" : "bg-rose-500"}`}
                style={{ width: `${hydroIntelScore}%` }} />
            </div>
            <div className="grid grid-cols-4 gap-1 text-[8px] text-slate-500">
              <span>Recharge: {currentDistrict.rechargeScore}</span>
              <span>Aquifer: {Math.max(0, Math.round(100 + liveGrace * 2))}</span>
              <span>Drought: {100 - currentDistrict.score}</span>
              <span className={`font-bold ${hydroLabel.color}`}>{hydroLabel.label}</span>
            </div>
            <div className="text-[7px] text-slate-600">
              Source: NASA POWER + SMAP + GRACE + GEE + ISRO + AI
            </div>
          </div>

          {/* Radar Chart */}
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} margin={{ top: 10, right: 25, bottom: 10, left: 25 }}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "#94A3B8", fontSize: 9 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="District Score" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.2} strokeWidth={2} dot={{ r: 3, fill: "#3B82F6" }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ═══ DISTRICT INTELLIGENCE REPORT MODAL ═══ */}
      {showReport && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowReport(false)}>
          <div className="glassmorphism p-6 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto border border-blue-500/20 space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-white font-outfit flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-400" />
                  District Intelligence Report
                </h2>
                <p className="text-xs text-slate-400">{mapLocationName} — Multi-Source Hydrological Assessment</p>
              </div>
              <button onClick={() => setShowReport(false)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {/* Report Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {[
                { label: "Temperature", value: `${liveTemp.toFixed(1)}°C`, color: "text-orange-400", icon: Thermometer },
                { label: "Rainfall", value: `${liveRain.toFixed(1)} mm`, color: "text-blue-400", icon: CloudRain },
                { label: "Humidity", value: `${liveHumidity.toFixed(0)}%`, color: "text-emerald-400", icon: Droplets },
                { label: "GW Storage", value: `${liveGrace.toFixed(1)} cm`, color: liveGrace < -15 ? "text-rose-400" : "text-amber-400", icon: Database },
                { label: "Recharge", value: `${currentDistrict.rechargeScore}/100`, color: currentDistrict.rechargeScore > 60 ? "text-emerald-400" : "text-amber-400", icon: Target },
                { label: "NDVI", value: liveNdvi.toFixed(3), color: "text-green-400", icon: Leaf },
                { label: "Surface Water", value: `${liveSurfaceWater.toFixed(1)}%`, color: "text-blue-400", icon: Waves },
                { label: "Soil Moisture", value: `${liveSoilMoisture.toFixed(1)}%`, color: "text-sky-400", icon: Droplets },
                { label: "Drought Risk", value: currentDistrict.droughtRisk, color: currentDistrict.score > 70 ? "text-rose-400" : "text-amber-400", icon: ShieldAlert },
                { label: "AI Forecast", value: currentDistrict.aiForcast, color: currentDistrict.aiForcast.startsWith("+") ? "text-emerald-400" : "text-rose-400", icon: BrainCircuit }
              ].map(item => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="p-3 bg-white/5 border border-white/5 rounded-lg space-y-1 text-center">
                    <Icon className={`w-4 h-4 mx-auto ${item.color}`} />
                    <p className="text-[9px] text-slate-500 uppercase font-semibold">{item.label}</p>
                    <p className={`text-sm font-bold font-outfit ${item.color}`}>{item.value}</p>
                  </div>
                );
              })}
            </div>

            {/* Radar + Intelligence Score */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/5 border border-white/5 rounded-lg p-4 space-y-2">
                <h4 className="text-xs font-bold text-white">Hydrological Profile</h4>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(255,255,255,0.08)" />
                      <PolarAngleAxis dataKey="metric" tick={{ fill: "#94A3B8", fontSize: 10 }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Score" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.25} strokeWidth={2} dot={{ r: 3, fill: "#3B82F6" }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white/5 border border-white/5 rounded-lg p-4 space-y-3">
                <h4 className="text-xs font-bold text-white">Intelligence Score</h4>
                <div className="flex items-center gap-4">
                  <div className={`text-4xl font-extrabold font-outfit ${hydroLabel.color}`}>{hydroIntelScore}</div>
                  <div>
                    <p className={`text-sm font-bold ${hydroLabel.color}`}>{hydroLabel.label}</p>
                    <p className="text-[9px] text-slate-500">Composite from 7 satellite + AI sources</p>
                  </div>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-3">
                  <div className={`h-3 rounded-full transition-all duration-700 ${hydroIntelScore >= 70 ? "bg-emerald-500" : hydroIntelScore >= 45 ? "bg-amber-500" : "bg-rose-500"}`}
                    style={{ width: `${hydroIntelScore}%` }} />
                </div>
                <div className="space-y-1.5 text-[10px] text-slate-300">
                  <div className="flex justify-between"><span>Recharge Potential</span> <strong>{currentDistrict.rechargeScore}/100</strong></div>
                  <div className="flex justify-between"><span>Aquifer Health</span> <strong>{Math.max(0, Math.round(100 + liveGrace * 2))}/100</strong></div>
                  <div className="flex justify-between"><span>Drought Resilience</span> <strong>{100 - currentDistrict.score}/100</strong></div>
                  <div className="flex justify-between"><span>GW Stress</span> <strong className={liveGrace < -15 ? "text-rose-400" : "text-emerald-400"}>{liveGrace < -15 ? "Critical" : liveGrace < -5 ? "Moderate" : "Stable"}</strong></div>
                </div>
              </div>
            </div>

            {/* AI Recommendation */}
            <div className="p-4 bg-gradient-to-r from-blue-950/30 to-purple-950/30 border border-blue-500/20 rounded-lg space-y-2">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-400" /> AI Recommendation
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">{getAiInsight()}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {(currentDistrict.score >= 60
                  ? ["Reduce Extraction", "Deploy MAR", "Monitor Wells", "Enforce Regulations"]
                  : currentDistrict.score >= 30
                  ? ["Increase Recharge", "Rainwater Harvesting", "Quarterly Monitoring"]
                  : ["Routine Monitoring", "Maintain Structures", "Continue Conservation"]
                ).map(a => (
                  <span key={a} className="text-[8px] px-2 py-0.5 rounded border bg-blue-500/10 text-blue-400 border-blue-500/20 font-bold">{a}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
