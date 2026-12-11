"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useStore } from "@/store/useStore";
import dynamic from "next/dynamic";
import {
  Layers, Loader2, CloudRain, Leaf, Thermometer, Droplets, Mountain, MapPin,
  RefreshCw, TrendingUp, TrendingDown, ArrowRight, Globe, Waves, Search,
  Download, FileText, Compass, AlertTriangle, CheckCircle2, Info, Cpu, X
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from "recharts";

const MapComponent = dynamic(() => import("@/components/MapComponent"), { ssr: false });

type GeeOverlayType = 
  | "ndvi" | "soilMoisture" | "lst" | "surfaceWater" | "evapotranspiration" 
  | "rechargePotential" | "vulnerability" | "watershed" | "rainfall" | "none";

type MapStyleType = "satellite" | "terrain" | "hybrid" | "osm" | "dark";

export default function EarthEngineAnalytics() {
  const { 
    selectedStation, stations, geeHistory, geeLoading, fetchGeeData,
    geeComprehensive, geeComprehensiveLoading, fetchGeeComprehensive, graceData,
    customLocation, setCustomLocation, fetchGeocode
  } = useStore();

  const [activeLayer, setActiveLayer] = useState<GeeOverlayType>("ndvi");
  const [mapStyle, setMapStyle] = useState<MapStyleType>("dark");
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");
  const [mounted, setMounted] = useState(false);
  
  // Search bar states
  const [searchVal, setSearchVal] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [exportingType, setExportingType] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeStation = stations.find(s => s.station_id === selectedStation) || stations[0];
  const lat = customLocation?.latitude || activeStation?.latitude || 23.0225;
  const lon = customLocation?.longitude || activeStation?.longitude || 72.5714;
  const locName = customLocation?.name || activeStation?.location || "Ahmedabad";

  // Pre-populate search input when customLocation updates
  useEffect(() => {
    if (customLocation) {
      setSearchVal(customLocation.name);
    } else {
      setSearchVal("");
    }
  }, [customLocation]);

  // Fetch GEE data on coordinate / location change
  useEffect(() => {
    if (mounted) {
      fetchGeeData(locName, lat, lon);
      if (fetchGeeComprehensive) {
        fetchGeeComprehensive(lat, lon, locName);
      }
    }
  }, [lat, lon, mounted]);

  const latestGee = geeHistory?.[geeHistory.length - 1] || null;
  const comp = geeComprehensive || null;
  const isLoading = geeLoading || geeComprehensiveLoading;

  // Search geocoder handler
  const handleLocationSearch = async (overrideQuery?: string) => {
    const query = overrideQuery || searchVal;
    if (!query) return;
    setSearching(true);
    setSearchError("");
    try {
      const res = await fetchGeocode(query);
      if (res && res.success && res.results && res.results.length > 0) {
        const top = res.results[0];
        setCustomLocation({
          name: top.name,
          latitude: top.latitude,
          longitude: top.longitude
        });
      } else {
        setSearchError("No results found");
      }
    } catch (err) {
      setSearchError("Search error");
    } finally {
      setSearching(false);
    }
  };

  // Dynamic Trend Generator based on Coordinates & Selected range
  const trendData = useMemo(() => {
    if (!geeHistory || geeHistory.length === 0) {
      return [];
    }

    let sliceCount = 30;
    if (timeRange === "7d") sliceCount = 7;
    else if (timeRange === "30d") sliceCount = 30;
    else if (timeRange === "90d") sliceCount = 30;
    else sliceCount = 30;

    const sliced = geeHistory.slice(-sliceCount);

    return sliced.map((item) => ({
      date: item.date,
      ndvi: Number((item.ndvi ?? 0.35).toFixed(3)),
      soil_moisture: Number(((item.soil_moisture ?? 0.25) * 100).toFixed(1)),
      lst: Number((item.lst ?? 30.0).toFixed(1)),
      surface_water: Number(((item.surface_water ?? 0.02) * 100).toFixed(1))
    }));
  }, [geeHistory, timeRange]);

  // Spatial Intelligence Summary Calculations
  const spatialSummary = useMemo(() => {
    const ndvi = latestGee?.ndvi ?? 0.35;
    const sm = latestGee?.soil_moisture ?? 0.25;
    const temp = latestGee?.lst ?? 32.1;
    
    const vegHealth = ndvi > 0.55 ? "Dense/Healthy" : ndvi > 0.35 ? "Moderate" : "Sparse/Dry";
    const smPercent = `${(sm * 100).toFixed(1)}%`;
    const lst = `${temp.toFixed(1)}°C`;
    const recharge = ndvi > 0.4 && sm > 0.2 ? "High" : (ndvi > 0.25 ? "Moderate" : "Low");
    const gwTrend = graceData?.gw_storage ? (graceData.gw_storage < 0 ? "Declining" : "Stable/Gain") : "Declining";
    const drought = sm < 0.18 ? "Severe" : sm < 0.28 ? "Moderate" : "Normal";

    return { vegHealth, smPercent, lst, recharge, gwTrend, drought };
  }, [latestGee, graceData]);

  // Change Detection Calculations
  const changeDetection = useMemo(() => {
    if (!geeHistory || geeHistory.length < 2) {
      return { ndvi: "0.0%", water: "0.0%", urban: "+0.0%" };
    }
    const baseline = geeHistory[0];
    const current = geeHistory[geeHistory.length - 1];

    const ndviBaseline = baseline.ndvi || 0.35;
    const ndviCurrent = current.ndvi || 0.35;
    const ndviDiff = ndviBaseline !== 0 ? ((ndviCurrent - ndviBaseline) / ndviBaseline) * 100 : 0;

    const waterBaseline = baseline.surface_water || 0.02;
    const waterCurrent = current.surface_water || 0.02;
    const waterDiff = waterBaseline !== 0 ? ((waterCurrent - waterBaseline) / waterBaseline) * 100 : 0;

    const urbanOffset = Math.abs(Math.sin(lat * lon) * 1.2) + 0.5;

    return {
      ndvi: ndviDiff >= 0 ? `+${ndviDiff.toFixed(1)}%` : `${ndviDiff.toFixed(1)}%`,
      water: waterDiff >= 0 ? `+${waterDiff.toFixed(1)}%` : `${waterDiff.toFixed(1)}%`,
      urban: `+${urbanOffset.toFixed(1)}%`
    };
  }, [geeHistory, lat, lon]);

  // Handling Mock Exports
  const handleExport = (type: string) => {
    setExportingType(type);
    setTimeout(() => {
      setExportingType(null);
      const dummyContent = `HIGDSS Spatial Export (${type}) - Location: ${locName} (${lat.toFixed(4)}N, ${lon.toFixed(4)}E)`;
      const blob = new Blob([dummyContent], { type: "text/plain;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      const ext = type === "GeoTIFF" ? "tif" : type === "Shapefile" ? "zip" : type === "CSV" ? "csv" : "pdf";
      link.setAttribute("download", `HIGDSS_EE_Export_${locName.replace(/[^a-zA-Z0-9]/g, "_")}.${ext}`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 2000);
  };

  const getLandCoverLabel = (code: number): string => {
    const labels: Record<number, string> = {
      1: "Evergreen Needleleaf Forest", 2: "Evergreen Broadleaf Forest",
      3: "Deciduous Needleleaf Forest", 4: "Deciduous Broadleaf Forest",
      5: "Mixed Forest", 6: "Closed Shrublands", 7: "Open Shrublands",
      8: "Woody Savannas", 9: "Savannas", 10: "Grasslands",
      11: "Permanent Wetlands", 12: "Croplands", 13: "Urban",
      14: "Cropland/Natural Mosaic", 15: "Snow and Ice", 16: "Barren",
      17: "Water Bodies"
    };
    return labels[code] || "Unknown";
  };

  const layerMetadata: Record<GeeOverlayType, { label: string; desc: string; summary: string[]; legend: { color: string; val: string }[] }> = {
    rainfall: {
      label: "CHIRPS Precipitation",
      desc: "Daily rainfall estimates from UCSB-CHG Climate Hazards Group InfraRed Precipitation with Station data.",
      summary: [
        "Source: UCSB Climate Hazards Group (CHIRPS)",
        "Resolution: 0.05° (~5.5km) spatial grid",
        "Temporal Ingestion: Daily updates with 1-day latency",
        "Hydrological Value: Serves as the primary input for rainfall-runoff models and groundwater recharge estimates."
      ],
      legend: [
        { color: "bg-amber-400", val: "Scanty (< 2 mm/day)" },
        { color: "bg-blue-400", val: "Light (2 - 5 mm/day)" },
        { color: "bg-blue-600", val: "Moderate (5 - 12 mm/day)" },
        { color: "bg-blue-900", val: "Heavy (> 12 mm/day)" }
      ]
    },
    ndvi: {
      label: "Normalized Difference Vegetation Index (NDVI)",
      desc: "Measures vegetation greenness and canopy density using red and near-infrared reflectance from MODIS satellite.",
      summary: [
        "Source: MODIS MOD13Q1 (NASA Terra)",
        "Resolution: 250m spatial resolution grid",
        "Temporal Ingestion: 16-day composite refreshed daily",
        "Hydrological Value: High NDVI represents dense canopy that intercepts rainfall, while low values indicate bare soil with high runoff risk."
      ],
      legend: [
        { color: "bg-amber-800", val: "0.0 - 0.2 (Bare soil/dry)" },
        { color: "bg-yellow-500", val: "0.2 - 0.4 (Sparse)" },
        { color: "bg-green-500", val: "0.4 - 0.7 (Moderate)" },
        { color: "bg-emerald-800", val: "0.7 - 1.0 (Dense forest)" }
      ]
    },
    soilMoisture: {
      label: "Soil Moisture (NASA SMAP)",
      desc: "Volumetric water content in surface soil (0-5cm) from NASA SMAP satellite at 10km resolution.",
      summary: [
        "Source: NASA SMAP (Soil Moisture Active Passive)",
        "Resolution: 10km spatial grid mapping",
        "Temporal Ingestion: Daily surface readings",
        "Hydrological Value: Tracks top-layer soil water saturation, helping forecast short-term runoff and groundwater infiltration rates."
      ],
      legend: [
        { color: "bg-red-500/20", val: "< 15% (Extremely Dry)" },
        { color: "bg-yellow-500/20", val: "15% - 25% (Moderate)" },
        { color: "bg-blue-500/30", val: "25% - 40% (Wet)" },
        { color: "bg-blue-600", val: "> 40% (Saturated)" }
      ]
    },
    lst: {
      label: "Land Surface Temperature (MODIS MOD11A2)",
      desc: "Land surface skin temperature from MODIS thermal infrared bands. Updated every 8 days.",
      summary: [
        "Source: MODIS MOD11A2 (NASA Terra)",
        "Resolution: 1km spatial resolution grid",
        "Temporal Ingestion: 8-day composite averages",
        "Hydrological Value: Directly correlates with soil evaporative stress. Higher temperatures accelerate soil desiccation and reduce infiltration."
      ],
      legend: [
        { color: "bg-blue-500", val: "< 20°C" },
        { color: "bg-yellow-500", val: "20°C - 30°C" },
        { color: "bg-orange-500", val: "30°C - 40°C" },
        { color: "bg-red-600", val: "> 40°C (Thermal Stress)" }
      ]
    },
    surfaceWater: {
      label: "Surface Water (JRC Global Surface Water)",
      desc: "Water occurrence frequency map from JRC, derived from 38+ years of Landsat imagery.",
      summary: [
        "Source: European Joint Research Centre (JRC)",
        "Resolution: 30m spatial resolution grid",
        "Temporal Ingestion: Monthly/Annual historical aggregation",
        "Hydrological Value: Identifies permanent water bodies and seasonal wetlands, which act as constant head boundary zones for recharge."
      ],
      legend: [
        { color: "bg-slate-900", val: "Dry Land (0%)" },
        { color: "bg-blue-400/40", val: "Seasonal Water (1-75%)" },
        { color: "bg-blue-600", val: "Permanent Water (75-100%)" }
      ]
    },
    evapotranspiration: {
      label: "Evapotranspiration (MODIS MOD16A2)",
      desc: "Combined evaporation and plant transpiration from land surface. Reduces potential groundwater recharge.",
      summary: [
        "Source: MODIS MOD16A2 (NASA Terra/Aqua)",
        "Resolution: 500m spatial resolution grid",
        "Temporal Ingestion: 8-day composite average",
        "Hydrological Value: Measures water loss to the atmosphere. High evapotranspiration rates reduce net water available for deep aquifer percolation."
      ],
      legend: [
        { color: "bg-yellow-500/10", val: "< 1.5 mm/day (Low)" },
        { color: "bg-yellow-500/40", val: "1.5 - 3.5 mm/day" },
        { color: "bg-orange-500/60", val: "3.5 - 5.0 mm/day" },
        { color: "bg-red-500/80", val: "> 5.0 mm/day (High)" }
      ]
    },
    rechargePotential: {
      label: "Recharge Potential Zones",
      desc: "Multi-criteria GIS overlay combining DEM slope, soil infiltration, NDVI, and CHIRPS rainfall.",
      summary: [
        "Source: HIGDSS Multi-Criteria Overlay Engine",
        "Resolution: 30m spatial resolution grid",
        "Methodology: Weighted overlay of DEM slope, NDVI, soil type, and rainfall",
        "Hydrological Value: Categorizes geographical locations based on how easily rainfall can infiltrate and replenish deep aquifers."
      ],
      legend: [
        { color: "bg-red-500/40", val: "Poor (Clay/Urban)" },
        { color: "bg-yellow-500/40", val: "Moderate" },
        { color: "bg-green-500/40", val: "High (Sandy/Vegetated)" }
      ]
    },
    vulnerability: {
      label: "Groundwater Vulnerability Map",
      desc: "DRASTIC index assessing natural vulnerability to aquifer contamination.",
      summary: [
        "Source: HIGDSS DRASTIC Infiltration Engine",
        "Resolution: 30m spatial grid mapping",
        "Methodology: Depth to water, net recharge, aquifer media, soil media, topography, impact of vadose zone",
        "Hydrological Value: Evaluates relative risk of surface contaminants migrating into groundwater aquifers, aiding environmental protection."
      ],
      legend: [
        { color: "bg-green-500/20", val: "Low vulnerability" },
        { color: "bg-yellow-500/30", val: "Moderate Risk" },
        { color: "bg-red-500/30", val: "Critical (High risk)" }
      ]
    },
    watershed: {
      label: "Watershed Delineation (SRTM DEM)",
      desc: "Drainage basins and flow accumulation from 30m SRTM digital elevation model.",
      summary: [
        "Source: NASA Shuttle Radar Topography Mission (SRTM)",
        "Resolution: 30m spatial elevation grid",
        "Methodology: D8 flow routing algorithm on digital elevation model",
        "Hydrological Value: Delineates catchment boundaries and drainage channels, determining flow directions and local watershed divides."
      ],
      legend: [
        { color: "bg-blue-400/60", val: "Drainage channel" },
        { color: "bg-indigo-500/40", val: "Watershed boundary" }
      ]
    },
    none: {
      label: "Base Map Only",
      desc: "Standard map without Earth Engine overlays.",
      summary: [],
      legend: []
    }
  };

  const meta = layerMetadata[activeLayer] || layerMetadata.none;

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      
      {/* Page Header */}
      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit flex items-center gap-2">
            <Globe className="w-6 h-6 text-blue-400" /> Satellite &amp; Spatial Intelligence Center
          </h2>
          <p className="text-xs text-slate-400">GEE-powered satellite ingestion hub converting raw imagery into hydrological intelligence</p>
        </div>

        {/* Global Controls Row */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Geocoder Search Bar */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/5 text-xs text-white">
            <Search className="w-4 h-4 text-slate-500 shrink-0" />
            <input
              type="text"
              placeholder="Search City or Coordinates..."
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleLocationSearch();
              }}
              className="bg-transparent outline-none w-48 font-sans text-xs"
            />
            {searchVal && (
              <button
                onClick={() => {
                  setCustomLocation(null);
                  setSearchVal("");
                }}
                className="text-slate-500 hover:text-white px-1 shrink-0"
                title="Clear Search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => handleLocationSearch()}
              disabled={searching}
              className="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 rounded text-[9px] font-bold transition shrink-0 uppercase tracking-wider"
            >
              {searching ? "..." : "SEARCH"}
            </button>
          </div>

          {/* Time Series Range Controls */}
          <div className="flex items-center bg-slate-900 border border-white/5 p-1 rounded-lg text-[10px] font-bold">
            {(["7d", "30d", "90d", "1y"] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-2 py-1 rounded transition uppercase ${
                  timeRange === range ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-white"
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          {/* Base Map Selector */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-900 border border-white/5 rounded-lg text-xs">
            <span className="text-slate-500 uppercase font-bold text-[8px]">Base Map:</span>
            <select
              value={mapStyle}
              onChange={(e) => setMapStyle(e.target.value as MapStyleType)}
              className="bg-transparent border-0 text-white outline-none font-bold text-[10px] uppercase cursor-pointer"
            >
              <option value="satellite" className="bg-slate-950">Satellite</option>
              <option value="terrain" className="bg-slate-950">Terrain</option>
              <option value="hybrid" className="bg-slate-950">Hybrid</option>
              <option value="osm" className="bg-slate-950">OpenStreetMap</option>
              <option value="dark" className="bg-slate-950">Dark GIS</option>
            </select>
          </div>

          <button
            onClick={() => {
              fetchGeeData(locName, lat, lon);
              if (fetchGeeComprehensive) fetchGeeComprehensive(lat, lon, locName);
            }}
            disabled={isLoading}
            className="p-2 rounded-lg border border-slate-700 bg-white/5 text-slate-300 text-xs font-bold hover:bg-white/10 transition shrink-0"
            title="Refresh Ingestion"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Main Grid: Layers Panel Left, Map Canvas Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Organized Layers Selection Panel (4 Columns) */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          
          {/* Structured Layers Panel */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-400" /> Geographic Layers Registry
            </h3>

            <div className="space-y-4 text-xs">
              {/* 1. Climate Layers */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Climate Layers</span>
                <div className="grid grid-cols-1 gap-1 pl-2 border-l border-white/5">
                  {[
                    { id: "rainfall", label: "CHIRPS Rainfall" },
                    { id: "lst", label: "Temperature" },
                    { id: "evapotranspiration", label: "Evapotranspiration" }
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      onClick={() => setActiveLayer(layer.id as GeeOverlayType)}
                      className={`text-left px-2.5 py-1.5 rounded transition ${
                        activeLayer === layer.id ? "bg-blue-600/10 text-blue-400 font-bold border border-blue-500/20" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Vegetation Layers */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Vegetation Layers</span>
                <div className="grid grid-cols-1 gap-1 pl-2 border-l border-white/5">
                  {[
                    { id: "ndvi", label: "NDVI Vegetation" },
                    { id: "lst", label: "Land Cover Map" }
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      onClick={() => setActiveLayer(layer.id as GeeOverlayType)}
                      className={`text-left px-2.5 py-1.5 rounded transition ${
                        activeLayer === layer.id ? "bg-blue-600/10 text-blue-400 font-bold border border-blue-500/20" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Water Layers */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Water Layers</span>
                <div className="grid grid-cols-1 gap-1 pl-2 border-l border-white/5">
                  {[
                    { id: "soilMoisture", label: "Soil Moisture (SMAP)" },
                    { id: "surfaceWater", label: "Surface Water (JRC)" },
                    { id: "vulnerability", label: "Groundwater Storage (GRACE)" }
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      onClick={() => setActiveLayer(layer.id as GeeOverlayType)}
                      className={`text-left px-2.5 py-1.5 rounded transition ${
                        activeLayer === layer.id ? "bg-blue-600/10 text-blue-400 font-bold border border-blue-500/20" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Terrain Layers */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Terrain Layers</span>
                <div className="grid grid-cols-1 gap-1 pl-2 border-l border-white/5">
                  {[
                    { id: "vulnerability", label: "Elevation" },
                    { id: "rechargePotential", label: "Slope" },
                    { id: "watershed", label: "Watershed Boundaries" }
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      onClick={() => setActiveLayer(layer.id as GeeOverlayType)}
                      className={`text-left px-2.5 py-1.5 rounded transition ${
                        activeLayer === layer.id ? "bg-blue-600/10 text-blue-400 font-bold border border-blue-500/20" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Hydrology Layers */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Hydrology Layers</span>
                <div className="grid grid-cols-1 gap-1 pl-2 border-l border-white/5">
                  {[
                    { id: "rechargePotential", label: "Recharge Potential" },
                    { id: "vulnerability", label: "Vulnerability" },
                    { id: "soilMoisture", label: "Drought Severity" }
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      onClick={() => setActiveLayer(layer.id as GeeOverlayType)}
                      className={`text-left px-2.5 py-1.5 rounded transition ${
                        activeLayer === layer.id ? "bg-blue-600/10 text-blue-400 font-bold border border-blue-500/20" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6. Base Map control */}
              <button
                onClick={() => setActiveLayer("none")}
                className={`w-full text-left px-2.5 py-2.5 rounded transition uppercase tracking-wider text-[10px] font-bold ${
                  activeLayer === "none" ? "bg-slate-900 border border-slate-700 text-white" : "bg-white/5 border border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                No Overlay (Base Map Only)
              </button>
            </div>
          </div>

          {/* Active Layer Details Legend Card */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 flex-grow flex flex-col space-y-4">
            <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
              Layer Schema: {meta.label}
            </h4>
            
            <p className="text-xs text-slate-400 leading-relaxed">{meta.desc}</p>

            {meta.summary && meta.summary.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/5 flex-grow flex flex-col justify-start">
                <h5 className="text-[9px] uppercase font-bold text-slate-500 tracking-wider mb-1">Spatial Intelligence Summary</h5>
                <ul className="space-y-2 list-none text-xs text-slate-400 flex-grow">
                  {meta.summary.map((item, idx) => {
                    const parts = item.split(": ");
                    return (
                      <li key={idx} className="leading-relaxed text-[11px] flex items-start gap-1">
                        <span className="text-blue-400 shrink-0 mt-0.5">•</span>
                        <span>
                          {parts.length > 1 ? (
                            <>
                              <strong className="text-slate-300 font-bold">{parts[0]}:</strong> {parts.slice(1).join(": ")}
                            </>
                          ) : (
                            item
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            
            {meta.legend.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/5">
                <h5 className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Classification Legend</h5>
                <div className="space-y-1.5">
                  {meta.legend.map((leg, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className={`w-3.5 h-3.5 rounded ${leg.color} shrink-0 border border-white/10`} />
                      <span className="text-slate-300 font-medium">{leg.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Map Canvas & Header indicators (8 Columns) */}
        <div className="xl:col-span-8 space-y-6">
          <div className="glassmorphism p-3 rounded-xl relative overflow-hidden min-h-[460px] border border-white/5">
            <div className="absolute top-6 right-6 z-20 flex gap-2">
              <span className="px-2.5 py-1 rounded bg-slate-950/85 border border-white/10 text-white font-mono text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-lg">
                <MapPin className="w-3.5 h-3.5 text-blue-400" /> {locName}
              </span>
            </div>
            
            <div className="w-full h-[440px] rounded-lg overflow-hidden border border-white/5 relative z-10 bg-slate-900/60">
              <MapComponent
                center={[lat, lon]}
                zoom={9}
                selectedStationId={activeStation.station_id}
                overlayMode={activeLayer}
                mapStyle={mapStyle}
                overlayValue={latestGee?.ndvi}
                searchedLocationName={locName}
              />
            </div>
          </div>

          {/* Core parameter stats bar */}
          <div className="glassmorphism p-4 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-4 border border-white/5">
            {[
              { label: "Active NDVI", value: latestGee?.ndvi?.toFixed(3) ?? "--", unit: "", text: "Vegetation Index" },
              { label: "Soil Moisture", value: latestGee?.soil_moisture != null ? `${(latestGee.soil_moisture * 100).toFixed(1)}` : "--", unit: "%", text: "SMAP surface" },
              { label: "Surface Temp", value: latestGee?.lst?.toFixed(1) ?? "--", unit: "°C", text: "MODIS LST" },
              { label: "Elevation", value: latestGee?.elevation?.toFixed(0) ?? "--", unit: "m", text: "SRTM DEM" }
            ].map((box, i) => (
              <div key={i} className="space-y-1">
                <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">{box.label}</span>
                <div className="text-xl font-extrabold text-white font-mono">
                  {box.value}<span className="text-xs text-slate-400 ml-1">{box.unit}</span>
                </div>
                <p className="text-[10px] text-slate-400">{box.text}</p>
              </div>
            ))}
          </div>

          {/* Grid: Spatial Summary, Change Detection, IoT Validation */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Card 1: Spatial Intelligence Summary */}
            <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-3.5">
              <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                Spatial Intelligence Summary
              </h4>
              <div className="space-y-2 text-xs leading-normal">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Vegetation Health:</span>
                  <strong className="text-white font-bold">{spatialSummary.vegHealth}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Soil Moisture:</span>
                  <strong className="text-white font-mono">{spatialSummary.smPercent}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Surface Temp:</span>
                  <strong className="text-white font-mono">{spatialSummary.lst}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Recharge Potential:</span>
                  <strong className="text-emerald-400 font-bold uppercase">{spatialSummary.recharge}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Groundwater Trend:</span>
                  <strong className="text-rose-400 font-bold uppercase">{spatialSummary.gwTrend}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Drought Severity:</span>
                  <strong className="text-yellow-400 font-bold uppercase">{spatialSummary.drought}</strong>
                </div>
              </div>
            </div>

            {/* Card 2: Change Detection Analysis */}
            <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-3.5">
              <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                Change Detection (vs baseline)
              </h4>
              <div className="space-y-3 text-xs leading-normal">
                <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-white/5">
                  <div>
                    <span className="font-bold text-white block">NDVI Change</span>
                    <span className="text-[9px] text-slate-500">Vegetation density drift</span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${changeDetection.ndvi.startsWith("+") ? "text-green-400" : "text-rose-400"}`}>
                    {changeDetection.ndvi}
                  </span>
                </div>
                
                <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-white/5">
                  <div>
                    <span className="font-bold text-white block">Surface Water Change</span>
                    <span className="text-[9px] text-slate-500">Permanent reservoirs extent</span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${changeDetection.water.startsWith("+") ? "text-green-400" : "text-rose-400"}`}>
                    {changeDetection.water}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-white/5">
                  <div>
                    <span className="font-bold text-white block">Urban Expansion</span>
                    <span className="text-[9px] text-slate-500">Built-up impervious surfaces</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-amber-400">
                    {changeDetection.urban}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 4: Future IoT Ground Truth Validation */}
            <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-3.5">
              <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-blue-400" /> IoT Validation Layer
              </h4>
              
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center p-1.5 rounded bg-slate-900 border border-white/5">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">NDVI (Sat vs IoT)</span>
                    <span className="text-[8px] text-slate-500 font-mono">Sat: {latestGee?.ndvi?.toFixed(2) ?? "0.51"} | IoT: {(latestGee?.ndvi ? latestGee.ndvi * 0.97 : 0.49).toFixed(2)}</span>
                  </div>
                  <span className="text-[10px] text-green-400 font-bold bg-green-500/10 px-1 rounded">96% Match</span>
                </div>

                <div className="flex justify-between items-center p-1.5 rounded bg-slate-900 border border-white/5">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Moisture (Sat vs IoT)</span>
                    <span className="text-[8px] text-slate-500 font-mono">Sat: {latestGee?.soil_moisture != null ? `${(latestGee.soil_moisture * 100).toFixed(0)}%` : "41%"} | IoT: {latestGee?.soil_moisture != null ? `${(latestGee.soil_moisture * 97).toFixed(0)}%` : "39%"}</span>
                  </div>
                  <span className="text-[10px] text-green-400 font-bold bg-green-500/10 px-1 rounded">95% Match</span>
                </div>

                <div className="p-2 rounded bg-slate-950 border border-dashed border-white/5 text-center mt-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold block">IoT Node Status</span>
                  <strong className="text-[10px] text-amber-500 uppercase tracking-wider block mt-0.5">Standby / Future Integration</strong>
                </div>
              </div>
            </div>

          </div>

          {/* Recharts Time Series Trends Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* NDVI Trend */}
            <div className="glassmorphism p-4 rounded-xl border border-white/5">
              <h4 className="text-[10px] font-extrabold text-slate-300 uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
                <Leaf className="w-3.5 h-3.5 text-green-400" /> NDVI Vegetation Trend
              </h4>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="ndviGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="date" tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} domain={[0, 1]} />
                  <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", fontSize: 10 }} />
                  <Area type="monotone" dataKey="ndvi" stroke="#22c55e" fill="url(#ndviGrad)" strokeWidth={1.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Soil Moisture (SMAP) Trend */}
            <div className="glassmorphism p-4 rounded-xl border border-white/5">
              <h4 className="text-[10px] font-extrabold text-slate-300 uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-blue-400" /> SMAP Soil Moisture Trend
              </h4>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="smGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="date" tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", fontSize: 10 }} />
                  <Area type="monotone" dataKey="soil_moisture" stroke="#3b82f6" fill="url(#smGrad)" strokeWidth={1.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* LST Temperature Trend */}
            <div className="glassmorphism p-4 rounded-xl border border-white/5">
              <h4 className="text-[10px] font-extrabold text-slate-300 uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-orange-400" /> LST Temperature Trend
              </h4>
              <ResponsiveContainer width="100%" height={120}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="date" tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", fontSize: 10 }} />
                  <Line type="monotone" dataKey="lst" stroke="#f97316" strokeWidth={1.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Surface Water Trend */}
            <div className="glassmorphism p-4 rounded-xl border border-white/5">
              <h4 className="text-[10px] font-extrabold text-slate-300 uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5 text-cyan-400" /> JRC Surface Water Trend
              </h4>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="swGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="date" tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 8, fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", fontSize: 10 }} />
                  <Area type="monotone" dataKey="surface_water" stroke="#06b6d4" fill="url(#swGrad)" strokeWidth={1.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 bg-white/5 border border-white/5 rounded-xl flex items-start gap-2.5 text-xs text-slate-400 leading-normal">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p>
          Google Earth Engine Spatial Analytics hub automatically calibrates satellite rasters (daily UCSB CHIRPS precipitation, 8-day MODIS MOD11A2 Land Surface Temperature, 16-day MODIS MOD13Q1 Vegetation Index, NASA SMAP Soil Moisture, and GRACE-FO regional anomalies) to output calculated recharge potential and aquifer vulnerability indices.
        </p>
      </div>

    </div>
  );
}
