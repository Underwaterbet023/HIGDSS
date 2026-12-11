"use client";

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
    <div className="rounded-xl bg-[var(--dt-card-bg)]/95 backdrop-blur-xl border border-[var(--dt-border)] px-3 py-2.5 pointer-events-auto shrink-0 text-[var(--dt-text-primary)] shadow-[var(--dt-shadow)] z-40 transition-colors duration-300">
      <div className="text-[var(--dt-accent)] text-[11px] font-black tracking-widest uppercase mb-1.5">
        CAMERA CONTROLS
      </div>
      <div className="flex gap-1.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all ${
              mode === m.id
                ? "bg-blue-600 text-white font-black border border-blue-400 shadow-md scale-105"
                : "border border-[var(--dt-border)] bg-[var(--dt-subbox)] text-[var(--dt-text-secondary)] hover:text-[var(--dt-text-primary)] hover:bg-[var(--dt-button-hover)] font-bold shadow-sm"
            }`}
          >
            <span className="text-lg leading-none">{m.icon}</span>
            <span className="text-[10px] tracking-wider">{m.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
