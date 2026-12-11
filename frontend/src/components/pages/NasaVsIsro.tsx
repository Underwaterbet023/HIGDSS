"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ResponsiveContainer,
  LineChart, Line,
  BarChart, Bar,
  AreaChart, Area,
  XAxis, YAxis,
  Tooltip, Legend,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from "recharts";
import {
  Satellite, MapPin, Loader2, AlertTriangle, RefreshCw,
  Thermometer, CloudRain, Droplets, Wind, BarChart3,
  TrendingUp, Target, Activity, CheckCircle,
} from "lucide-react";

interface DataPoint {
  date: string;
  temperature: number;
  rainfall: number;
  humidity: number;
  wind_speed: number;
}

interface CorrelationData {
  temperature: number;
  rainfall: number;
  humidity: number;
  wind_speed: number;
}

interface BiasData {
  temperature: number;
  rainfall: number;
  humidity: number;
  wind_speed: number;
}

interface NasaVsIsroResponse {
  nasa: DataPoint[];
  isro_equivalent: DataPoint[];
  correlation: CorrelationData;
  bias: BiasData;
}

interface NasaVsIsroProps {
  onNavigate?: (page: string) => void;
}

// Custom tooltip for dark theme
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-950/95 backdrop-blur-md border border-white/10 rounded-lg p-3 shadow-2xl">
      <p className="text-[10px] text-slate-400 font-semibold mb-1.5">{label}</p>
      {payload.map((entry: any, idx: number) => (
        <p key={idx} className="text-xs font-mono font-bold" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
        </p>
      ))}
    </div>
  );
};

