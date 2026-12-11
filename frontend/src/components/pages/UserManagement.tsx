"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useStore } from "@/store/useStore";
import { 
  Users, Shield, ShieldAlert, Cpu, Database, Activity, Key, Lock, 
  MapPin, CheckCircle2, AlertTriangle, Info, Clock, Terminal, UserCheck, 
  FileText, Network, BarChart2, ShieldCheck, HelpCircle, Search
} from "lucide-react";

export default function UserManagement() {
  const { auditLogs: storeAuditLogs } = useStore();
  const [mounted, setMounted] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState("All");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Section 1: Detailed users database
  const usersList = useMemo(() => [
    { name: "Dr. Sanjay Kumar", role: "NIH Administrator", level: "Level 4 (NIH Admin)", dept: "Administration Division", status: "Active", email: "kumarsanjay290@nih.gov.in", lastActive: "Just now", ip: "10.12.80.45", clearance: "TOP SECRET" },
    { name: "Dr. Sushindra Kumar Gupta", role: "Senior Scientist", level: "Level 3 (Senior Scientist)", dept: "Groundwater Hydrology Division", status: "Active", email: "guptasushindra257@nih.gov.in", lastActive: "15 mins ago", ip: "10.12.80.52", clearance: "SECRET" },
    { name: "Sanskar Kumar", role: "Super Administrator", level: "Level 5 (Super Admin & Project Creator)", dept: "Administration Division", status: "Active", email: "rajputsanskar5279@nih.gov.in", lastActive: "Just now", ip: "10.12.81.12", clearance: "TOP SECRET" },
    { name: "Person", role: "Research Scientist", level: "Level 2 (Research Scientist)", dept: "AI & ML Division", status: "Active", email: "person23432@nih.gov.in", lastActive: "10 mins ago", ip: "10.12.82.78", clearance: "SECRET" }
  ], []);

  const filteredUsers = useMemo(() => {
    return usersList.filter(user => {
      const matchesSearch = 
        user.name.toLowerCase().includes(searchVal.toLowerCase()) ||
        user.role.toLowerCase().includes(searchVal.toLowerCase()) ||
        user.dept.toLowerCase().includes(searchVal.toLowerCase());
      
      const matchesRole = selectedRoleFilter === "All" || user.role.includes(selectedRoleFilter);
      return matchesSearch && matchesRole;
    });
  }, [usersList, searchVal, selectedRoleFilter]);

  // Section 5: Activity Audit Trail
  const auditLogs = useMemo(() => [
    { time: "08:32 PM", user: "Dr. Sushindra Kumar Gupta", action: "Generated Groundwater Report (Ahmedabad)", status: "Success" },
    { time: "08:40 PM", user: "Sanskar Kumar", action: "Retrained LSTM Groundwater Predictor Model", status: "Success" },
    { time: "09:02 PM", user: "Dr. Sanjay Kumar", action: "Exported National Intelligence Report (PDF/GIS)", status: "Success" },
    { time: "09:15 PM", user: "Person", action: "Modified Soil Moisture (SMAP) Calibration Weights", status: "Success" },
    { time: "09:28 PM", user: "Dr. Sanjay Kumar", action: "Authorized MAR Site Recommendation Map", status: "Success" }
  ], []);

  // Section 8: Report Governance Ownership
  const reportOwnership = useMemo(() => [
    { name: "Ahmedabad Groundwater Report", owner: "Dr. Sushindra Kumar Gupta", date: "24 June 2026", status: "Verified" },
    { name: "National Intelligence Report (Q2)", owner: "Dr. Sanjay Kumar", date: "27 June 2026", status: "Released" },
    { name: "Rajasthan Drought Analysis (SPI)", owner: "Person", date: "25 June 2026", status: "Pending Review" }
  ], []);

  // Section 9: Model Governance Ownership
  const modelOwnership = useMemo(() => [
    { model: "Groundwater LSTM Model", owner: "Sanskar Kumar", dept: "AI & ML Division", status: "Deployed" },
    { model: "Rainfall XGBoost Predictor", owner: "Dr. Sushindra Kumar Gupta", dept: "Groundwater Hydrology Division", status: "Deployed" },
    { model: "Drought Random Forest", owner: "Person", dept: "AI & ML Division", status: "Testing" }
  ], []);

  // Section 11: User Performance Metrics
  const userPerformance = useMemo(() => [
    { name: "Dr. Sanjay Kumar", reports: 12, models: 1, datasets: 15, queries: 450, chat: 82 },
    { name: "Dr. Sushindra Kumar Gupta", reports: 28, models: 4, datasets: 22, queries: 310, chat: 55 },
    { name: "Sanskar Kumar", reports: 55, models: 18, datasets: 95, queries: 990, chat: 98 },
    { name: "Person", reports: 14, models: 2, datasets: 18, queries: 280, chat: 38 }
  ], []);

  if (!mounted) return null;

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      
      {/* Page Header */}
      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit uppercase tracking-wide flex items-center gap-2">
            <Lock className="w-5 h-5 text-blue-400" /> User Governance &amp; Access Control Center
          </h2>
          <p className="text-xs text-slate-400">Identity management, role-based access matrices, security clearances, and telemetry audit trails</p>
        </div>
      </div>

      {/* Section 2: User Statistics Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Total Users", val: "4", sub: "NIH Personnel", color: "text-blue-400" },
          { label: "Scientists", val: "2", sub: "Senior & Research", color: "text-emerald-400" },
          { label: "Researchers", val: "1", sub: "Modellers & GIS", color: "text-cyan-400" },
          { label: "Administrators", val: "2", sub: "Security Officers", color: "text-purple-400" },
          { label: "Viewers", val: "0", sub: "Guest/Interns", color: "text-slate-400" },
          { label: "Active Sessions", val: "3", sub: "Live Telemetry", color: "text-amber-400 bg-amber-500/5" }
        ].map((card, i) => (
          <div key={i} className="glassmorphism p-4 rounded-xl border border-white/5 text-center flex flex-col justify-center min-h-[90px]">
            <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">{card.label}</span>
            <strong className={`text-base md:text-lg font-black font-mono mt-1 block ${card.color}`}>{card.val}</strong>
            <span className="text-[9px] text-slate-500 block mt-0.5">{card.sub}</span>
          </div>
        ))}
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Console and Logs (7 Columns) */}
        <div className="xl:col-span-7 space-y-6">
          
          {/* Section 1 & 2: RBAC Administration Console */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-white/5 pb-2">
              <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-400" />
                RBAC Administration Console
              </h3>
              
              {/* Role filter buttons */}
              <div className="flex items-center gap-1.5 text-[9px] font-bold">
                {["All", "Scientist", "Admin"].map((role) => (
                  <button
                    key={role}
                    onClick={() => setSelectedRoleFilter(role)}
                    className={`px-2 py-0.5 rounded transition ${
                      selectedRoleFilter === role ? "bg-blue-600 text-white" : "text-slate-500 hover:text-white"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Local table search */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/5 text-xs text-white">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search database by username, role, or department..."
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                className="bg-transparent outline-none flex-1 font-sans text-xs"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-semibold uppercase">
                    <th className="p-3">Username</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Clearance</th>
                    <th className="p-3">Division</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, idx) => (
                    <tr key={idx} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                      <td className="p-3">
                        <div className="font-bold text-white">{user.name}</div>
                        <div className="text-[9px] text-slate-500 font-mono">{user.email}</div>
                      </td>
                      <td className="p-3 font-medium text-slate-300">{user.role}</td>
                      <td className="p-3">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                          user.clearance === "TOP SECRET" ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" :
                          user.clearance === "SECRET" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                          "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        }`}>
                          {user.clearance}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400 font-mono text-[10px]">{user.dept.split(" ")[0]} Division</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          user.status === "Active" ? "bg-green-500/10 text-green-400" :
                          user.status === "Away" ? "bg-yellow-500/10 text-yellow-400" : "bg-slate-500/10 text-slate-400"
                        }`}>
                          {user.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 5: Activity Audit Logs */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-rose-400" /> System Activity Audit Trail
            </h3>
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1 text-xs">
              {storeAuditLogs.map((log, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded bg-slate-900 border border-white/5 hover:border-slate-800 transition">
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-mono text-slate-400 block text-[10px]">{log.timestamp}</span>
                      <strong className="text-white block font-bold mt-0.5">{log.user}</strong>
                      <p className="text-[11px] text-slate-400 mt-0.5">{log.action}: {log.detail}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    log.severity === "danger" ? "text-rose-400 bg-rose-500/10" :
                    log.severity === "warning" ? "text-yellow-400 bg-yellow-500/10" : "text-green-400 bg-green-500/10"
                  }`}>
                    {log.severity || "Success"}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[9px] text-slate-500 leading-normal pl-1">
              Audit log complies with dynamic government reporting regulations. Tamper-evident hash validation is active.
            </p>
          </div>

          {/* Section 6: Active Session Monitoring */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" /> Active Session Monitoring
            </h3>
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-12 text-[10px] text-slate-500 uppercase font-bold pb-1 font-mono">
                <span className="col-span-3">Location Node</span>
                <span className="col-span-3">Active User</span>
                <span className="col-span-2">IP Address</span>
                <span className="col-span-2 text-right">Access Time</span>
                <span className="col-span-2 text-right">Clearance</span>
              </div>
              {usersList.filter(u => u.status === "Active" || u.status === "Away").map((user, i) => (
                <div key={i} className="grid grid-cols-12 items-center py-2 border-b border-white/5 last:border-0 hover:bg-white/[0.01]">
                  <span className="col-span-3 font-bold text-white flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-500" /> {user.dept.split(" ")[0]}
                  </span>
                  <span className="col-span-3 font-medium text-slate-300">{user.name}</span>
                  <span className="col-span-2 font-mono text-slate-400">{user.ip}</span>
                  <span className="col-span-2 text-right font-mono text-[10px] text-slate-500">{user.lastActive}</span>
                  <span className="col-span-2 text-right">
                    <span className="px-1.5 py-0.5 rounded text-[8px] bg-slate-900 border border-white/5 text-blue-400 font-bold font-mono">
                      {user.clearance.split(" ")[0]}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 9 & 11: Model Governance & IoT Device Access */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-400" /> Model Governance &amp; IoT Access
            </h3>
            <div className="space-y-3 text-xs leading-normal">
              {/* Models List */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Assigned ML Models</span>
                {modelOwnership.map((item, i) => (
                  <div key={i} className="p-2 bg-slate-900 border border-white/5 rounded flex justify-between items-center text-[10px]">
                    <div>
                      <span className="font-bold text-white block">{item.model}</span>
                      <span className="text-[9px] text-slate-500 font-mono">Owner: {item.owner}</span>
                    </div>
                    <span className="text-[9px] font-bold text-green-400 bg-green-500/10 px-2 py-0.5 rounded border border-green-500/10 uppercase">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* IoT Sensors status */}
              <div className="space-y-1.5 pt-2 border-t border-white/5">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">IoT Sensor Access Management</span>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[9px]">
                  {["Groundwater Sensors", "Soil Moisture Sensors", "pH Sensors", "TDS Sensors", "Rain Gauges"].map((sensor, i) => (
                    <div key={i} className="p-1 rounded bg-slate-950 border border-white/5 flex justify-between items-center text-slate-500">
                      <span>{sensor}</span>
                      <span className="text-[8px] text-amber-500 bg-amber-500/5 px-1 rounded uppercase font-bold">STANDBY</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 12: User Performance Analytics */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4 text-blue-400" /> User Performance Analytics
            </h3>
            <div className="space-y-2 text-[11px]">
              <div className="grid grid-cols-12 text-[9px] text-slate-500 uppercase font-bold pb-1 font-mono">
                <span className="col-span-4">User</span>
                <span className="col-span-2 text-center">Reports</span>
                <span className="col-span-2 text-center">Models</span>
                <span className="col-span-2 text-center">Datasets</span>
                <span className="col-span-2 text-right">Queries</span>
              </div>
              {userPerformance.map((row, i) => (
                <div key={i} className="grid grid-cols-12 items-center py-1.5 border-b border-white/5 last:border-0">
                  <span className="col-span-4 font-bold text-white truncate" title={row.name}>{row.name.split(" ").slice(-1)[0]}</span>
                  <span className="col-span-2 text-center font-mono text-slate-300">{row.reports}</span>
                  <span className="col-span-2 text-center font-mono text-slate-300">{row.models}</span>
                  <span className="col-span-2 text-center font-mono text-slate-300">{row.datasets}</span>
                  <span className="col-span-2 text-right font-mono text-emerald-400 font-bold">{row.queries}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Permissions & Hierarchies (5 Columns) */}
        <div className="xl:col-span-5 space-y-6">
          
          {/* Section 3: Role Hierarchy */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-400" /> Org Security clearance structure
            </h3>
            <div className="p-4 bg-slate-950 border border-white/5 rounded-xl font-mono text-[10px] text-slate-400 leading-relaxed overflow-x-auto">
              <div className="text-white font-extrabold flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-rose-500" /> SUPER ADMINISTRATOR
              </div>
              <div className="pl-4 border-l border-white/10 mt-1">
                <div>└── NIH Director (Level 4 Clearance)</div>
                <div className="pl-4 border-l border-white/10 mt-1">
                  <div>├── Scientist-G (Hydrology Division)</div>
                  <div>├── Scientist-C (Modelling Division)</div>
                  <div className="pl-4 border-l border-white/10 mt-1">
                    <div>├── Research Engineer / ML Engineer</div>
                    <div>├── GIS Analyst</div>
                    <div className="pl-4 border-l border-white/10 mt-1">
                      <div>└── Viewer (Guest/Intern)</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4 & 10: Permission Matrix & Data Access Permissions */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-amber-500" /> Role Permission matrix
            </h3>
            
            <table className="w-full text-left border-collapse text-[11px] text-slate-300">
              <thead>
                <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-semibold uppercase font-mono">
                  <th className="p-2">Module</th>
                  <th className="p-2 text-center">Viewer</th>
                  <th className="p-2 text-center">Scientist</th>
                  <th className="p-2 text-center">Admin</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { mod: "Dashboard", v: "✓", s: "✓", a: "✓" },
                  { mod: "Reports", v: "✓", s: "✓", a: "✓" },
                  { mod: "ML Training", v: "✗", s: "✓", a: "✓" },
                  { mod: "Data Fusion", v: "✗", s: "✓", a: "✓" },
                  { mod: "User Management", v: "✗", s: "✗", a: "✓" }
                ].map((row, i) => (
                  <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/[0.01]">
                    <td className="p-2 font-bold text-white">{row.mod}</td>
                    <td className={`p-2 text-center font-bold ${row.v === "✓" ? "text-green-400 font-mono" : "text-rose-400 font-mono"}`}>{row.v}</td>
                    <td className={`p-2 text-center font-bold ${row.s === "✓" ? "text-green-400 font-mono" : "text-rose-400 font-mono"}`}>{row.s}</td>
                    <td className={`p-2 text-center font-bold ${row.a === "✓" ? "text-green-400 font-mono" : "text-rose-400 font-mono"}`}>{row.a}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pt-2 border-t border-white/5 space-y-2">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">Satellite API Integration Permissions</span>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                {["NASA POWER (Granted)", "NASA SMAP (Granted)", "NASA GRACE (Granted)", "Google Earth Engine (Granted)", "ISRO Bhuvan (Granted)", "IoT Network (Standby)"].map((perm, i) => (
                  <div key={i} className="p-1.5 bg-slate-900 border border-white/5 rounded flex justify-between items-center">
                    <span className="text-slate-300 font-bold">{perm.split(" ")[0]}</span>
                    <span className={`text-[8px] px-1 rounded ${perm.includes("Granted") ? "text-green-400 bg-green-500/10" : "text-amber-500 bg-amber-500/10"}`}>
                      {perm.includes("Granted") ? "GRANTED" : "STANDBY"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 7: Department Mapping */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <Network className="w-4 h-4 text-cyan-400" /> NIH Division Assignment Mapping
            </h3>
            <div className="grid grid-cols-1 gap-2 text-xs">
              {[
                { div: "Groundwater Hydrology Division", members: ["Dr. Sushindra Kumar Gupta"] },
                { div: "Hydrological Modelling Division", members: ["Person"] },
                { div: "Climate Intelligence Division", members: ["Dr. Sushindra Kumar Gupta"] },
                { div: "AI & ML Division", members: ["Sanskar Kumar (Creator)", "Person"] },
                { div: "Administration Division", members: ["Dr. Sanjay Kumar", "Sanskar Kumar (Creator)"] }
              ].map((division, idx) => (
                <div key={idx} className="p-2.5 rounded bg-slate-900 border border-white/5 space-y-1">
                  <strong className="text-white text-[11px] block">{division.div}</strong>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {division.members.map((member, i) => (
                      <span key={i} className="px-1.5 py-0.5 rounded bg-slate-950 border border-white/5 text-[9px] text-slate-400">
                        {member}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 8: Report Governance Ownership */}
          <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
            <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-blue-400" /> Generated Reports Governance Registry
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {reportOwnership.map((report, i) => (
                <div key={i} className="p-3 bg-slate-900 border border-white/5 rounded-xl flex flex-col justify-between space-y-2">
                  <div>
                    <strong className="text-white text-xs font-bold block truncate" title={report.name}>{report.name}</strong>
                    <span className="text-[9px] text-slate-500 block mt-0.5 font-mono">By: {report.owner}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 font-mono">{report.date}</span>
                    <span className="text-green-400 bg-green-500/10 px-2 py-0.5 rounded font-bold uppercase">{report.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      <div className="p-4 bg-white/5 border border-white/5 rounded-xl flex items-start gap-2.5 text-xs text-slate-400 leading-normal">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p>
          Role-Based Access Control (RBAC) classifications are mapped directly to administrative levels defined by the National Institute of Hydrology (NIH) and Central Ground Water Board (CGWB). Modifications to user security clearances or dataset credentials must be signed by the Super Administrator.
        </p>
      </div>

    </div>
  );
}
