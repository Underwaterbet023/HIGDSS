"use client";

import { useStore } from "@/store/useStore";
import { Sun, Moon } from "lucide-react";
import CitySearch from "@/components/CitySearch";

const TABS = [
  { label: "Digital Twin", page: 14 },
  { label: "Monitoring", page: 2 },
  { label: "Prediction", page: 5 },
  { label: "Analytics", page: 4 },
  { label: "Simulation", page: 10 },
  { label: "Alerts", page: 16 },
  { label: "Data Hub", page: 18 },
];

export function TopNav() {
  const { activePage, setActivePage, customLocation, selectedStation, stations, theme, setTheme } = useStore();

  const activeLocName = customLocation?.name 
    || stations.find(s => s.station_id === selectedStation)?.location 
    || "Roorkee, Uttarakhand";

  const now = new Date();
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const time = now.toLocaleTimeString("en-GB");

  const toggleTheme = (newTheme: "light" | "dark") => {
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <div className="pointer-events-auto flex items-center justify-between px-5 py-2.5 border-b border-[var(--dt-border)] bg-[var(--dt-card-bg)] text-[var(--dt-text-primary)] shadow-[var(--dt-shadow)] z-50 transition-colors duration-300">
      {/* HIGDSS Logo & Brand - Clickable to Home (Page 0) */}
      <div 
        onClick={() => setActivePage(0)}
        className="flex items-center gap-3 cursor-pointer group select-none"
        title="Go to Home Page"
      >
        <div className="relative flex items-center justify-center shrink-0 w-9 h-9">
          <div className="absolute inset-[-2px] bg-cyan-400/30 rounded-full blur-sm group-hover:bg-cyan-400/60 transition" />
          <img 
            src="/logo.png" 
            alt="HIGDSS Logo" 
            className="w-9 h-9 rounded-full object-cover border-2 border-cyan-400 shadow-md group-hover:scale-105 transition-transform"
          />
        </div>
        <div>
          <div className="text-[var(--dt-text-primary)] font-extrabold tracking-wider text-sm font-outfit group-hover:text-[var(--dt-accent)] transition">
            HIGDSS
          </div>
          <div className="text-[var(--dt-accent)] text-[10px] font-bold leading-tight">
            Hydrological Intelligence & Groundwater Support System
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-1.5 bg-[var(--dt-subbox)] p-1.5 rounded-xl border border-[var(--dt-border)] shadow-inner">
        {TABS.map((t) => {
          const isActive = activePage === t.page;
          return (
            <button
              key={t.label}
              onClick={() => setActivePage(t.page)}
              className={`px-4 py-1.5 rounded-lg text-xs font-black tracking-wider transition-all select-none ${
                isActive
                  ? "bg-blue-600 text-white border border-blue-400 shadow-md scale-105"
                  : "text-[var(--dt-text-secondary)] hover:text-[var(--dt-text-primary)] hover:bg-[var(--dt-button-hover)]"
              }`}
            >
              {t.label.toUpperCase()}
            </button>
          );
        })}
      </div>

      {/* Location, Theme Switcher & System Status */}
      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <div className="text-[var(--dt-accent)] text-xs font-black font-mono tracking-tight">{activeLocName}</div>
          <div className="text-[var(--dt-text-secondary)] text-[10px] font-mono font-semibold">{date} | {time} IST</div>
        </div>

        {/* Theme Toggle Switch */}
        <div className="flex items-center border border-[var(--dt-border)] rounded-full p-0.5 bg-[var(--dt-subbox)] shadow-inner shrink-0 select-none">
          <button
            onClick={() => toggleTheme("light")}
            className={`flex items-center justify-center w-7 h-5 rounded-full transition-all duration-300 ${
              theme === "light" 
                ? "bg-blue-600 text-white shadow-md scale-105" 
                : "text-[var(--dt-text-secondary)] hover:text-[var(--dt-text-primary)]"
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
                : "text-[var(--dt-text-secondary)] hover:text-[var(--dt-text-primary)]"
            }`}
            title="Dark Mode"
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
          <div>
            <div className="text-emerald-700 dark:text-emerald-300 text-[11px] font-black">SYSTEM ONLINE</div>
            <div className="text-emerald-600 dark:text-emerald-400/90 text-[8px] font-bold">Operational</div>
          </div>
        </div>
      </div>
    </div>
  );
}
