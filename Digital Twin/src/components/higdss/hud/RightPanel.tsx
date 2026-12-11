import { useTwinStore, deriveMetrics } from "../state/useTwinStore";

function Gauge({ value, label, color, sublabel }: { value: number; label: string; color: string; sublabel: string }) {
  const circumference = 2 * Math.PI * 42;
  const dash = (value / 100) * circumference * 0.75;
  return (
    <div className="flex flex-col items-center py-2">
      <div className="relative w-28 h-28">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-[135deg]">
          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" strokeDasharray={`${circumference * 0.75} ${circumference}`} strokeLinecap="round" />
          <circle cx="50" cy="50" r="42" fill="none" stroke={color} strokeWidth="8" strokeDasharray={`${dash} ${circumference}`} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-2xl font-bold text-cyan-50 font-mono">{value}<span className="text-sm text-cyan-300/60"> %</span></div>
        </div>
      </div>
      <div className="text-cyan-100 text-sm font-semibold mt-1">{label}</div>
      <div className="text-cyan-300/60 text-[10px]">{sublabel}</div>
    </div>
  );
}

function PredRow({ label, value, trend }: { label: string; value: string; trend: "down" | "up" }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-xs">
      <div className="flex items-center gap-2">
        <span className="text-cyan-300">⏱</span>
        <span className="text-cyan-100/70">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-cyan-50 font-mono font-semibold">{value}</span>
        <span className="text-cyan-300/60 text-[10px]">m BGL</span>
        <span className={trend === "down" ? "text-red-400" : "text-green-400"}>{trend === "down" ? "↓" : "↑"}</span>
      </div>
    </div>
  );
}

function RainfallChart() {
  const bars = Array.from({ length: 10 }, (_, i) => 30 + Math.sin(i * 0.7) * 20 + Math.random() * 10);
  return (
    <div className="pt-2">
      <div className="flex items-end gap-1 h-24">
        {bars.map((h, i) => (
          <div key={i} className="flex-1 flex flex-col gap-0.5 items-center">
            <div className="w-full bg-cyan-400/70 rounded-t shadow-lg shadow-cyan-500/30" style={{ height: `${h}%` }} />
            <div className="w-full bg-cyan-300/30 rounded-t" style={{ height: `${h * 0.6}%` }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[9px] text-cyan-300/50 mt-1 font-mono">
        <span>18 Jun</span><span>23 Jun</span><span>28 Jun</span><span>03 Jul</span><span>08 Jul</span>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-950/60 backdrop-blur-xl border border-cyan-500/20 shadow-2xl shadow-cyan-950/50">
      <div className="px-3 py-2 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="text-cyan-300 text-[10px] font-bold tracking-widest">{title}</div>
      </div>
      <div className="px-3 py-2">{children}</div>
    </div>
  );
}

export function RightPanel() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const year = useTwinStore((s) => s.year);
  const m = deriveMetrics(rainfall, year);

  return (
    <div className="pointer-events-auto w-72 flex flex-col gap-3 p-3 overflow-y-auto">
      <Panel title="PREDICTIONS">
        <PredRow label="30 Days" value={(m.groundwaterLevel - 0.6).toFixed(1)} trend="down" />
        <PredRow label="90 Days" value={(m.groundwaterLevel - 2.0).toFixed(1)} trend="down" />
        <PredRow label="180 Days" value={(m.groundwaterLevel - 2.6).toFixed(1)} trend="down" />
        <PredRow label="1 Year" value={(m.groundwaterLevel - 3.3).toFixed(1)} trend="down" />
        <button className="w-full mt-2 py-1.5 text-[10px] text-cyan-300 border-t border-cyan-500/20 hover:text-cyan-100">View Full Forecast</button>
      </Panel>

      <Panel title="RAINFALL FORECAST (mm)">
        <div className="flex gap-3 text-[9px]">
          <span className="text-cyan-400">■ Forecast</span>
          <span className="text-cyan-200">■ Observed</span>
        </div>
        <RainfallChart />
      </Panel>

      <Panel title="RECHARGE PROBABILITY">
        <Gauge value={m.rechargeProb} label="High" color="#34d399" sublabel="" />
      </Panel>

      <Panel title="DROUGHT RISK INDEX">
        <Gauge value={m.droughtRisk} label={m.droughtRisk > 60 ? "High Risk" : m.droughtRisk > 30 ? "Moderate" : "Low Risk"} color={m.droughtRisk > 60 ? "#ef4444" : m.droughtRisk > 30 ? "#f59e0b" : "#34d399"} sublabel="" />
      </Panel>

      <Panel title="AI INSIGHTS 🤖">
        <div className="text-[11px] text-cyan-100/80 leading-relaxed py-1">
          Moderate rainfall expected in next 7 days in upper catchment. Groundwater level likely to rise by 0.35 m in next 30 days.
        </div>
        <div className="text-green-400 text-[10px] pt-1">Confidence Score: 94 %</div>
      </Panel>
    </div>
  );
}