export default function NasaVsIsro({ onNavigate }: NasaVsIsroProps) {
  const [data, setData] = useState<NasaVsIsroResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lon: number; name: string }>({
    lat: 23.0225,
    lon: 72.5714,
    name: "Ahmedabad, Gujarat",
  });
  const [locating, setLocating] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchData = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `http://localhost:8000/api/nasa-vs-isro?lat=${lat}&lon=${lon}&days=30`
      );
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const json: NasaVsIsroResponse = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to fetch comparison data from backend.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      fetchData(location.lat, location.lon);
    }
  }, [mounted, location.lat, location.lon, fetchData]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        // Reverse geocode with Nominatim
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
            { headers: { "User-Agent": "HIGDSS-Console-Portal/1.0" } }
          );
          const geoData = await geoRes.json();
          const city = geoData.address?.city || geoData.address?.town || geoData.address?.village || "Unknown";
          const state = geoData.address?.state || "";
          setLocation({ lat, lon, name: `${city}, ${state}` });
        } catch {
          setLocation({ lat, lon, name: `${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E` });
        }
        setLocating(false);
      },
      () => {
        setError("Unable to retrieve your location.");
        setLocating(false);
      }
    );
  };

  // ─── Derived data ───
  const mergedChartData = data
    ? data.nasa.map((n, i) => ({
        date: n.date,
        nasa_temp: n.temperature,
        isro_temp: data.isro_equivalent[i]?.temperature ?? 0,
        nasa_rain: n.rainfall,
        isro_rain: data.isro_equivalent[i]?.rainfall ?? 0,
        nasa_humidity: n.humidity,
        isro_humidity: data.isro_equivalent[i]?.humidity ?? 0,
        nasa_wind: n.wind_speed,
        isro_wind: data.isro_equivalent[i]?.wind_speed ?? 0,
      }))
    : [];

  // Latest averages for the comparison table
  const avg = (arr: DataPoint[], key: keyof Omit<DataPoint, 'date'>) => {
    if (!arr.length) return 0;
    return arr.reduce((s, d) => s + d[key], 0) / arr.length;
  };

  const nasaAvg = data ? {
    temperature: avg(data.nasa, 'temperature'),
    rainfall: avg(data.nasa, 'rainfall'),
    humidity: avg(data.nasa, 'humidity'),
    wind_speed: avg(data.nasa, 'wind_speed'),
  } : null;

  const isroAvg = data ? {
    temperature: avg(data.isro_equivalent, 'temperature'),
    rainfall: avg(data.isro_equivalent, 'rainfall'),
    humidity: avg(data.isro_equivalent, 'humidity'),
    wind_speed: avg(data.isro_equivalent, 'wind_speed'),
  } : null;

  // Statistical metrics
  const computeRMSE = (nasaArr: DataPoint[], isroArr: DataPoint[], key: keyof Omit<DataPoint, 'date'>) => {
    if (!nasaArr.length) return 0;
    const sumSqDiff = nasaArr.reduce((s, n, i) => {
      const diff = n[key] - (isroArr[i]?.[key] ?? 0);
      return s + diff * diff;
    }, 0);
    return Math.sqrt(sumSqDiff / nasaArr.length);
  };

  const computeAgreementPct = (nasaArr: DataPoint[], isroArr: DataPoint[], key: keyof Omit<DataPoint, 'date'>, threshold = 0.1) => {
    if (!nasaArr.length) return 0;
    const agreeing = nasaArr.filter((n, i) => {
      const isroVal = isroArr[i]?.[key] ?? 0;
      const avg = (n[key] + isroVal) / 2;
      if (avg === 0) return Math.abs(n[key] - isroVal) <= 1;
      return Math.abs(n[key] - isroVal) / avg <= threshold;
    }).length;
    return (agreeing / nasaArr.length) * 100;
  };

  const paramKeys: (keyof Omit<DataPoint, 'date'>)[] = ['temperature', 'rainfall', 'humidity', 'wind_speed'];

  const statsCards = data ? paramKeys.map(key => ({
    key,
    label: key === 'temperature' ? 'Temperature' : key === 'rainfall' ? 'Rainfall' : key === 'humidity' ? 'Humidity' : 'Wind Speed',
    correlation: data.correlation[key],
    rSquared: data.correlation[key] ** 2,
    bias: data.bias[key],
    rmse: computeRMSE(data.nasa, data.isro_equivalent, key),
    agreement: computeAgreementPct(data.nasa, data.isro_equivalent, key),
  })) : [];

  // Bias chart data
  const biasChartData = data ? [
    { param: "Temperature", bias: data.bias.temperature, fill: data.bias.temperature >= 0 ? "#3B82F6" : "#F97316" },
    { param: "Rainfall", bias: data.bias.rainfall, fill: data.bias.rainfall >= 0 ? "#3B82F6" : "#F97316" },
    { param: "Humidity", bias: data.bias.humidity, fill: data.bias.humidity >= 0 ? "#3B82F6" : "#F97316" },
    { param: "Wind Speed", bias: data.bias.wind_speed, fill: data.bias.wind_speed >= 0 ? "#3B82F6" : "#F97316" },
  ] : [];

  const tableRows = nasaAvg && isroAvg ? [
    {
      param: "Temperature", icon: Thermometer, iconColor: "text-orange-400",
      nasaSource: "NASA POWER", isroSource: "ECMWF / IMD",
      nasaVal: nasaAvg.temperature, isroVal: isroAvg.temperature,
      unit: "°C", corr: data!.correlation.temperature,
    },
    {
      param: "Rainfall", icon: CloudRain, iconColor: "text-blue-400",
      nasaSource: "NASA POWER", isroSource: "CHIRPS / IMD",
      nasaVal: nasaAvg.rainfall, isroVal: isroAvg.rainfall,
      unit: "mm", corr: data!.correlation.rainfall,
    },
    {
      param: "Humidity", icon: Droplets, iconColor: "text-green-400",
      nasaSource: "NASA POWER", isroSource: "ECMWF",
      nasaVal: nasaAvg.humidity, isroVal: isroAvg.humidity,
      unit: "%", corr: data!.correlation.humidity,
    },
    {
      param: "Wind Speed", icon: Wind, iconColor: "text-cyan-400",
      nasaSource: "NASA POWER", isroSource: "ECMWF",
      nasaVal: nasaAvg.wind_speed, isroVal: isroAvg.wind_speed,
      unit: "km/h", corr: data!.correlation.wind_speed,
    },
  ] : [];

  if (!mounted) return null;

  // ─── Loading State ───
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" />
          <div className="relative p-4 rounded-full bg-gradient-to-br from-blue-600/20 to-cyan-600/20 border border-blue-500/30">
            <Satellite className="w-8 h-8 text-blue-400 animate-pulse" />
          </div>
        </div>
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-white font-outfit">Fetching Satellite Intelligence</p>
          <p className="text-xs text-slate-400">Comparing NASA POWER &amp; ISRO-equivalent datasets…</p>
          <Loader2 className="w-5 h-5 text-blue-400 animate-spin mx-auto mt-2" />
        </div>
      </div>
    );
  }

  // ─── Error State ───
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 rounded-full bg-rose-500/10 border border-rose-500/30">
          <AlertTriangle className="w-8 h-8 text-rose-400" />
        </div>
        <div className="text-center space-y-2 max-w-md">
          <p className="text-sm font-bold text-white font-outfit">Connection Error</p>
          <p className="text-xs text-slate-400">{error}</p>
          <button
            onClick={() => fetchData(location.lat, location.lon)}
            className="mt-3 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors flex items-center gap-2 mx-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      </div>
    );
  }

  // ─── No Data State ───
  if (!data || !data.nasa.length) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="p-4 rounded-full bg-slate-800 border border-white/10">
          <Satellite className="w-8 h-8 text-slate-500" />
        </div>
        <p className="text-sm font-bold text-white font-outfit">No Data Available</p>
        <p className="text-xs text-slate-400">No comparison data returned for this location.</p>
      </div>
    );
  }

  // ─── Correlation color helper ───
  const corrColor = (v: number) => {
    if (v >= 0.95) return "text-emerald-400";
    if (v >= 0.85) return "text-green-400";
    if (v >= 0.7) return "text-amber-400";
    return "text-rose-400";
  };
  const corrBg = (v: number) => {
    if (v >= 0.95) return "bg-emerald-500/10";
    if (v >= 0.85) return "bg-green-500/10";
    if (v >= 0.7) return "bg-amber-500/10";
    return "bg-rose-500/10";
  };

  return (
    <div className="space-y-6">

      {/* ═══ HEADER ═══ */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-600/20 to-cyan-600/20 border border-blue-500/30 shadow-lg shadow-blue-500/10">
            <Satellite className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white font-outfit">
              NASA vs ISRO Intelligence Comparison
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Multi-source satellite data validation &amp; cross-calibration
            </p>
          </div>
        </div>

        {/* Location Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800">
            <MapPin className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs text-slate-300 font-semibold">{location.name}</span>
            <span className="text-[9px] text-slate-500 font-mono">
              ({location.lat.toFixed(2)}°, {location.lon.toFixed(2)}°)
            </span>
          </div>
          <button
            onClick={handleUseMyLocation}
            disabled={locating}
            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
            Use My Location
          </button>
          <button
            onClick={() => fetchData(location.lat, location.lon)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/5 text-slate-300 transition-colors"
            title="Refresh data"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ═══ SECTION 1: PARAMETER COMPARISON TABLE ═══ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex justify-between items-center border-b border-white/5 pb-3">
          <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            Parameter Comparison Matrix
          </h3>
          <span className="text-[10px] font-semibold text-slate-400 px-2 py-0.5 rounded bg-white/5">
            30-Day Average
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs text-slate-300">
            <thead>
              <tr className="border-b border-white/5 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="pb-3 pl-2">Parameter</th>
                <th className="pb-3">NASA Source</th>
                <th className="pb-3">ISRO-Equivalent</th>
                <th className="pb-3 text-right">NASA Value</th>
                <th className="pb-3 text-right">ISRO Value</th>
                <th className="pb-3 text-right">Difference</th>
                <th className="pb-3 text-center">Correlation</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, i) => {
                const Icon = row.icon;
                const diff = row.nasaVal - row.isroVal;
                return (
                  <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 pl-2">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${row.iconColor}`} />
                        <span className="font-bold text-white">{row.param}</span>
                      </div>
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-bold">
                        {row.nasaSource}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 text-[10px] font-bold">
                        {row.isroSource}
                      </span>
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold text-blue-300">
                      {row.nasaVal.toFixed(1)}{row.unit}
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold text-orange-300">
                      {row.isroVal.toFixed(1)}{row.unit}
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold">
                      <span className={diff >= 0 ? "text-emerald-400" : "text-rose-400"}>
                        {diff >= 0 ? "+" : ""}{diff.toFixed(2)}{row.unit}
                      </span>
                    </td>
                    <td className="py-3.5 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${corrBg(row.corr)} ${corrColor(row.corr)}`}>
                        {(row.corr * 100).toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══ SECTION 2: DUAL-AXIS COMPARISON CHARTS ═══ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Temperature Chart */}
        <div className="glassmorphism p-5 rounded-xl space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-orange-400" />
              Temperature Comparison
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">°C</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mergedChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="nasaTempGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                  <linearGradient id="isroTempGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F97316" />
                    <stop offset="100%" stopColor="#EAB308" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: "10px", color: "#94A3B8" }}
                  iconType="circle"
                  iconSize={8}
                />
                <Line
                  type="monotone" dataKey="nasa_temp" name="NASA POWER"
                  stroke="url(#nasaTempGrad)" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#3B82F6" }}
                />
                <Line
                  type="monotone" dataKey="isro_temp" name="ISRO-Equiv"
                  stroke="url(#isroTempGrad)" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#F97316" }}
                  strokeDasharray="6 3"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Rainfall Chart */}
        <div className="glassmorphism p-5 rounded-xl space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-blue-400" />
              Rainfall Comparison
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">mm</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mergedChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: "10px", color: "#94A3B8" }}
                  iconType="rect"
                  iconSize={8}
                />
                <Bar dataKey="nasa_rain" name="NASA POWER" fill="#3B82F6" radius={[3, 3, 0, 0]} barSize={8} />
                <Bar dataKey="isro_rain" name="ISRO-Equiv" fill="#F97316" radius={[3, 3, 0, 0]} barSize={8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Humidity Chart */}
        <div className="glassmorphism p-5 rounded-xl space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
              <Droplets className="w-4 h-4 text-green-400" />
              Humidity Comparison
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">%</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mergedChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="nasaHumGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="isroHumGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F97316" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: "10px", color: "#94A3B8" }}
                  iconType="circle"
                  iconSize={8}
                />
                <Area
                  type="monotone" dataKey="nasa_humidity" name="NASA POWER"
                  stroke="#3B82F6" strokeWidth={2} fill="url(#nasaHumGrad)"
                />
                <Area
                  type="monotone" dataKey="isro_humidity" name="ISRO-Equiv"
                  stroke="#F97316" strokeWidth={2} fill="url(#isroHumGrad)"
                  strokeDasharray="6 3"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Wind Speed Chart */}
        <div className="glassmorphism p-5 rounded-xl space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
              <Wind className="w-4 h-4 text-cyan-400" />
              Wind Speed Comparison
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">km/h</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mergedChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: "10px", color: "#94A3B8" }}
                  iconType="circle"
                  iconSize={8}
                />
                <Line
                  type="monotone" dataKey="nasa_wind" name="NASA POWER"
                  stroke="#06B6D4" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#06B6D4" }}
                />
                <Line
                  type="monotone" dataKey="isro_wind" name="ISRO-Equiv"
                  stroke="#F59E0B" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#F59E0B" }}
                  strokeDasharray="6 3"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ═══ SECTION 3: STATISTICAL ANALYSIS CARDS ═══ */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
          <Activity className="w-4 h-4 text-purple-400" />
          Statistical Validation Metrics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsCards.map((sc) => (
            <div key={sc.key} className="glassmorphism p-5 rounded-xl space-y-4 hover:border-blue-500/30 transition-all duration-300 group">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-white">{sc.label}</h4>
                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${corrBg(sc.correlation)} ${corrColor(sc.correlation)}`}>
                  {sc.correlation >= 0.9 ? "Strong" : sc.correlation >= 0.7 ? "Good" : "Moderate"}
                </span>
              </div>

              {/* R² Correlation */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Target className="w-3 h-3" /> R² Correlation
                  </span>
                  <span className={`font-mono font-bold ${corrColor(sc.correlation)}`}>
                    {sc.rSquared.toFixed(4)}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700"
                    style={{ width: `${sc.rSquared * 100}%` }}
                  />
                </div>
              </div>

              {/* Mean Absolute Bias */}
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Mean Abs. Bias
                </span>
                <span className="font-mono font-bold text-slate-200">
                  {Math.abs(sc.bias).toFixed(3)}
                </span>
              </div>

              {/* RMSE */}
              <div className="flex justify-between text-[10px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <BarChart3 className="w-3 h-3" /> RMSE
                </span>
                <span className="font-mono font-bold text-slate-200">
                  {sc.rmse.toFixed(3)}
                </span>
              </div>

              {/* Agreement % */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-400 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Agreement (±10%)
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {sc.agreement.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-700"
                    style={{ width: `${sc.agreement}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ═══ SECTION 4: BIAS ANALYSIS ═══ */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex justify-between items-center border-b border-white/5 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              Systematic Bias Analysis
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">
              Positive = NASA reads higher • Negative = ISRO reads higher
            </p>
          </div>
          <div className="flex items-center gap-3 text-[10px]">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-2 rounded-sm bg-blue-500" />
              <span className="text-slate-400">NASA Higher</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-2 rounded-sm bg-orange-500" />
              <span className="text-slate-400">ISRO Higher</span>
            </div>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={biasChartData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
              <XAxis type="number" stroke="#64748B" fontSize={10} tickLine={false} />
              <YAxis
                type="category" dataKey="param" stroke="#64748B" fontSize={11}
                width={90} tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine x={0} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />
              <Bar dataKey="bias" name="Systematic Bias" radius={[0, 4, 4, 0]} barSize={24}>
                {biasChartData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.bias >= 0 ? "#3B82F6" : "#F97316"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ═══ BOTTOM STATUS BAR ═══ */}
      <div className="flex flex-col md:flex-row justify-between items-center p-3 rounded-lg bg-slate-950/40 border border-white/5 text-[10px] text-slate-400 gap-2">
        <div className="flex gap-4">
          <span>Data Sources: <strong>NASA POWER, CHIRPS, ECMWF, IMD</strong></span>
          <span>Location: <strong>{location.name}</strong></span>
          <span>Last Fetch: <strong>{new Date().toLocaleTimeString()}</strong></span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Cross-calibration engine <strong>v2.1.0</strong></span>
        </div>
      </div>
    </div>
  );
}
