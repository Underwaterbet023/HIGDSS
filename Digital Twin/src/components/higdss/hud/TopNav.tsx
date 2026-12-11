import { useState } from "react";

const TABS = ["Digital Twin", "Monitoring", "Prediction", "Analytics", "Simulation", "Alerts", "Data Hub"];

export function TopNav() {
  const [active, setActive] = useState(0);
  const now = new Date();
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const time = now.toLocaleTimeString("en-GB");

  return (
    <div className="pointer-events-auto flex items-center justify-between px-5 py-3 border-b border-cyan-500/20 bg-slate-950/70 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/40">
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white">
            <path d="M12 2 C7 8 4 12 4 15 a8 8 0 0 0 16 0 c0-3-3-7-8-13z" fill="currentColor" />
          </svg>
        </div>
        <div>
          <div className="text-cyan-100 font-bold tracking-wider text-sm">HIGDSS</div>
          <div className="text-cyan-300/60 text-[10px] leading-tight">
            Hydrological Intelligence &<br />Groundwater Decision Support System
          </div>
        </div>
      </div>
      <div className="flex gap-1">
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setActive(i)}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all ${
              active === i
                ? "bg-cyan-500/20 text-cyan-100 border border-cyan-400/50 shadow-lg shadow-cyan-500/20"
                : "text-cyan-300/60 hover:text-cyan-100 hover:bg-white/5"
            }`}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-cyan-100 text-xs font-mono">{date}</div>
          <div className="text-cyan-300/60 text-[10px] font-mono">{time} IST</div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-lg shadow-green-400/60" />
          <div>
            <div className="text-green-300 text-[11px] font-semibold">SYSTEM ONLINE</div>
            <div className="text-cyan-300/60 text-[9px]">All Systems Operational</div>
          </div>
        </div>
      </div>
    </div>
  );
}
