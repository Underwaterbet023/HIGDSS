"use client";

import React, { useState, useEffect } from "react";
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { Award, Layers, TrendingUp, Info } from "lucide-react";

export default function ResearchAnalytics() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 1. SHAP Feature Attribution Data
  const shapData = [
    { feature: "Rainfall Index (CHIRPS)", value: 42, impact: "High positive" },
    { feature: "Soil Moisture (SMAP)", value: 22, impact: "Moderate positive" },
    { feature: "Skin Temperature (MODIS)", value: -18, impact: "Moderate negative" },
    { feature: "NDVI Vegetation Density", value: 12, impact: "Low positive" },
    { feature: "Pumping Drawdown Rate", value: -6, impact: "Low negative" },
  ];

  // 2. Model residuals (synthetic time-series errors)
  const residualsData = [
    { day: "Day 1", LSTM: 0.02, RF: -0.05, XGB: 0.04 },
    { day: "Day 2", LSTM: -0.01, RF: 0.06, XGB: -0.03 },
    { day: "Day 3", LSTM: 0.03, RF: -0.08, XGB: 0.05 },
    { day: "Day 4", LSTM: -0.02, RF: 0.04, XGB: -0.04 },
    { day: "Day 5", LSTM: 0.01, RF: 0.03, XGB: 0.02 },
    { day: "Day 6", LSTM: 0.00, RF: -0.02, XGB: 0.01 },
    { day: "Day 7", LSTM: -0.01, RF: 0.05, XGB: -0.03 },
  ];

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-2 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit">Research Analytics &amp; SHAP Explainability</h2>
          <p className="text-xs text-slate-400">Deep-dive machine learning metrics and feature attribution models for hydrologists</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SHAP Feature Importance */}
        <div className="lg:col-span-6 glassmorphism p-5 rounded-xl space-y-4">
          <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-400" /> SHAP Feature Attribution (Local Explanation)
          </h3>
          <p className="text-xs text-slate-400">
            SHAP (SHapley Additive exPlanations) values indicate the marginal contribution of each physical feature to the predicted groundwater table fluctuation.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={shapData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 45, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis type="number" stroke="#94A3B8" fontSize={10} />
                <YAxis dataKey="feature" type="category" stroke="#94A3B8" fontSize={9} width={100} />
                <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)" }} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} name="SHAP Value (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Evaluation Metrics Comparison */}
        <div className="lg:col-span-6 glassmorphism p-5 rounded-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-1.5">
              <Award className="w-4 h-4 text-blue-400" /> Multi-Model Performance Benchmarks
            </h3>
            <p className="text-xs text-slate-400">
              Comparative model testing on historical validation splits (2021-2025).
            </p>
          </div>

          <table className="w-full text-left border-collapse text-xs text-slate-300">
            <thead>
              <tr className="border-b border-white/5 text-slate-400 font-semibold uppercase">
                <th className="pb-2">Algorithm</th>
                <th className="pb-2">R² Score</th>
                <th className="pb-2">RMSE</th>
                <th className="pb-2">MAE</th>
                <th className="pb-2">NSE Index</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: "Hybrid LSTM-GRU", r2: "0.95", rmse: "0.38m", mae: "0.28m", nse: "0.94", highlight: true },
                { name: "Vanilla LSTM", r2: "0.94", rmse: "0.42m", mae: "0.31m", nse: "0.92", highlight: false },
                { name: "XGBoost Regressor", r2: "0.91", rmse: "0.51m", mae: "0.38m", nse: "0.89", highlight: false },
                { name: "Random Forest", r2: "0.88", rmse: "0.62m", mae: "0.45m", nse: "0.85", highlight: false },
                { name: "Linear Regression", r2: "0.73", rmse: "0.94m", mae: "0.72m", nse: "0.70", highlight: false },
              ].map((row, idx) => (
                <tr key={idx} className={`border-b border-white/5 last:border-0 ${row.highlight ? "text-emerald-400 font-bold bg-emerald-500/5" : ""}`}>
                  <td className="py-2.5 font-medium">{row.name}</td>
                  <td className="py-2.5 font-mono">{row.r2}</td>
                  <td className="py-2.5 font-mono">{row.rmse}</td>
                  <td className="py-2.5 font-mono">{row.mae}</td>
                  <td className="py-2.5 font-mono">{row.nse}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Model Residuals Line Chart */}
        <div className="lg:col-span-8 glassmorphism p-5 rounded-xl space-y-4">
          <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-blue-400" /> Model Residual Errors (Groundwater Table)
          </h3>
          <p className="text-xs text-slate-400">
            Residual analysis compares predictions minus actual observed water levels. Residual bounds closer to 0 indicate tighter, unbiased predictions.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={residualsData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={10} />
                <YAxis stroke="#94A3B8" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: "#020817", border: "1px solid rgba(255,255,255,0.1)" }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="LSTM" stroke="#10b981" strokeWidth={2} name="LSTM Residuals" dot={{ r: 4 }} />
                <Line type="monotone" dataKey="XGB" stroke="#3b82f6" strokeWidth={1.5} name="XGBoost Residuals" dot={{ r: 2 }} />
                <Line type="monotone" dataKey="RF" stroke="#f97316" strokeWidth={1.5} name="Random Forest Residuals" dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Theoretical Framework & Latex Equations */}
        <div className="lg:col-span-4 glassmorphism p-5 rounded-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-400" /> Hydrological Evaluation Framework
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              We employ the **Nash-Sutcliffe Efficiency (NSE)** coefficient to assess model goodness-of-fit. An NSE of 1.0 represents a perfect match of predictions to observations.
            </p>
          </div>

          <div className="p-4 bg-slate-950 rounded border border-white/5 text-xs flex flex-col items-center justify-center space-y-3">
            <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">NSE Coefficient Equation</span>
            {/* Inline math standard rendering */}
            <div className="text-sm font-mono text-white text-center">
              {"\\[NSE = 1 - \\frac{\\sum_{t=1}^{T}(Q_m^t - Q_o^t)^2}{\\sum_{t=1}^{T}(Q_o^t - \\bar{Q}_o)^2}\\]"}
            </div>
          </div>

          <div className="text-[10px] text-slate-500 leading-normal pl-1 border-l border-white/10 mt-2">
            {"Where \\(Q_m^t\\) is modeled flow/level at time \\(t\\), \\(Q_o^t\\) is observed value, and \\(\\bar{Q}_o\\) is the mean observed value."}
          </div>
        </div>
      </div>
    </div>
  );
}
