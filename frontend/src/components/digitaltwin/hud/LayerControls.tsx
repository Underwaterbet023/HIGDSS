"use client";

import { useTwinStore, ALL_LAYERS } from "../state/useTwinStore";

export function LayerControls() {
  const layers = useTwinStore((s) => s.layers);
  const toggle = useTwinStore((s) => s.toggleLayer);

  const groups = Array.from(new Set(ALL_LAYERS.map((l) => l.group)));

  return (
    <div className="rounded-xl bg-[var(--dt-card-bg)]/95 backdrop-blur-xl border border-[var(--dt-border)] px-3 py-2.5 pointer-events-auto max-w-sm shrink-0 text-[var(--dt-text-primary)] shadow-[var(--dt-shadow)] z-40 transition-colors duration-300">
      <div className="text-[var(--dt-accent)] text-[11px] font-black tracking-widest uppercase mb-1 flex items-center justify-between">
        <span>LAYER CONTROLS</span>
        <span className="text-[var(--dt-text-secondary)] text-[9px] font-mono font-semibold">Real-Time Toggle</span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 max-h-36 overflow-y-auto min-h-0 custom-scrollbar pr-1">
        {groups.map((g) => (
          <div key={g} className="col-span-2">
            <div className="text-[var(--dt-accent)] text-[10px] font-black uppercase tracking-wider mt-1 mb-0.5 border-b border-[var(--dt-border)] pb-0.5">
              {g}
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
              {ALL_LAYERS.filter((l) => l.group === g).map((l) => (
                <label key={l.id} className="flex items-center gap-1.5 text-[11px] text-[var(--dt-text-primary)] cursor-pointer hover:text-[var(--dt-accent)] transition font-bold select-none">
                  <input
                    type="checkbox"
                    checked={!!layers[l.id]}
                    onChange={() => toggle(l.id)}
                    className="w-3.5 h-3.5 accent-blue-600 dark:accent-cyan-400 rounded cursor-pointer"
                  />
                  <span className="truncate">{l.label}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
