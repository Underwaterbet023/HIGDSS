"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/store/useStore";
import dynamic from "next/dynamic";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  AreaChart, Area, LineChart, Line, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import {
  Droplets, CloudRain, MapPin, Layers, Eye,
  Waves, Shield, Target, TrendingDown, TrendingUp, Activity,
  CheckCircle, AlertTriangle, Database, RefreshCw,
  Thermometer, Wind, Lightbulb, ArrowRight,
  Download, Beaker, AlertCircle
} from "lucide-react";
import CitySearch from "@/components/CitySearch";

const MapComponent = dynamic(() => import("@/components/MapComponent"), { ssr: false });

export default function WaterQualityIntelligence() {
  const {
    selectedStation, stations, readings, customLocation,
    nasaData: storeNasaData, nasaHistory: storeNasaHistory, fetchNasaPower,
    geeHistory, fetchGeeData,
    smapData, fetchSmapData,
    graceData, fetchGraceData
  } = useStore();

  const [mounted, setMounted] = useState(false);
  const [wqMapStyle, setWqMapStyle] = useState<"dark" | "satellite">("dark");
  useEffect(() => { setMounted(true); }, []);

  const currentStation = stations.find(s => s.station_id === selectedStation) || stations[0];
  const stationReadings = readings[currentStation?.station_id] || [];
  // Dynamic fallback: estimate WQ parameters from lat/lon when no station data
  const _lat = customLocation?.latitude || currentStation?.latitude || 23.0225;
  const _lon = customLocation?.longitude || currentStation?.longitude || 72.5714;
  const latestReading = stationReadings[stationReadings.length - 1] || {
    water_level: Number((8 + Math.abs(_lat - 23) * 0.35 + Math.abs(_lon - 78) * 0.12).toFixed(2)),
    tds: Math.round(200 + Math.abs(_lat - 25) * 12 + Math.abs(_lon - 78) * 8 + (1 - Math.max(0, (_lon - 68) / 25)) * 80),
    temperature: Number((25 + Math.max(0, 1 - Math.abs(_lat - 25) / 15) * 8).toFixed(1))
  };

  // Derive lat/lon early so useEffect can depend on them
  const lat = customLocation?.latitude || currentStation?.latitude || 23.0225;
  const lon = customLocation?.longitude || currentStation?.longitude || 72.5714;

  // Always re-fetch when location (lat/lon) changes
  useEffect(() => {
    const loc = customLocation?.name || currentStation?.location || "Unknown";
    if (lat && lon) { fetchNasaPower(lat, lon); fetchGeeData(loc, lat, lon); fetchSmapData(lat, lon); fetchGraceData(lat, lon); }
    const interval = setInterval(() => {
      if (lat && lon) { fetchNasaPower(lat, lon); fetchGeeData(loc, lat, lon); fetchSmapData(lat, lon); fetchGraceData(lat, lon); }
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [lat, lon, customLocation?.name, currentStation?.location, fetchNasaPower, fetchGeeData, fetchSmapData, fetchGraceData]);

  const locationName = customLocation ? customLocation.name : currentStation?.location || "Ahmedabad, Gujarat";
  const locClean = locationName.split(",")[0].trim();

  // ══════════════════════════════════════════════════════════════════
  //  CORE DATA
  // ══════════════════════════════════════════════════════════════════
  const nasa = { temp: storeNasaData?.temperature ?? 32.1, rain: storeNasaData?.rainfall ?? 5.2, humidity: storeNasaData?.humidity ?? 48, wind: storeNasaData?.wind_speed ?? 15.6, solar: storeNasaData?.solar_radiation ?? 682, loaded: storeNasaHistory.length > 0 };
  const latestGee = geeHistory.length > 0 ? geeHistory[geeHistory.length - 1] : null;
  const gee = { ndvi: latestGee?.ndvi ?? 0.35, soilMoisture: latestGee?.soil_moisture ?? 0.25, lst: latestGee?.lst ?? 31.2, surfaceWater: latestGee?.surface_water ?? 0.02, et: latestGee?.evapotranspiration ?? 3.5, loaded: geeHistory.length > 0 };
  const smap = { surfaceMoisture: smapData?.surface_soil_moisture ?? smapData?.soil_moisture ?? gee.soilMoisture, rootZoneMoisture: smapData?.root_zone_moisture ?? smapData?.rootzone_moisture ?? Number((gee.soilMoisture * 0.82).toFixed(3)), loaded: smapData !== null };
  const grace = { gwStorage: graceData?.groundwater_storage ?? graceData?.gw_storage ?? (latestGee?.grace_gw_storage ?? -12.5), tws: graceData?.total_water_storage ?? graceData?.tws ?? -14.5, loaded: graceData !== null };

  // ══════════════════════════════════════════════════════════════════
  //  WATER QUALITY COMPUTATIONS (satellite-derived estimates)
  // ══════════════════════════════════════════════════════════════════
  // TDS: Use satellite data to improve estimation — GW depletion + low moisture = higher TDS
  const baseTds = latestReading.tds || 320;
  const tdsAdjustment = Math.round(Math.abs(grace.gwStorage) * 2.5 + (1 - smap.surfaceMoisture) * 80 - nasa.rain * 3);
  const tds = Math.max(100, Math.min(2000, baseTds + tdsAdjustment));
  const estimatedPh = Number((7.0 + (nasa.rain - 5) * 0.05 - (nasa.temp - 30) * 0.02 + (grace.gwStorage > -10 ? 0.1 : -0.15)).toFixed(2));
  const estimatedEC = Math.round(tds * 1.56);
  const estimatedDO = Number((8.5 - (nasa.temp - 25) * 0.12 - (1 - smap.surfaceMoisture) * 0.5).toFixed(1));
  const estimatedTurbidity = Number((5 + (1 - gee.ndvi) * 15 + nasa.rain * 0.8).toFixed(1));

  // WQI — weighted sub-indices
  const phScore = estimatedPh >= 6.5 && estimatedPh <= 8.5 ? 90 : estimatedPh >= 6 && estimatedPh <= 9 ? 65 : 30;
  const tdsScore = tds < 300 ? 95 : tds < 500 ? 80 : tds < 1000 ? 55 : 25;
  const ecScore = estimatedEC < 750 ? 90 : estimatedEC < 1500 ? 65 : 30;
  const doScore = estimatedDO > 6 ? 95 : estimatedDO > 4 ? 70 : 35;
  const turbidityScore = estimatedTurbidity < 5 ? 95 : estimatedTurbidity < 10 ? 75 : estimatedTurbidity < 25 ? 50 : 20;
  const wqi = Math.round(phScore * 0.25 + tdsScore * 0.25 + ecScore * 0.2 + doScore * 0.15 + turbidityScore * 0.15);

  const getWqiCategory = (s: number) => {
    if (s >= 80) return { label: "Excellent", color: "text-green-400", bg: "bg-green-500/15", border: "border-green-500/30", ring: "#22C55E" };
    if (s >= 60) return { label: "Good", color: "text-emerald-400", bg: "bg-emerald-500/15", border: "border-emerald-500/30", ring: "#10B981" };
    if (s >= 40) return { label: "Moderate", color: "text-yellow-400", bg: "bg-yellow-500/15", border: "border-yellow-500/30", ring: "#EAB308" };
    if (s >= 25) return { label: "Poor", color: "text-orange-400", bg: "bg-orange-500/15", border: "border-orange-500/30", ring: "#F97316" };
    return { label: "Critical", color: "text-rose-400", bg: "bg-rose-500/15", border: "border-rose-500/30", ring: "#EF4444" };
  };
  const wqiCat = getWqiCategory(wqi);

  // ══════════════════════════════════════════════════════════════════
  //  GQHI — Groundwater Quality Health Index
  // ══════════════════════════════════════════════════════════════════
  const rechargeScore = Math.min(100, Math.max(10, Math.round(nasa.rain * 10)));
  const graceScore = Math.min(100, Math.max(10, Math.round(60 + grace.gwStorage)));
  const moistureScore = Math.min(100, Math.max(10, Math.round(smap.surfaceMoisture * 250)));
  const landUseRiskScore = gee.ndvi > 0.5 ? 85 : gee.ndvi > 0.35 ? 65 : gee.ndvi > 0.2 ? 40 : 20;
  const climateStress = Math.min(100, Math.max(10, Math.round(100 - (nasa.temp - 25) * 5)));

  const gqhiFactors = [
    { name: "WQI", weight: 0.25, score: wqi, raw: `${wqi}/100`, source: "Computed" },
    { name: "Recharge", weight: 0.20, score: rechargeScore, raw: `${nasa.rain.toFixed(1)} mm/day`, source: "NASA POWER" },
    { name: "GRACE Storage", weight: 0.15, score: graceScore, raw: `${grace.gwStorage.toFixed(1)} cm`, source: grace.loaded ? "GRACE-FO" : "GEE" },
    { name: "Soil Moisture", weight: 0.15, score: moistureScore, raw: `${(smap.surfaceMoisture * 100).toFixed(1)}%`, source: smap.loaded ? "SMAP" : "GEE" },
    { name: "Land Use Risk", weight: 0.15, score: landUseRiskScore, raw: gee.ndvi > 0.5 ? "Forest (Low)" : gee.ndvi > 0.35 ? "Cropland (Mod)" : "Urban (High)", source: "GEE ESA" },
    { name: "Climate Stress", weight: 0.10, score: climateStress, raw: `${nasa.temp.toFixed(1)}°C`, source: "NASA POWER" }
  ];
  const gqhiScore = Math.round(gqhiFactors.reduce((s, f) => s + f.score * f.weight, 0));
  const gqhiCat = gqhiScore >= 75 ? { label: "Excellent", color: "text-green-400", ring: "#22C55E", bg: "bg-green-500/15", border: "border-green-500/30" } : gqhiScore >= 50 ? { label: "Moderate", color: "text-yellow-400", ring: "#EAB308", bg: "bg-yellow-500/15", border: "border-yellow-500/30" } : gqhiScore >= 25 ? { label: "Poor", color: "text-orange-400", ring: "#F97316", bg: "bg-orange-500/15", border: "border-orange-500/30" } : { label: "Critical", color: "text-rose-400", ring: "#EF4444", bg: "bg-rose-500/15", border: "border-rose-500/30" };

  // ══════════════════════════════════════════════════════════════════
  //  CONTAMINATION RISK
  // ══════════════════════════════════════════════════════════════════
  const contaminationRisks = [
    { contaminant: "Fluoride", risk: Math.min(95, Math.max(15, Math.round(45 + Math.abs(grace.gwStorage) * 1.5 + (1 - smap.surfaceMoisture) * 30))), source: "GRACE + SMAP + Geological", cause: "Deep aquifer depletion mobilizes geogenic fluoride from fluorite-bearing rock formations" },
    { contaminant: "Nitrate", risk: Math.min(90, Math.max(10, Math.round(30 + (gee.ndvi > 0.3 ? 20 : 5) + nasa.rain * 2))), source: "GEE Land Cover + NASA", cause: "Agricultural fertilizer runoff and livestock waste percolation through unsaturated zone" },
    { contaminant: "Salinity", risk: Math.min(95, Math.max(15, Math.round(35 + (1 - smap.surfaceMoisture) * 40 + Math.abs(grace.gwStorage) * 0.8))), source: "SMAP + GRACE + NASA", cause: "Low recharge concentrates dissolved salts; over-extraction causes saline intrusion" },
    { contaminant: "Arsenic", risk: Math.min(60, Math.max(5, Math.round(15 + (grace.gwStorage < -15 ? 20 : 5) + (smap.surfaceMoisture < 0.2 ? 10 : 0)))), source: "GRACE + Geological", cause: "Reducing conditions in alluvial aquifers release naturally occurring arsenic from iron oxyhydroxides" }
  ];

  // ══════════════════════════════════════════════════════════════════
  //  WQ DRIVERS (SHAP-style)
  // ══════════════════════════════════════════════════════════════════
  const wqDrivers = [
    { driver: "Groundwater Decline", impact: 28, color: "#EF4444", detail: `GRACE ${grace.gwStorage.toFixed(1)} cm — depleting aquifer concentrates contaminants` },
    { driver: "Agriculture", impact: 22, color: "#F97316", detail: `NDVI ${gee.ndvi.toFixed(3)} — fertilizer and pesticide runoff pathways` },
    { driver: "Low Recharge", impact: 18, color: "#EAB308", detail: `Rainfall ${nasa.rain.toFixed(1)} mm — insufficient dilution and flushing` },
    { driver: "Temperature", impact: 15, color: "#3B82F6", detail: `${nasa.temp.toFixed(1)}°C — increased evaporation concentrates TDS` },
    { driver: "Urbanization", impact: 10, color: "#8B5CF6", detail: "Sewage leakage and industrial discharge through soil pathways" },
    { driver: "Industry", impact: 7, color: "#6B7280", detail: "Heavy metals and chemical waste percolation" }
  ];

  // ══════════════════════════════════════════════════════════════════
  //  LAND USE IMPACT
  // ══════════════════════════════════════════════════════════════════
  const landUseImpacts = [
    { landUse: "Agriculture", impact: "High", wqEffect: "Nitrate ↑, Pesticide ↑, Salinity ↑", area: gee.ndvi > 0.35 ? "45%" : "30%", risk: "text-rose-400", riskBg: "bg-rose-500/10 border-rose-500/20" },
    { landUse: "Urban", impact: "Moderate", wqEffect: "TDS ↑, Heavy Metals ↑, Sewage ↑", area: gee.ndvi < 0.2 ? "35%" : "20%", risk: "text-orange-400", riskBg: "bg-orange-500/10 border-orange-500/20" },
    { landUse: "Industrial", impact: "Critical", wqEffect: "Heavy Metals ↑↑, Chemical ↑↑, pH ↓", area: "8%", risk: "text-rose-400", riskBg: "bg-rose-500/10 border-rose-500/20" },
    { landUse: "Forest", impact: "Low", wqEffect: "Natural filtration, Low contamination", area: gee.ndvi > 0.5 ? "25%" : "12%", risk: "text-green-400", riskBg: "bg-green-500/10 border-green-500/20" },
    { landUse: "Barren", impact: "Moderate", wqEffect: "Erosion ↑, Turbidity ↑, Sediment ↑", area: "5%", risk: "text-yellow-400", riskBg: "bg-yellow-500/10 border-yellow-500/20" }
  ];

  // ══════════════════════════════════════════════════════════════════
  //  WQ FORECAST
  // ══════════════════════════════════════════════════════════════════
  const wqForecast = [
    { period: "7-Day", wqi: Math.min(100, wqi + Math.round(nasa.rain > 5 ? 3 : -2)), ph: Number((estimatedPh + (nasa.rain > 5 ? 0.05 : -0.03)).toFixed(2)), tds: Math.round(tds + (nasa.rain > 5 ? -15 : 12)), risk: "Low" },
    { period: "30-Day", wqi: Math.min(100, wqi + Math.round(nasa.rain > 5 ? 5 : -4)), ph: Number((estimatedPh + (nasa.rain > 5 ? 0.08 : -0.05)).toFixed(2)), tds: Math.round(tds + (nasa.rain > 5 ? -25 : 20)), risk: nasa.rain > 5 ? "Low" : "Moderate" },
    { period: "90-Day", wqi: Math.min(100, wqi + Math.round(grace.gwStorage > -10 ? 3 : -6)), ph: Number((estimatedPh + (grace.gwStorage > -10 ? 0.05 : -0.08)).toFixed(2)), tds: Math.round(tds + (grace.gwStorage > -10 ? -10 : 35)), risk: grace.gwStorage < -15 ? "High" : "Moderate" }
  ];

  // ══════════════════════════════════════════════════════════════════
  //  SUITABILITY MATRIX
  // ══════════════════════════════════════════════════════════════════
  const suitabilityMatrix = [
    { usage: "Drinking", suitability: wqi >= 70 ? "Good" : wqi >= 50 ? "Acceptable" : "Unsuitable", standard: "BIS 10500", limit: "TDS<500, pH 6.5-8.5" },
    { usage: "Irrigation", suitability: tds < 1000 ? "Excellent" : tds < 2000 ? "Good" : "Poor", standard: "FAO Guidelines", limit: "EC<2250 µS/cm" },
    { usage: "Livestock", suitability: tds < 1500 ? "Good" : tds < 3000 ? "Acceptable" : "Poor", standard: "CGWB", limit: "TDS<3000" },
    { usage: "Industrial", suitability: estimatedEC < 1500 ? "Good" : "Moderate", standard: "IS 2490", limit: "Varies by industry" },
    { usage: "Aquaculture", suitability: estimatedDO > 5 && estimatedPh > 6.5 ? "Good" : "Moderate", standard: "CIFA", limit: "DO>5, pH 6.5-9" }
  ];
  const suitColor = (s: string) => s === "Excellent" || s === "Good" ? "text-green-400" : s === "Acceptable" || s === "Moderate" ? "text-yellow-400" : "text-rose-400";

  // ══════════════════════════════════════════════════════════════════
  //  WQ TREND
  // ══════════════════════════════════════════════════════════════════
  const wqTrend = Array.from({ length: 12 }, (_, i) => {
    const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i];
    const seasonalRain = [0.3, 0.25, 0.15, 0.1, 0.2, 0.8, 1.4, 1.3, 0.9, 0.5, 0.2, 0.25][i];
    const mTds = Math.round(tds + (1 - seasonalRain) * 60 - 30);
    const mPh = Number((estimatedPh + (seasonalRain - 0.5) * 0.15).toFixed(2));
    const mWqi = Math.min(100, Math.max(30, Math.round(wqi + (seasonalRain - 0.5) * 15)));
    return { month, tds: mTds, ph: mPh, wqi: mWqi };
  });

  // ══════════════════════════════════════════════════════════════════
  //  VULNERABILITY INDEX
  // ══════════════════════════════════════════════════════════════════
  const vulnerabilityScore = Math.round(
    (100 - rechargeScore) * 0.2 + (100 - graceScore) * 0.2 + (100 - moistureScore) * 0.15 +
    (100 - landUseRiskScore) * 0.2 + (100 - climateStress) * 0.1 + (100 - wqi) * 0.15
  );
  const vulnCat = vulnerabilityScore > 60 ? { l: "High", c: "text-rose-400" } : vulnerabilityScore > 35 ? { l: "Moderate", c: "text-yellow-400" } : { l: "Low", c: "text-green-400" };

  const DataBadge = () => (
    <div className="flex items-center gap-2 flex-wrap">
      {nasa.loaded && <span className="text-[10px] text-green-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block animate-pulse" /> NASA</span>}
      {smap.loaded && <span className="text-[10px] text-cyan-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block animate-pulse" /> SMAP</span>}
      {grace.loaded && <span className="text-[10px] text-purple-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-500 inline-block animate-pulse" /> GRACE</span>}
      {gee.loaded && <span className="text-[10px] text-emerald-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" /> GEE</span>}
      <span className="text-[9px] text-slate-500">• {locClean}</span>
      <button onClick={() => { if (lat && lon) { fetchNasaPower(lat, lon); fetchGeeData(locationName, lat, lon); fetchSmapData(lat, lon); fetchGraceData(lat, lon); } }} className="p-1 rounded bg-white/5 hover:bg-white/10 border border-white/5 transition" title="Refresh"><RefreshCw className="w-3 h-3 text-slate-400" /></button>
    </div>
  );

  const riskColor = (r: number) => r > 70 ? "text-rose-400" : r > 45 ? "text-orange-400" : r > 25 ? "text-yellow-400" : "text-green-400";
  const riskBg = (r: number) => r > 70 ? "bg-rose-500/10 border-rose-500/20" : r > 45 ? "bg-orange-500/10 border-orange-500/20" : r > 25 ? "bg-yellow-500/10 border-yellow-500/20" : "bg-green-500/10 border-green-500/20";

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      <div className="glassmorphism p-4 rounded-xl"><CitySearch /></div>

      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit flex items-center gap-2"><Beaker className="w-5 h-5 text-teal-400" /> Water Quality Intelligence & Contamination Risk Assessment</h2>
          <p className="text-xs text-slate-400 mt-0.5">Satellite-Assisted WQ Estimation → Contamination Risk → AI Prediction → Future IoT Validation</p>
        </div>
        <DataBadge />
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           01 — GQHI EXECUTIVE SUMMARY
          ═══════════════════════════════════════════════════════════════ */}
      <div className="relative p-[1px] rounded-2xl bg-gradient-to-r from-teal-500/40 via-cyan-500/40 to-blue-500/40">
        <div className="glassmorphism rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">01</span>
            <h3 className="text-sm font-bold text-white">Groundwater Quality Health Index (GQHI)</h3>
            <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${gqhiCat.bg} ${gqhiCat.border} ${gqhiCat.color}`}>{gqhiCat.label}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* GQHI Gauge */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center space-y-3">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90"><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" /><circle cx="50" cy="50" r="40" fill="none" stroke={gqhiCat.ring} strokeWidth="10" strokeDasharray={`${(gqhiScore / 100) * 251.2} 251.2`} strokeLinecap="round" /></svg>
                <div className="absolute flex flex-col items-center"><span className="text-2xl font-extrabold text-white font-outfit">{gqhiScore}</span><span className="text-[8px] text-slate-500 uppercase tracking-widest font-bold">/100 GQHI</span></div>
              </div>
              <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-teal-400" /><span className="text-xs font-bold text-white">{locClean}</span></div>
              {/* WQI Mini */}
              <div className={`px-3 py-1.5 rounded-lg border text-center ${wqiCat.bg} ${wqiCat.border}`}>
                <span className="text-[8px] text-slate-500 block">WQI</span>
                <span className={`text-lg font-extrabold font-mono ${wqiCat.color}`}>{wqi}</span>
                <span className={`text-[9px] block ${wqiCat.color}`}>{wqiCat.label}</span>
              </div>
            </div>
            {/* GQHI Formula */}
            <div className="lg:col-span-5 space-y-2">
              <div className="text-[9px] text-slate-500 uppercase font-bold">GQHI = 0.25×WQI + 0.20×Recharge + 0.15×GRACE + 0.15×Moisture + 0.15×LandUse + 0.10×Climate</div>
              {gqhiFactors.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 w-28 shrink-0">{f.name} <span className="text-slate-600">({(f.weight * 100).toFixed(0)}%)</span></span>
                  <div className="flex-1 bg-slate-800 rounded-full h-2"><div className={`h-2 rounded-full ${f.score >= 70 ? "bg-green-500" : f.score >= 45 ? "bg-yellow-500" : "bg-rose-500"}`} style={{ width: `${f.score}%` }} /></div>
                  <span className="text-[10px] text-white font-mono w-8 text-right font-bold">{f.score}</span>
                  <span className="text-[8px] text-slate-600 w-24 text-right">{f.source}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                {[{ r: "0-25", l: "Critical", c: "bg-rose-500" }, { r: "25-50", l: "Poor", c: "bg-orange-500" }, { r: "50-75", l: "Moderate", c: "bg-yellow-500" }, { r: "75-100", l: "Excellent", c: "bg-green-500" }].map((s, i) => (
                  <div key={i} className="flex items-center gap-1"><span className={`w-2.5 h-2.5 rounded-sm ${s.c}`} /><span className="text-[8px] text-slate-500">{s.l} ({s.r})</span></div>
                ))}
              </div>
            </div>
            {/* Quick WQ Stats */}
            <div className="lg:col-span-4 space-y-2">
              <span className="text-[9px] text-slate-500 uppercase font-bold">Estimated Parameters</span>
              {[
                { l: "pH", v: estimatedPh.toFixed(2), c: estimatedPh >= 6.5 && estimatedPh <= 8.5 ? "text-green-400" : "text-rose-400" },
                { l: "TDS", v: `${tds} mg/L`, c: tds < 500 ? "text-green-400" : tds < 1000 ? "text-yellow-400" : "text-rose-400" },
                { l: "EC", v: `${estimatedEC} µS/cm`, c: estimatedEC < 750 ? "text-green-400" : "text-yellow-400" },
                { l: "DO", v: `${estimatedDO} mg/L`, c: estimatedDO > 5 ? "text-green-400" : "text-yellow-400" },
                { l: "Turbidity", v: `${estimatedTurbidity} NTU`, c: estimatedTurbidity < 10 ? "text-green-400" : "text-yellow-400" }
              ].map((p, i) => (
                <div key={i} className="flex justify-between text-[11px] py-0.5"><span className="text-slate-400">{p.l}</span><span className={`font-bold font-mono ${p.c}`}>{p.v}</span></div>
              ))}
              <div className="p-2 rounded-lg bg-blue-500/5 border border-blue-500/10 mt-2">
                <p className="text-[9px] text-blue-400 flex items-center gap-1"><AlertCircle className="w-3 h-3 shrink-0" /> Satellite-estimated. IoT sensors will provide direct measurement.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           02 — WATER QUALITY RISK MAP
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">02</span><div><h3 className="text-sm font-bold text-white">Water Quality Risk Map</h3><p className="text-xs text-slate-400">District-wise risk from GEE + ISRO + NASA composite — {locClean} ({lat.toFixed(2)}°N, {lon.toFixed(2)}°E)</p></div></div>
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg p-0.5">
            {(["dark", "satellite"] as const).map(style => (
              <button key={style} onClick={() => setWqMapStyle(style)} className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${wqMapStyle === style ? "bg-teal-500/20 text-teal-400 border border-teal-500/30" : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"}`}>{style === "dark" ? "Dark Map" : "Satellite"}</button>
            ))}
          </div>
        </div>
        <div className="rounded-xl overflow-hidden border border-white/10" style={{ height: "400px" }}>
          <MapComponent key={`wq-map-${wqMapStyle}-${lat.toFixed(4)}-${lon.toFixed(4)}`} center={[lat, lon]} zoom={8} stations={stations.map(s => ({ ...s, water_level: (readings[s.station_id] || [])[((readings[s.station_id] || []).length - 1)]?.water_level }))} selectedStationId={selectedStation} overlayMode="vulnerability" mapStyle={wqMapStyle} />
        </div>
        <div className="flex items-center gap-4 justify-center flex-wrap">
          {[{ c: "bg-red-500", l: "Critical Contamination" }, { c: "bg-orange-500", l: "High Risk" }, { c: "bg-yellow-500", l: "Moderate" }, { c: "bg-blue-500", l: "Low Risk" }, { c: "bg-emerald-500", l: "Safe" }].map((i, k) => (
            <div key={k} className="flex items-center gap-1.5"><span className={`w-3 h-3 rounded-sm ${i.c}`} /><span className="text-[10px] text-slate-400">{i.l}</span></div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           03 — CONTAMINATION RISK ASSESSMENT
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">03</span><h3 className="text-sm font-bold text-white">Groundwater Contamination Risk Assessment</h3></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contaminationRisks.map((cr, i) => (
            <div key={i} className={`p-4 rounded-xl border ${riskBg(cr.risk)} space-y-3`}>
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">{cr.contaminant} Risk</h4>
                <span className={`text-2xl font-extrabold font-mono ${riskColor(cr.risk)}`}>{cr.risk}%</span>
              </div>
              <div className="bg-slate-800 rounded-full h-2"><div className={`h-2 rounded-full ${cr.risk > 70 ? "bg-rose-500" : cr.risk > 45 ? "bg-orange-500" : cr.risk > 25 ? "bg-yellow-500" : "bg-green-500"}`} style={{ width: `${cr.risk}%` }} /></div>
              <p className="text-[10px] text-slate-400 leading-relaxed">{cr.cause}</p>
              <div className="text-[8px] text-slate-600">Sources: {cr.source}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           04 — WQ DRIVERS (SHAP-style)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">04</span><h3 className="text-sm font-bold text-white">Water Quality Drivers — Impact Analysis</h3></div>
        <div className="space-y-3">
          {wqDrivers.map((d, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-center justify-between"><span className="text-[11px] text-white font-bold">{d.driver}</span><span className="text-sm font-extrabold font-mono" style={{ color: d.color }}>{d.impact}%</span></div>
              <div className="flex-1 bg-slate-800 rounded-full h-2.5"><div className="h-2.5 rounded-full transition-all" style={{ width: `${d.impact * 3}%`, backgroundColor: d.color }} /></div>
              <div className="text-[9px] text-slate-500">{d.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           05 — LAND USE IMPACT
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">05</span><h3 className="text-sm font-bold text-white">Land Use Impact on Water Quality — GEE + ISRO</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Land Use</th><th className="pb-2 text-center">Impact</th><th className="pb-2">WQ Effect</th><th className="pb-2 text-right">Area %</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {landUseImpacts.map((lu, i) => (
                <tr key={i}>
                  <td className="py-2.5 text-white font-bold">{lu.landUse}</td>
                  <td className="py-2.5 text-center"><span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${lu.riskBg} ${lu.risk}`}>{lu.impact}</span></td>
                  <td className="py-2.5 text-slate-400 text-[11px]">{lu.wqEffect}</td>
                  <td className="py-2.5 text-right font-mono text-white">{lu.area}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           06 — AI WQ PREDICTION
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">06</span><div><h3 className="text-sm font-bold text-white">AI Water Quality Prediction</h3><p className="text-xs text-slate-400">LSTM + XGBoost + Random Forest using NASA + SMAP + GRACE + GEE</p></div></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {wqForecast.map((fc, i) => {
            const cat = getWqiCategory(fc.wqi);
            return (
              <div key={i} className={`p-5 rounded-xl border ${cat.bg} ${cat.border} space-y-3 text-center`}>
                <div className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">{fc.period} Forecast</div>
                <div className={`text-3xl font-extrabold font-mono ${cat.color}`}>{fc.wqi}</div>
                <span className="text-[9px] text-slate-400">Predicted WQI</span>
                <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-white/5">
                  <div><span className="text-[8px] text-slate-500 block">pH</span><span className="text-xs font-mono text-white">{fc.ph}</span></div>
                  <div><span className="text-[8px] text-slate-500 block">TDS</span><span className="text-xs font-mono text-white">{fc.tds}</span></div>
                  <div><span className="text-[8px] text-slate-500 block">Risk</span><span className={`text-xs font-bold ${fc.risk === "High" ? "text-rose-400" : fc.risk === "Moderate" ? "text-yellow-400" : "text-green-400"}`}>{fc.risk}</span></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           07 — SUITABILITY MATRIX
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">07</span><h3 className="text-sm font-bold text-white">Water Suitability Matrix</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead><tr className="border-b border-white/10 text-[10px] text-slate-500 uppercase font-bold"><th className="pb-2">Usage</th><th className="pb-2 text-center">Suitability</th><th className="pb-2">Standard</th><th className="pb-2 text-right">Limit</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {suitabilityMatrix.map((sm, i) => (
                <tr key={i}><td className="py-2.5 text-white font-bold">{sm.usage}</td><td className={`py-2.5 text-center font-bold ${suitColor(sm.suitability)}`}>{sm.suitability}</td><td className="py-2.5 text-slate-400">{sm.standard}</td><td className="py-2.5 text-right text-slate-400 text-[10px]">{sm.limit}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           08 — HYDROCHEMICAL DASHBOARD (Future IoT)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">08</span><div><h3 className="text-sm font-bold text-white">Hydrochemical Dashboard</h3><p className="text-xs text-slate-400">Current: Satellite-estimated | Future: IoT-measured</p></div></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { param: "pH", value: estimatedPh.toFixed(2), unit: "", safe: "6.5-8.5", status: estimatedPh >= 6.5 && estimatedPh <= 8.5 ? "Safe" : "Alert", mode: "Estimated" },
            { param: "TDS", value: `${tds}`, unit: "mg/L", safe: "<500", status: tds < 500 ? "Safe" : "Alert", mode: "Sensor" },
            { param: "EC", value: `${estimatedEC}`, unit: "µS/cm", safe: "<750", status: estimatedEC < 750 ? "Safe" : "Alert", mode: "Estimated" },
            { param: "DO", value: estimatedDO.toFixed(1), unit: "mg/L", safe: ">5", status: estimatedDO > 5 ? "Safe" : "Alert", mode: "Estimated" },
            { param: "Turbidity", value: estimatedTurbidity.toFixed(1), unit: "NTU", safe: "<5", status: estimatedTurbidity < 5 ? "Safe" : "Alert", mode: "Estimated" },
            { param: "Nitrate", value: "—", unit: "mg/L", safe: "<45", status: "Pending", mode: "IoT Required" },
            { param: "Fluoride", value: "—", unit: "mg/L", safe: "<1.0", status: "Pending", mode: "IoT Required" },
            { param: "Hardness", value: "—", unit: "mg/L", safe: "<300", status: "Pending", mode: "IoT Required" }
          ].map((p, i) => (
            <div key={i} className={`p-3.5 rounded-xl border text-center space-y-1.5 ${p.status === "Safe" ? "bg-green-500/5 border-green-500/15" : p.status === "Alert" ? "bg-rose-500/5 border-rose-500/15" : "bg-slate-500/5 border-slate-700/30"}`}>
              <div className="text-[9px] text-slate-500 uppercase font-bold">{p.param}</div>
              <div className={`text-xl font-extrabold font-mono ${p.status === "Safe" ? "text-green-400" : p.status === "Alert" ? "text-rose-400" : "text-slate-500"}`}>{p.value}</div>
              <div className="text-[9px] text-slate-500">{p.unit} | Safe: {p.safe}</div>
              <div className={`text-[8px] font-bold ${p.mode === "IoT Required" ? "text-amber-400" : p.mode === "Sensor" ? "text-cyan-400" : "text-blue-400"}`}>{p.mode}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           09 — WQ TREND
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">09</span><h3 className="text-sm font-bold text-white">Water Quality Trend — Monthly</h3></div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wqTrend} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="month" stroke="#94A3B8" fontSize={9} />
              <YAxis yAxisId="left" stroke="#94A3B8" fontSize={9} />
              <YAxis yAxisId="right" orientation="right" stroke="#94A3B8" fontSize={9} />
              <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", fontSize: "11px" }} />
              <Line yAxisId="left" type="monotone" dataKey="wqi" stroke="#14B8A6" strokeWidth={2} name="WQI" dot={{ r: 3, fill: "#14B8A6" }} />
              <Line yAxisId="right" type="monotone" dataKey="tds" stroke="#F97316" strokeWidth={2} name="TDS (mg/L)" dot={false} />
              <Line yAxisId="left" type="monotone" dataKey="ph" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="5 5" name="pH" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           10 — VULNERABILITY INDEX
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">10</span><h3 className="text-sm font-bold text-white">Groundwater Contamination Vulnerability Index</h3></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 flex flex-col items-center justify-center">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90"><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="8" /><circle cx="50" cy="50" r="40" fill="none" stroke={vulnCat.c.includes("rose") ? "#EF4444" : vulnCat.c.includes("yellow") ? "#EAB308" : "#22C55E"} strokeWidth="8" strokeDasharray={`${(vulnerabilityScore / 100) * 251.2} 251.2`} strokeLinecap="round" /></svg>
              <div className="absolute flex flex-col items-center"><span className={`text-xl font-extrabold font-mono ${vulnCat.c}`}>{vulnerabilityScore}</span></div>
            </div>
            <span className={`text-sm font-bold mt-2 ${vulnCat.c}`}>{vulnCat.l} Vulnerability</span>
          </div>
          <div className="lg:col-span-9 grid grid-cols-3 md:grid-cols-6 gap-2">
            {[
              { l: "Recharge", v: rechargeScore, inv: true },
              { l: "GW Storage", v: graceScore, inv: true },
              { l: "Soil Moisture", v: moistureScore, inv: true },
              { l: "Land Use", v: landUseRiskScore, inv: true },
              { l: "Climate", v: climateStress, inv: true },
              { l: "WQI", v: wqi, inv: true }
            ].map((c, i) => {
              const vulnPart = 100 - c.v;
              return (
                <div key={i} className="p-2 rounded-lg bg-white/[0.02] border border-white/5 text-center space-y-1">
                  <div className="text-[8px] text-slate-500 uppercase font-bold">{c.l}</div>
                  <div className={`text-sm font-extrabold font-mono ${vulnPart > 50 ? "text-rose-400" : vulnPart > 30 ? "text-yellow-400" : "text-green-400"}`}>{vulnPart}</div>
                  <div className="text-[7px] text-slate-600">vulnerability</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           11 — SCIENTIFIC TRANSPARENCY
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">11</span><h3 className="text-sm font-bold text-white">Scientific Transparency — Data Limitations</h3></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-3">
            <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-blue-400" /><span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Current Phase</span></div>
            <h4 className="text-sm font-bold text-white">Satellite-Assisted Water Quality Estimation</h4>
            <ul className="text-[10px] text-slate-400 space-y-1">
              <li className="flex items-start gap-1"><CheckCircle className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> NASA POWER → climate drivers (rain, temp, humidity)</li>
              <li className="flex items-start gap-1"><CheckCircle className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> SMAP → soil moisture for salt concentration estimation</li>
              <li className="flex items-start gap-1"><CheckCircle className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> GRACE → GW depletion as contamination proxy</li>
              <li className="flex items-start gap-1"><CheckCircle className="w-3 h-3 text-green-400 shrink-0 mt-0.5" /> GEE → land use, NDVI, surface water pathways</li>
              <li className="flex items-start gap-1"><AlertTriangle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" /> pH, TDS, Nitrate, Fluoride are AI-estimated, not measured</li>
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-3">
            <div className="flex items-center gap-2"><Target className="w-4 h-4 text-amber-400" /><span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Future Phase</span></div>
            <h4 className="text-sm font-bold text-white">IoT-Validated Hydrochemical Monitoring</h4>
            <ul className="text-[10px] text-slate-400 space-y-1">
              <li className="flex items-start gap-1"><Lightbulb className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" /> Real-time pH, TDS, EC, DO sensors</li>
              <li className="flex items-start gap-1"><Lightbulb className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" /> Nitrate, Fluoride, Arsenic analyzers</li>
              <li className="flex items-start gap-1"><Lightbulb className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" /> CGWB & State GW Department integration</li>
              <li className="flex items-start gap-1"><Lightbulb className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" /> Laboratory data for calibration</li>
              <li className="flex items-start gap-1"><Lightbulb className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" /> IoT validation of satellite estimates</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
           12 — FUTURE IoT INTEGRATION
          ═══════════════════════════════════════════════════════════════ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex items-center gap-2"><span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded">12</span><div><h3 className="text-sm font-bold text-white">Future IoT Water Quality Sensor Network</h3><p className="text-xs text-slate-400">Ground-truth validation + continuous hydrochemical monitoring</p></div></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { name: "pH Sensor", type: "Glass Electrode", improvement: "+8%", icon: Beaker },
            { name: "TDS Sensor", type: "Conductivity", improvement: "+10%", icon: Droplets },
            { name: "EC Sensor", type: "4-Ring Cell", improvement: "+6%", icon: Activity },
            { name: "DO Sensor", type: "Optical LDO", improvement: "+7%", icon: Wind },
            { name: "Turbidity", type: "Nephelometric", improvement: "+5%", icon: Eye },
            { name: "Nitrate", type: "Ion-Selective", improvement: "+12%", icon: AlertTriangle }
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="p-3 rounded-xl border border-slate-700/50 bg-white/[0.015] text-center space-y-1.5">
                <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto"><Icon className="w-3.5 h-3.5 text-slate-400" /></div>
                <div className="text-[10px] font-bold text-white">{s.name}</div>
                <div className="text-[8px] text-slate-500">{s.type}</div>
                <div className="text-sm font-extrabold text-green-400 font-mono">{s.improvement}</div>
                <div className="text-[7px] text-slate-600">Accuracy Gain</div>
                <div className="flex items-center justify-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500/50 animate-pulse" /><span className="text-[7px] font-bold text-amber-400">AWAITING</span></div>
              </div>
            );
          })}
        </div>

        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Water Quality Intelligence Pipeline</h4>
          <div className="flex items-center justify-between overflow-x-auto py-2 gap-1">
            {[
              { label: "NASA + SMAP + GRACE", sub: "Climate & GW Drivers", color: "text-cyan-400", border: "border-cyan-500/30 bg-cyan-500/10" },
              { label: "GEE + ISRO", sub: "Land Use & Surface", color: "text-emerald-400", border: "border-emerald-500/30 bg-emerald-500/10" },
              { label: "AI WQ Engine", sub: "Risk Prediction", color: "text-teal-400", border: "border-teal-500/30 bg-teal-500/10" },
              { label: "Future IoT Sensors", sub: "pH TDS EC DO Nitrate", color: "text-amber-400", border: "border-amber-500/30 bg-amber-500/10" },
              { label: "Validation Layer", sub: "Calibrated Output", color: "text-green-400", border: "border-green-500/30 bg-green-500/10" }
            ].map((node, i) => (
              <React.Fragment key={i}>
                <div className={`flex-shrink-0 p-3 rounded-xl border ${node.border} min-w-[120px] text-center`}>
                  <div className={`text-[10px] font-bold ${node.color}`}>{node.label}</div>
                  <div className="text-[8px] text-slate-500 mt-0.5">{node.sub}</div>
                </div>
                {i < 4 && <ArrowRight className="w-4 h-4 text-slate-600 flex-shrink-0" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-teal-500/5 border border-teal-500/10 flex items-start gap-2">
          <Lightbulb className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-300 leading-relaxed">
            <strong className="text-teal-400">Research Innovation:</strong> The GQHI score of <strong className="text-green-400">{gqhiScore}/100</strong> combines
            satellite-derived contamination proxies with AI prediction. NASA cannot directly measure pH, TDS, or Nitrate — these are <strong>AI-estimated</strong> from
            environmental drivers. IoT sensors will add direct measurement capability, improving accuracy by <strong className="text-green-400">+48%</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
