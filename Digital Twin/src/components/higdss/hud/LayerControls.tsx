import { useTwinStore, ALL_LAYERS } from "../state/useTwinStore";

export function LayerControls() {
  const layers = useTwinStore((s) => s.layers);
  const toggle = useTwinStore((s) => s.toggleLayer);

  const groups = Array.from(new Set(ALL_LAYERS.map((l) => l.group)));

  return (
    <div className="rounded-xl bg-slate-950/60 backdrop-blur-xl border border-cyan-500/20 px-3 py-2 pointer-events-auto max-w-md">
      <div className="text-cyan-300 text-[10px] font-bold tracking-widest mb-2">LAYER CONTROLS</div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-1 max-h-32 overflow-y-auto pr-1">
        {groups.map((g) => (
          <div key={g} className="col-span-3">
            <div className="text-cyan-300/60 text-[9px] font-bold uppercase tracking-wider mt-1 mb-0.5">{g}</div>
            <div className="grid grid-cols-3 gap-x-3">
              {ALL_LAYERS.filter((l) => l.group === g).map((l) => (
                <label key={l.id} className="flex items-center gap-1.5 text-[10px] text-cyan-100/80 cursor-pointer hover:text-cyan-100">
                  <input
                    type="checkbox"
                    checked={layers[l.id]}
                    onChange={() => toggle(l.id)}
                    className="w-3 h-3 accent-cyan-400"
                  />
                  <span>{l.label}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
