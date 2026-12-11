"use client";

import React, { useState, useEffect } from "react";
import { useStore, Reading } from "@/store/useStore";
import { 
  Home as HomeIcon, LayoutDashboard, Cpu, Layers, TrendingDown, CloudRain,
  Wind, Calendar, Brain, Lightbulb, Heart, ShieldAlert, RefreshCw, Eye,
  Award, Database, Users, Settings, Bell, Search, Menu, X, CheckCircle,
  FileText, Download, Play, Info, Globe, Map, BarChart2, LogOut, Shield, Satellite, Droplets,
  Sun, Moon
} from "lucide-react";

// Import page subcomponents
import Home from "@/components/pages/Home";
import Dashboard from "@/components/pages/Dashboard";
import RealTime from "@/components/pages/RealTime";
import Climate from "@/components/pages/Climate";
import GisAnalytics from "@/components/pages/GisAnalytics";
import Predictions from "@/components/pages/Predictions";
import AiInsights from "@/components/pages/AiInsights";
import RechargeRecommendation from "@/components/pages/RechargeRecommendation";
import DroughtIntelligence from "@/components/pages/DroughtIntelligence";
import MarIntelligence from "@/components/pages/MarIntelligence";
import GapFillingEngine from "@/components/pages/GapFillingEngine";
import WaterQualityIntelligence from "@/components/pages/WaterQualityIntelligence";
import SystemEngine from "@/components/pages/SystemEngine";
import DigitalTwin from "@/components/pages/DigitalTwin";
import AiAssistant from "@/components/pages/AiAssistant";
import ReportIntelligence from "@/components/pages/ReportIntelligence";
import AlertIntelligence from "@/components/pages/AlertIntelligence";
import EarthEngineAnalytics from "@/components/pages/EarthEngineAnalytics";
import DataFusionEngine from "@/components/pages/DataFusionEngine";
import GroundwaterVulnerability from "@/components/pages/GroundwaterVulnerability";
import NationalIntelligence from "@/components/pages/NationalIntelligence";
import MlHub from "@/components/pages/MlHub";
import RiverBasinAtlas from "@/components/pages/RiverBasinAtlas";
import SplashScreen from "@/components/pages/SplashScreen";
import LoginPage, { type AuthUser } from "@/components/pages/LoginPage";
import AdminPanel from "@/components/pages/AdminPanel";
import UserManagement from "@/components/pages/UserManagement";
import LandingPage from "@/components/pages/LandingPage";
import CitySearch from "@/components/CitySearch";


