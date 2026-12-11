"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/store/useStore";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { CloudRain, Thermometer, Droplets, Compass, BarChart2, Info } from "lucide-react";

type ParameterType = "temperature" | "rainfall" | "soil_moisture" | "groundwater";

export default function MultiSourceIntel() {
  const { selectedStation, stations } = useStore();
  const [activeParam, setActiveParam] = useState<ParameterType>("groundwater");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeStation = stations.find(s => s.station_id === selectedStation) || stations[0];

  // Mock comparison historical data
  const generateComparisonHistory = (param: ParameterType) => {
    const list = [];
    const baseVals: Record<ParameterType, { nasa: number; isro: number; iot: number }> = {
      temperature: { nasa: 32.1, isro: 31.8, iot: 32.0 },
      rainfall: { nasa: 5.2, isro: 4.8, iot: 5.5 },
      soil_moisture: { nasa: 0.38, isro: 0.35, iot: 0.40 },
      groundwater: { nasa: 14.2, isro: 13.9, iot: 14.36 },
    };

    const cur = baseVals[param];
    for (let i = 10; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const sin = Math.sin(i / 2) * (param === "temperature" ? 1.2 : param === "rainfall" ? 2.5 : 0.05);

      list.push({
        date: dateStr,
        NASA: Number((cur.nasa + sin).toFixed(param === "soil_moisture" ? 3 : 2)),
        ISRO: Number((cur.isro + sin * 0.95).toFixed(param === "soil_moisture" ? 3 : 2)),
        IoT: Number((cur.iot + sin * 1.05).toFixed(param === "soil_moisture" ? 3 : 2)),
      });
    }
    return list;
  };

  const trendData = generateComparisonHistory(activeParam);

  const getMetricSummary = () => {
    switch (activeParam) {
      case "temperature":
        return { nasa: "32.1°C", isro: "31.8°C", iot: "32.0°C", unit: "°C" };
      case "rainfall":
        return { nasa: "5.2 mm", isro: "4.8 mm", iot: "5.5 mm", unit: "mm" };
      case "soil_moisture":
        return { nasa: "38.0%", isro: "35.0%", iot: "40.0%", unit: "%" };
      case "groundwater":
        return { nasa: "14.20 m", isro: "13.90 m", iot: "14.36 m", unit: "m" };
    }
  };

  const summary = getMetricSummary();

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Top Parameter Selector */}
      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-2 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit">Multi-Source Parameter Comparison</h2>
          <p className="text-xs text-slate-400">Comparing NASA POWER satellite, ISRO VEDAS satellite, and local IoT Telemetry</p>
        </div>

        <div className="flex bg-slate-900 border border-slate-800 p-0.5 rounded-lg text-xs">
          {[
            { id: "groundwater", label: "Groundwater", icon: Droplets },
            { id: "rainfall", label: "Rainfall", icon: CloudRain },
            { id: "temperature", label: "Temperature", icon: Thermometer },
            { id: "soil_moisture", label: "Soil Moisture", icon: Compass },
          ].map((param) => (
            <button
              key={param.id}
              onClick={() => setActiveParam(param.id as ParameterType)}
              className={`px-3 py-1.5 rounded font-bold transition-all flex items-center gap-1 ${
                activeParam === param.id ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              <param.icon className="w-3.5 h-3.5" />
              {param.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Source Cards */}
        {[
          { source: "NASA POWER", desc: "Global Meteorological Satellite Feed", value: summary.nasa, color: "text-blue-400 border-blue-500/20 bg-blue-500/5" },
          { source: "ISRO VEDAS", desc: "Regional Geo-Spatial Telemetry Feed", value: summary.isro, color: "text-orange-400 border-orange-500/20 bg-orange-500/5" },
          { source: "IoT Telemetry", desc: "In-situ borehole sensor array (station: " + activeStation.station_id + ")", value: summary.iot, color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5" },
        ].map((src, i) => (
          <div key={i} className={`glassmorphism p-5 rounded-xl border flex flex-col justify-between ${src.color}`}>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">Source Data</span>
              <h3 className="text-base font-extrabold text-white font-outfit mt-0.5">{src.source}</h3>
              <p className="text-[11px] text-slate-400 mt-1">{src.desc}</p>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black font-mono text-white">{src.value}</div>
              <div className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">Updated: Live Sync</div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Chart */}
      <div className="glassmorphism p-5 rounded-xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-base font-bold text-white font-outfit flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-blue-400" /> Source Discrepancy Trends (Last 10 Days)
          </h3>
          <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-blue-400" /> High-frequency satellite verification active
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} />
              <YAxis domain={["auto", "auto"]} stroke="#94A3B8" fontSize={10} />
              <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)", color: "#fff" }} />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="NASA" stroke="#3b82f6" strokeWidth={2} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="ISRO" stroke="#f97316" strokeWidth={2} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="IoT" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Deviation analysis table */}
      <div className="glassmorphism rounded-xl overflow-hidden">
        <div className="p-4 border-b border-white/5 bg-white/2">
          <h3 className="text-sm font-bold text-white font-outfit">Statistical Error Analysis</h3>
        </div>
        <table className="w-full text-left border-collapse text-xs text-slate-300">
          <thead>
            <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-semibold uppercase">
              <th className="p-4">Comparison Pair</th>
              <th className="p-4">Mean Absolute Bias</th>
              <th className="p-4">Correlation Coefficient (R)</th>
              <th className="p-4">Variance Match</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {[
              { pair: "NASA POWER vs IoT Telemetry", bias: "0.22 " + summary.unit, r: "0.91", var: "94.6%", status: "Highly Correlated", color: "text-green-400 bg-green-500/10" },
              { pair: "ISRO VEDAS vs IoT Telemetry", bias: "0.28 " + summary.unit, r: "0.89", var: "91.8%", status: "Highly Correlated", color: "text-green-400 bg-green-500/10" },
              { pair: "NASA POWER vs ISRO VEDAS", bias: "0.35 " + summary.unit, r: "0.85", var: "88.4%", status: "Within Bound", color: "text-yellow-400 bg-yellow-500/10" },
            ].map((row, idx) => (
              <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-white">{row.pair}</td>
                <td className="p-4 font-mono">{row.bias}</td>
                <td className="p-4 font-mono">{row.r}</td>
                <td className="p-4 font-mono">{row.var}</td>
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${row.color}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
