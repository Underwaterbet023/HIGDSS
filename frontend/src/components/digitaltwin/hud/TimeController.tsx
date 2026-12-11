"use client";

import { useEffect, useMemo } from "react";
import { useTwinStore, TimeMode, SimSpeed } from "../state/useTwinStore";

const SPEED_OPTIONS: { label: string; value: SimSpeed }[] = [
  { label: "0.25×", value: 0.25 },
  { label: "0.5×", value: 0.5 },
  { label: "1×", value: 1 },
  { label: "2×", value: 2 },
  { label: "5×", value: 5 },
  { label: "10×", value: 10 },
  { label: "30×", value: 30 },
  { label: "60×", value: 60 },
  { label: "1 Day/min", value: 1440 },
];

export function TimeController() {
  const yearState = useTwinStore((s) => s.year);
  const setYear = useTwinStore((s) => s.setYear);
  const tState = useTwinStore((s) => s.timeOfDay);
  const setT = useTwinStore((s) => s.setTimeOfDay);
  const rainfallState = useTwinStore((s) => s.rainfallMm);
  const setRainfall = useTwinStore((s) => s.setRainfall);
  const mode = useTwinStore((s) => s.timeMode);
  const setMode = useTwinStore((s) => s.setTimeMode);
  const speed = useTwinStore((s) => s.simSpeed);
  const setSpeed = useTwinStore((s) => s.setSimSpeed);

  const year = typeof yearState === "number" && !isNaN(yearState) ? yearState : 2025;
  const t = typeof tState === "number" && !isNaN(tState) ? tState : 0.42;
  const rainfall = typeof rainfallState === "number" && !isNaN(rainfallState) ? rainfallState : 35;

  // 1. Live Mode: Real-time synchronization with local computer clock
  useEffect(() => {
    if (mode !== "live") return;

    const syncSystemTime = () => {
      const now = new Date();
      const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
      setT(secs / 86400);
    };

    syncSystemTime();
    const interval = setInterval(syncSystemTime, 1000);
    return () => clearInterval(interval);
  }, [mode, setT]);

  // 2. Simulation Mode: Configurable speed animation loop
  useEffect(() => {
    if (mode !== "simulation") return;

    const fps = 30;
    const dt = 1 / fps;
    const interval = setInterval(() => {
      setT((prev) => (prev + (speed / 86400) * dt) % 1.0);
    }, 1000 / fps);

    return () => clearInterval(interval);
  }, [mode, speed, setT]);

  // Calculated Astronomical & Seasonal Metrics
  const { timeLabel, season, moonPhase } = useMemo(() => {
    const hours = Math.floor(t * 24);
    const mins = Math.floor((t * 24 - hours) * 60);
    const secs = Math.floor((((t * 24 - hours) * 60) - mins) * 60);

    const formattedTime = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")} IST`;

    // Season calculation based on year & rainfall
    let currentSeason = "Monsoon Season";
    if (rainfall < 10) currentSeason = "Winter / Dry Season";
    else if (rainfall < 25) currentSeason = "Pre-Monsoon Spring";

    // Moon phase calculation
    let mPhase = "Waxing Crescent";
    if (t < 0.2 || t > 0.8) mPhase = "Full Moon (Moonlit)";
    else if (t >= 0.2 && t < 0.4) mPhase = "Waning Gibbous";

    return {
      timeLabel: formattedTime,
      season: currentSeason,
      moonPhase: mPhase,
    };
  }, [t, rainfall]);

  const dateLabel = year <= 2025 ? `18 Jun ${year}` : `${year} Forecast`;

  return (
    <div className="rounded-xl bg-[var(--dt-card-bg)]/95 backdrop-blur-xl border border-[var(--dt-border)] px-4 py-2.5 pointer-events-auto flex-1 mx-3 text-[var(--dt-text-primary)] shadow-[var(--dt-shadow)] z-40 transition-colors duration-300">
      {/* Top Header & Astronomical Info */}
      <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[var(--dt-border)]/60 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="text-[var(--dt-accent)] font-black tracking-widest uppercase">
            TIME & ENVIRONMENTAL CONTROLLER
          </span>
          <span className="text-[var(--dt-text-secondary)] font-mono font-semibold">
            Date: <strong className="text-[var(--dt-text-primary)]">{dateLabel}</strong>
          </span>
          <span className="text-[var(--dt-text-secondary)] font-mono font-semibold">
            Time: <strong className="text-[var(--dt-accent)]">{timeLabel}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono text-[var(--dt-text-secondary)]">
          <span>🌅 Sunrise <strong>05:42</strong></span>
          <span>🌇 Sunset <strong>18:57</strong></span>
          <span>🌙 <strong>{moonPhase}</strong></span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/30">
            {season}
          </span>
        </div>
      </div>

      {/* Mode Selectors & Speed Controls */}
      <div className="flex items-center gap-3 mb-2">
        {/* Time Mode Pill Buttons */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--dt-subbox)] border border-[var(--dt-border)] shrink-0">
          {(["live", "manual", "simulation"] as TimeMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-md text-xs font-black capitalize transition-all ${
                mode === m
                  ? "bg-blue-600 dark:bg-cyan-500 text-white shadow-sm"
                  : "text-[var(--dt-text-secondary)] hover:text-[var(--dt-text-primary)]"
              }`}
            >
              {m === "live" ? "Live (Recommended)" : m}
            </button>
          ))}
        </div>

        {/* Speed Bar (Active in Simulation Mode) */}
        {mode === "simulation" && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--dt-subbox)] border border-[var(--dt-border)] overflow-x-auto">
            <span className="text-[10px] font-black text-[var(--dt-text-secondary)] uppercase mr-1">Speed:</span>
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                onClick={() => setSpeed(opt.value)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition ${
                  speed === opt.value
                    ? "bg-amber-500 text-slate-950 font-black shadow-xs"
                    : "text-[var(--dt-text-secondary)] hover:text-[var(--dt-text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Manual Time Slider */}
        {mode === "manual" && (
          <div className="flex-1 flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--dt-subbox)] border border-[var(--dt-border)] text-xs font-mono">
            <span className="text-[var(--dt-accent)] font-bold">Scrub:</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.002}
              value={t}
              onChange={(e) => setT(parseFloat(e.target.value) || 0)}
              className="flex-1 accent-blue-600 dark:accent-cyan-400 cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Environmental Sliders for Year and Rainfall */}
      <div className="flex items-center gap-4 text-[11px]">
        <div className="flex-1 flex items-center gap-2">
          <span className="text-[var(--dt-text-primary)] font-extrabold w-12">Year</span>
          <input
            type="range"
            min={2020}
            max={2030}
            step={1}
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value) || 2025)}
            className="flex-1 accent-blue-600 dark:accent-cyan-400 cursor-pointer"
          />
          <span className="text-[var(--dt-accent)] font-mono font-black w-10 text-right">{year}</span>
        </div>

        <div className="flex-1 flex items-center gap-2">
          <span className="text-[var(--dt-text-primary)] font-extrabold w-16">Rainfall</span>
          <input
            type="range"
            min={0}
            max={80}
            step={1}
            value={rainfall}
            onChange={(e) => setRainfall(parseInt(e.target.value) || 0)}
            className="flex-1 accent-blue-600 dark:accent-cyan-400 cursor-pointer"
          />
          <span className="text-[var(--dt-accent)] font-mono font-black w-14 text-right">{rainfall} mm</span>
        </div>
      </div>

      {/* Year Scrubber Ticks */}
      <div className="flex justify-between text-[9px] text-[var(--dt-text-secondary)] font-mono font-bold mt-1 px-1">
        {[2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
          <span key={y} className={year === y ? "text-[var(--dt-accent)] font-black underline" : ""}>{y}</span>
        ))}
      </div>
    </div>
  );
}
