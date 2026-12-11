"use client";
import React, { useState } from "react";
import {
  ShieldAlert, CheckCircle, XCircle, AlertTriangle, Bell,
  Filter, RefreshCw, Eye, ChevronDown, Clock, MapPin, Zap, Droplets
} from "lucide-react";
import { useStore } from "@/store/useStore";

const severityColors: Record<string, string> = {
  Critical: "text-red-400 bg-red-500/10 border-red-500/30",
  High: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  Medium: "text-amber-400 bg-amber-500/10 border-amber-500/30",
  Low: "text-blue-400 bg-blue-500/10 border-blue-500/30",
};

const statusColors: Record<string, string> = {
  Active: "text-red-400 bg-red-500/10 border-red-500/20",
  Resolved: "text-green-400 bg-green-500/10 border-green-500/20",
  Acknowledged: "text-amber-400 bg-amber-500/10 border-amber-500/20",
};

const alertTypeIcon: Record<string, React.ReactNode> = {
  "Low Water Level": <Droplets className="w-4 h-4" />,
  "High Turbidity": <AlertTriangle className="w-4 h-4" />,
  "pH Anomaly": <Zap className="w-4 h-4" />,
  "Battery Low": <Zap className="w-4 h-4" />,
  "Flood Risk": <ShieldAlert className="w-4 h-4" />,
  "Data Gap": <RefreshCw className="w-4 h-4" />,
};

// Extra demo alerts to fill the page
const extraAlerts = [
  { id: "A101", station_id: "GW-003", alert_type: "Low Water Level", severity: "Critical", status: "Active", message: "Water level dropped below 8.0m BGL threshold at Jaisalmer monitoring borehole.", timestamp: "2025-06-07T10:22:00Z" },
  { id: "A102", station_id: "GW-007", alert_type: "High Turbidity", severity: "High", status: "Acknowledged", message: "Turbidity reading 145 NTU — 2.9× above normal. Possible surface runoff contamination.", timestamp: "2025-06-07T09:15:00Z" },
  { id: "A103", station_id: "GW-011", alert_type: "pH Anomaly", severity: "Medium", status: "Active", message: "pH 6.1 recorded — outside acceptable 6.5–8.5 range. Possible industrial discharge upstream.", timestamp: "2025-06-07T08:44:00Z" },
  { id: "A104", station_id: "GW-014", alert_type: "Battery Low", severity: "Low", status: "Resolved", message: "Solar IoT node battery at 12% — maintenance team dispatched. Resolved at 11:05 IST.", timestamp: "2025-06-06T20:30:00Z" },
  { id: "A105", station_id: "GW-021", alert_type: "Flood Risk", severity: "Critical", status: "Active", message: "Rapid water rise detected: +1.4m in 6 hours. Downstream flood risk elevated to HIGH.", timestamp: "2025-06-07T07:00:00Z" },
  { id: "A106", station_id: "GW-009", alert_type: "Data Gap", severity: "Medium", status: "Acknowledged", message: "No telemetry received for 4 hours. IoT node may be offline. Auto-fill activated.", timestamp: "2025-06-06T18:10:00Z" },
];

