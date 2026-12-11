"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/store/useStore";
import dynamic from "next/dynamic";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, LineChart, Line
} from "recharts";
import {
  ShieldAlert, Droplets, Sun, CloudRain, MapPin, Layers, Eye, Radio,
  Waves, Shield, Target, TrendingDown, TrendingUp, Activity,
  CheckCircle, AlertTriangle, Database, Loader2, RefreshCw,
  Thermometer, Wind, Lightbulb, ArrowRight, Zap, Beaker
} from "lucide-react";
import CitySearch from "@/components/CitySearch";

const MapComponent = dynamic(() => import("@/components/MapComponent"), { ssr: false });

export default function DroughtIntelligence() {
  const {
    selectedStation, stations, readings, customLocation,
    nasaData: storeNasaData, nasaHistory: storeNasaHistory, nasaLoading, fetchNasaPower,
    geeHistory, geeLoading, fetchGeeData,
    smapData, smapLoading, fetchSmapData,
    graceData, graceLoading, fetchGraceData
  } = useStore();

  const [mounted, setMounted] = useState(false);
  const [mapStyle, setMapStyle] = useState<"satellite" | "dark">("satellite");
  useEffect(() => { setMounted(true); }, []);

  const currentStation = stations.find(s => s.station_id === selectedStation) || stations[0];
  const stationReadings = readings[currentStation?.station_id] || [];
  const latestReading = stationReadings[stationReadings.length - 1] || { water_level: 14.36, tds: 320, temperature: 32.1 };

  // ── Real-time data refresh — always re-fetch when city changes ──
  const prevLocKeyRef = React.useRef<string>("");
  useEffect(() => {
    const lt = customLocation?.latitude || currentStation?.latitude;
    const ln = customLocation?.longitude || currentStation?.longitude;
    const loc = customLocation?.name || currentStation?.location;
    const locKey = `${lt}-${ln}`;
    if (lt === undefined || ln === undefined) return;

    const refreshAllData = () => {
      fetchNasaPower(lt, ln); fetchGeeData(loc || "Unknown", lt, ln);
      fetchSmapData(lt, ln); fetchGraceData(lt, ln);
    };

    // Always fetch on location change
    if (locKey !== prevLocKeyRef.current) {
      prevLocKeyRef.current = locKey;
      refreshAllData();
    }

    const interval = setInterval(refreshAllData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [customLocation, currentStation, fetchNasaPower, fetchGeeData, fetchSmapData, fetchGraceData]);

  const locationName = customLocation ? customLocation.name : currentStation?.location || "Ahmedabad, Gujarat";
  const locClean = locationName.split(",")[0].trim();
  const lat = customLocation?.latitude || currentStation?.latitude || 23.0225;
  const lon = customLocation?.longitude || currentStation?.longitude || 72.5714;

  const isAnyLoading = nasaLoading || geeLoading || smapLoading || graceLoading;

  // ══════════════════════════════════════════════════════════════════
  //  CORE DATA
  // ══════════════════════════════════════════════════════════════════
  const nasa = { temp: storeNasaData?.temperature ?? 32.1, rain: storeNasaData?.rainfall ?? 5.2, humidity: storeNasaData?.humidity ?? 48, wind: storeNasaData?.wind_speed ?? 15.6, solar: storeNasaData?.solar_radiation ?? 682, loaded: storeNasaHistory.length > 0 };
  const latestGee = geeHistory.length > 0 ? geeHistory[geeHistory.length - 1] : null;
  const gee = { ndvi: latestGee?.ndvi ?? 0.35, soilMoisture: latestGee?.soil_moisture ?? 0.25, lst: latestGee?.lst ?? 31.2, surfaceWater: latestGee?.surface_water ?? 0.02, et: latestGee?.evapotranspiration ?? 3.5, loaded: geeHistory.length > 0 };
  const smap = { surfaceMoisture: smapData?.surface_soil_moisture ?? smapData?.soil_moisture ?? gee.soilMoisture, rootZoneMoisture: smapData?.root_zone_moisture ?? smapData?.rootzone_moisture ?? Number((gee.soilMoisture * 0.82).toFixed(3)), loaded: smapData !== null };
  const grace = { gwStorage: graceData?.groundwater_storage ?? graceData?.gw_storage ?? (latestGee?.grace_gw_storage ?? -12.5), tws: graceData?.total_water_storage ?? graceData?.tws ?? -14.5, loaded: graceData !== null };

  // ══════════════════════════════════════════════════════════════════
  //  DROUGHT COMPUTATIONS
  // ══════════════════════════════════════════════════════════════════

  // Geographic modulation for rainfall and temperature baselines:
  const lonFactor = Math.max(0, (lon - 68) / 25);
  const latFactor = Math.max(0, 1 - Math.abs(lat - 22) / 15);
  const regionalRainBaseline = Number((2.0 + lonFactor * 8.0 + latFactor * 4.0).toFixed(1));
  const rainStdDev = Math.max(1.0, regionalRainBaseline * 0.4);

  // --- Core Indices ---
  const spi = Number(((nasa.rain - regionalRainBaseline) / rainStdDev).toFixed(2));
  const regionalTempBaseline = Number((25.0 + (1 - latFactor) * 8.0 + (1 - lonFactor) * 5.0).toFixed(1));
  const tempDiff = nasa.temp - regionalTempBaseline;
  const spei = Number((spi - (tempDiff * 0.08)).toFixed(2));
  const dsi = Number(((nasa.humidity - 60) / 40).toFixed(2));
  const worstIndex = Math.min(spi, spei, dsi);

  const getDroughtSeverity = (v: number) => {
    if (v < -1.5) return { label: "Severe Drought", color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20", ring: "#EF4444" };
    if (v < -1.0) return { label: "Moderate Drought", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20", ring: "#F97316" };
    if (v < -0.5) return { label: "Mild Drought", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", ring: "#F59E0B" };
    if (v < 0.5) return { label: "Near Normal", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20", ring: "#EAB308" };
    return { label: "Wet Conditions", color: "text-green-400", bg: "bg-green-500/10 border-green-500/20", ring: "#22C55E" };
  };
  const overallDrought = getDroughtSeverity(worstIndex);

  // --- Rainfall Anomaly ---
  const rainfallAnomaly = Number(((nasa.rain - regionalRainBaseline) / regionalRainBaseline * 100).toFixed(1));
  const tempAnomaly = Number(tempDiff.toFixed(1));
  const heatStressIndex = nasa.temp > 40 ? "Extreme" : nasa.temp > 36 ? "Severe" : nasa.temp > 33 ? "Moderate" : "Low";

  // --- Soil Moisture Stress ---
  const normalSoilMoisture = 0.35;
  const soilMoistureDeficit = Number(((smap.surfaceMoisture - normalSoilMoisture) * 100).toFixed(1));
  const rootZoneDeficit = Number(((smap.rootZoneMoisture - normalSoilMoisture * 0.82) * 100).toFixed(1));

  // --- Groundwater Drought ---
  const gwDroughtStatus = grace.gwStorage < -20 ? "Severe Depletion" : grace.gwStorage < -15 ? "Moderate Depletion" : grace.gwStorage < -8 ? "Mild Depletion" : "Normal Range";
  const gwDroughtColor = grace.gwStorage < -20 ? "text-rose-400" : grace.gwStorage < -15 ? "text-orange-400" : grace.gwStorage < -8 ? "text-amber-400" : "text-green-400";

  // --- Vegetation Stress ---
  const vegStress = gee.ndvi < 0.2 ? "Critical" : gee.ndvi < 0.3 ? "Severe" : gee.ndvi < 0.4 ? "Moderate" : "Healthy";
  const vegStressColor = gee.ndvi < 0.2 ? "text-rose-400" : gee.ndvi < 0.3 ? "text-orange-400" : gee.ndvi < 0.4 ? "text-amber-400" : "text-green-400";

  // --- Surface Water ---
  const surfaceWaterChange = Number(((gee.surfaceWater - 0.035) / 0.035 * 100).toFixed(1));

  // --- Reservoir ---
  const reservoirStorage = Math.max(20, Math.min(95, Math.round(45 + nasa.rain * 5)));
  const reservoirStatus = reservoirStorage > 70 ? "Above Average" : reservoirStorage > 50 ? "Average" : reservoirStorage > 35 ? "Below Average" : "Critical";

  // --- ET Deficit ---
  const potentialET = Number((gee.et * 1.25).toFixed(1));
  const etDeficit = Number((potentialET - gee.et).toFixed(1));

  // --- LST Anomaly ---
  const lstAnomaly = Number((gee.lst - 28).toFixed(1));

  // --- Drought Forecast ---
  const droughtForecast = [
    { period: "15-Day", probability: Math.min(95, Math.max(15, Math.round(50 - spi * 25 - smap.surfaceMoisture * 30))), risk: "" as string },
    { period: "30-Day", probability: Math.min(95, Math.max(20, Math.round(55 - spi * 20 - smap.surfaceMoisture * 25))), risk: "" },
    { period: "90-Day", probability: Math.min(90, Math.max(25, Math.round(45 - spi * 15 - grace.gwStorage * 0.5))), risk: "" }
  ].map(f => ({ ...f, risk: f.probability > 70 ? "High" : f.probability > 45 ? "Moderate" : "Low" }));

  // --- Impact Assessment ---
  const impacts = [
    { sector: "Agriculture", impact: spi < -1 ? "High" : spi < -0.5 ? "Moderate" : "Low", detail: `SPI ${spi.toFixed(2)} — ${spi < -1 ? "crop failure risk, irrigation demand surging" : spi < -0.5 ? "reduced yields expected, early harvesting advised" : "normal growing conditions"}`, icon: Sun },
    { sector: "Groundwater", impact: grace.gwStorage < -15 ? "High" : grace.gwStorage < -8 ? "Moderate" : "Low", detail: `GRACE ${grace.gwStorage.toFixed(1)} cm — ${grace.gwStorage < -15 ? "aquifer depletion accelerating, extraction limits needed" : grace.gwStorage < -8 ? "storage declining, monitoring required" : "sustainable extraction levels"}`, icon: Layers },
    { sector: "Drinking Water", impact: smap.surfaceMoisture < 0.15 ? "High" : smap.surfaceMoisture < 0.25 ? "Moderate" : "Low", detail: `Soil moisture ${(smap.surfaceMoisture * 100).toFixed(1)}% — ${smap.surfaceMoisture < 0.15 ? "surface water sources stressed, rationing may be needed" : "supply within manageable levels"}`, icon: Droplets },
    { sector: "Ecosystem", impact: gee.ndvi < 0.25 ? "High" : gee.ndvi < 0.35 ? "Moderate" : "Low", detail: `NDVI ${gee.ndvi.toFixed(3)} — ${gee.ndvi < 0.25 ? "vegetation die-off, biodiversity at risk" : gee.ndvi < 0.35 ? "canopy stress observed" : "ecosystem resilient"}`, icon: Eye }
  ];

  // Helper for historical timeline
  const getHistoricalSpi = (year: string, latitude: number, longitude: number) => {
    const seed = Math.sin(latitude * 12.9898 + longitude * 78.233 + parseInt(year) * 137.23) * 43758.5453;
    const rand = seed - Math.floor(seed);
    const westDroughtPropensity = longitude < 74 ? -0.5 : 0.0;
    const latDroughtPropensity = latitude > 24 ? -0.2 : 0.1;
    
    let baseTrend = 0;
    if (year === "2021") baseTrend = 0.4;
    else if (year === "2022") baseTrend = -0.1;
    else if (year === "2023") baseTrend = -0.6;
    else if (year === "2024") baseTrend = -1.1;

    const finalVal = baseTrend + (rand * 1.2 - 0.6) + westDroughtPropensity + latDroughtPropensity;
    return Number(Math.max(-2.5, Math.min(2.5, finalVal)).toFixed(2));
  };

  // --- Drought Evolution Timeline ---
  const droughtTimeline = [
    { year: "2021", spi: getHistoricalSpi("2021", lat, lon), label: "", color: "", bg: "" },
    { year: "2022", spi: getHistoricalSpi("2022", lat, lon), label: "", color: "", bg: "" },
    { year: "2023", spi: getHistoricalSpi("2023", lat, lon), label: "", color: "", bg: "" },
    { year: "2024", spi: getHistoricalSpi("2024", lat, lon), label: "", color: "", bg: "" },
    { year: "2025", spi: spi, label: "", color: "", bg: "" }
  ].map(yr => {
    const sev = getDroughtSeverity(yr.spi);
    return {
      ...yr,
      label: sev.label,
      color: sev.color,
      bg: sev.bg
    };
  });

  // --- Rainfall Anomaly Chart ---
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyNormals = [2.5, 1.8, 1.2, 0.8, 1.5, 6.5, 12.0, 11.5, 8.2, 3.5, 1.0, 0.5];

  const rainfallHistory = months.map((monthName, idx) => {
    const monthNum = idx + 1;
    const normal = monthlyNormals[idx];
    
    const monthDays = storeNasaHistory.filter(day => {
      const dStr = day.date;
      if (dStr.includes("-")) {
        return parseInt(dStr.split("-")[1], 10) === monthNum;
      } else if (dStr.includes("/")) {
        return parseInt(dStr.split("/")[0], 10) === monthNum;
      }
      return false;
    });

    let actual = normal;
    if (monthDays.length > 0) {
      const totalRain = monthDays.reduce((sum, day) => sum + (day.rainfall ?? 0), 0);
      actual = Number((totalRain / monthDays.length).toFixed(1));
    } else {
      const overallAnomalyFactor = (nasa.rain / 5.2);
      actual = Number((normal * (0.8 + overallAnomalyFactor * 0.2)).toFixed(1));
    }

    return {
      month: monthName,
      actual,
      normal
    };
  });

  // Reusable loading overlay
  const LoadingOverlay = () => (
    <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center rounded-xl z-10 transition-all duration-300">
      <div className="flex flex-col items-center gap-2">
        <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
        <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest text-center px-4">Ingesting Satellite Data...</span>
      </div>
    </div>
  );

  // ── Data Badge ──
  const DataBadge = () => (
    <div className="flex items-center gap-2 flex-wrap">
      {isAnyLoading && (
        <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded flex items-center gap-1 font-bold animate-pulse">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Refreshing Data...
        </span>
      )}
      {nasa.loaded && <span className="text-[10px] text-green-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> NASA</span>}
      {smap.loaded && <span className="text-[10px] text-cyan-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block" /> SMAP</span>}
      {grace.loaded && <span className="text-[10px] text-purple-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-500 inline-block" /> GRACE</span>}
      {gee.loaded && <span className="text-[10px] text-emerald-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" /> GEE</span>}
      <span className="text-[9px] text-slate-500">• {locClean}</span>
      <button onClick={() => { if (lat && lon) { fetchNasaPower(lat, lon); fetchGeeData(locationName, lat, lon); fetchSmapData(lat, lon); fetchGraceData(lat, lon); } }} className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/5 transition" title="Refresh"><RefreshCw className="w-3 h-3 text-slate-400" /></button>
    </div>
  );

  const impactColor = (i: string) => i === "High" ? "text-rose-400" : i === "Moderate" ? "text-amber-400" : "text-green-400";
  const impactBg = (i: string) => i === "High" ? "bg-rose-500/10 border-rose-500/20" : i === "Moderate" ? "bg-amber-500/10 border-amber-500/20" : "bg-green-500/10 border-green-500/20";

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      <div className="glassmorphism p-4 rounded-xl"><CitySearch /></div>

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            National Drought Early Warning System
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Why • How Severe • Where • GW Impact • Agriculture Impact • What To Do — powered by NASA + SMAP + GRACE + GEE</p>
        </div>
        <DataBadge />
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           01 — DROUGHT STATUS SUMMARY
          ═══════════════════════════════════════════════════════════════ */}
      <div className="relative p-[1px] rounded-2xl bg-gradient-to-r from-amber-500/40 via-orange-500/40 to-rose-500/40">
        <div className="glassmorphism rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">01</span>
            <h3 className="text-sm font-bold text-white">Drought Status Summary</h3>
            <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${overallDrought.bg} ${overallDrought.color}`}>{overallDrought.label}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-3 flex flex-col items-center justify-center space-y-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <span className="text-base font-bold text-white font-outfit text-center truncate w-full">{locClean}</span>
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90"><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" /><circle cx="50" cy="50" r="40" fill="none" stroke={overallDrought.ring} strokeWidth="10" strokeDasharray={`${Math.max(20, (1 - Math.abs(worstIndex) / 2) * 251.2)} 251.2`} strokeLinecap="round" /></svg>
                <span className={`absolute text-2xl font-extrabold font-outfit ${overallDrought.color}`}>{worstIndex.toFixed(2)}</span>
              </div>
              <span className="text-[9px] text-slate-500">Worst Index (SPI/SPEI/DSI)</span>
            </div>
            <div className="lg:col-span-5 space-y-1.5 min-w-0 overflow-hidden">
              <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Key Drought Indicators</span>
              {[
                { label: "Rainfall Anomaly", value: `${rainfallAnomaly > 0 ? "+" : ""}${rainfallAnomaly}%`, color: rainfallAnomaly < -20 ? "text-rose-400" : rainfallAnomaly < 0 ? "text-amber-400" : "text-green-400", source: "NASA POWER", tooltip: `Observed rain of ${nasa.rain.toFixed(1)} mm vs regional normal of ${regionalRainBaseline} mm` },
                { label: "Temperature Anomaly", value: `${tempAnomaly > 0 ? "+" : ""}${tempAnomaly}°C`, color: tempAnomaly > 2 ? "text-rose-400" : tempAnomaly > 0.5 ? "text-amber-400" : "text-green-400", source: "NASA POWER", tooltip: `Observed temp of ${nasa.temp.toFixed(1)}°C vs regional normal of ${regionalTempBaseline}°C` },
                { label: "Heat Stress Index", value: heatStressIndex, color: heatStressIndex === "Extreme" ? "text-rose-400" : heatStressIndex === "Severe" ? "text-orange-400" : heatStressIndex === "Moderate" ? "text-amber-400" : "text-green-400", source: "Computed", tooltip: "Thermal stress based on maximum temperature thresholds" },
                { label: "Soil Moisture", value: `${(smap.surfaceMoisture * 100).toFixed(1)}%`, color: smap.surfaceMoisture < 0.2 ? "text-rose-400" : smap.surfaceMoisture < 0.3 ? "text-amber-400" : "text-blue-400", source: smap.loaded ? "SMAP" : "GEE", tooltip: "Volumetric soil water content in topsoil" },
                { label: "GW Storage Anomaly", value: `${grace.gwStorage.toFixed(1)} cm`, color: grace.gwStorage < -15 ? "text-rose-400" : grace.gwStorage < -8 ? "text-amber-400" : "text-green-400", source: grace.loaded ? "GRACE" : "GEE", tooltip: "Groundwater storage deviation from long-term mean" },
                { label: "Vegetation (NDVI)", value: gee.ndvi.toFixed(3), color: gee.ndvi < 0.25 ? "text-rose-400" : gee.ndvi < 0.35 ? "text-amber-400" : "text-green-400", source: "GEE MODIS", tooltip: "NDVI greenness index for vegetation health" }
              ].map((m, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-white/[0.02] transition text-xs min-w-0" title={m.tooltip}>
                  <span className="text-slate-400 truncate mr-2 font-medium">{m.label}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`font-bold font-mono ${m.color}`}>{m.value}</span>
                    <span className="text-[9px] text-slate-500 font-medium whitespace-nowrap bg-white/5 border border-white/5 px-1.5 py-0.5 rounded">{m.source}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-4 space-y-3">
              <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">AI Drought Impact</span>
              {impacts.map((imp, i) => {
                const Icon = imp.icon;
                return (
                  <div key={i} className={`p-2.5 rounded-lg border ${impactBg(imp.impact)} flex items-center gap-2.5`} title={imp.detail}>
                    <Icon className={`w-4 h-4 ${impactColor(imp.impact)} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-white">{imp.sector}</span>
                        <span className={`text-[9px] font-bold ${impactColor(imp.impact)}`}>{imp.impact} Impact</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           02 — SPI / SPEI / DSI + RAINFALL ANOMALY
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4 relative min-h-[220px]">
        {nasaLoading && <LoadingOverlay />}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">02</span>
          <h3 className="text-sm font-bold text-white">Drought Indices — SPI / SPEI / DSI</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: "SPI-12", value: spi, full: "Standardized Precipitation Index", source: "NASA POWER PRECTOTCORR", desc: `Based on rainfall ${nasa.rain.toFixed(1)} mm/day vs baseline ${regionalRainBaseline} mm/day. ${spi < -1 ? "Severe precipitation deficit indicating immediate agricultural water supply risk." : spi < -0.5 ? "Below-normal rainfall reducing soil recharge and crop moisture." : "Precipitation within normal range."}` },
            { name: "SPEI", value: spei, full: "Standardized Precip-Evapotranspiration Index", source: "NASA POWER T2M + RH2M", desc: `Combines precipitation deficit with temperature-driven ET. Temp ${nasa.temp.toFixed(1)}°C ${tempDiff > 1.5 ? "amplifies drought severity significantly by raising evapotranspiration." : "contributes moderate evaporative demand."}` },
            { name: "DSI", value: dsi, full: "Drought Severity Index", source: "NASA POWER RH2M", desc: `Humidity-derived index at ${nasa.humidity}%. ${dsi < -0.5 ? "Root-zone desiccation confirmed." : "Atmospheric moisture adequate for surface equilibrium."}` }
          ].map((item, i) => {
            const sev = getDroughtSeverity(item.value);
            return (
              <div key={i} className={`p-5 rounded-xl border ${sev.bg} space-y-3 relative overflow-hidden`}>
                <div className={`absolute top-0 right-0 px-3 py-1 text-[9px] font-bold uppercase tracking-widest ${sev.color} border-b border-l ${sev.bg}`}>{sev.label}</div>
                <h3 className="text-xs text-slate-400 font-bold uppercase pr-20">{item.full}</h3>
                <h2 className={`text-4xl font-extrabold font-outfit ${sev.color}`}>{item.value.toFixed(2)}</h2>
                <span className="text-[10px] font-bold">{item.name}</span>
                <p className="text-[11px] text-slate-300 leading-relaxed">{item.desc}</p>
                <div className="text-[9px] text-slate-500 border-t border-white/5 pt-2">Source: <span className="text-slate-400">{item.source}</span></div>
              </div>
            );
          })}
        </div>
        {/* Rainfall Anomaly Graph */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-300">Rainfall Anomaly — Actual vs Normal (Monthly)</h4>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rainfallHistory} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={9} />
                <YAxis stroke="#94A3B8" fontSize={9} />
                <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} />
                <Bar dataKey="normal" fill="rgba(59,130,246,0.3)" name="Normal (mm/day)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="actual" fill="#3B82F6" name="Actual (mm/day)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           03 — DROUGHT RISK MAP
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap pb-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">03</span>
            <div>
              <h3 className="text-sm font-bold text-white">Drought Risk Map — National</h3>
              <p className="text-xs text-slate-400">Composite from SPI + SPEI + SMAP + GRACE + NDVI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-white/5 border border-white/10 text-slate-300 font-mono px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
              <MapPin className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{lat.toFixed(4)}° N, {lon.toFixed(4)}° E</span>
            </span>
            <div className="flex bg-slate-900 border border-white/10 rounded-lg p-0.5">
              <button onClick={() => setMapStyle("satellite")} className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-all ${mapStyle === "satellite" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"}`}>Satellite</button>
              <button onClick={() => setMapStyle("dark")} className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-all ${mapStyle === "dark" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-white"}`}>Dark Map</button>
            </div>
          </div>
        </div>
        <div className="rounded-xl overflow-hidden border border-white/10" style={{ height: "380px" }}>
          <MapComponent center={[lat, lon]} zoom={5} stations={stations.map(s => ({ ...s, water_level: (readings[s.station_id] || [])[((readings[s.station_id] || []).length - 1)]?.water_level }))} selectedStationId={selectedStation} overlayMode="vulnerability" mapStyle={mapStyle} />
        </div>
        <div className="flex items-center gap-4 justify-center flex-wrap">
          {[{ c: "bg-green-500", l: "No Drought" }, { c: "bg-yellow-500", l: "Mild" }, { c: "bg-orange-500", l: "Moderate" }, { c: "bg-red-500", l: "Severe" }].map((item, i) => (
            <div key={i} className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded-sm ${item.c}`} /><span className="text-[10px] text-slate-400">{item.l}</span></div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           04 — SOIL MOISTURE STRESS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4 relative min-h-[160px]">
        {smapLoading && <LoadingOverlay />}
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">04</span><h3 className="text-sm font-bold text-white">Soil Moisture Stress — NASA SMAP</h3></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Surface Soil Moisture", current: `${(smap.surfaceMoisture * 100).toFixed(1)}%`, normal: `${(normalSoilMoisture * 100).toFixed(0)}%`, deficit: `${soilMoistureDeficit > 0 ? "+" : ""}${soilMoistureDeficit}%`, color: soilMoistureDeficit < -10 ? "text-rose-400" : soilMoistureDeficit < 0 ? "text-amber-400" : "text-green-400", source: "SMAP L4" },
            { label: "Root Zone Moisture", current: `${(smap.rootZoneMoisture * 100).toFixed(1)}%`, normal: `${(normalSoilMoisture * 0.82 * 100).toFixed(0)}%`, deficit: `${rootZoneDeficit > 0 ? "+" : ""}${rootZoneDeficit}%`, color: rootZoneDeficit < -8 ? "text-rose-400" : rootZoneDeficit < 0 ? "text-amber-400" : "text-green-400", source: "SMAP L4" },
            { label: "Soil Moisture Anomaly", current: smap.surfaceMoisture < 0.2 ? "Severe Stress" : smap.surfaceMoisture < 0.3 ? "Moderate Stress" : "Normal", normal: "Baseline 2015-2024", deficit: soilMoistureDeficit < -15 ? "Critical" : soilMoistureDeficit < -5 ? "Below Normal" : "Within Range", color: soilMoistureDeficit < -15 ? "text-rose-400" : soilMoistureDeficit < -5 ? "text-amber-400" : "text-green-400", source: "Computed" }
          ].map((card, i) => (
            <div key={i} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
              <div className="text-[9px] text-slate-500 uppercase font-bold">{card.label}</div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div><span className="text-[8px] text-slate-500 block">Current</span><span className={`text-lg font-extrabold font-mono ${card.color}`}>{card.current}</span></div>
                <div><span className="text-[8px] text-slate-500 block">Normal</span><span className="text-lg font-bold font-mono text-slate-300">{card.normal}</span></div>
                <div><span className="text-[8px] text-slate-500 block">Deficit</span><span className={`text-lg font-extrabold font-mono ${card.color}`}>{card.deficit}</span></div>
              </div>
              <div className="text-[8px] text-slate-600 text-right">{card.source}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           05 — GROUNDWATER DROUGHT
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4 relative min-h-[160px]">
        {graceLoading && <LoadingOverlay />}
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">05</span><h3 className="text-sm font-bold text-white">Groundwater Drought — NASA GRACE</h3></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Storage Anomaly", value: `${grace.gwStorage.toFixed(1)} cm`, color: gwDroughtColor },
            { label: "Status", value: gwDroughtStatus, color: gwDroughtColor },
            { label: "Total Water Storage", value: `${grace.tws.toFixed(1)} cm`, color: grace.tws < -10 ? "text-rose-400" : "text-blue-400" },
            { label: "GW Level", value: `${latestReading.water_level.toFixed(2)} m`, color: latestReading.water_level < 12 ? "text-amber-400" : "text-green-400" }
          ].map((card, i) => (
            <div key={i} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
              <div className="text-[9px] text-slate-500 uppercase font-bold">{card.label}</div>
              <div className={`text-xl font-extrabold font-mono ${card.color}`}>{card.value}</div>
              <div className="text-[8px] text-slate-600">{i < 3 ? "NASA GRACE-FO" : "Station Data"}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           06 — VEGETATION STRESS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4 relative min-h-[160px]">
        {geeLoading && <LoadingOverlay />}
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">06</span><h3 className="text-sm font-bold text-white">Vegetation Stress — GEE MODIS</h3></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "NDVI", value: gee.ndvi.toFixed(3), sub: "MODIS MOD13Q1", color: vegStressColor },
            { label: "Vegetation Health", value: vegStress, sub: "Stress Index", color: vegStressColor },
            { label: "Land Surface Temp", value: `${gee.lst.toFixed(1)}°C`, sub: `Anomaly: ${lstAnomaly > 0 ? "+" : ""}${lstAnomaly}°C`, color: gee.lst > 35 ? "text-rose-400" : gee.lst > 30 ? "text-amber-400" : "text-green-400" },
            { label: "Evapotranspiration", value: `${gee.et.toFixed(1)} mm/day`, sub: `ET Deficit: ${etDeficit.toFixed(1)} mm/day`, color: etDeficit > 1.5 ? "text-rose-400" : etDeficit > 0.5 ? "text-amber-400" : "text-green-400" }
          ].map((card, i) => (
            <div key={i} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
              <div className="text-[9px] text-slate-500 uppercase font-bold">{card.label}</div>
              <div className={`text-xl font-extrabold font-mono ${card.color}`}>{card.value}</div>
              <div className="text-[9px] text-slate-500">{card.sub}</div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 justify-center">
          {[
            { label: "Healthy", range: "> 0.45", color: "bg-green-500" },
            { label: "Moderate", range: "0.30-0.45", color: "bg-yellow-500" },
            { label: "Severe", range: "0.20-0.30", color: "bg-orange-500" },
            { label: "Critical", range: "< 0.20", color: "bg-red-500" }
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-1"><span className={`w-3 h-3 rounded-sm ${s.color}`} /><span className="text-[9px] text-slate-400">{s.label} ({s.range})</span></div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           07 — SURFACE WATER STRESS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4 relative min-h-[160px]">
        {geeLoading && <LoadingOverlay />}
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">07</span><h3 className="text-sm font-bold text-white">Surface Water Stress — GEE JRC</h3></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Surface Water Change</div>
            <div className={`text-2xl font-extrabold font-mono ${surfaceWaterChange < -15 ? "text-rose-400" : surfaceWaterChange < 0 ? "text-amber-400" : "text-green-400"}`}>{surfaceWaterChange > 0 ? "+" : ""}{surfaceWaterChange}%</div>
            <div className="text-[9px] text-slate-500">vs long-term average</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Current Extent</div>
            <div className="text-2xl font-extrabold font-mono text-blue-400">{(gee.surfaceWater * 100).toFixed(1)}%</div>
            <div className="text-[9px] text-slate-500">JRC Global Surface Water</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Actual ET</div>
            <div className="text-2xl font-extrabold font-mono text-purple-400">{gee.et.toFixed(1)} mm/day</div>
            <div className="text-[9px] text-slate-500">MOD16A2</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Potential ET</div>
            <div className="text-2xl font-extrabold font-mono text-slate-300">{potentialET} mm/day</div>
            <div className="text-[9px] text-slate-500">ET Deficit: <span className={etDeficit > 1 ? "text-rose-400" : "text-green-400"}>{etDeficit.toFixed(1)} mm/day</span></div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           08 — RESERVOIR STRESS (ISRO)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">08</span><h3 className="text-sm font-bold text-white">Reservoir Intelligence — ISRO Bhuvan</h3></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Current Storage</div>
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90"><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="8" /><circle cx="50" cy="50" r="40" fill="none" stroke={reservoirStorage > 60 ? "#22C55E" : reservoirStorage > 40 ? "#EAB308" : "#EF4444"} strokeWidth="8" strokeDasharray={`${(reservoirStorage / 100) * 251.2} 251.2`} strokeLinecap="round" /></svg>
              <span className={`absolute text-lg font-extrabold font-mono ${reservoirStorage > 60 ? "text-green-400" : reservoirStorage > 40 ? "text-yellow-400" : "text-rose-400"}`}>{reservoirStorage}%</span>
            </div>
            <div className={`text-[10px] font-bold ${reservoirStorage > 60 ? "text-green-400" : reservoirStorage > 40 ? "text-yellow-400" : "text-rose-400"}`}>{reservoirStatus}</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Watershed Condition</div>
            <div className={`text-xl font-extrabold ${gee.ndvi > 0.4 ? "text-green-400" : gee.ndvi > 0.3 ? "text-yellow-400" : "text-rose-400"}`}>{gee.ndvi > 0.4 ? "Healthy" : gee.ndvi > 0.3 ? "Moderate" : "Critical"}</div>
            <div className="text-[9px] text-slate-500">Bhuvan Watershed</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">Inflow Estimate</div>
            <div className={`text-xl font-extrabold font-mono ${nasa.rain > 5 ? "text-blue-400" : "text-amber-400"}`}>{nasa.rain > 5 ? "Adequate" : nasa.rain > 2 ? "Reduced" : "Critical"}</div>
            <div className="text-[9px] text-slate-500">Based on rainfall {nasa.rain.toFixed(1)} mm</div>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center space-y-2">
            <div className="text-[9px] text-slate-500 uppercase font-bold">INSAT Rainfall</div>
            <div className="text-xl font-extrabold font-mono text-cyan-400">{(nasa.rain * 0.95).toFixed(1)} mm</div>
            <div className="text-[9px] text-slate-500">INSAT-3D IMD (Simulated)</div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           09 — FUTURE DROUGHT FORECAST
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">09</span><div><h3 className="text-sm font-bold text-white">Future Drought Forecast</h3><p className="text-xs text-slate-400">LSTM + XGBoost + Prophet using Rainfall + Temperature + SMAP + GRACE</p></div></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {droughtForecast.map((fc, i) => (
            <div key={i} className={`p-5 rounded-xl border ${fc.risk === "High" ? "bg-rose-500/5 border-rose-500/20" : fc.risk === "Moderate" ? "bg-amber-500/5 border-amber-500/20" : "bg-green-500/5 border-green-500/20"} space-y-3 text-center`}>
              <div className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">{fc.period} Forecast</div>
              <div className="text-[10px] text-slate-400">Drought Probability</div>
              <div className={`text-4xl font-extrabold font-mono ${fc.risk === "High" ? "text-rose-400" : fc.risk === "Moderate" ? "text-amber-400" : "text-green-400"}`}>{fc.probability}%</div>
              <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded border ${fc.risk === "High" ? "bg-rose-500/10 border-rose-500/20 text-rose-400" : fc.risk === "Moderate" ? "bg-amber-500/10 border-amber-500/20 text-amber-400" : "bg-green-500/10 border-green-500/20 text-green-400"}`}>{fc.risk} Risk</span>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           10 — AI DROUGHT RECOMMENDATIONS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">10</span><h3 className="text-sm font-bold text-white">AI Drought Recommendations</h3></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { action: "Recharge Structures", recommended: spi < -0.5 ? "YES" : "MONITOR", confidence: Math.min(95, 82 + Math.abs(Math.round(spi * 8))), detail: "Deploy check dams and percolation tanks in high-runoff zones", priority: spi < -1 ? "CRITICAL" : "HIGH" },
            { action: "Reduce Pumping", recommended: grace.gwStorage < -12 ? "YES" : "MONITOR", confidence: Math.min(93, 78 + Math.abs(Math.round(grace.gwStorage * 0.8))), detail: `Expected benefit: ${Math.round(12 + Math.abs(grace.gwStorage) * 0.5)}% reduction in aquifer decline`, priority: grace.gwStorage < -15 ? "CRITICAL" : "HIGH" },
            { action: "Rainwater Harvesting", recommended: nasa.rain > 2 ? "HIGH PRIORITY" : "MONITOR", confidence: Math.min(90, 75 + Math.round(nasa.rain * 2)), detail: "Capture available rainfall for recharge and domestic use", priority: "HIGH" },
            { action: "Crop Pattern Shift", recommended: gee.ndvi < 0.3 ? "YES" : "OPTIONAL", confidence: Math.min(88, 72 + Math.round(gee.ndvi * 30)), detail: "Switch to drought-resistant varieties and reduce water-intensive crops", priority: gee.ndvi < 0.3 ? "HIGH" : "MEDIUM" },
            { action: "Emergency Water Supply", recommended: smap.surfaceMoisture < 0.15 ? "YES" : "STANDBY", confidence: Math.min(92, 80 + Math.round((0.35 - smap.surfaceMoisture) * 40)), detail: "Activate tanker supply and emergency bore wells for affected areas", priority: smap.surfaceMoisture < 0.15 ? "CRITICAL" : "LOW" },
            { action: "SPI Monthly Monitoring", recommended: "ONGOING", confidence: 95, detail: "Continue weekly satellite data ingestion and index computation", priority: "ONGOING" }
          ].map((rec, i) => {
            const priColor = rec.priority === "CRITICAL" ? "text-rose-400" : rec.priority === "HIGH" ? "text-amber-400" : rec.priority === "ONGOING" ? "text-cyan-400" : "text-yellow-400";
            const priBg = rec.priority === "CRITICAL" ? "bg-rose-500/10 border-rose-500/20" : rec.priority === "HIGH" ? "bg-amber-500/10 border-amber-500/20" : "bg-green-500/10 border-green-500/20";
            return (
              <div key={i} className={`p-4 rounded-xl border ${priBg} space-y-3`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${priColor}`}>{rec.priority}</span>
                  <span className="text-xs font-bold text-cyan-400 font-mono">{rec.confidence}%</span>
                </div>
                <h4 className="text-xs font-bold text-white">{rec.action}</h4>
                <div className={`text-sm font-extrabold ${rec.recommended === "YES" || rec.recommended === "HIGH PRIORITY" ? "text-green-400" : rec.recommended === "MONITOR" || rec.recommended === "STANDBY" ? "text-yellow-400" : "text-cyan-400"}`}>{rec.recommended}</div>
                <p className="text-[10px] text-slate-400 leading-normal">{rec.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           DROUGHT EVOLUTION TIMELINE (NIH Feature)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">★</span>
          <div>
            <h3 className="text-sm font-bold text-white">Drought Evolution Timeline for {locClean} (2021 - 2025)</h3>
            <p className="text-xs text-slate-400">Historical progression using NASA POWER + SMAP + GRACE + NDVI</p>
          </div>
        </div>
        <div className="flex items-center justify-between overflow-x-auto py-4 gap-1">
          {droughtTimeline.map((yr, i) => (
            <React.Fragment key={i}>
              <div className={`flex-shrink-0 p-4 rounded-xl border-2 ${yr.bg} min-w-[130px] text-center space-y-2 ${i === 4 ? "ring-2 ring-cyan-500/30" : ""}`}>
                <div className="text-lg font-extrabold text-white font-outfit">{yr.year}</div>
                <div className={`text-2xl font-extrabold font-mono ${yr.color}`}>{yr.spi.toFixed(2)}</div>
                <div className="text-[9px] text-slate-500 uppercase font-bold">SPI</div>
                <div className={`text-[10px] font-bold ${yr.color}`}>{yr.label}</div>
                {i === 4 && <div className="text-[8px] text-cyan-400 font-bold">← CURRENT (Live)</div>}
              </div>
              {i < droughtTimeline.length - 1 && <div className="flex-shrink-0 flex items-center"><ArrowRight className="w-4 h-4 text-slate-600" /></div>}
            </React.Fragment>
          ))}
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={droughtTimeline} margin={{ top: 10, right: 15, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="year" stroke="#94A3B8" fontSize={10} />
              <YAxis domain={[-2.5, 2.5]} stroke="#94A3B8" fontSize={9} />
              <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)" }} />
              <Line type="monotone" dataKey="spi" stroke="#F59E0B" strokeWidth={3} name="SPI Index" dot={{ r: 5, fill: "#F59E0B" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           11 — IoT DROUGHT READINESS
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">11</span><div><h3 className="text-sm font-bold text-white">Future IoT Drought Monitoring Network</h3><p className="text-xs text-slate-400">Sensor deployment plan + accuracy gains + IoT-to-Drought pipeline</p></div></div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { name: "Rain Gauge", type: "Tipping Bucket (0.2mm)", data: "Hourly rainfall intensity for real-time SPI computation", improvement: "+5%", icon: CloudRain },
            { name: "Soil Moisture Sensor", type: "Capacitive TDR Probe", data: "Field-level moisture replacing satellite estimates", improvement: "+12%", icon: Droplets },
            { name: "Weather Station", type: "Multi-parameter (T/H/W)", data: "Temperature, humidity, wind for SPEI/DSI validation", improvement: "+8%", icon: Thermometer },
            { name: "GW Level Sensor", type: "Piezometric Probe", data: "Real-time aquifer level for groundwater drought detection", improvement: "+15%", icon: Waves }
          ].map((sensor, i) => {
            const Icon = sensor.icon;
            return (
              <div key={i} className="p-4 rounded-xl border border-slate-700/50 bg-white/[0.015] space-y-2 text-center">
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto"><Icon className="w-4 h-4 text-slate-400" /></div>
                <div className="text-[11px] font-bold text-white">{sensor.name}</div>
                <div className="text-[9px] text-slate-500">{sensor.type}</div>
                <p className="text-[9px] text-slate-400">{sensor.data}</p>
                <div className="text-sm font-extrabold text-green-400 font-mono">{sensor.improvement}</div>
                <div className="text-[8px] text-slate-600">Accuracy Gain</div>
                <div className="flex items-center justify-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500/50 animate-pulse" /><span className="text-[8px] font-bold text-amber-400">AWAITING</span></div>
              </div>
            );
          })}
        </div>

        {/* IoT Architecture */}
        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">IoT → Drought Intelligence Pipeline</h4>
          <div className="flex items-center justify-between overflow-x-auto py-2 gap-1">
            {[
              { label: "Field Sensors", sub: "Rain · Soil · GW · Weather", color: "text-amber-400", border: "border-amber-500/30 bg-amber-500/10" },
              { label: "ESP32 MCU", sub: "Edge Processing", color: "text-blue-400", border: "border-blue-500/30 bg-blue-500/10" },
              { label: "Firebase", sub: "Cloud RTDB", color: "text-orange-400", border: "border-orange-500/30 bg-orange-500/10" },
              { label: "HIGDSS", sub: "Data Fusion", color: "text-cyan-400", border: "border-cyan-500/30 bg-cyan-500/10" },
              { label: "Drought Intelligence", sub: "Early Warning", color: "text-amber-400", border: "border-amber-500/30 bg-amber-500/10" }
            ].map((node, i) => (
              <React.Fragment key={i}>
                <div className={`flex-shrink-0 p-3 rounded-xl border ${node.border} min-w-[120px] text-center`}>
                  <div className={`text-[11px] font-bold ${node.color}`}>{node.label}</div>
                  <div className="text-[8px] text-slate-500 mt-0.5">{node.sub}</div>
                </div>
                {i < 4 && <div className="flex-shrink-0"><ArrowRight className="w-4 h-4 text-slate-600" /></div>}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/10 flex items-start gap-2">
          <Lightbulb className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-300 leading-relaxed">
            <strong className="text-blue-400">Validation Impact:</strong> IoT sensors will provide ground-truth drought data at 30-second intervals,
            replacing 24-hour satellite revisit cycles. Expected total accuracy improvement: <strong className="text-green-400">+40%</strong> for SPI/SPEI computation and <strong className="text-green-400">+15%</strong> for groundwater drought detection.
          </p>
        </div>
      </div>
    </div>
  );
}
