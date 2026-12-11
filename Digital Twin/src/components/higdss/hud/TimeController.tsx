import { useTwinStore } from "../state/useTwinStore";

export function TimeController() {
  const year = useTwinStore((s) => s.year);
  const setYear = useTwinStore((s) => s.setYear);
  const t = useTwinStore((s) => s.timeOfDay);
  const setT = useTwinStore((s) => s.setTimeOfDay);
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const setRainfall = useTwinStore((s) => s.setRainfall);

  const hours = Math.floor(t * 24);
  const mins = Math.floor((t * 24 - hours) * 60);
  const timeLabel = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  const dateLabel = year <= 2025
    ? `${18 + Math.floor(Math.random() * 0)} Jun ${year}`
    : `${year} Prediction`;

  return (
    <div className="rounded-xl bg-slate-950/60 backdrop-blur-xl border border-cyan-500/20 px-4 py-3 pointer-events-auto flex-1 mx-4">
      <div className="text-cyan-300 text-[10px] font-bold tracking-widest mb-2">TIME CONTROLLER</div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <button className="w-7 h-7 rounded-md bg-white/5 border border-white/10 text-cyan-300 hover:text-cyan-100">◀</button>
          <button className="w-7 h-7 rounded-md bg-white/5 border border-white/10 text-cyan-300 hover:text-cyan-100">▶</button>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-white/5 border border-white/10 text-cyan-100 font-mono text-xs shrink-0">
          📅 {dateLabel}
        </div>
        <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-white/5 border border-white/10 text-cyan-100 font-mono text-xs shrink-0">
          🕐 {timeLabel}
          <input
            type="range" min={0} max={1} step={0.01} value={t}
            onChange={(e) => setT(parseFloat(e.target.value))}
            className="w-20 accent-cyan-400"
          />
        </div>
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-[10px]">
            <span className="text-cyan-300/70 w-14">Year</span>
            <input
              type="range" min={2020} max={2030} step={1} value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="flex-1 accent-cyan-400"
            />
            <span className="text-cyan-100 font-mono w-8 text-right">{year}</span>
          </div>
          <div className="flex items-center gap-2 text-[10px]">
            <span className="text-cyan-300/70 w-14">Rainfall</span>
            <input
              type="range" min={0} max={80} step={1} value={rainfall}
              onChange={(e) => setRainfall(parseInt(e.target.value))}
              className="flex-1 accent-cyan-400"
            />
            <span className="text-cyan-100 font-mono w-12 text-right">{rainfall} mm</span>
          </div>
        </div>
        <button className="px-3 py-1 rounded-md bg-cyan-500/20 border border-cyan-400/50 text-cyan-100 font-semibold text-xs shrink-0">LIVE</button>
      </div>
      <div className="flex justify-between text-[9px] text-cyan-300/50 mt-2 font-mono px-1">
        {[2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
          <span key={y} className={year === y ? "text-cyan-200 font-bold" : ""}>{y}</span>
        ))}
      </div>
    </div>
  );
}
