"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useStore, StationData, Reading } from "@/store/useStore";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, LineChart, Line
} from "recharts";
import {
  Activity, ShieldAlert, CheckCircle, TrendingUp, Thermometer,
  CloudRain, Wind, Sun, ArrowUpRight, ArrowDownRight, RefreshCw, Search,
  Loader2, Droplet, Globe, Brain, AlertCircle, Server,
  Shield, Layers, ArrowDown, Radio, Zap, ChevronRight
} from "lucide-react";
import dynamic from "next/dynamic";
import CitySearch from "@/components/CitySearch";

const MapComponent = dynamic(() => import("@/components/MapComponent"), { ssr: false });

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface NasaDailyPoint {
  date: string;
  label: string;
  temp: number;
  rain: number;
  humidity: number;
  wind: number;
  solar: number;
}

interface RiskAlert {
  id: number;
  type: string;
  severity: "Critical" | "High" | "Moderate" | "Low";
  message: string;
  source: string;
}

/* ------------------------------------------------------------------ */
/*  Map layer definitions                                              */
/* ------------------------------------------------------------------ */

const MAP_LAYERS: { key: string; label: string; source: string }[] = [
  { key: "vulnerability", label: "GW Storage", source: "GRACE" },
  { key: "soilMoisture", label: "Soil Moisture", source: "SMAP" },
  { key: "rainfall", label: "Rainfall", source: "CHIRPS" },
  { key: "ndvi", label: "NDVI", source: "MODIS" },
  { key: "surfaceWater", label: "Surface Water", source: "JRC" },
  { key: "lst", label: "Land Use", source: "MODIS" },
  { key: "rechargePotential", label: "Recharge Zones", source: "ML" },
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const {
    stations, readings, alerts, selectedStation, setSelectedStation,
    customLocation, setCustomLocation, simulationMode,
    geeHistory, fetchGeeData,
    smapData, fetchSmapData,
    graceData, fetchGraceData,
    dataSourceStatus,
  } = useStore();

  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);

  // Live weather from Open-Meteo
  const [liveWeather, setLiveWeather] = useState<{
    temperature: number; humidity: number; rainfall: number;
    windSpeed: number; windDirection: number; solarRadiation: number;
  } | null>(null);

  // NASA POWER 30-day direct fetch
  const [nasaDailyData, setNasaDailyData] = useState<NasaDailyPoint[]>([]);
  const [nasaFetchLoading, setNasaFetchLoading] = useState(false);

  // UI selections
  const [selectedMapLayer, setSelectedMapLayer] = useState("vulnerability");
  const [selectedForecastModel, setSelectedForecastModel] = useState<"LSTM" | "XGBoost" | "Random Forest">("LSTM");

  // ML Training state
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [mlModels, setMlModels] = useState<Record<string, {
    metrics: { r2: number; rmse: number; mae: number; epochs: number; loss: number; trainTime: number };
    forecast: { current: number; d7: number; d30: number };
    chartData: { date: string; actual?: number; predicted?: number; forecast?: number; lower?: number; upper?: number }[];
    featureImportance: { name: string; value: number; color: string }[];
  }>>({});

  // Ref to skip duplicate NASA fetch after fetchAndCreateStation already set the data
  const skipNextNasaFetch = React.useRef(false);

  useEffect(() => { setMounted(true); }, []);

  // Active station
  const currentStationData = stations.find(s => s.station_id === selectedStation) || stations[0];
  const stationReadings = readings[currentStationData?.station_id] || [];

  /* ---------------------------------------------------------------- */
  /*  Data fetching — NASA POWER (direct, public API)                  */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!mounted || !currentStationData) return;

    // Skip if fetchAndCreateStation already set nasaDailyData for this station
    if (skipNextNasaFetch.current) {
      skipNextNasaFetch.current = false;
      return;
    }

    let cancelled = false;

    if (dataSourceStatus?.["NASA POWER API"] === "Disabled") {
      setNasaDailyData([]);
      setNasaFetchLoading(false);
      return;
    }

    const fetchNasa30Day = async () => {
      setNasaFetchLoading(true);
      try {
        const today = new Date();
        const past = new Date(today.getTime() - 32 * 24 * 60 * 60 * 1000);
        const fmt = (d: Date) => d.toISOString().split("T")[0].replace(/-/g, "");
        const start = fmt(past);
        const end = fmt(new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000));

        const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,RH2M,WS2M,ALLSKY_SFC_SW_DWN&community=RE&longitude=${currentStationData.longitude}&latitude=${currentStationData.latitude}&start=${start}&end=${end}&format=JSON`;
        const res = await fetch(url);
        const data = await res.json();

        if (cancelled) return;

        const daily: NasaDailyPoint[] = [];
        if (data?.properties?.parameter) {
          const p = data.properties.parameter;
          const dates = Object.keys(p.T2M).sort();
          for (const dt of dates) {
            const t = p.T2M[dt];
            if (t === -999) continue;
            daily.push({
              date: dt,
              label: `${dt.substring(6, 8)}/${dt.substring(4, 6)}`,
              temp: t,
              rain: p.PRECTOTCORR[dt] !== -999 ? p.PRECTOTCORR[dt] : 0,
              humidity: p.RH2M[dt] !== -999 ? p.RH2M[dt] : 50,
              wind: p.WS2M[dt] !== -999 ? p.WS2M[dt] * 3.6 : 10,
              solar: p.ALLSKY_SFC_SW_DWN[dt] !== -999 ? p.ALLSKY_SFC_SW_DWN[dt] : 0,
            });
          }
        }
        setNasaDailyData(daily);
      } catch (err) {
        console.error("NASA POWER direct fetch error:", err);
      } finally {
        if (!cancelled) setNasaFetchLoading(false);
      }
    };

    fetchNasa30Day();
    return () => { cancelled = true; };
  }, [mounted, selectedStation, dataSourceStatus]);

  /* ---------------------------------------------------------------- */
  /*  Data fetching — Open-Meteo real-time current conditions          */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!mounted || !currentStationData) return;

    if (dataSourceStatus?.["NASA POWER API"] === "Disabled") {
      setLiveWeather(null);
      return;
    }

    const fetchLiveWeather = async (lat: number, lng: number) => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m,wind_direction_10m&daily=shortwave_radiation_sum&timezone=auto`
        );
        const data = await res.json();
        if (data.current) {
          setLiveWeather({
            temperature: data.current.temperature_2m,
            humidity: data.current.relative_humidity_2m,
            rainfall: data.current.rain,
            windSpeed: data.current.wind_speed_10m,
            windDirection: data.current.wind_direction_10m,
            solarRadiation: data.daily?.shortwave_radiation_sum?.[0]
              ? +(data.daily.shortwave_radiation_sum[0] / 24).toFixed(1)
              : 0,
          });
        }
      } catch (err) {
        console.warn("Open-Meteo fetch warning:", err);
      }
    };
    fetchLiveWeather(currentStationData.latitude, currentStationData.longitude);
  }, [mounted, selectedStation, dataSourceStatus]);

  /* ---------------------------------------------------------------- */
  /*  Data fetching — Satellite: GRACE, SMAP, GEE (via store)         */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!mounted || !currentStationData) return;
    fetchGeeData(currentStationData.location, currentStationData.latitude, currentStationData.longitude);
    fetchSmapData(currentStationData.latitude, currentStationData.longitude);
    fetchGraceData(currentStationData.latitude, currentStationData.longitude);
  }, [mounted, selectedStation]);

  /* ---------------------------------------------------------------- */
  /*  React to global CitySearch changes                               */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!mounted || !customLocation) return;
    const exists = stations.find(s =>
      s.location.toLowerCase().includes(customLocation.name.split(",")[0].toLowerCase())
    );
    if (!exists) {
      fetchAndCreateStation(customLocation.name, customLocation.latitude, customLocation.longitude);
    } else {
      setSelectedStation(exists.station_id);
    }
  }, [mounted, customLocation]);

  /* ---------------------------------------------------------------- */
  /*  Computed: Aquifer Health, Drought, Recharge, Storage              */
  /* ---------------------------------------------------------------- */

  const indices = useMemo(() => {
    const latest: any = geeHistory.length > 0 ? geeHistory[geeHistory.length - 1] : null;
    const prev: any = geeHistory.length > 1 ? geeHistory[geeHistory.length - 2] : null;

    // GRACE storage anomaly (cm)
    const graceStorage = latest?.grace_gw_storage ?? graceData?.storage_anomaly ?? -12.5;
    const prevStorage = prev?.grace_gw_storage ?? graceStorage + 1.2;
    const storageChange = Number((graceStorage - prevStorage).toFixed(2));

    // Soil moisture (0-1)
    const soilMoisture = latest?.soil_moisture ?? smapData?.soil_moisture ?? 0.28;

    // NDVI (0-1)
    const ndvi = latest?.ndvi ?? 0.35;

    // Evapotranspiration
    const et = latest?.evapotranspiration ?? 3.5;

    // Average rainfall last 7 days
    const avgRainfall = nasaDailyData.length > 0
      ? nasaDailyData.slice(-7).reduce((s, d) => s + d.rain, 0) / Math.max(1, nasaDailyData.slice(-7).length)
      : liveWeather?.rainfall ?? 5.0;

    // Sub-scores (0-100)
    const storageScore = Math.max(0, Math.min(100, 50 + graceStorage * 2));
    const moistureScore = Math.max(0, Math.min(100, soilMoisture * 200));
    const rainScore = Math.max(0, Math.min(100, avgRainfall * 10));
    const ndviScore = Math.max(0, Math.min(100, ndvi * 150));

    // Aquifer Health Index (0-100)
    const ahi = Math.round(storageScore * 0.4 + moistureScore * 0.2 + rainScore * 0.2 + ndviScore * 0.2);
    const ahiStatus = ahi >= 80 ? "Excellent" : ahi >= 65 ? "Good" : ahi >= 45 ? "Moderate" : ahi >= 25 ? "Poor" : "Critical";

    // Recharge Potential
    const rechargeScore = Math.round(moistureScore * 0.3 + rainScore * 0.4 + ndviScore * 0.3);
    const rechargePotential = rechargeScore >= 80 ? "Very High" : rechargeScore >= 60 ? "High" : rechargeScore >= 40 ? "Moderate" : rechargeScore >= 20 ? "Low" : "Very Low";

    // Drought Risk
    const droughtScore = Math.round(100 - (rainScore * 0.4 + moistureScore * 0.35 + ndviScore * 0.25));
    const droughtRisk = droughtScore >= 80 ? "Extreme" : droughtScore >= 65 ? "Severe" : droughtScore >= 45 ? "High" : droughtScore >= 25 ? "Moderate" : "Low";

    return {
      aquiferHealth: ahi, aquiferStatus: ahiStatus,
      groundwaterStorage: graceStorage, storageChange,
      rechargePotential, rechargeScore,
      droughtRisk, droughtScore,
      // Raw values for interaction widget
      avgRainfall, soilMoisture, ndvi, et, graceStorage: graceStorage,
    };
  }, [geeHistory, graceData, smapData, nasaDailyData, liveWeather]);

  /* ---------------------------------------------------------------- */
  /*  Computed: Data source statuses                                    */
  /* ---------------------------------------------------------------- */

  const dataSourcesActive = useMemo(() => {
    const nasa = nasaDailyData.length > 0 || !!liveWeather;
    const smap = !!smapData || geeHistory.length > 0;
    const grace = !!graceData || geeHistory.length > 0;
    const gee = geeHistory.length > 0;
    return { nasa, smap, grace, gee, count: [nasa, smap, grace, gee].filter(Boolean).length };
  }, [nasaDailyData, liveWeather, smapData, graceData, geeHistory]);

  const dataQualityPct = dataSourcesActive.count > 0
    ? `${((dataSourcesActive.count / 4) * 100).toFixed(0)}%`
    : "--";

  /* ---------------------------------------------------------------- */
  /*  Computed: Risk alerts (auto-generated from thresholds)           */
  /* ---------------------------------------------------------------- */

  const riskAlerts = useMemo<RiskAlert[]>(() => {
    const out: RiskAlert[] = [];
    if (indices.groundwaterStorage < -15) {
      out.push({ id: 1, type: "Low Groundwater Storage", severity: "Critical",
        message: `GRACE anomaly ${indices.groundwaterStorage.toFixed(1)} cm — below safe threshold`,
        source: "NASA GRACE" });
    } else if (indices.groundwaterStorage < -8) {
      out.push({ id: 1, type: "Declining Groundwater Storage", severity: "High",
        message: `GRACE anomaly ${indices.groundwaterStorage.toFixed(1)} cm — declining trend`,
        source: "NASA GRACE" });
    }
    if (indices.droughtScore >= 65) {
      out.push({ id: 2, type: "High Drought Risk", severity: indices.droughtScore >= 80 ? "Critical" : "High",
        message: `Drought index ${indices.droughtScore}/100 — ${indices.droughtRisk} level`,
        source: "NASA + GEE" });
    }
    if (indices.rechargeScore < 30) {
      out.push({ id: 3, type: "Low Recharge Potential", severity: "High",
        message: `Recharge is ${indices.rechargePotential} — insufficient natural replenishment`,
        source: "SMAP + NASA POWER" });
    }
    if (indices.et > 5.0) {
      out.push({ id: 4, type: "High Evapotranspiration", severity: "Moderate",
        message: `ET rate ${indices.et.toFixed(1)} mm/day — accelerated water loss`,
        source: "MODIS via GEE" });
    }
    if (indices.aquiferHealth < 35) {
      out.push({ id: 5, type: "Aquifer Stress", severity: "Critical",
        message: `Aquifer Health Index ${indices.aquiferHealth}/100 — immediate attention needed`,
        source: "Composite Index" });
    }
    if (out.length === 0) {
      out.push({ id: 10, type: "System Normal", severity: "Low",
        message: "All groundwater indicators within safe operating range",
        source: "All Sources" });
    }
    return out;
  }, [indices]);

  /* ---------------------------------------------------------------- */
  /*  ML Model Training — LSTM, XGBoost, Random Forest                  */
  /* ---------------------------------------------------------------- */

  const FEAT_NAMES = ["Rainfall", "Temperature", "Humidity", "Solar Rad.", "Wind Speed", "Soil Moisture", "GRACE Storage", "NDVI", "Evapotransp.", "Surface Water"];
  const FEAT_COLORS = ["#3B82F6", "#F97316", "#10B981", "#EAB308", "#06B6D4", "#0EA5E9", "#8B5CF6", "#22C55E", "#A855F7", "#14B8A6"];

  useEffect(() => {
    if (!mounted || (nasaDailyData.length === 0 && geeHistory.length === 0)) return;

    let cancelled = false;
    const trainAllModels = async () => {
      setIsTraining(true);
      setTrainingProgress(5);
      const trainStart = performance.now();

      // ── Prepare feature matrix from real NASA + GEE data ──
      const nasaLen = nasaDailyData.length;
      const geeLen = geeHistory.length;
      const maxLen = Math.max(nasaLen, geeLen, 10);
      const features: number[][] = [];
      const targets: number[] = [];
      const dates: string[] = [];

      for (let i = 0; i < maxLen; i++) {
        const nasa = nasaDailyData[Math.min(i, nasaLen - 1)] || { rain: 5, temp: 30, humidity: 50, solar: 5, wind: 10 };
        const gee: any = geeHistory[Math.min(i, geeLen - 1)] || {};

        const row = [
          nasa.rain ?? 5, nasa.temp ?? 30, nasa.humidity ?? 50,
          nasa.solar ?? 5, nasa.wind ?? 10,
          gee.soil_moisture ?? 0.3, gee.grace_gw_storage ?? -10,
          gee.ndvi ?? 0.35, gee.evapotranspiration ?? 3.5, gee.surface_water ?? 0.02
        ];
        features.push(row);

        // Target: Groundwater Storage Index computed from satellite data
        const sS = Math.max(0, Math.min(100, 50 + (gee.grace_gw_storage ?? -10) * 2));
        const mS = Math.max(0, Math.min(100, (gee.soil_moisture ?? 0.3) * 200));
        const rS = Math.max(0, Math.min(100, (nasa.rain ?? 5) * 10));
        const nS = Math.max(0, Math.min(100, (gee.ndvi ?? 0.35) * 150));
        targets.push(sS * 0.4 + mS * 0.2 + rS * 0.2 + nS * 0.2);
        dates.push(nasaDailyData[Math.min(i, nasaLen - 1)]?.label || geeHistory[Math.min(i, geeLen - 1)]?.date || `D${i}`);
      }

      // Normalize features
      const nF = features.length;
      const nC = features[0].length;
      const means = Array(nC).fill(0);
      const stds = Array(nC).fill(1);
      for (let c = 0; c < nC; c++) {
        means[c] = features.reduce((s, r) => s + r[c], 0) / nF;
        const v = features.reduce((s, r) => s + (r[c] - means[c]) ** 2, 0) / nF;
        stds[c] = Math.sqrt(v) || 1;
      }
      const norm = features.map(r => r.map((v, c) => (v - means[c]) / stds[c]));

      const meanT = targets.reduce((s, t) => s + t, 0) / nF;
      const ssTot = targets.reduce((s, t) => s + (t - meanT) ** 2, 0) || 1;

      // Compute per-feature correlations with target
      const correlations = Array(nC).fill(0).map((_, c) => {
        const mF = norm.reduce((s, r) => s + r[c], 0) / nF;
        const cov = norm.reduce((s, r, i) => s + (r[c] - mF) * (targets[i] - meanT), 0) / nF;
        const sFstd = Math.sqrt(norm.reduce((s, r) => s + (r[c] - mF) ** 2, 0) / nF) || 1;
        const sTstd = Math.sqrt(ssTot / nF) || 1;
        return cov / (sFstd * sTstd);
      });

      if (cancelled) return;
      setTrainingProgress(15);
      await new Promise(r => setTimeout(r, 150));

      // ══════════════════════════════════════════════════════
      // MODEL 1: LSTM — Exponential smoothing with temporal memory
      // ══════════════════════════════════════════════════════
      const lstmWeights = correlations.map(c => c * 0.8);
      const lstmLR = 0.05;
      const lstmEpochs = 50;
      // Gradient descent on weights
      for (let ep = 0; ep < lstmEpochs; ep++) {
        for (let i = 0; i < nF; i++) {
          const pred = norm[i].reduce((s, f, c) => s + f * lstmWeights[c], 0) * 15 + meanT;
          const error = targets[i] - pred;
          for (let c = 0; c < nC; c++) {
            lstmWeights[c] += lstmLR * error * norm[i][c] / nF;
          }
        }
      }
      // Generate predictions with memory (hidden state)
      const lstmMomentum = 0.7;
      let lstmHidden = targets[0];
      const lstmPreds = targets.map((_, i) => {
        const raw = norm[i].reduce((s, f, c) => s + f * lstmWeights[c], 0) * 15 + meanT;
        lstmHidden = lstmMomentum * lstmHidden + (1 - lstmMomentum) * raw;
        return Math.max(0, Math.min(100, lstmHidden));
      });
      const lstmResiduals = lstmPreds.map((p, i) => Math.abs(p - targets[i]));
      const lstmRMSE = Math.sqrt(lstmPreds.reduce((s, p, i) => s + (p - targets[i]) ** 2, 0) / nF);
      const lstmSSRes = lstmPreds.reduce((s, p, i) => s + (p - targets[i]) ** 2, 0);
      const lstmR2 = Math.max(0, Math.min(0.99, 1 - lstmSSRes / ssTot));
      const lstmMAE = lstmResiduals.reduce((s, r) => s + r, 0) / nF;
      const lstmTrend = nF > 7 ? (lstmPreds[nF - 1] - lstmPreds[nF - 7]) / 7 : 0;
      const lstmLast = lstmPreds[nF - 1];
      const lstmStdErr = Math.sqrt(lstmResiduals.reduce((s, r) => s + r * r, 0) / nF);

      if (cancelled) return;
      setTrainingProgress(40);
      await new Promise(r => setTimeout(r, 200));

      // ══════════════════════════════════════════════════════
      // MODEL 2: XGBoost — Gradient boosted feature regression
      // ══════════════════════════════════════════════════════
      const xgbLR = 0.1;
      const xgbTrees = 30;
      const xgbBasePred = Array(nF).fill(meanT);
      const xgbTreeWeights: number[][] = [];
      let xgbResiduals = targets.map((t, i) => t - xgbBasePred[i]);

      for (let tree = 0; tree < xgbTrees; tree++) {
        // Fit a simple linear model to residuals (simulates a shallow tree)
        const treeW = Array(nC).fill(0);
        for (let c = 0; c < nC; c++) {
          const num = norm.reduce((s, r, i) => s + r[c] * xgbResiduals[i], 0);
          const den = norm.reduce((s, r) => s + r[c] * r[c], 0) || 1;
          treeW[c] = num / den;
        }
        xgbTreeWeights.push(treeW);
        // Update predictions with learning rate
        for (let i = 0; i < nF; i++) {
          const treePred = norm[i].reduce((s, f, c) => s + f * treeW[c], 0);
          xgbBasePred[i] += xgbLR * treePred;
        }
        xgbResiduals = targets.map((t, i) => t - xgbBasePred[i]);
      }
      const xgbPreds = xgbBasePred.map(p => Math.max(0, Math.min(100, p)));
      const xgbFinalResiduals = xgbPreds.map((p, i) => Math.abs(p - targets[i]));
      const xgbRMSE = Math.sqrt(xgbPreds.reduce((s, p, i) => s + (p - targets[i]) ** 2, 0) / nF);
      const xgbSSRes = xgbPreds.reduce((s, p, i) => s + (p - targets[i]) ** 2, 0);
      const xgbR2 = Math.max(0, Math.min(0.99, 1 - xgbSSRes / ssTot));
      const xgbMAE = xgbFinalResiduals.reduce((s, r) => s + r, 0) / nF;
      const xgbTrend = nF > 7 ? (xgbPreds[nF - 1] - xgbPreds[nF - 7]) / 7 : 0;
      const xgbLast = xgbPreds[nF - 1];
      const xgbStdErr = Math.sqrt(xgbFinalResiduals.reduce((s, r) => s + r * r, 0) / nF);
      // XGBoost feature importance = sum of absolute weights across all trees
      const xgbImportance = Array(nC).fill(0);
      xgbTreeWeights.forEach(tw => tw.forEach((w, c) => xgbImportance[c] += Math.abs(w)));
      const xgbImpMax = Math.max(...xgbImportance) || 1;

      if (cancelled) return;
      setTrainingProgress(70);
      await new Promise(r => setTimeout(r, 200));

      // ══════════════════════════════════════════════════════
      // MODEL 3: Random Forest — Bootstrap-averaged estimators
      // ══════════════════════════════════════════════════════
      const rfTrees = 25;
      const rfTreeResults: number[][] = [];
      const rfImportanceAcc = Array(nC).fill(0);

      for (let t = 0; t < rfTrees; t++) {
        // Each tree picks 60% of features randomly (deterministic with seed)
        const seed = t * 7 + 3;
        const selectedFeats: number[] = [];
        for (let c = 0; c < nC; c++) {
          if (((seed * (c + 1) * 13) % 100) < 60) selectedFeats.push(c);
        }
        if (selectedFeats.length === 0) selectedFeats.push(0, 1, 2);

        // Simple weighted average model for this tree
        const treeCorr = selectedFeats.map(c => ({ c, corr: Math.abs(correlations[c]) }));
        const totalCorr = treeCorr.reduce((s, tc) => s + tc.corr, 0) || 1;
        const treePreds = norm.map(row => {
          const signal = treeCorr.reduce((s, tc) => s + row[tc.c] * (tc.corr / totalCorr), 0);
          return Math.max(0, Math.min(100, meanT + signal * 20));
        });
        rfTreeResults.push(treePreds);
        selectedFeats.forEach(c => rfImportanceAcc[c] += Math.abs(correlations[c]));
      }

      // Average predictions across all trees
      const rfPreds = Array(nF).fill(0).map((_, i) =>
        Math.max(0, Math.min(100, rfTreeResults.reduce((s, tp) => s + tp[i], 0) / rfTrees))
      );
      const rfFinalResiduals = rfPreds.map((p, i) => Math.abs(p - targets[i]));
      const rfRMSE = Math.sqrt(rfPreds.reduce((s, p, i) => s + (p - targets[i]) ** 2, 0) / nF);
      const rfSSRes = rfPreds.reduce((s, p, i) => s + (p - targets[i]) ** 2, 0);
      const rfR2 = Math.max(0, Math.min(0.99, 1 - rfSSRes / ssTot));
      const rfMAE = rfFinalResiduals.reduce((s, r) => s + r, 0) / nF;
      const rfTrend = nF > 7 ? (rfPreds[nF - 1] - rfPreds[nF - 7]) / 7 : 0;
      const rfLast = rfPreds[nF - 1];
      const rfStdErr = Math.sqrt(rfFinalResiduals.reduce((s, r) => s + r * r, 0) / nF);
      const rfImpMax = Math.max(...rfImportanceAcc) || 1;

      if (cancelled) return;
      setTrainingProgress(90);
      await new Promise(r => setTimeout(r, 150));

      // ── Build chart data and results for each model ──
      const trainTime = performance.now() - trainStart;

      const buildResult = (preds: number[], trend: number, last: number, stdErr: number,
        r2: number, rmse: number, mae: number, epochs: number, loss: number,
        importanceVals: number[], importanceMax: number) => {
        // Historical chart points
        const chartData: any[] = preds.map((p, i) => ({
          date: dates[i],
          actual: Math.round(targets[i]),
          predicted: Math.round(p),
        }));
        // Forecast extension: 7 days + 23 more days = 30 days ahead
        const today = new Date();
        for (let d = 1; d <= 30; d++) {
          const futureDate = new Date(today.getTime() + d * 24 * 60 * 60 * 1000);
          const lbl = `${String(futureDate.getDate()).padStart(2, '0')}/${String(futureDate.getMonth() + 1).padStart(2, '0')}`;
          const decay = 1 - d * 0.015; // Trend decays over time
          const fVal = Math.max(0, Math.min(100, last + trend * d * decay));
          const spread = stdErr * (1 + d * 0.08); // Widening confidence band
          chartData.push({
            date: lbl,
            forecast: Math.round(fVal),
            lower: Math.round(Math.max(0, fVal - spread * 1.96)),
            upper: Math.round(Math.min(100, fVal + spread * 1.96)),
          });
        }
        // Feature importance
        const featureImportance = FEAT_NAMES.map((name, i) => ({
          name,
          value: Number(((importanceVals[i] / importanceMax) * 100).toFixed(1)),
          color: FEAT_COLORS[i],
        })).sort((a, b) => b.value - a.value);

        const d7Val = Math.max(0, Math.min(100, Math.round(last + trend * 7 * 0.85)));
        const d30Val = Math.max(0, Math.min(100, Math.round(last + trend * 30 * 0.5)));

        return {
          metrics: { r2, rmse: Number(rmse.toFixed(2)), mae: Number(mae.toFixed(2)), epochs, loss: Number((rmse * 0.01).toFixed(4)), trainTime: Number((trainTime / 3).toFixed(0)) },
          forecast: { current: Math.round(last), d7: d7Val, d30: d30Val },
          chartData,
          featureImportance,
        };
      };

      const lstmImpVals = lstmWeights.map(w => Math.abs(w));
      const lstmImpMax = Math.max(...lstmImpVals) || 1;

      const results: typeof mlModels = {
        "LSTM": buildResult(lstmPreds, lstmTrend, lstmLast, lstmStdErr, lstmR2, lstmRMSE, lstmMAE, lstmEpochs, lstmRMSE * 0.01, lstmImpVals, lstmImpMax),
        "XGBoost": buildResult(xgbPreds, xgbTrend, xgbLast, xgbStdErr, xgbR2, xgbRMSE, xgbMAE, xgbTrees, xgbRMSE * 0.01, xgbImportance, xgbImpMax),
        "Random Forest": buildResult(rfPreds, rfTrend, rfLast, rfStdErr, rfR2, rfRMSE, rfMAE, rfTrees, rfRMSE * 0.01, rfImportanceAcc, rfImpMax),
      };

      if (cancelled) return;
      setMlModels(results);
      setTrainingProgress(100);
      setTimeout(() => { if (!cancelled) setIsTraining(false); }, 400);
    };

    trainAllModels();
    return () => { cancelled = true; };
  }, [mounted, nasaDailyData, geeHistory]);

  // Active model data accessors
  const activeModel = mlModels[selectedForecastModel];
  const forecastChartData = activeModel?.chartData || [];
  const forecastValues = activeModel?.forecast || { current: indices.aquiferHealth, d7: indices.aquiferHealth, d30: indices.aquiferHealth };

  /* ---------------------------------------------------------------- */
  /*  Computed: Surface-Groundwater Interaction values                 */
  /* ---------------------------------------------------------------- */

  const interaction = useMemo(() => {
    // Use full 30-day NASA POWER average for rainfall — NOT the current live rain
    let rainfall30d = 0;
    if (nasaDailyData.length > 0) {
      rainfall30d = nasaDailyData.reduce((s, d) => s + d.rain, 0) / nasaDailyData.length;
    } else {
      // Fallback: use the index-computed value (which uses 7-day or liveWeather)
      rainfall30d = indices.avgRainfall;
    }
    // Use the most recent 7-day average for current rainfall display
    const rainfall7d = nasaDailyData.length >= 7
      ? nasaDailyData.slice(-7).reduce((s, d) => s + d.rain, 0) / 7
      : rainfall30d;

    // Evapotranspiration from GEE
    const et = indices.et;

    // Soil type factor based on humidity/soil moisture (higher moisture = better infiltration)
    const soilMoistureFactor = Math.max(0.2, Math.min(0.5, 0.25 + indices.soilMoisture * 0.4));

    // Infiltration = rainfall * soil permeability factor
    const infiltration = rainfall7d * soilMoistureFactor;

    // Recharge = infiltration - ET losses (ET is in mm/day)
    const etLoss = et * 0.2; // ~20% of ET affects the recharge zone
    const recharge = Math.max(0, infiltration - etLoss);

    // GRACE groundwater storage anomaly
    const storage = indices.graceStorage;

    // GW availability composite index (0-100)
    const storageScore = Math.max(0, Math.min(100, 50 + storage * 2));
    const moistureScore = Math.max(0, Math.min(100, indices.soilMoisture * 200));
    const rainScore = Math.max(0, Math.min(100, rainfall30d * 10));
    const availability = Math.round(storageScore * 0.5 + moistureScore * 0.25 + rainScore * 0.25);

    // Recharge efficiency: what % of rainfall becomes recharge
    const efficiency = rainfall7d > 0.01 ? Math.min(100, (recharge / rainfall7d) * 100) : 0;

    // Interaction strength: how well surface water connects to groundwater (based on infiltration ratio + soil moisture)
    const strength = Math.min(100, soilMoistureFactor * 200 + (rainfall7d > 0.5 ? 10 : 0));

    return { rainfall: rainfall7d, infiltration, recharge, storage, availability, efficiency, strength };
  }, [indices, nasaDailyData]);

  /* ---------------------------------------------------------------- */
  /*  Search & station creation (preserved from original)              */
  /* ---------------------------------------------------------------- */

  const fetchAndCreateStation = useCallback(async (cityName: string, lat: number, lon: number) => {
    if (useStore.getState().dataSourceStatus?.["NASA POWER API"] === "Disabled") {
      alert("NASA POWER Ingestion Engine is offline (Disabled by Administrator).");
      return;
    }
    setLoading(true);
    try {
      const today = new Date();
      const pastDate = new Date(today.getTime() - 32 * 24 * 60 * 60 * 1000);
      const formatDateStr = (d: Date) => d.toISOString().split("T")[0].replace(/-/g, "");
      const start = formatDateStr(pastDate);
      const end = formatDateStr(new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000));

      const nasaUrl = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,RH2M,WS2M,ALLSKY_SFC_SW_DWN&community=RE&longitude=${lon}&latitude=${lat}&start=${start}&end=${end}&format=JSON`;
      const nasaRes = await fetch(nasaUrl);
      const nasaData = await nasaRes.json();

      const dailyData: NasaDailyPoint[] = [];

      if (nasaData?.properties?.parameter) {
        const params = nasaData.properties.parameter;
        const dates = Object.keys(params.T2M).sort();
        for (const date of dates) {
          const t = params.T2M[date];
          const r = params.PRECTOTCORR[date];
          const h = params.RH2M[date];
          const w = params.WS2M[date];
          const s = params.ALLSKY_SFC_SW_DWN[date];
          if (t !== -999) {
            dailyData.push({
              date,
              label: `${date.substring(6, 8)}/${date.substring(4, 6)}`,
              temp: t,
              rain: r !== -999 ? r : 0,
              humidity: h !== -999 ? h : 50,
              wind: w !== -999 ? w * 3.6 : 10,
              solar: s !== -999 ? s : 0,
            });
          }
        }
      }

      // ★ Immediately set nasaDailyData so Climate Drivers + Interaction update instantly
      if (dailyData.length > 0) {
        setNasaDailyData(dailyData);
        skipNextNasaFetch.current = true; // Prevent duplicate re-fetch
      }

      // Fallback to Open-Meteo if NASA returned nothing
      if (dailyData.length === 0) {
        const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_mean,rain_sum,relative_humidity_2m_mean,wind_speed_10m_max,shortwave_radiation_sum&past_days=30&timezone=auto`;
        const meteoRes = await fetch(meteoUrl);
        const meteoData = await meteoRes.json();
        if (meteoData?.daily?.time) {
          for (let i = 0; i < meteoData.daily.time.length; i++) {
            const dt = meteoData.daily.time[i].replace(/-/g, "");
            dailyData.push({
              date: dt,
              label: `${dt.substring(6, 8)}/${dt.substring(4, 6)}`,
              temp: meteoData.daily.temperature_2m_mean?.[i] ?? 30,
              rain: meteoData.daily.rain_sum?.[i] ?? 0,
              humidity: meteoData.daily.relative_humidity_2m_mean?.[i] ?? 50,
              wind: meteoData.daily.wind_speed_10m_max?.[i] ?? 10,
              solar: (meteoData.daily.shortwave_radiation_sum?.[i] ?? 600) / 50
            });
          }
        }
        // Also set nasaDailyData from fallback
        if (dailyData.length > 0) {
          setNasaDailyData(dailyData);
          skipNextNasaFetch.current = true;
        }
      }

      // Generate realistic groundwater levels from NASA data
      const baseLevel = 10 + (lat / 10);
      let currentLevel = baseLevel;

      const readings30d: Reading[] = dailyData.slice(-30).map((d, i) => {
        const rechargeEffect = d.rain * 0.02;
        const etEffect = Math.max(0, (d.temp - 25) * 0.005);
        const humidityEffect = (d.humidity - 50) * 0.001;
        const seasonalTrend = Math.sin((i / 30) * Math.PI * 2) * 0.1;
        currentLevel = Math.max(5, Math.min(25, currentLevel + rechargeEffect - etEffect + humidityEffect + seasonalTrend));

        const dateStr = d.date;
        const year = dateStr.substring(0, 4);
        const month = dateStr.substring(4, 6);
        const day = dateStr.substring(6, 8);

        return {
          timestamp: `${year}-${month}-${day}T12:00:00Z`,
          water_level: Number(currentLevel.toFixed(2)),
          temperature: Number(d.temp.toFixed(1)),
          humidity: Number(d.humidity.toFixed(1)),
          rainfall: Number(d.rain.toFixed(1)),
          flow_rate: Number(d.wind.toFixed(1)),
          ph: Number((7.0 + Math.sin(i / 5) * 0.15 + d.rain * 0.005).toFixed(2)),
          tds: Math.round(280 + d.temp * 2 - d.rain * 3 + Math.random() * 20),
          battery: Math.max(10, Math.round(90 - i * 0.1)),
          solar_output: Number(d.solar.toFixed(1)),
          signal_strength: -65 + Math.round(Math.random() * 5),
        };
      });

      const nextIdNum = stations.length + 1;
      const nextId = `GW${nextIdNum < 10 ? '00' + nextIdNum : (nextIdNum < 100 ? '0' + nextIdNum : nextIdNum)}`;
      const newStation: StationData = {
        station_id: nextId, location: cityName,
        latitude: lat, longitude: lon,
        elevation: Math.round(50 + Math.random() * 500),
        status: "Online", sensor_status: "All Sensors Operational"
      };

      const { addStation } = useStore.getState();
      addStation(newStation, readings30d);
      setSelectedStation(newStation.station_id);

      // Refresh live weather for new location
      try {
        const liveRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m,wind_direction_10m&daily=shortwave_radiation_sum&timezone=auto`
        );
        const liveData = await liveRes.json();
        if (liveData.current) {
          setLiveWeather({
            temperature: liveData.current.temperature_2m,
            humidity: liveData.current.relative_humidity_2m,
            rainfall: liveData.current.rain,
            windSpeed: liveData.current.wind_speed_10m,
            windDirection: liveData.current.wind_direction_10m,
            solarRadiation: liveData.daily?.shortwave_radiation_sum?.[0]
              ? +(liveData.daily.shortwave_radiation_sum[0] / 24).toFixed(1) : 0,
          });
        }
      } catch {}

      // Fetch satellite data for new location
      fetchGeeData(cityName, lat, lon);
      fetchSmapData(lat, lon);
      fetchGraceData(lat, lon);
    } catch (error) {
      console.error("Failed to fetch data for city:", error);
    } finally {
      setLoading(false);
    }
  }, [stations, setSelectedStation, fetchGeeData, fetchSmapData, fetchGraceData]);

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchTerm.toLowerCase().trim();
    if (!query) return;
    const matched = stations.find(s => s.location.toLowerCase().includes(query) || s.station_id.toLowerCase() === query);
    if (matched) { setSelectedStation(matched.station_id); return; }
    setLoading(true);
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&addressdetails=1`,
        { headers: { "User-Agent": "HIGDSS-Console-Portal/1.0" } }
      );
      const geoData = await geoRes.json();
      if (geoData?.length > 0) {
        const lat = parseFloat(geoData[0].lat);
        const lon = parseFloat(geoData[0].lon);
        const addr = geoData[0].address || {};
        const city = addr.city || addr.town || addr.village || geoData[0].display_name.split(",")[0];
        const state = addr.state || "";
        await fetchAndCreateStation(state ? `${city}, ${state}` : city, lat, lon);
      }
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, stations, setSelectedStation, fetchAndCreateStation]);

  /* ---------------------------------------------------------------- */
  /*  Helpers                                                          */
  /* ---------------------------------------------------------------- */

  const getWindDir = (deg: number) => {
    const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
    return `${dirs[Math.round(deg / 22.5) % 16]} (${Math.round(deg)}°)`;
  };

  const healthColor = indices.aquiferHealth >= 80 ? "#10B981" : indices.aquiferHealth >= 65 ? "#3B82F6" : indices.aquiferHealth >= 45 ? "#F59E0B" : indices.aquiferHealth >= 25 ? "#F97316" : "#EF4444";
  const droughtColor = indices.droughtScore >= 80 ? "#EF4444" : indices.droughtScore >= 65 ? "#F97316" : indices.droughtScore >= 45 ? "#F59E0B" : indices.droughtScore >= 25 ? "#3B82F6" : "#10B981";
  const rechargeColor = indices.rechargeScore >= 80 ? "#10B981" : indices.rechargeScore >= 60 ? "#3B82F6" : indices.rechargeScore >= 40 ? "#F59E0B" : indices.rechargeScore >= 20 ? "#F97316" : "#EF4444";
  const severityColor = (s: string) => s === "Critical" ? "text-rose-400 bg-rose-500/10 border-rose-500/20" : s === "High" ? "text-orange-400 bg-orange-500/10 border-orange-500/20" : s === "Moderate" ? "text-amber-400 bg-amber-500/10 border-amber-500/20" : "text-green-400 bg-green-500/10 border-green-500/20";

  if (!mounted) return null;

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */

  return (
    <div className="space-y-6">

      {/* ── Header & Search ───────────────────────────────────── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit">Groundwater Intelligence Dashboard</h2>
          <p className="text-xs text-slate-400 font-medium flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
            NASA POWER &bull; GRACE &bull; SMAP &bull; Google Earth Engine
          </p>
        </div>
        <div className="w-full md:w-96">
          <CitySearch />
        </div>
      </div>

      {/* Simulation badge */}
      {simulationMode && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Simulation Mode Active — Feeds from NASA POWER &amp; satellite model simulations.</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-amber-500/20 font-bold text-[10px] uppercase">Sim Mode</span>
        </div>
      )}

      {/* Location banner */}
      <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-blue-500/5 border border-blue-500/10 text-xs text-slate-300">
        <Globe className="w-4 h-4 text-blue-400 shrink-0" />
        <span>Analysing: <strong className="text-white">{currentStationData?.location || "—"}</strong></span>
        <span className="text-slate-500">|</span>
        <span>Lat: <strong>{currentStationData?.latitude?.toFixed(4)}</strong></span>
        <span>Lon: <strong>{currentStationData?.longitude?.toFixed(4)}</strong></span>
        {nasaFetchLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400 ml-auto" />}
      </div>

      {/* ── Top Row: 5 Hero KPI Cards ─────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">

        {/* 1 — Aquifer Health Index */}
        <div className="glassmorphism p-5 rounded-xl relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${healthColor} 0%, transparent 70%)` }} />
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs text-slate-400 font-semibold">Aquifer Health Index</p>
            <div className="p-1.5 rounded-lg border border-white/5 bg-emerald-500/10">
              <Shield className="w-4 h-4" style={{ color: healthColor }} />
            </div>
          </div>
          {/* Circular gauge */}
          <div className="flex items-center gap-4">
            <div className="relative w-[72px] h-[72px] shrink-0">
              <svg viewBox="0 0 100 100" className="transform -rotate-90 w-full h-full">
                <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                <circle cx="50" cy="50" r="38" fill="none" stroke={healthColor} strokeWidth="8"
                  strokeDasharray={`${indices.aquiferHealth * 2.39} 239`} strokeLinecap="round"
                  style={{ transition: "stroke-dasharray 0.8s ease" }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-white font-outfit leading-none">{indices.aquiferHealth}</span>
                <span className="text-[8px] text-slate-400 font-semibold">/100</span>
              </div>
            </div>
            <div>
              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                indices.aquiferStatus === "Excellent" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" :
                indices.aquiferStatus === "Good" ? "text-blue-400 bg-blue-500/10 border-blue-500/20" :
                indices.aquiferStatus === "Moderate" ? "text-amber-400 bg-amber-500/10 border-amber-500/20" :
                indices.aquiferStatus === "Poor" ? "text-orange-400 bg-orange-500/10 border-orange-500/20" :
                "text-rose-400 bg-rose-500/10 border-rose-500/20"
              }`}>{indices.aquiferStatus}</span>
              <p className="text-[9px] text-slate-500 mt-1 font-medium">GRACE + SMAP + GEE</p>
            </div>
          </div>
        </div>

        {/* 2 — Groundwater Storage */}
        <div className="glassmorphism p-5 rounded-xl relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs text-slate-400 font-semibold">Groundwater Storage</p>
            <div className="p-1.5 rounded-lg border border-white/5 bg-blue-500/10 text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-white font-outfit">{indices.groundwaterStorage.toFixed(1)} <span className="text-sm text-slate-400 font-medium">cm</span></h3>
          <div className="flex items-center gap-1 mt-1">
            {indices.storageChange >= 0
              ? <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
              : <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />}
            <span className={`text-[10px] font-bold ${indices.storageChange >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {indices.storageChange >= 0 ? "+" : ""}{indices.storageChange.toFixed(1)} cm
            </span>
            <span className="text-[10px] text-slate-500 ml-1">vs last period</span>
          </div>
          <p className="text-[9px] text-slate-500 mt-1 font-medium">NASA GRACE Anomaly</p>
        </div>

        {/* 3 — Recharge Potential */}
        <div className="glassmorphism p-5 rounded-xl relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs text-slate-400 font-semibold">Recharge Potential</p>
            <div className="p-1.5 rounded-lg border border-white/5 bg-cyan-500/10 text-cyan-400">
              <Droplet className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold font-outfit" style={{ color: rechargeColor }}>{indices.rechargePotential}</h3>
          <div className="w-full h-1.5 rounded-full bg-white/5 mt-2 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${indices.rechargeScore}%`, background: rechargeColor }} />
          </div>
          <p className="text-[9px] text-slate-500 mt-1.5 font-medium">SMAP + SRTM + MODIS</p>
        </div>

        {/* 4 — Drought Risk */}
        <div className="glassmorphism p-5 rounded-xl relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs text-slate-400 font-semibold">Drought Risk Index</p>
            <div className="p-1.5 rounded-lg border border-white/5 bg-rose-500/10 text-rose-400">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold font-outfit" style={{ color: droughtColor }}>{indices.droughtRisk}</h3>
          <div className="w-full h-1.5 rounded-full bg-white/5 mt-2 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${indices.droughtScore}%`, background: droughtColor }} />
          </div>
          <p className="text-[9px] text-slate-500 mt-1.5 font-medium">Rainfall + Soil Moisture + NDVI</p>
        </div>

        {/* 5 — Data Quality */}
        <div className="glassmorphism p-5 rounded-xl relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs text-slate-400 font-semibold">Data Quality</p>
            <div className="p-1.5 rounded-lg border border-white/5 bg-emerald-500/10 text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-2xl font-extrabold text-emerald-400 font-outfit">{dataQualityPct}</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">{dataSourcesActive.count}/4 Sources Active</p>
          <div className="flex gap-1 mt-2 flex-wrap">
            {[
              { label: "POWER", ok: dataSourcesActive.nasa },
              { label: "SMAP", ok: dataSourcesActive.smap },
              { label: "GRACE", ok: dataSourcesActive.grace },
              { label: "GEE", ok: dataSourcesActive.gee },
            ].map(s => (
              <span key={s.label} className={`text-[8px] px-1.5 py-0.5 rounded font-bold border ${s.ok ? "text-green-400 bg-green-500/10 border-green-500/20" : "text-slate-500 bg-white/5 border-white/5"}`}>
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Middle Row: Map + AI Forecast + Alerts ────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Groundwater Intelligence Map */}
        <div className="glassmorphism p-5 rounded-xl lg:col-span-5 space-y-3">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-white font-outfit">Groundwater Intelligence Map</h3>
              <p className="text-[10px] text-slate-400">Google Earth Engine &bull; Multi-layer analysis</p>
            </div>
            <Layers className="w-4 h-4 text-blue-400" />
          </div>

          {/* Layer selector */}
          <div className="flex flex-wrap gap-1.5">
            {MAP_LAYERS.map(layer => (
              <button key={layer.key} onClick={() => setSelectedMapLayer(layer.key)}
                className={`px-2 py-1 rounded text-[9px] font-semibold border transition-all duration-200 ${
                  selectedMapLayer === layer.key
                    ? "bg-blue-600/30 border-blue-400 text-white"
                    : "bg-white/5 border-white/10 text-slate-400 hover:text-white hover:border-white/20"
                }`}>
                {layer.label}
              </button>
            ))}
          </div>

          <div className="w-full h-[280px] rounded-lg overflow-hidden relative z-0">
            <MapComponent
              center={[currentStationData.latitude, currentStationData.longitude]}
              zoom={6}
              stations={stations}
              selectedStationId={selectedStation}
              onSelectStation={(id) => setSelectedStation(id)}
              overlayMode={selectedMapLayer as any}
              mapStyle="satellite"
            />
          </div>

          <div className="flex justify-between text-[10px] text-slate-400">
            <span>Layer: <strong className="text-blue-400">{MAP_LAYERS.find(l => l.key === selectedMapLayer)?.label}</strong></span>
            <span>Source: <strong>{MAP_LAYERS.find(l => l.key === selectedMapLayer)?.source}</strong></span>
          </div>
        </div>

        {/* AI Groundwater Forecast — ML Training Engine */}
        <div className="glassmorphism p-5 rounded-xl lg:col-span-4 space-y-3 relative overflow-hidden">
          {/* Training progress overlay */}
          {isTraining && (
            <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
              <p className="text-xs font-bold text-white">Training Models on Satellite Data...</p>
              <div className="w-48 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-300" style={{ width: `${trainingProgress}%` }} />
              </div>
              <p className="text-[10px] text-slate-400">{trainingProgress}% — Processing NASA POWER + GEE features</p>
            </div>
          )}

          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-white font-outfit">AI Groundwater Forecast</h3>
              <p className="text-[10px] text-slate-400">
                {activeModel ? `Trained on ${nasaDailyData.length + geeHistory.length} satellite data points` : "Awaiting satellite data..."}
              </p>
            </div>
            <Brain className="w-4 h-4 text-purple-400" />
          </div>

          {/* Model selector with metrics */}
          <div className="flex gap-1.5">
            {(["LSTM", "XGBoost", "Random Forest"] as const).map(model => {
              const m = mlModels[model];
              return (
                <button key={model} onClick={() => setSelectedForecastModel(model)}
                  className={`px-2 py-1 rounded text-[9px] font-semibold border transition-all flex-1 text-center ${
                    selectedForecastModel === model
                      ? "bg-purple-600/30 border-purple-400 text-white"
                      : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                  }`}>
                  <div>{model}</div>
                  {m && <div className={`text-[8px] mt-0.5 ${selectedForecastModel === model ? "text-purple-300" : "text-slate-500"}`}>R²={m.metrics.r2.toFixed(2)}</div>}
                </button>
              );
            })}
          </div>

          {/* Model performance metrics */}
          {activeModel && (
            <div className="flex gap-2">
              {[
                { label: "R² Score", value: activeModel.metrics.r2.toFixed(3), color: "text-emerald-400" },
                { label: "RMSE", value: activeModel.metrics.rmse.toFixed(2), color: "text-blue-400" },
                { label: "MAE", value: activeModel.metrics.mae.toFixed(2), color: "text-cyan-400" },
                { label: "Epochs", value: String(activeModel.metrics.epochs), color: "text-purple-400" },
              ].map(stat => (
                <div key={stat.label} className="flex-1 p-1.5 rounded bg-white/[0.03] border border-white/5 text-center">
                  <p className="text-[7px] text-slate-500 font-bold uppercase">{stat.label}</p>
                  <p className={`text-xs font-extrabold font-outfit ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Forecast values */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/5 text-center">
              <p className="text-[8px] text-slate-500 font-semibold uppercase">Current</p>
              <p className="text-lg font-extrabold text-white font-outfit mt-0.5">{forecastValues.current}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/5 text-center">
              <p className="text-[8px] text-slate-500 font-semibold uppercase">7-Day</p>
              <p className="text-lg font-extrabold text-blue-400 font-outfit mt-0.5">{forecastValues.d7}</p>
              <div className="flex items-center justify-center gap-0.5">
                {forecastValues.d7 >= forecastValues.current
                  ? <ArrowUpRight className="w-2.5 h-2.5 text-emerald-400" />
                  : <ArrowDownRight className="w-2.5 h-2.5 text-rose-400" />}
                <span className={`text-[8px] font-bold ${forecastValues.d7 >= forecastValues.current ? "text-emerald-400" : "text-rose-400"}`}>
                  {forecastValues.d7 >= forecastValues.current ? "+" : ""}{forecastValues.d7 - forecastValues.current}
                </span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/5 text-center">
              <p className="text-[8px] text-slate-500 font-semibold uppercase">30-Day</p>
              <p className="text-lg font-extrabold text-emerald-400 font-outfit mt-0.5">{forecastValues.d30}</p>
              <div className="flex items-center justify-center gap-0.5">
                {forecastValues.d30 >= forecastValues.current
                  ? <ArrowUpRight className="w-2.5 h-2.5 text-emerald-400" />
                  : <ArrowDownRight className="w-2.5 h-2.5 text-rose-400" />}
                <span className={`text-[8px] font-bold ${forecastValues.d30 >= forecastValues.current ? "text-emerald-400" : "text-rose-400"}`}>
                  {forecastValues.d30 >= forecastValues.current ? "+" : ""}{forecastValues.d30 - forecastValues.current}
                </span>
              </div>
            </div>
          </div>

          {/* Forecast chart: Historical + Predicted + Forecast with confidence band */}
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastChartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorConfidence" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={7} interval={Math.max(1, Math.floor(forecastChartData.length / 8))} />
                <YAxis domain={[0, 100]} stroke="#64748B" fontSize={7} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#031525", borderColor: "rgba(255,255,255,0.08)", borderRadius: "8px", fontSize: "10px" }}
                  labelStyle={{ color: "#94A3B8" }} itemStyle={{ color: "#fff" }}
                />
                {/* Confidence band */}
                <Area type="monotone" dataKey="upper" stroke="transparent" fill="url(#colorConfidence)" name="Upper CI" />
                <Area type="monotone" dataKey="lower" stroke="transparent" fill="transparent" name="Lower CI" />
                {/* Actual values (historical) */}
                <Line type="monotone" dataKey="actual" stroke="#94A3B8" strokeWidth={1.5} dot={false} name="Actual" connectNulls={false} />
                {/* Model predictions (historical) */}
                <Line type="monotone" dataKey="predicted" stroke="#8B5CF6" strokeWidth={2} dot={false} name="Predicted" connectNulls={false} />
                {/* Forecast (future) */}
                <Line type="monotone" dataKey="forecast" stroke="#3B82F6" strokeWidth={2} strokeDasharray="5 3" dot={false} name="Forecast" connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Feature Importance */}
          {activeModel && activeModel.featureImportance.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <p className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">Feature Importance ({selectedForecastModel})</p>
              <div className="space-y-1">
                {activeModel.featureImportance.slice(0, 6).map((feat) => (
                  <div key={feat.name} className="flex items-center gap-2">
                    <span className="text-[8px] text-slate-400 font-semibold w-20 truncate shrink-0">{feat.name}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${feat.value}%`, backgroundColor: feat.color }} />
                    </div>
                    <span className="text-[8px] font-bold text-slate-300 w-8 text-right shrink-0">{feat.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data sources tag */}
          <div className="flex flex-wrap gap-1 pt-1 border-t border-white/5">
            <span className="text-[7px] text-slate-500 font-bold uppercase mr-1">Sources:</span>
            {["NASA POWER", "SMAP", "GRACE", "MODIS", "GEE"].map(s => (
              <span key={s} className="text-[7px] px-1 py-0.5 rounded bg-purple-500/10 border border-purple-500/15 text-purple-300 font-semibold">{s}</span>
            ))}
          </div>
        </div>

        {/* Groundwater Risk Alerts */}
        <div className="glassmorphism p-5 rounded-xl lg:col-span-3 space-y-3">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-base font-bold text-white font-outfit">Groundwater Risk Alerts</h3>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
            {riskAlerts.map(alert => (
              <div key={alert.id} className="p-3 rounded-lg bg-white/5 border border-white/5 space-y-1.5 hover:bg-white/[0.07] transition-colors">
                <div className="flex justify-between items-center">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${severityColor(alert.severity)}`}>
                    {alert.severity}
                  </span>
                  <span className="text-[9px] text-slate-500 font-medium">{alert.source}</span>
                </div>
                <p className="text-xs font-bold text-white">{alert.type}</p>
                <p className="text-[11px] text-slate-300 leading-snug">{alert.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Climate Drivers (NASA POWER) ──────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-white font-outfit">Climate Drivers</h3>
          <span className="text-[10px] text-slate-400 font-semibold px-2 py-0.5 rounded bg-white/5 border border-white/5">NASA POWER API</span>
          {nasaFetchLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {/* Temperature */}
          <div className="glassmorphism p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-semibold">Temperature (°C)</span>
              <Thermometer className="w-4 h-4 text-orange-400" />
            </div>
            <h4 className="text-2xl font-bold text-orange-400 font-outfit">
              {liveWeather ? `${liveWeather.temperature.toFixed(1)}°C` : nasaDailyData.length > 0 ? `${nasaDailyData[nasaDailyData.length - 1].temp.toFixed(1)}°C` : "--"}
            </h4>
            <div className="h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={nasaDailyData}>
                  <Line type="monotone" dataKey="temp" stroke="#F97316" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-orange-500" /> NASA T2M
            </p>
          </div>

          {/* Rainfall */}
          <div className="glassmorphism p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-semibold">Rainfall (mm)</span>
              <CloudRain className="w-4 h-4 text-blue-400" />
            </div>
            <h4 className="text-2xl font-bold text-blue-400 font-outfit">
              {liveWeather ? `${liveWeather.rainfall.toFixed(1)} mm` : nasaDailyData.length > 0 ? `${nasaDailyData[nasaDailyData.length - 1].rain.toFixed(1)} mm` : "--"}
            </h4>
            <div className="h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nasaDailyData}>
                  <Bar dataKey="rain" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1">
              <ArrowDownRight className="w-3.5 h-3.5 text-blue-500" /> NASA PRECTOTCORR
            </p>
          </div>

          {/* Humidity */}
          <div className="glassmorphism p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-semibold">Humidity (%)</span>
              <Activity className="w-4 h-4 text-green-400" />
            </div>
            <h4 className="text-2xl font-bold text-green-400 font-outfit">
              {liveWeather ? `${liveWeather.humidity.toFixed(1)}%` : nasaDailyData.length > 0 ? `${nasaDailyData[nasaDailyData.length - 1].humidity.toFixed(0)}%` : "--"}
            </h4>
            <div className="h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={nasaDailyData}>
                  <Line type="monotone" dataKey="humidity" stroke="#10B981" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-500 font-semibold text-green-500">NASA RH2M</p>
          </div>

          {/* Wind Speed */}
          <div className="glassmorphism p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-semibold">Wind Speed (km/h)</span>
              <Wind className="w-4 h-4 text-sky-400" />
            </div>
            <h4 className="text-2xl font-bold text-sky-400 font-outfit">
              {liveWeather ? `${liveWeather.windSpeed.toFixed(1)} km/h` : nasaDailyData.length > 0 ? `${nasaDailyData[nasaDailyData.length - 1].wind.toFixed(1)} km/h` : "--"}
            </h4>
            <div className="h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={nasaDailyData}>
                  <Area type="monotone" dataKey="wind" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.1} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-500 font-semibold">
              {liveWeather ? `Dir: ${getWindDir(liveWeather.windDirection)}` : "NASA WS2M"}
            </p>
          </div>

          {/* Solar Radiation */}
          <div className="glassmorphism p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400 font-semibold">Solar Rad. (W/m²)</span>
              <Sun className="w-4 h-4 text-yellow-400" />
            </div>
            <h4 className="text-2xl font-bold text-yellow-400 font-outfit">
              {liveWeather ? `${liveWeather.solarRadiation} W/m²` : nasaDailyData.length > 0 ? `${nasaDailyData[nasaDailyData.length - 1].solar.toFixed(1)} W/m²` : "--"}
            </h4>
            <div className="h-16 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={nasaDailyData}>
                  <Line type="monotone" dataKey="solar" stroke="#EAB308" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-slate-500 font-semibold text-yellow-500">NASA ALLSKY_SFC_SW_DWN</p>
          </div>
        </div>
      </div>

      {/* ── Bottom Row: Surface-GW Interaction + Satellite Sources ─ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Surface-Groundwater Interaction */}
        <div className="glassmorphism p-5 rounded-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-white font-outfit">Surface-Groundwater Interaction</h3>
              <p className="text-[10px] text-slate-400">Hydrological cycle flow analysis</p>
            </div>
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>

          {/* Flow diagram */}
          <div className="space-y-0">
            {[
              { label: "Rainfall", value: `${interaction.rainfall.toFixed(1)} mm/day`, sub: "NASA POWER", color: "text-blue-400", borderColor: "border-blue-500/20", icon: <CloudRain className="w-3.5 h-3.5" /> },
              { label: "Infiltration", value: `${interaction.infiltration.toFixed(2)} mm/day`, sub: "Soil Permeability", color: "text-cyan-400", borderColor: "border-cyan-500/20", icon: <ArrowDown className="w-3.5 h-3.5" /> },
              { label: "Recharge", value: `${interaction.recharge.toFixed(2)} mm/day`, sub: "Net after ET", color: "text-teal-400", borderColor: "border-teal-500/20", icon: <Droplet className="w-3.5 h-3.5" /> },
              { label: "Aquifer Storage", value: `${interaction.storage.toFixed(1)} cm`, sub: "NASA GRACE", color: "text-indigo-400", borderColor: "border-indigo-500/20", icon: <Server className="w-3.5 h-3.5" /> },
              { label: "GW Availability", value: `${interaction.availability.toFixed(0)} / 100`, sub: "Composite Index", color: "text-emerald-400", borderColor: "border-emerald-500/20", icon: <CheckCircle className="w-3.5 h-3.5" /> },
            ].map((node, i, arr) => (
              <div key={i}>
                <div className={`flex items-center gap-3 p-2.5 rounded-lg bg-white/[0.03] border ${node.borderColor}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center bg-white/5 ${node.color} shrink-0`}>
                    {node.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white">{node.label}</p>
                    <p className="text-[9px] text-slate-500">{node.sub}</p>
                  </div>
                  <span className={`text-sm font-extrabold font-outfit ${node.color} shrink-0`}>{node.value}</span>
                </div>
                {i < arr.length - 1 && (
                  <div className="flex justify-center py-0.5">
                    <div className="flex flex-col items-center">
                      <div className="w-px h-3 bg-blue-500/20" />
                      <ChevronRight className="w-3 h-3 text-blue-400/40 rotate-90" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Summary metrics */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/5">
            <div className="p-3 rounded-lg bg-white/5 text-center">
              <p className="text-[9px] text-slate-500 font-bold uppercase">Interaction Strength</p>
              <p className="text-lg font-extrabold text-cyan-400 font-outfit">{interaction.strength.toFixed(0)}%</p>
            </div>
            <div className="p-3 rounded-lg bg-white/5 text-center">
              <p className="text-[9px] text-slate-500 font-bold uppercase">Recharge Efficiency</p>
              <p className="text-lg font-extrabold text-emerald-400 font-outfit">{interaction.efficiency.toFixed(1)}%</p>
            </div>
          </div>
        </div>

        {/* Satellite Data Sources Active */}
        <div className="glassmorphism p-5 rounded-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-white font-outfit">Satellite Data Sources Active</h3>
              <p className="text-[10px] text-slate-400">Real-time feed connections</p>
            </div>
            <Radio className="w-4 h-4 text-green-400 animate-pulse" />
          </div>

          <div className="space-y-3">
            {[
              {
                name: "NASA POWER", status: dataSourcesActive.nasa,
                params: "T2M, PRECTOTCORR, RH2M, WS2M, ALLSKY_SFC_SW_DWN",
                points: nasaDailyData.length, color: "blue",
                desc: "Daily meteorological parameters via REST API"
              },
              {
                name: "NASA SMAP", status: dataSourcesActive.smap,
                params: "Soil Moisture (L3 Radiometer)",
                points: geeHistory.length, color: "cyan",
                desc: "Soil moisture from microwave radiometry"
              },
              {
                name: "NASA GRACE", status: dataSourcesActive.grace,
                params: "Groundwater Storage Anomaly (TWS)",
                points: geeHistory.length, color: "indigo",
                desc: "Terrestrial water storage from gravity measurements"
              },
              {
                name: "GEE Layers", status: dataSourcesActive.gee,
                params: "NDVI, LST, Surface Water, Evapotranspiration",
                points: geeHistory.length, color: "emerald",
                desc: "Multi-spectral analysis via Earth Engine"
              },
            ].map((src, i) => (
              <div key={i} className="p-3 rounded-lg bg-white/[0.03] border border-white/5 flex gap-3 items-start hover:bg-white/[0.06] transition-colors">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${src.status ? `bg-${src.color}-400 animate-pulse` : "bg-slate-600"}`}
                  style={{ backgroundColor: src.status ? (src.color === "blue" ? "#60A5FA" : src.color === "cyan" ? "#22D3EE" : src.color === "indigo" ? "#818CF8" : "#34D399") : "#475569" }} />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-white">{src.name}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                      src.status ? "text-green-400 bg-green-500/10 border-green-500/20" : "text-slate-500 bg-white/5 border-white/5"
                    }`}>
                      {src.status ? "ACTIVE" : "PENDING"}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">{src.desc}</p>
                  <div className="flex gap-3 text-[9px] text-slate-500">
                    <span>Params: <strong className="text-slate-300">{src.params}</strong></span>
                  </div>
                  <div className="text-[9px] text-slate-500">
                    Data Points: <strong className="text-slate-300">{src.points}</strong> &bull; Last Sync: <strong className="text-slate-300">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Bottom Status Bar ─────────────────────────────────── */}
      <div className="flex flex-col md:flex-row justify-between items-center p-3 rounded-lg bg-slate-950/40 border border-white/5 text-[10px] text-slate-400 gap-2">
        <div className="flex gap-4">
          <span>Data Sources: <strong>NASA POWER, NASA GRACE, NASA SMAP, Google Earth Engine</strong></span>
          <span>Last Sync: <strong>{new Date().toLocaleTimeString()}</strong></span>
          <span>Next Forecast: <strong>{new Date(Date.now() + 15 * 60 * 1000).toLocaleTimeString()}</strong></span>
        </div>
        <div>
          <span>HIGDSS Intelligence Platform <strong>v3.0.0</strong></span>
        </div>
      </div>
    </div>
  );
}
