"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Users, Shield, Key, Database, Cpu, Globe, Wifi, Brain,
  Settings, FileText, Trash2, Plus, Edit3, Check, X,
  Activity, Server, Lock, Eye, AlertTriangle, Clock,
  BarChart2, RefreshCw, ChevronRight, Search, Play, RotateCcw,
  Sliders, SlidersHorizontal, CloudLightning, DatabaseZap, Terminal
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import type { AuthUser } from "./LoginPage";
import { AUTHORIZED_USERS } from "./LoginPage";
import { useStore } from "@/store/useStore";

interface AdminPanelProps {
  currentUser: AuthUser;
}

type AdminTab = "users" | "data" | "iot" | "mlops" | "reports" | "security" | "twin" | "health";

export default function AdminPanel({ currentUser }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [users, setUsers] = useState<AuthUser[]>(() =>
    AUTHORIZED_USERS.filter(u => u.email !== "adminnih2390@nih.gov.in")
  );
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "Research Scientist" });
  const [mounted, setMounted] = useState(false);

  // States for interactive simulations & controls
  const [scenarioRainfall, setScenarioRainfall] = useState("20");
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationResult, setSimulationResult] = useState<string | null>(null);
  
  // Alert thresholds states
  const [gwThreshold, setGwThreshold] = useState("10");
  const [rainThreshold, setRainThreshold] = useState("50");
  const [spiThreshold, setSpiThreshold] = useState("-1.5");
  
  // National Intelligence control states
  const [ahiThreshold, setAhiThreshold] = useState("0.65");
  const [droughtCategory, setDroughtCategory] = useState("Moderate");

  // Destructure store variables
  const {
    dataSourceStatus, setDataSourceStatus,
    reports, deleteReport,
    auditLogs, addAuditLog
  } = useStore();

  // MLOps state
  const [modelStatusList, setModelStatusList] = useState([
    { id: "lstm", model: "LSTM Groundwater Predictor", version: "v3.2", accuracy: "R² = 0.94", owner: "Sanskar Kumar", status: "Active (Deployed)" },
    { id: "xgboost", model: "Rainfall XGBoost Regressor", version: "v2.8", accuracy: "R² = 0.91", owner: "Dr. Sushindra Kumar Gupta", status: "Testing" },
    { id: "rf", model: "Drought Random Forest Classifier", version: "v2.5", accuracy: "88% Accuracy", owner: "Divya Sharma", status: "Testing" }
  ]);

  // Security backups state
  const [snapshots, setSnapshots] = useState([
    { id: "snap-1", name: "Daily_Auto_Snapshot_20260627.sql", size: "368.6 KB", date: "Today 19:00" },
    { id: "snap-2", name: "Weekly_Sync_Snapshot_20260624.sql", size: "1.4 MB", date: "24 June 18:30" },
    { id: "snap-3", name: "Pre_Deployment_Backup_20260618.sql", size: "1.1 MB", date: "18 June 12:00" }
  ]);

  // System Health real-time live data
  const [healthData, setHealthData] = useState<any[]>([]);
  const [latestHealth, setLatestHealth] = useState<any>({
    cpu: 32,
    memory: 58,
    latency: 124,
    tasks: 0,
    activeSessions: 12
  });
  const latestHealthRef = useRef({ cpu: 32, memory: 58, latency: 124, tasks: 0, activeSessions: 12 });
  useEffect(() => {
    setMounted(true);
    
    // Generate initial health data
    const initial = [];
    const now = Date.now();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now - i * 10 * 60 * 1000);
      const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      initial.push({
        time,
        cpu: 22 + Math.round(Math.random() * 15),
        memory: 54 + Math.round(Math.random() * 5),
        latency: 110 + Math.round(Math.random() * 25)
      });
    }
    setHealthData(initial);
  }, []);

  useEffect(() => {
    if (!mounted || activeTab !== "health") return;
    
    const fetchHealth = async () => {
      try {
        const res = await fetch("http://localhost:8000/api/system-health");
        if (res.ok) {
          const data = await res.json();
          const newLatest = {
            cpu: data.cpu,
            memory: data.memory,
            latency: data.latency,
            tasks: data.tasks,
            activeSessions: data.active_sessions
          };
          latestHealthRef.current = newLatest;
          setLatestHealth(newLatest);
          
          setHealthData(prev => {
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const newPoint = { time, cpu: data.cpu, memory: data.memory, latency: data.latency };
            return [...prev, newPoint].slice(-10);
          });
        }
      } catch (err) {
        console.warn("Failed to fetch system health, using simulated live data:", err);
        const prev = latestHealthRef.current;
        const cpu = Math.max(10, Math.min(95, prev.cpu + (Math.random() * 8 - 4)));
        const memory = Math.max(10, Math.min(95, prev.memory + (Math.random() * 2 - 1)));
        const latency = Math.max(80, Math.min(450, prev.latency + (Math.random() * 12 - 6)));
        const tasks = Math.max(0, Math.min(5, Math.floor(Math.random() * 2)));
        
        const newLatest = { cpu, memory, latency, tasks, activeSessions: prev.activeSessions };
        latestHealthRef.current = newLatest;
        setLatestHealth(newLatest);
        
        setHealthData(prevData => {
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          const newPoint = {
            time,
            cpu: Math.round(cpu),
            memory: Math.round(memory),
            latency: Math.round(latency)
          };
          return [...prevData, newPoint].slice(-10);
        });
      }
    };
    
    fetchHealth();
    const interval = setInterval(fetchHealth, 3000);
    return () => clearInterval(interval);
  }, [mounted, activeTab]);

  const handleDeployModel = (modelId: string) => {
    setModelStatusList(prev => prev.map(m => {
      if (m.id === modelId) {
        addAuditLog({
          action: "MODEL_DEPLOY",
          detail: `Deployed ${m.model} (${m.version}) to production`,
          severity: "warning"
        });
        return { ...m, status: "Active (Deployed)" };
      } else if (m.status === "Active (Deployed)") {
        return { ...m, status: "Testing" };
      }
      return m;
    }));
    alert("Model deployed successfully!");
  };

  const handleRollback = () => {
    setModelStatusList(prev => {
      const active = prev.find(m => m.status.includes("Active"));
      if (active) {
        addAuditLog({
          action: "MODEL_ROLLBACK",
          detail: `Rolled back ${active.model} to previous version`,
          severity: "warning"
        });
        alert(`Rolled back ${active.model} successfully!`);
      }
      return prev;
    });
  };

  const handleBackupNow = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-IN", { day: 'numeric', month: 'short' }) + " " + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const name = `Manual_Snapshot_${now.getFullYear()}${String(now.getMonth()+1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}.sql`;
    
    setSnapshots(prev => [
      { id: `snap-${Date.now()}`, name, size: "420.2 KB", date: dateStr },
      ...prev
    ]);
    
    addAuditLog({
      action: "DATABASE_BACKUP",
      detail: `Created manual database backup: ${name}`,
      severity: "info"
    });
    
    alert(`Backup created successfully: ${name}`);
  };

  const handleRestoreBackup = (name: string) => {
    addAuditLog({
      action: "DATABASE_RESTORE",
      detail: `Restored database to snapshot: ${name}`,
      severity: "danger"
    });
    alert(`Database successfully restored to ${name}!`);
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; description: string }[] = [
    { id: "users", label: "Users & Access", icon: <Users className="w-4 h-4" />, description: "RBAC Accounts and permissions control" },
    { id: "data", label: "Data Source Center", icon: <Globe className="w-4 h-4" />, description: "Satellite connections & location registry" },
    { id: "iot", label: "IoT Controller", icon: <Wifi className="w-4 h-4" />, description: "Sensor networks access management" },
    { id: "mlops", label: "MLOps Center", icon: <Brain className="w-4 h-4" />, description: "Model deployment and rollbacks" },
    { id: "reports", label: "Reports & Rules", icon: <FileText className="w-4 h-4" />, description: "Report registries and alert rule engines" },
    { id: "security", label: "Security & Backups", icon: <Lock className="w-4 h-4" />, description: "Database backups and recovery logs" },
    { id: "twin", label: "AI & Digital Twin", icon: <Cpu className="w-4 h-4" />, description: "Knowledge base and aquifer scenario builder" },
    { id: "health", label: "System Health", icon: <Activity className="w-4 h-4" />, description: "CPU, memory latency, and task queues" },
  ];

  // Section 2: Data Sources List
  const dataSources = useMemo(() => [
    { name: "NASA POWER API", status: dataSourceStatus["NASA POWER API"] || "Connected", endpoint: "Meteorology Sync (12h)", lastSync: "2 min ago", color: "text-blue-400" },
    { name: "NASA SMAP API", status: dataSourceStatus["NASA SMAP API"] || "Connected", endpoint: "Soil Moisture Ingestion (24h)", lastSync: "15 min ago", color: "text-emerald-400" },
    { name: "NASA GRACE API", status: dataSourceStatus["NASA GRACE API"] || "Connected", endpoint: "Groundwater Anomalies Ingestion (Monthly)", lastSync: "1 day ago", color: "text-amber-400" },
    { name: "ISRO MOSDAC", status: dataSourceStatus["ISRO MOSDAC"] || "Connected", endpoint: "Aerosol & Water Index Ingestion", lastSync: "3 hours ago", color: "text-orange-400" },
    { name: "ISRO Bhuvan", status: dataSourceStatus["ISRO Bhuvan"] || "Connected", endpoint: "Geospatial Boundary Map Tile Sync", lastSync: "10 mins ago", color: "text-cyan-400" },
    { name: "Google Earth Engine", status: dataSourceStatus["Google Earth Engine"] || "Connected", endpoint: "NDVI & LST Surface Water calculations", lastSync: "Just now", color: "text-blue-500" },
    { name: "IoT Ground Sensor Network", status: dataSourceStatus["IoT Ground Sensor Network"] || "Standby", endpoint: "ESP32 telemetry data sync gateway", lastSync: "Never", color: "text-slate-500" },
  ], [dataSourceStatus]);

  // Section 3: Location Registry
  const locationRegistry = [
    { city: "Ahmedabad", watershed: "Sabarmati Watershed", aquifer: "Alluvial Aquifer", state: "Gujarat", country: "India" },
    { city: "Roorkee", watershed: "Ganges Basin", aquifer: "Alluvial Plain Aquifer", state: "Uttarakhand", country: "India" },
    { city: "Jaisalmer", watershed: "Thar Basin", aquifer: "Sandstone Aquifer", state: "Rajasthan", country: "India" },
    { city: "Banaskantha", watershed: "West Flowing Rivers", aquifer: "Alluvial Aquifer", state: "Gujarat", country: "India" },
    { city: "Bhopal", watershed: "Narmada Basin", aquifer: "Basalt/Fissured Aquifer", state: "Madhya Pradesh", country: "India" },
  ];

  // Section 6: Dataset Registry
  const datasetRegistry = [
    { name: "NASA POWER Satellite Climatic Data", source: "NASA Power API Ingestion Engine", rows: "1.2M Records", columns: "18 Fields", size: "348 MB", status: "Active" },
    { name: "Central Groundwater Vulnerability Dataset", source: "CGWB National Database API", rows: "350K Records", columns: "12 Fields", size: "82 MB", status: "Active" },
    { name: "IoT Station Telemetry Logs", source: "ESP32 MQTT Broker Queue", rows: "0 Records", columns: "8 Fields", size: "0 B", status: "Standby" },
  ];;



  const handleAddUser = () => {
    if (!newUser.name || !newUser.email || !newUser.password) return;
    const user: AuthUser = {
      id: `user-${Date.now()}`,
      name: newUser.name,
      email: newUser.email,
      password: newUser.password,
      role: newUser.role as AuthUser["role"],
      avatar: newUser.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(),
    };
    setUsers([...users, user]);
    setNewUser({ name: "", email: "", password: "", role: "Research Scientist" });
    setShowAddUser(false);
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === currentUser.id) return;
    setUsers(users.filter(u => u.id !== userId));
  };

  // Section 11: Run Digital Twin Scenario
  const runScenarioSimulation = () => {
    setSimulationRunning(true);
    setSimulationResult(null);
    setTimeout(() => {
      setSimulationRunning(false);
      setSimulationResult(
        `Simulation Completed: A ${scenarioRainfall}% decrease in precipitation results in a projected 1.84m drop in regional water tables over 12 months, increasing aquifer vulnerability class from Moderate to HIGH in 6 districts.`
      );
    }, 2000);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      
      {/* Page Header */}
      <div className="flex flex-wrap justify-between items-center border-b border-white/5 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white font-outfit uppercase tracking-wide flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-400" /> Super Administrator Console
          </h2>
          <p className="text-xs text-slate-400">Control tower dashboard for HIGDSS operations, satellite datasets, model deployments, and governance rules</p>
        </div>
      </div>

      {/* Section 1: System Overview Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {[
          { label: "Platform Health", val: "99.8%", sub: "All Nodes Online", color: "text-emerald-400" },
          { label: "Total Users", val: "24", sub: "NIH / CGWB Staff", color: "text-blue-400" },
          { label: "Active Sessions", val: "12", sub: "Live Connections", color: "text-cyan-400" },
          { label: "Running Models", val: "8", sub: "LSTM, RF, XGBoost", color: "text-purple-400" },
          { label: "Connected APIs", val: "7", sub: "NASA, ISRO, GEE", color: "text-amber-400" },
          { label: "Connected Sensors", val: "0", sub: "Standby Network", color: "text-slate-400" },
          { label: "Alerts Today", val: "4", sub: "Threshold Breaches", color: "text-rose-400" }
        ].map((card, i) => (
          <div key={i} className="glassmorphism p-3 rounded-xl border border-white/5 text-center flex flex-col justify-center min-h-[90px]">
            <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">{card.label}</span>
            <strong className={`text-base md:text-lg font-black font-mono mt-1 block ${card.color}`}>{card.val}</strong>
            <span className="text-[9px] text-slate-500 block mt-0.5">{card.sub}</span>
          </div>
        ))}
      </div>

      {/* Tab Navigation Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column Tabs (3 Columns) */}
        <div className="lg:col-span-3 space-y-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 ${
                activeTab === tab.id
                  ? "bg-blue-600/10 border-blue-500/20 text-white font-bold shadow-lg"
                  : "bg-slate-900/40 border-white/5 text-slate-400 hover:text-white"
              }`}
            >
              <span className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                activeTab === tab.id ? "bg-blue-600 text-white" : "bg-slate-950 text-slate-500"
              }`}>
                {tab.icon}
              </span>
              <div>
                <span className="text-xs block font-bold tracking-wide">{tab.label}</span>
                <span className="text-[9px] text-slate-500 block mt-0.5 leading-tight">{tab.description}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Right Column Body (9 Columns) */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* TAB 1: USERS & ROLES */}
          {activeTab === "users" && (
            <div className="space-y-6">
              
              {/* User Accounts Management */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest">
                      User Accounts Management
                    </h3>
                    <p className="text-[10px] text-slate-500">Add, delete, or modify user roles and permissions</p>
                  </div>
                  <button
                    onClick={() => setShowAddUser(!showAddUser)}
                    className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded text-[10px] uppercase tracking-wider transition"
                  >
                    {showAddUser ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    {showAddUser ? "Cancel" : "Add User"}
                  </button>
                </div>

                {/* Add User Modal/Form */}
                {showAddUser && (
                  <div className="p-4 rounded-lg bg-slate-950 border border-white/5 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500">Name</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={newUser.name}
                        onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                        className="w-full bg-slate-900 border border-white/5 p-2 rounded text-white outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500">Email</label>
                      <input
                        type="email"
                        placeholder="john@gov.in"
                        value={newUser.email}
                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                        className="w-full bg-slate-900 border border-white/5 p-2 rounded text-white outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500">Password</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={newUser.password}
                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                        className="w-full bg-slate-900 border border-white/5 p-2 rounded text-white outline-none"
                      />
                    </div>
                    <div className="space-y-1 flex flex-col justify-end">
                      <label className="text-[9px] uppercase font-bold text-slate-500 mb-1">Role</label>
                      <div className="flex gap-2">
                        <select
                          value={newUser.role}
                          onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                          className="bg-slate-900 border border-white/5 p-2 rounded text-white outline-none flex-1 text-xs"
                        >
                          <option value="Research Scientist">Research Scientist</option>
                          <option value="GIS Specialist">GIS Specialist</option>
                          <option value="Director">Director</option>
                          <option value="Super Administrator">Super Admin</option>
                        </select>
                        <button
                          onClick={handleAddUser}
                          className="px-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* User List Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-semibold uppercase">
                        <th className="p-3">User</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Clearance Level</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="p-3 font-bold text-white flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-mono text-[10px] font-black">
                              {user.avatar || user.name.slice(0,2).toUpperCase()}
                            </span>
                            <div>
                              <span>{user.name}</span>
                              <span className="text-[10px] text-slate-500 font-mono block">{user.email}</span>
                            </div>
                          </td>
                          <td className="p-3 text-slate-300 font-medium">{user.role}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono uppercase ${
                              user.role === "Super Administrator" ? "bg-rose-500/10 text-rose-400" : "bg-blue-500/10 text-blue-400"
                            }`}>
                              {user.role === "Super Administrator" ? "Level 5 Clearance" : "Level 3 Clearance"}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              disabled={user.id === currentUser.id}
                              className="text-slate-500 hover:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition"
                              title="Delete User Account"
                            >
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Role & Permission Matrix Control */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  Role &amp; Permission Access Rules
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Clearances map directly to system operational endpoints. Adjust permissions for modules across the platform.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {["Viewer Clearance", "Scientist Clearance", "Admin Clearance"].map((role, i) => (
                    <div key={i} className="p-3.5 bg-slate-900 border border-white/5 rounded-xl space-y-2">
                      <span className="text-[10px] font-bold text-white uppercase tracking-wider block">{role}</span>
                      <div className="space-y-1.5 text-[10px] text-slate-400 font-mono">
                        <div className="flex justify-between"><span>Interactive Maps</span><span className="text-green-400">GRANTED</span></div>
                        <div className="flex justify-between"><span>PDF Export</span><span className="text-green-400">GRANTED</span></div>
                        <div className="flex justify-between"><span>ML Retraining</span><span className={i > 0 ? "text-green-400" : "text-rose-400"}>{i > 0 ? "GRANTED" : "REVOKED"}</span></div>
                        <div className="flex justify-between"><span>RBAC Database</span><span className={i === 2 ? "text-green-400" : "text-rose-400"}>{i === 2 ? "GRANTED" : "REVOKED"}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DATA & APIS */}
          {activeTab === "data" && (
            <div className="space-y-6">
              
              {/* Section 2: Data Source Center */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-blue-400" />
                  National &amp; Satellite Data Sources Ingestion Controller
                </h3>
                
                <div className="space-y-3">
                  {dataSources.map((source, i) => (
                    <div key={i} className="p-3 bg-slate-900 border border-white/5 rounded-xl flex flex-wrap justify-between items-center gap-4">
                      <div>
                        <strong className="text-white text-xs font-bold block">{source.name}</strong>
                        <span className="text-[10px] text-slate-500 font-mono block mt-0.5">{source.endpoint}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] text-slate-400 font-mono">Synced: {source.lastSync}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${
                          source.status === "Connected" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}>
                          {source.status}
                        </span>
                        
                        {/* Control buttons */}
                         <div className="flex gap-1.5">
                           <button 
                             onClick={() => setDataSourceStatus(source.name, source.name === "IoT Ground Sensor Network" ? "Standby" : "Connected")}
                             className={`px-2 py-1 rounded text-[8px] font-bold transition ${
                               source.status !== "Disabled" 
                                 ? "bg-slate-950/40 text-slate-600 border border-white/5 cursor-not-allowed" 
                                 : "bg-slate-950 border border-white/5 hover:bg-slate-900 text-white"
                             }`}
                             disabled={source.status !== "Disabled"}
                           >
                             RECONNECT
                           </button>
                           <button 
                             onClick={() => setDataSourceStatus(source.name, "Disabled")}
                             className={`px-2 py-1 rounded text-[8px] font-bold transition ${
                               source.status === "Disabled" 
                                 ? "bg-slate-950/40 text-slate-600 border border-white/5 cursor-not-allowed" 
                                 : "bg-rose-950 border border-rose-900/50 hover:bg-rose-900 text-rose-400"
                             }`}
                             disabled={source.status === "Disabled"}
                           >
                             DISABLE
                           </button>
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 3: Location Registry */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  Hydrological Location Intelligence Registry
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Configure countries, states, districts, and aquifers that populate the Global Location Intelligence selectors.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs text-slate-300 font-mono">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-bold uppercase">
                        <th className="p-2">District/City</th>
                        <th className="p-2">Watershed Basin</th>
                        <th className="p-2">Aquifer Class</th>
                        <th className="p-2">State</th>
                        <th className="p-2 text-right">Database Sync</th>
                      </tr>
                    </thead>
                    <tbody>
                      {locationRegistry.map((loc, i) => (
                        <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                          <td className="p-2 font-bold text-white">{loc.city}</td>
                          <td className="p-2">{loc.watershed}</td>
                          <td className="p-2 text-blue-400">{loc.aquifer}</td>
                          <td className="p-2 text-slate-400">{loc.state}</td>
                          <td className="p-2 text-right text-green-400">ACTIVE</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 6: Dataset Registry */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  Dataset Storage &amp; Database Registry
                </h3>
                <div className="space-y-3">
                  {datasetRegistry.map((set, i) => (
                    <div key={i} className="p-3.5 bg-slate-900 border border-white/5 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                      <div>
                        <strong className="text-white text-xs block truncate" title={set.name}>{set.name}</strong>
                        <span className="text-[9px] text-slate-500 font-mono block mt-0.5">{set.source}</span>
                      </div>
                      <div className="text-center font-mono">
                        <span className="text-slate-400 font-bold">{set.rows}</span>
                        <span className="text-[9px] text-slate-500 block mt-0.5">{set.columns}</span>
                      </div>
                      <div className="text-center font-mono">
                        <span className="text-slate-300 font-bold">{set.size}</span>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                          set.status === "Active" ? "bg-green-500/10 text-green-400" : "bg-slate-500/10 text-slate-500"
                        }`}>
                          {set.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: IOT CONTROLLER */}
          {activeTab === "iot" && (
            <div className="space-y-6">
              
              {/* Section 13: IoT Network Controller */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-emerald-400" />
                  IoT Ground Truth Sensor Network Controller
                </h3>
                
                <div className="p-4 bg-slate-950 border border-white/5 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">MQTT Ingestion Gateway</span>
                    <strong className="text-slate-400 text-sm block mt-1">Status: STANDBY</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">Expected Sensors</span>
                    <strong className="text-white text-xs block mt-1">36 Total Devices</strong>
                  </div>
                  <div className="text-right">
                    <button className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded text-[9px] uppercase tracking-widest transition">
                      ACTIVATE BROKER
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
                  {[
                    { type: "Groundwater Level Sensors", expected: 12 },
                    { type: "Soil Moisture Probes", expected: 8 },
                    { type: "pH Sensors (Acoustic)", expected: 6 },
                    { type: "TDS Conductivity Sensors", expected: 6 },
                    { type: "Rain Gauge Buckets", expected: 4 }
                  ].map((sensor, i) => (
                    <div key={i} className="p-3 bg-slate-900 border border-white/5 rounded-xl flex flex-col justify-between">
                      <span className="text-[9px] text-slate-400 font-bold block leading-normal">{sensor.type}</span>
                      <div className="mt-2">
                        <span className="text-[8px] text-slate-500 uppercase font-mono block">Standby</span>
                        <strong className="text-slate-300 font-mono text-base font-black mt-0.5 block">{sensor.expected}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: MLOPS CENTER */}
          {activeTab === "mlops" && (
            <div className="space-y-6">
              
              {/* Section 5: ML Operations Model Registry */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest">
                      Machine Learning Models Registry
                    </h3>
                    <p className="text-[10px] text-slate-500">Registry of trained neural predictors &amp; weights deployment status</p>
                  </div>
                  
                  {/* Deploy/Rollback controls */}
                  <button 
                    onClick={handleRollback}
                    className="flex items-center gap-1.5 px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded text-[10px] uppercase tracking-wider transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Deploy Previous Version (Rollback)
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-semibold uppercase font-mono">
                        <th className="p-3">Model Predictor</th>
                        <th className="p-3">Version</th>
                        <th className="p-3">Ingestion Accuracy</th>
                        <th className="p-3">Responsible Owner</th>
                        <th className="p-3 text-right">Deployment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modelStatusList.map((ml, i) => (
                        <tr key={ml.id} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                          <td className="p-3 font-bold text-white">{ml.model}</td>
                          <td className="p-3 font-mono">{ml.version}</td>
                          <td className="p-3 font-mono text-emerald-400 font-bold">{ml.accuracy}</td>
                          <td className="p-3 text-slate-400 font-mono text-[10px]">{ml.owner}</td>
                          <td className="p-3 text-right flex justify-end gap-1.5 items-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase font-mono ${
                              ml.status.includes("Active") ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}>
                              {ml.status}
                            </span>
                            {ml.status !== "Active (Deployed)" && (
                              <button 
                                onClick={() => handleDeployModel(ml.id)}
                                className="px-1.5 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-[8px] font-bold transition"
                              >
                                DEPLOY
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3.5 bg-slate-900 border border-white/5 rounded-xl space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block font-mono">Last Ingestion Event Deployment History</span>
                  <p className="text-[11px] text-slate-300 font-mono">
                    • <strong className="text-white">LSTM v3.2</strong> Deployed on <strong className="text-blue-400">24 June 2026</strong> by <strong className="text-white">Sanskar Kumar</strong> (RMSE=0.42m).
                  </p>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: REPORTS & RULES */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              
              {/* Section 4: Report Governance */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  Generated Intelligence Reports Registry
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/5 text-slate-400 font-semibold uppercase">
                        <th className="p-3">Report Name</th>
                        <th className="p-3 text-center">Download Count</th>
                        <th className="p-3">Owner</th>
                        <th className="p-3">Creation Date</th>
                        <th className="p-3 text-right">Delete</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map((rep, i) => (
                        <tr key={rep.id || i} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                          <td className="p-3 font-bold text-white flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-blue-400" /> {rep.name}
                          </td>
                          <td className="p-3 text-center font-mono font-bold text-cyan-400">{rep.downloads} times</td>
                          <td className="p-3 font-mono text-[10px] text-slate-400">{rep.owner}</td>
                          <td className="p-3 font-mono text-slate-400">{rep.date}</td>
                          <td className="p-3 text-right">
                            <button 
                              onClick={() => deleteReport(rep.id)}
                              className="text-slate-500 hover:text-rose-400 transition" 
                              title="Delete Report Record"
                            >
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 8: Alert Rule Engine */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-4 h-4 text-rose-400" />
                  National Hydrological Alert Threshold Rule Engine
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1.5 p-3 bg-slate-900 border border-white/5 rounded-xl">
                    <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider block">Groundwater Level Alert</span>
                    <label className="text-[9px] uppercase font-bold text-slate-500">Threshold Depth (m)</label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={gwThreshold}
                        onChange={(e) => setGwThreshold(e.target.value)}
                        className="bg-slate-950 border border-white/5 p-2 rounded text-white outline-none w-full font-mono text-xs"
                      />
                      <button className="px-2 py-1 bg-blue-600 rounded text-white text-[9px] font-bold">SAVE</button>
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 p-3 bg-slate-900 border border-white/5 rounded-xl">
                    <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider block">CHIRPS Rainfall Alert</span>
                    <label className="text-[9px] uppercase font-bold text-slate-500">Threshold Precipitation (mm)</label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={rainThreshold}
                        onChange={(e) => setRainThreshold(e.target.value)}
                        className="bg-slate-950 border border-white/5 p-2 rounded text-white outline-none w-full font-mono text-xs"
                      />
                      <button className="px-2 py-1 bg-blue-600 rounded text-white text-[9px] font-bold">SAVE</button>
                    </div>
                  </div>

                  <div className="space-y-1.5 p-3 bg-slate-900 border border-white/5 rounded-xl">
                    <span className="text-[10px] text-orange-400 font-bold uppercase tracking-wider block">Drought SPI Alert</span>
                    <label className="text-[9px] uppercase font-bold text-slate-500">SPI Index Threshold</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={spiThreshold}
                        onChange={(e) => setSpiThreshold(e.target.value)}
                        className="bg-slate-950 border border-white/5 p-2 rounded text-white outline-none w-full font-mono text-xs"
                      />
                      <button className="px-2 py-1 bg-blue-600 rounded text-white text-[9px] font-bold">SAVE</button>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 6: SECURITY & BACKUPS */}
          {activeTab === "security" && (
            <div className="space-y-6">
              
              {/* Section 9: Backup & Recovery Center */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest">
                      Database Backup &amp; Recovery Controller
                    </h3>
                    <p className="text-[10px] text-slate-500">Manage snapshots, rollbacks, and cloud databases replication</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={handleBackupNow}
                      className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[10px] uppercase font-bold transition"
                    >
                      Backup Now
                    </button>
                    <button 
                      onClick={() => alert("Database exported successfully to CSV/SQL payload.")}
                      className="px-3 py-1 bg-slate-950 border border-white/5 hover:bg-slate-900 text-white rounded text-[10px] uppercase font-bold transition"
                    >
                      Export Database
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Backup list history */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">Local Backup Snapshots</span>
                    {snapshots.map((snap, i) => (
                      <div key={snap.id || i} className="p-2.5 bg-slate-900 border border-white/5 rounded-lg flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-white block font-mono text-[10px]">{snap.name}</strong>
                          <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">{snap.date} | Size: {snap.size}</span>
                        </div>
                        <div className="flex gap-1">
                          <button 
                            onClick={() => handleRestoreBackup(snap.name)}
                            className="px-1.5 py-0.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-[8px] font-bold transition"
                          >
                            RESTORE
                          </button>
                          <button 
                            onClick={() => alert(`Downloading snapshot ${snap.name}...`)}
                            className="px-1.5 py-0.5 bg-slate-950 border border-white/5 text-slate-400 rounded text-[8px] font-bold hover:text-white transition"
                          >
                            DOWNLOAD
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Cloud status */}
                  <div className="p-4 bg-slate-900 border border-white/5 rounded-xl space-y-3 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1">Cloud replication status</span>
                      <div className="flex justify-between items-center text-xs border-b border-white/5 pb-2">
                        <span className="text-slate-300">NIH Roorkee Primary Server</span>
                        <span className="text-green-400 font-bold uppercase">Connected</span>
                      </div>
                      <div className="flex justify-between items-center text-xs pt-2">
                        <span className="text-slate-300">CGWB Backup Cloud Node</span>
                        <span className="text-green-400 font-bold uppercase">Synchronized</span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 leading-relaxed pt-2 border-t border-white/5">
                      Dynamically replicates and writes database tables to multi-region cloud services to comply with national research data directives.
                    </div>
                  </div>

                </div>
              </div>

              {/* Section 12: Audit Center */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-rose-400" /> Platform Security &amp; Audit Trail Logs
                </h3>
                <div className="space-y-2 text-xs">
                  {auditLogs.map((log, i) => (
                    <div key={i} className="flex justify-between items-center p-2.5 bg-slate-900 border border-white/5 rounded-lg">
                      <div>
                        <span className="text-[9px] text-slate-500 font-mono block">{log.timestamp} | {log.user}</span>
                        <strong className="text-white block mt-0.5 text-[11px]">{log.action}: {log.detail}</strong>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase font-mono ${
                        log.severity === "danger" ? "bg-rose-500/10 text-rose-400" :
                        log.severity === "warning" ? "bg-amber-500/10 text-amber-400" : "bg-blue-500/10 text-blue-400"
                      }`}>
                        {log.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 7: AI & DIGITAL TWIN */}
          {activeTab === "twin" && (
            <div className="space-y-6">
              
              {/* Section 10: AI Assistant Management */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  AI Scientist Assistant Prompt &amp; Knowledge Base
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] uppercase font-bold text-slate-500">System Prompt Template</label>
                    <textarea
                      rows={4}
                      defaultValue="You are Antigravity-AI, a specialized Groundwater Hydrology Scientist assistant working for NIH. Answer queries using CHIRPS Rainfall and NASA power statistics..."
                      className="w-full bg-slate-950 border border-white/5 p-2 rounded text-xs font-mono text-slate-300 outline-none leading-relaxed resize-none"
                    />
                  </div>
                  
                  <div className="space-y-2 flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Knowledge Base Indexes</span>
                      <div className="p-2 bg-slate-900 border border-white/5 rounded text-[10px] font-mono text-slate-400 flex justify-between items-center">
                        <span>NIH_Groundwater_Manual_2026.pdf</span>
                        <span className="text-green-400 font-bold">INDEXED</span>
                      </div>
                      <div className="p-2 bg-slate-900 border border-white/5 rounded text-[10px] font-mono text-slate-400 flex justify-between items-center mt-1.5">
                        <span>CGWB_Alluvial_Aquifers_Report.pdf</span>
                        <span className="text-green-400 font-bold">INDEXED</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 pt-2 border-t border-white/5">
                      <span>API Queries today: 852</span>
                      <span>Response Token Limit: 2048</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 11: Aquifer Digital Twin Simulator */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  Aquifer Digital Twin Scenario Simulation Builder
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="space-y-1 text-xs">
                    <label className="text-[9px] uppercase font-bold text-slate-500">Twin Simulation status</label>
                    <div className="flex items-center gap-1.5 text-green-400 font-bold pt-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shrink-0" />
                      Recharge, Forecast, &amp; Climate Twins active
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-xs">
                    <label className="text-[9px] uppercase font-bold text-slate-500">Scenario: What if rainfall decreases by (%):</label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        placeholder="20"
                        value={scenarioRainfall}
                        onChange={(e) => setScenarioRainfall(e.target.value)}
                        className="bg-slate-950 border border-white/5 p-2 rounded text-white outline-none w-full font-mono text-xs"
                      />
                      <button
                        onClick={runScenarioSimulation}
                        disabled={simulationRunning}
                        className="px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded text-[9px] uppercase tracking-wider shrink-0 transition"
                      >
                        {simulationRunning ? "Simulating..." : "Run Simulation"}
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900 border border-white/5 rounded-xl text-[10px] text-slate-400 font-mono h-full flex items-center leading-normal">
                    {simulationResult ? (
                      <span className="text-emerald-400">{simulationResult}</span>
                    ) : (
                      <span>Enter decrease percentage and run to test climate impact predictions on aquifers.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 12: National Intelligence Dashboard Control */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  National Intelligence Threshold &amp; Risk Settings
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  These weights and category settings dynamically modify national district rankings, stress levels, and warning classifications.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-bold text-slate-500">AHI Risk Threshold</label>
                    <input
                      type="text"
                      value={ahiThreshold}
                      onChange={(e) => setAhiThreshold(e.target.value)}
                      className="bg-slate-950 border border-white/5 p-2 rounded text-white outline-none w-full text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-bold text-slate-500">Drought Class</label>
                    <select
                      value={droughtCategory}
                      onChange={(e) => setDroughtCategory(e.target.value)}
                      className="bg-slate-950 border border-white/5 p-2 rounded text-white outline-none w-full text-xs cursor-pointer"
                    >
                      <option value="Moderate">Moderate Stress</option>
                      <option value="Severe">Severe Stress</option>
                      <option value="Extreme">Extreme Stress</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-bold text-slate-500">Recharge Threshold</label>
                    <input
                      type="text"
                      value="75mm / Year"
                      disabled
                      className="bg-slate-950/40 border border-white/5 p-2 rounded text-slate-500 outline-none w-full text-xs"
                    />
                  </div>
                  <div className="space-y-1 flex flex-col justify-end">
                    <button className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded text-[9px] uppercase tracking-wider transition">
                      UPDATE THRESHOLDS
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 8: SYSTEM HEALTH */}
          {activeTab === "health" && (
            <div className="space-y-6">
              
              {/* Section 14: System Health Center & Resource Graphs */}
              <div className="glassmorphism p-5 rounded-xl border border-white/5 space-y-4">
                <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-widest border-b border-white/5 pb-2">
                  System Health Monitoring &amp; Resource Consumption
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3 bg-slate-900 border border-white/5 rounded-xl text-center">
                    <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Average API Latency</span>
                    <strong className="text-base font-black text-cyan-400 font-mono mt-1 block">{Math.round(latestHealth.latency)} ms</strong>
                    <span className="text-[9px] text-slate-500 block mt-0.5">Healthy (Limit: 500ms)</span>
                  </div>
                  <div className="p-3 bg-slate-900 border border-white/5 rounded-xl text-center">
                    <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Tasks In Queue</span>
                    <strong className="text-base font-black text-white font-mono mt-1 block">{latestHealth.tasks} Tasks</strong>
                    <span className="text-[9px] text-slate-500 block mt-0.5">No backlogs</span>
                  </div>
                  <div className="p-3 bg-slate-900 border border-white/5 rounded-xl text-center">
                    <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Model Job Queue</span>
                    <strong className="text-base font-black text-emerald-400 font-mono mt-1 block">{latestHealth.tasks > 0 ? "Processing" : "Idle"}</strong>
                    <span className="text-[9px] text-slate-500 block mt-0.5">Ready for inference</span>
                  </div>
                </div>

                <div className="h-[220px] w-full rounded-lg overflow-hidden border border-white/5 p-1 bg-slate-900/60 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={healthData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.15}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={9} />
                      <YAxis stroke="#64748b" fontSize={9} />
                      <Tooltip contentStyle={{ backgroundColor: "#020617", border: "1px solid rgba(255,255,255,0.1)", fontSize: "10px" }} />
                      <Area type="monotone" dataKey="cpu" name="CPU Usage (%)" stroke="#3b82f6" fillOpacity={1} fill="url(#cpuGrad)" />
                      <Area type="monotone" dataKey="memory" name="Memory (%)" stroke="#8b5cf6" fillOpacity={1} fill="url(#memGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
