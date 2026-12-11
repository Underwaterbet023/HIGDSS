import { useTwinStore, CameraMode } from "../state/useTwinStore";

const MODES: { id: CameraMode; label: string; icon: string }[] = [
  { id: "orbit", label: "Orbit", icon: "◎" },
  { id: "drone", label: "Drone", icon: "✈" },
  { id: "ground", label: "Ground", icon: "◐" },
  { id: "underground", label: "Underground", icon: "⛏" },
  { id: "well", label: "Well View", icon: "▼" },
];

export function CameraControls() {
  const mode = useTwinStore((s) => s.cameraMode);
  const setMode = useTwinStore((s) => s.setCameraMode);

  return (
    <div className="rounded-xl bg-slate-950/60 backdrop-blur-xl border border-cyan-500/20 px-3 py-2 pointer-events-auto">
      <div className="text-cyan-300 text-[10px] font-bold tracking-widest mb-2">CAMERA CONTROLS</div>
      <div className="flex gap-1.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all ${
              mode === m.id
                ? "bg-cyan-500/25 border border-cyan-400/60 text-cyan-100 shadow-lg shadow-cyan-500/30"
                : "border border-white/5 text-cyan-300/70 hover:text-cyan-100 hover:bg-white/5"
            }`}
          >
            <span className="text-lg leading-none">{m.icon}</span>
            <span className="text-[10px] font-semibold">{m.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