export default function MainPage() {
  const { 
    activePage, setActivePage, simulationMode, toggleSimulationMode, 
    selectedStation, addReading, alerts, stations,
    isAuthenticated, currentUser, login, logout, restoreSession,
    theme, setTheme, dataSourceStatus
  } = useStore();
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [mounted, setMounted] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Restore theme from localStorage
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    let activeTheme: "light" | "dark" = "dark";
    if (savedTheme) {
      activeTheme = savedTheme;
    } else {
      const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
      activeTheme = prefersLight ? "light" : "dark";
    }
    setTheme(activeTheme);
    
    // Apply theme class to document element
    const root = window.document.documentElement;
    const isLandingInit = !useStore.getState().isAuthenticated && !showLogin;
    if (activeTheme === "light" && !isLandingInit) {
      root.classList.add("light");
      root.classList.remove("dark");
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
    }

    // Restore remembered session (if any) — splash still plays, but login screen will be skipped
    restoreSession();
    
    // Fetch initial backend data
    useStore.getState().fetchBackendData();
    
    // Refresh backend data every 30 seconds
    const dataInterval = setInterval(() => {
      useStore.getState().fetchBackendData();
    }, 30000);

    // Live clock update
    const timer = setInterval(() => {
      const date = new Date();
      setCurrentTime(date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    
    return () => {
      clearInterval(timer);
      clearInterval(dataInterval);
    };
  }, [showLogin, setTheme, restoreSession]);

  // Update root element class list when state changes
  useEffect(() => {
    if (mounted) {
      const root = window.document.documentElement;
      const isLanding = !isAuthenticated && !showLogin;
      if (theme === "light" && !isLanding) {
        root.classList.add("light");
        root.classList.remove("dark");
      } else {
        root.classList.add("dark");
        root.classList.remove("light");
      }
    }
  }, [theme, isAuthenticated, showLogin, mounted]);

  const toggleTheme = (newTheme: "light" | "dark") => {
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  // 1. Establish WebSocket client for live telemetry if not in pure simulation
  useEffect(() => {
    let socket: WebSocket | null = null;
    
    if (!simulationMode) {
      try {
        socket = new WebSocket("ws://localhost:8000/ws/telemetry");
        
        socket.onopen = () => {
          console.log("WebSocket connected to FastAPI telemetry broker.");
        };
        
        socket.onmessage = (event) => {
          const payload = JSON.parse(event.data);
          if (payload.event === "telemetry") {
            addReading(payload.data.station_id, payload.data);
          }
        };
        
        socket.onerror = (err) => {
          console.warn("WebSocket telemetry error. Falling back to local data stream:", err);
        };
        
        socket.onclose = () => {
          console.log("WebSocket connection closed.");
        };
      } catch (e) {
        console.warn("Could not start WebSockets link:", e);
      }
    }
    
    return () => {
      if (socket) socket.close();
    };
  }, [simulationMode]);

  // 2. IoT telemetry — only arrives via real WebSocket from connected devices
  // No fake data generation. When IoT devices connect and send data via
  // ws://localhost:8000/ws/telemetry, readings will appear automatically.

  // Sidebar list index mappings
  const sidebarItems = [
    { label: "Home Page", icon: HomeIcon, page: 0 },
    { label: "1. Executive Dashboard", icon: LayoutDashboard, page: 1 },
    { label: "2. Real-Time Monitoring", icon: Cpu, page: 2 },
    { label: "3. Climate Intelligence", icon: CloudRain, page: 3 },
    { label: "4. GIS Analytics", icon: Layers, page: 4 },
    { label: "5. Groundwater Prediction", icon: TrendingDown, page: 5 },
    { label: "6. Rainfall Prediction", icon: CloudRain, page: 6 },
    { label: "7. Wind Prediction", icon: Wind, page: 7 },
    { label: "8. Forecast Prediction", icon: Calendar, page: 8 },
    { label: "9. AI Insights", icon: Brain, page: 9 },
    { label: "10. Recharge Recommendation", icon: Lightbulb, page: 10 },
    { label: "10a. MAR Intelligence", icon: Droplets, page: 31 },
    { label: "11. Aquifer Health Index", icon: Heart, page: 11 },
    { label: "12. Drought Intelligence", icon: ShieldAlert, page: 12 },
    { label: "13. Gap Filling Engine", icon: RefreshCw, page: 13 },
    { label: "14. Digital Twin", icon: Eye, page: 14 },
    { label: "15. Water Quality Intelligence", icon: Award, page: 15 },
    { label: "16. Alerts", icon: ShieldAlert, page: 16 },
    { label: "17. Reports Generator", icon: FileText, page: 17 },
    { label: "18. Data Governance Center", icon: Database, page: 18 },
    { label: "19. Hydrological AI & MLOps Center", icon: Cpu, page: 19 },
    { label: "20. AI Scientist Assistant", icon: Brain, page: 20 },
    { label: "21. Earth Engine Analytics", icon: Globe, page: 23 },
    { label: "22. Data Fusion Engine", icon: Cpu, page: 24 },
    { label: "23. Groundwater Vulnerability", icon: ShieldAlert, page: 25 },
    { label: "24. National Intelligence", icon: Map, page: 27 },
    { label: "25. ML Intelligence Hub", icon: Brain, page: 28 },
    { label: "25a. River Basin Atlas", icon: Globe, page: 30 },
    { label: "26. User Governance & Access Control", icon: Users, page: 21 },
    // Admin panel - only visible to ADMIN
    ...(currentUser?.email === "adminnih2390@nih.gov.in" ? [{ label: "27. Admin Console", icon: Shield, page: 29 }] : []),
  ];

  // Active sub-page titles
  const getPageTitle = () => {
    return sidebarItems.find(item => item.page === activePage)?.label || "Home Page";
  };

  const getBreadcrumbs = () => {
    const label = getPageTitle();
    if (activePage === 0) return "Home";
    return `Console / ${label}`;
  };

  // Handle login from LoginPage
  const handleLogin = (user: AuthUser, rememberMe: boolean) => {
    login({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    }, rememberMe);
  };

  // Safe client render
  if (!mounted) return null;

  // Auth Flow: Splash → Landing Page → Sign In → Dashboard
  // Splash always plays on refresh, even with a remembered session
  if (showSplash) {
    return <SplashScreen theme={theme} onComplete={() => setShowSplash(false)} />;
  }

  if (!isAuthenticated) {
    if (showLogin) {
      return <LoginPage theme={theme} onLogin={handleLogin} onBack={() => setShowLogin(false)} />;
    }
    return (
      <LandingPage 
        theme={theme} 
        onSignIn={() => setShowLogin(true)} 
        onToggleTheme={toggleTheme} 
      />
    );
  }

  return (
    <div className="flex h-screen overflow-hidden text-slate-100 font-sans">
      
      {/* SIDEBAR NAVIGATION (Desktop) */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-white/5 bg-sidebar backdrop-blur-md shrink-0 justify-between">
        
        {/* Title / Logo */}
        <div className="p-5 border-b border-white/5 flex items-center gap-2.5">
          <div className="relative flex items-center justify-center shrink-0" style={{ width: 36, height: 36 }}>
            {/* Glow backdrop */}
            <div className="absolute inset-[-4px] bg-[#00ffcc]/15 rounded-full blur-md animate-pulse pointer-events-none" />
            
            {/* Circular logo frame */}
            <div className="w-full h-full rounded-full overflow-hidden border border-[#00ffcc]/35 bg-slate-950 flex items-center justify-center relative shadow-[0_0_8px_rgba(0,255,204,0.25)]">
              <img 
                src="/logo.png" 
                alt="HIGDSS Logo" 
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white tracking-widest font-outfit">HIGDSS</h2>
            <p className="text-[8px] text-slate-500 uppercase font-semibold">Hydrological Decision Support</p>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activePage === item.page;
            return (
              <button
                key={item.page}
                onClick={() => {
                  setActivePage(item.page);
                }}
                className={`group w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-semibold tracking-wide transition-all ${
                  isSelected 
                    ? "bg-blue-600 text-white shadow-lg glow-primary font-bold" 
                    : theme === "light"
                      ? "text-slate-500 hover:text-blue-600 hover:bg-[#EFF6FF]"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? "text-white" : theme === "light" ? "text-slate-400 group-hover:text-blue-600" : "text-slate-500"}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* System Health Circular Widget & Quick Actions */}
        <div className="p-4 border-t border-white/5 space-y-4">
          
          {/* Circular ring chart */}
          <div className="p-3 bg-white/5 border border-white/5 rounded-lg flex items-center gap-3">
            <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                <path className="text-slate-800" strokeWidth="3.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path className="text-green-500" strokeWidth="3.5" strokeDasharray={`${dataSourceStatus?.["IoT Ground Sensor Network"] === "Disabled" ? 0 : 94.6}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              </svg>
              <div className="absolute text-[8px] font-bold text-white">{dataSourceStatus?.["IoT Ground Sensor Network"] === "Disabled" ? "0%" : "94%"}</div>
            </div>
            <div>
              <h4 className="text-[10px] font-bold text-white uppercase tracking-wider">System Health</h4>
              <p className="text-[9px] text-green-400 font-semibold">{dataSourceStatus?.["IoT Ground Sensor Network"] === "Disabled" ? "0/128 Stations Online" : "112/128 Stations Online"}</p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex justify-between items-center bg-slate-900 border border-slate-800 p-2 rounded-lg text-[10px] font-semibold text-slate-300">
            <span>Simulation Mode</span>
            <button 
              onClick={toggleSimulationMode}
              className={`px-2 py-0.5 rounded font-bold uppercase transition ${
                simulationMode ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" : "bg-blue-600 text-white"
              }`}
            >
              {simulationMode ? "On" : "Live"}
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE DRAWER MENU */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/80 backdrop-blur-sm">
          <aside className="w-64 bg-slate-950 border-r border-white/5 flex flex-col justify-between p-4 h-full">
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <span className="text-sm font-bold text-white font-outfit uppercase">HIGDSS Menu</span>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            
            <nav className="flex-1 overflow-y-auto py-4 space-y-1">
              {sidebarItems.map((item) => (
                <button
                  key={item.page}
                  onClick={() => {
                    setActivePage(item.page);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-semibold transition-all ${
                    activePage === item.page 
                      ? "bg-blue-600 text-white shadow" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT SHELL */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* HEADER (Hidden on Digital Twin page to avoid double header overlap) */}
        {activePage !== 14 && (
          <header className="h-16 border-b border-white/5 bg-header shadow-header flex items-center justify-between px-6 z-10 shrink-0">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="w-5 h-5 text-slate-200" />
            </button>
            
            <div className="hidden md:block">
              <span className="text-xs text-slate-500 font-mono">{getBreadcrumbs()}</span>
              <h2 className="text-sm font-bold text-white font-outfit">{getPageTitle()}</h2>
            </div>
          </div>

          {/* Actions: Alerts notification & profile */}
          <div className="flex items-center gap-4">
            {/* Clock */}
            <span className="hidden sm:block text-[11px] font-bold font-mono text-slate-400 bg-white/5 border border-white/5 px-2.5 py-1 rounded">
              {currentTime || "10:30:00 AM"}
            </span>

            {/* Theme Toggle Switch */}
            <div className="flex items-center border border-white/5 rounded-full p-0.5 bg-white/5 shadow-inner shrink-0 select-none">
              <button
                onClick={() => toggleTheme("light")}
                className={`flex items-center justify-center w-7 h-5 rounded-full transition-all duration-300 ${
                  theme === "light" 
                    ? "bg-blue-600 text-white shadow-md scale-105" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Light Mode"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => toggleTheme("dark")}
                className={`flex items-center justify-center w-7 h-5 rounded-full transition-all duration-300 ${
                  theme === "dark" 
                    ? "bg-blue-600 text-white shadow-md scale-105" 
                    : "text-slate-400 hover:text-slate-600"
                }`}
                title="Dark Mode"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Role badge */}
            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest ${
              currentUser?.role === "Super Administrator"
                ? "bg-purple-500/10 border border-purple-500/20 text-purple-400"
                : "bg-blue-500/10 border border-blue-500/20 text-blue-400"
            }`}>
              {currentUser?.role || "Scientist"}
            </span>

            {/* Notification alert bell */}
            <div className="relative">
              <button 
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-1.5 rounded-lg bg-white/5 border border-white/5 hover:border-slate-600 transition"
              >
                <Bell className="w-4 h-4 text-slate-300" />
                {alerts.filter(a => a.status === "Active").length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                )}
              </button>

              {/* Notification drop list */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-lg bg-slate-950 border border-white/10 shadow-2xl p-2 z-50 space-y-2">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 border-b border-white/5 pb-1">
                    Unresolved Alerts ({alerts.filter(a => a.status === "Active").length})
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {alerts.filter(a => a.status === "Active").map((a) => (
                      <div key={a.id} className="p-2 hover:bg-white/5 rounded text-[10px] text-slate-300 space-y-0.5">
                        <div className="flex justify-between font-bold text-white">
                          <span>{a.alert_type} Warning</span>
                          <span className="text-rose-400">{a.station_id}</span>
                        </div>
                        <p className="truncate text-slate-400">{a.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile + Logout */}
            <div className="flex items-center gap-2 border-l border-white/5 pl-4">
              <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white" style={{
                background: currentUser?.role === "Super Administrator"
                  ? "linear-gradient(135deg, #7c3aed, #ec4899)"
                  : "linear-gradient(135deg, #2563eb, #06b6d4)",
              }}>
                {currentUser?.avatar || "DS"}
              </div>
              <div className="hidden xl:block text-left text-xs">
                <span className="font-bold text-white block">{currentUser?.name || "Scientist"}</span>
                <span className="text-[9px] text-slate-500 uppercase">{currentUser?.role || "NIH"}</span>
              </div>
              <button
                onClick={() => { logout(); setShowSplash(false); setShowLogin(false); }}
                className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors text-slate-500 hover:text-red-400 ml-1"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
        )}

        {/* WRAPPED SUB-PAGES BODY CONTAINER */}
        <section className={`flex-1 ${activePage === 14 ? "p-0 overflow-hidden" : "p-6 overflow-y-auto scrollbar"}`}>
          
          {/* Page 0: Home page landing */}
          {activePage === 0 && <Home theme={theme} onNavigate={setActivePage} />}

          {/* Page 1: Executive Dashboard */}
          {activePage === 1 && <Dashboard />}

          {/* Page 2: Real-time Monitor */}
          {activePage === 2 && <RealTime />}

          {/* Page 3: Climate Intelligence */}
          {activePage === 3 && <Climate />}

          {/* Page 4: GIS Spatial Analytics */}
          {activePage === 4 && <GisAnalytics />}

          {/* Page 5 to 8: Predictive models */}
          {(activePage >= 5 && activePage <= 8) && <Predictions />}

          {/* Page 9, 11: AI Insights & indices */}
          {(activePage === 9 || activePage === 11) && <AiInsights />}

          {/* Page 10: Recharge Recommendation (dedicated page) */}
          {activePage === 10 && <RechargeRecommendation />}

          {/* Page 12: Drought Intelligence (dedicated page) */}
          {activePage === 12 && <DroughtIntelligence />}

          {/* Page 31: MAR Intelligence */}
          {activePage === 31 && <MarIntelligence />}

          {/* Page 13: Gap Filling Engine (dedicated page) */}
          {activePage === 13 && <GapFillingEngine />}

          {/* Page 15: Water Quality Intelligence (dedicated page) */}
          {activePage === 15 && <WaterQualityIntelligence />}

          {/* Page 18: Data Governance, Page 19: Models Registry */}
          {(activePage === 18 || activePage === 19) && (
            <SystemEngine />
          )}

          {/* Page 21: User Governance & Access Control */}
          {activePage === 21 && <UserManagement />}

          {/* Page 16: Alert Intelligence System */}
          {activePage === 16 && <AlertIntelligence />}

          {/* Page 14: Digital Twin */}
          {activePage === 14 && <DigitalTwin />}

          {/* Page 17: AI Report Intelligence */}
          {activePage === 17 && <ReportIntelligence theme={theme} />}

          {/* Page 20: AI assistant chatbot */}
          {activePage === 20 && <AiAssistant />}

          {/* Page 23: Earth Engine Analytics */}
          {activePage === 23 && <EarthEngineAnalytics />}

          {/* Page 24: Data Fusion Engine */}
          {activePage === 24 && <DataFusionEngine />}

          {/* Page 25: Groundwater Vulnerability */}
          {activePage === 25 && <GroundwaterVulnerability />}

          {/* Page 27: National Intelligence */}
          {activePage === 27 && <NationalIntelligence />}

          {/* Page 28: ML Hub */}
          {activePage === 28 && <MlHub />}

          {/* Page 30: River Basin Atlas */}
          {activePage === 30 && <RiverBasinAtlas />}

          {/* Page 29: Super Admin Console */}
          {activePage === 29 && currentUser?.email === "adminnih2390@nih.gov.in" && (
            <AdminPanel currentUser={currentUser as any} />
          )}

          {/* Footer only shows on Home page (Home component has its own Footer) */}

        </section>

      </main>

    </div>
  );
}

// Droplet SVG Icon component
function DropletIcon({ className }: { className?: string }) {
  return (
    <svg 
      className={className}
      fill="currentColor" 
      viewBox="0 0 24 24"
    >
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </svg>
  );
}