export default function AlertsPage() {
  const { alerts } = useStore();
  const combined = [
    ...extraAlerts,
    ...alerts.map((a, i) => ({
      id: `ST-${i}`,
      station_id: a.station_id || "GW-001",
      alert_type: a.alert_type === "Groundwater" ? "Low Water Level" : (a.alert_type === "Water Quality" ? "pH Anomaly" : "Data Gap"),
      severity: a.priority === "High" ? "Critical" : "High",
      status: a.status === "Active" ? "Active" : "Resolved",
      message: a.message,
      timestamp: a.timestamp
    }))
  ];
  
  const [filter, setFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>("A101");

  const filtered = combined.filter((a) => {
    const statusOk = filter === "All" || a.status === filter;
    const sevOk = severityFilter === "All" || a.severity === severityFilter;
    const searchOk = search === "" || a.message.toLowerCase().includes(search.toLowerCase()) || a.station_id.toLowerCase().includes(search.toLowerCase());
    return statusOk && sevOk && searchOk;
  });

  const activeCount = combined.filter((a) => a.status === "Active").length;
  const criticalCount = combined.filter((a) => a.severity === "Critical").length;
  const resolvedCount = combined.filter((a) => a.status === "Resolved").length;

  const selectedAlert = combined.find((a) => a.id === selectedAlertId);

  // Generate factors for Root Cause Analysis
  const getRootCauseFactors = (alertType: string) => {
    switch (alertType) {
      case "Low Water Level":
        return [
          { label: "Rainfall Deficit", val: 42, color: "bg-rose-500" },
          { label: "Excess Pumping / Extraction", val: 35, color: "bg-rose-400" },
          { label: "Evapotranspiration (ET)", val: 15, color: "bg-amber-400" },
          { label: "Soil Deficit / Runoff", val: 8, color: "bg-blue-400" }
        ];
      case "pH Anomaly":
      case "High Turbidity":
        return [
          { label: "Agricultural Runoff Infiltration", val: 48, color: "bg-amber-500" },
          { label: "Industrial Waste Leaching", val: 32, color: "bg-rose-500" },
          { label: "Borehole Well Degradation", val: 20, color: "bg-slate-400" }
        ];
      default:
        return [
          { label: "Hardware Node Degradation", val: 55, color: "bg-rose-500" },
          { label: "Solar Panel Shading", val: 30, color: "bg-amber-400" },
          { label: "Signal Interference (RF)", val: 15, color: "bg-blue-400" }
        ];
    }
  };

  const rootCauses = selectedAlert ? getRootCauseFactors(selectedAlert.alert_type) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit">Alerts &amp; Incident Management</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time alert stream from 128 IoT groundwater monitoring stations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300 hover:border-slate-500 transition">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/30 text-xs text-red-400 font-bold hover:bg-red-600/30 transition">
            <Bell className="w-3.5 h-3.5" /> {activeCount} Active
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active Alerts", value: activeCount, color: "red", icon: <ShieldAlert className="w-5 h-5" /> },
          { label: "Critical Severity", value: criticalCount, color: "orange", icon: <AlertTriangle className="w-5 h-5" /> },
          { label: "Acknowledged", value: combined.filter(a => a.status === "Acknowledged").length, color: "amber", icon: <Eye className="w-5 h-5" /> },
          { label: "Resolved (24h)", value: resolvedCount, color: "green", icon: <CheckCircle className="w-5 h-5" /> },
        ].map((kpi) => (
          <div key={kpi.label} className={`glassmorphism p-4 rounded-xl border border-${kpi.color}-500/20 bg-${kpi.color}-500/5`}>
            <div className={`text-${kpi.color}-400 mb-2`}>{kpi.icon}</div>
            <div className={`text-2xl font-black text-${kpi.color}-400 font-outfit`}>{kpi.value}</div>
            <div className="text-[10px] text-slate-500 uppercase font-bold mt-0.5">{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Filters row */}
      <div className="glassmorphism p-4 rounded-xl flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Filter className="w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search alerts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-xs text-slate-200 placeholder-slate-600 outline-none flex-1"
          />
        </div>
        <div className="flex items-center gap-2">
          {["All", "Active", "Acknowledged", "Resolved"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition border ${
                filter === s ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700 text-slate-400 hover:text-white"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {["All", "Critical", "High", "Medium", "Low"].map((s) => (
            <button
              key={s}
              onClick={() => setSeverityFilter(s)}
              className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition border ${
                severityFilter === s ? "bg-slate-700 border-slate-600 text-white" : "border-slate-800 text-slate-500 hover:text-white"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Alert List & Side Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={selectedAlertId ? "lg:col-span-8 space-y-2" : "lg:col-span-12 space-y-2"}>
          {filtered.map((alert) => {
            const isSelected = selectedAlertId === alert.id;
            return (
              <div
                key={alert.id}
                onClick={() => setSelectedAlertId(alert.id)}
                className={`glassmorphism p-4 rounded-xl border transition group cursor-pointer ${
                  isSelected ? "border-blue-500 bg-blue-500/5 shadow-md" : "border-white/5 hover:border-slate-700"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`mt-0.5 p-2 rounded-lg border ${severityColors[alert.severity] || "text-slate-400 bg-slate-800 border-slate-700"}`}>
                    {alertTypeIcon[alert.alert_type] || <Bell className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-white">{alert.alert_type}</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${severityColors[alert.severity] || ""}`}>
                        {alert.severity}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${statusColors[alert.status] || ""}`}>
                        {alert.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-4">{alert.message}</p>
                    <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-600 font-mono">
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {alert.station_id}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(alert.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                    <button className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 text-[10px] font-bold hover:bg-white/10 transition">
                      Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="glassmorphism p-10 rounded-xl text-center">
              <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-300">No alerts matching your filters</p>
              <p className="text-xs text-slate-500 mt-1">All systems operating within normal parameters</p>
            </div>
          )}
        </div>

        {/* AI Root Cause Analysis Side Card */}
        {selectedAlertId && selectedAlert && (
          <div className="lg:col-span-4 glassmorphism p-5 rounded-xl space-y-4 h-fit border border-blue-500/20">
            <div>
              <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider font-mono">AI Diagnostics</span>
              <h3 className="text-base font-bold text-white font-outfit mt-0.5">AI Root Cause Analysis</h3>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">Station: {selectedAlert.station_id} · {selectedAlert.alert_type}</p>
            </div>

            <div className="space-y-4 pt-2 border-t border-white/5">
              <div className="space-y-2 text-xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Attributed Risk Factors</span>
                <div className="space-y-2">
                  {rootCauses.map((factor, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between font-bold text-slate-300">
                        <span>{factor.label}</span>
                        <span className="font-mono">{factor.val}%</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-full ${factor.color}`} style={{ width: `${factor.val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-white/5 border border-white/5 rounded-lg text-xs leading-relaxed space-y-2">
                <strong className="text-white block font-outfit">Diagnostic Summary</strong>
                <p className="text-slate-400 text-[11px]">
                  Our temporal neural networks trace this {selectedAlert.alert_type.toLowerCase()} back to combined pressures of: {rootCauses.map(rc => rc.label.toLowerCase()).join(", ")}.
                </p>
                <p className="text-slate-400 text-[11px]">
                  {selectedAlert.alert_type === "Low Water Level" ? 
                    "Specifically, local recharge pathways have been choked by rainfall deficits, while extraction pressure remains elevated due to agricultural demands." :
                    "We recommend immediate deployment of water quality probes and local filtration buffers to regularize this node."}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Recommended Protocol</span>
                <div className="p-2.5 rounded bg-blue-600/10 border border-blue-500/20 text-[11px] text-blue-400 font-bold uppercase tracking-wide text-center">
                  {selectedAlert.alert_type === "Low Water Level" ? "Initiate Artificial Recharge" : "Trigger Purge Infiltration"}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
