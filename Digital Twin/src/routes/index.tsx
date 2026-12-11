import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { HIGDSSApp } from "@/components/higdss/HIGDSSApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HIGDSS — Hydrological Intelligence & Groundwater Digital Twin" },
      { name: "description", content: "Real-time 3D digital twin of a Himalayan watershed with live groundwater monitoring, AI prediction, and geospatial visualization." },
      { property: "og:title", content: "HIGDSS Digital Twin" },
      { property: "og:description", content: "Live 3D groundwater decision support system for the Upper Ganga basin." },
    ],
  }),
  component: Index,
});

function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-slate-950 text-cyan-100">
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center animate-pulse shadow-2xl shadow-cyan-500/40">
          <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-white">
            <path d="M12 2 C7 8 4 12 4 15 a8 8 0 0 0 16 0 c0-3-3-7-8-13z" fill="currentColor" />
          </svg>
        </div>
        <div className="text-lg font-bold tracking-widest">HIGDSS</div>
        <div className="text-xs text-cyan-300/60 mt-1">Initializing digital twin…</div>
      </div>
    </div>
  );
}

function Index() {
  return (
    <ClientOnly fallback={<LoadingScreen />}>
      <HIGDSSApp />
    </ClientOnly>
  );
}
