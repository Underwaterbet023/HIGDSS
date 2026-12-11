import { useTwinStore, deriveMetrics } from "../state/useTwinStore";

function Row({ icon, label, value, unit, delta }: { icon: string; label: string; value: string; unit: string; delta?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-xs">
      <div className="flex items-center gap-2">
        <span className="text-cyan-300 text-sm">{icon}</span>
        <span className="text-cyan-100/70">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-cyan-50 font-mono font-semibold">{value}</span>
        <span className="text-cyan-300/60 text-[10px]">{unit}</span>
        {delta && <span className="text-green-400 text-[10px] ml-1">↑ {delta}</span>}
      </div>
    </div>
  );
}

function Gauge({ value, max, label, color, sublabel }: { value: number; max: number; label: string; color: string; sublabel?: string }) {
  const pct = value / max;
  const circumference = 2 * Math.PI * 42;
  const dash = pct * circumference * 0.75;
  return (
    <div className="flex flex-col items-center py-2">
      <div className="relative w-32 h-32">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-[135deg]">
          <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" strokeDasharray={`${circumference * 0.75} ${circumference}`} strokeLinecap="round" />
          <circle cx="50" cy="50" r="42" fill="none" stroke={color} strokeWidth="8" strokeDasharray={`${dash} ${circumference}`} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-3xl font-bold text-cyan-50 font-mono">{Math.round(value)}</div>
          <div className="text-[10px] text-cyan-300/60">/{max}</div>
        </div>
      </div>
      <div className="text-cyan-100 text-sm font-semibold mt-1">{label}</div>
      {sublabel && <div className="text-cyan-300/60 text-[10px]">{sublabel}</div>}
    </div>
  );
}

export function LeftPanel() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const year = useTwinStore((s) => s.year);
  const m = deriveMetrics(rainfall, year);

  return (
    <div className="pointer-events-auto w-72 flex flex-col gap-3 p-3 overflow-y-auto">
      <Panel title="LIVE MONITORING">
        <Row icon="💧" label="Groundwater Level" value={m.groundwaterLevel.toFixed(2)} unit="m BGL" delta="0.13 m" />
        <Row icon="🌧" label="Rainfall (Today)" value={rainfall.toFixed(1)} unit="mm" />
        <Row icon="🌡" label="Temperature" value="28.7" unit="°C" />
        <Row icon="💨" label="Humidity" value="62" unit="%" />
        <Row icon="🍃" label="Wind Speed" value="8.6" unit="km/h" />
        <Row icon="🌱" label="Soil Moisture" value={m.soilMoisture.toFixed(0)} unit="%" />
        <Row icon="⬆" label="Recharge Rate" value={m.rechargeRate.toFixed(2)} unit="mm/day" />
        <Row icon="🧪" label="TDS" value="310" unit="ppm" />
        <Row icon="⚗" label="pH" value="7.2" unit="" />
        <Row icon="🔋" label="Battery Level" value="87" unit="%" />
      </Panel>

      <Panel title="AQUIFER HEALTH INDEX">
        <Gauge value={m.aquiferHealth} max={100} label="Excellent" color="#34d399" sublabel="Aquifer Condition" />
      </Panel>

      <Panel title="SYSTEM STATUS">
        <StatusRow label="IoT Sensors" status="Online" color="green" />
        <StatusRow label="Data Ingestion" status="Online" color="green" />
        <StatusRow label="NASA POWER" status="Synced 10:30" color="green" />
        <StatusRow label="ISRO Bhuvan" status="Synced 10:31" color="green" />
        <StatusRow label="Model Engine" status="Running" color="green" />
        <StatusRow label="Alerts" status="2 Active" color="orange" />
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-950/60 backdrop-blur-xl border border-cyan-500/20 shadow-2xl shadow-cyan-950/50">
      <div className="px-3 py-2 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="text-cyan-300 text-[10px] font-bold tracking-widest">{title}</div>
        <svg viewBox="0 0 12 12" className="w-3 h-3 text-cyan-300/60"><path d="M2 4 L6 8 L10 4" stroke="currentColor" fill="none" strokeWidth="1.5" /></svg>
      </div>
      <div className="px-3 py-2">{children}</div>
    </div>
  );
}

function StatusRow({ label, status, color }: { label: string; status: string; color: string }) {
  const c = color === "green" ? "text-green-400" : "text-orange-400";
  const dot = color === "green" ? "bg-green-400" : "bg-orange-400";
  return (
    <div className="flex items-center justify-between py-1 text-xs">
      <span className="text-cyan-100/70">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${dot} shadow-lg`} />
        <span className={`${c} text-[11px]`}>{status}</span>
      </div>
    </div>
  );
}
