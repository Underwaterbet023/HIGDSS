"use client";

import React, { useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Scene } from "../digitaltwin/scene/Scene";
import { TopNav } from "../digitaltwin/hud/TopNav";
import { LeftPanel } from "../digitaltwin/hud/LeftPanel";
import { RightPanel } from "../digitaltwin/hud/RightPanel";
import { CameraControls } from "../digitaltwin/hud/CameraControls";
import { TimeController } from "../digitaltwin/hud/TimeController";
import { LayerControls } from "../digitaltwin/hud/LayerControls";
import { isWebGLAvailable, WebGLErrorBoundary } from "@/utils/webgl";

function DigitalTwin2DFallback() {
  return (
    <div className="absolute inset-0 bg-slate-950 flex items-center justify-center overflow-hidden">
      {/* Grid Pattern Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(59,130,246,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(59,130,246,0.05)_1px,transparent_1px)] bg-[size:40px_40px]" />
      
      {/* Glowing 2D GIS Aquifer Overlay Graphic */}
      <div className="relative w-full max-w-4xl h-[60vh] flex flex-col items-center justify-center p-8 border border-blue-500/20 rounded-3xl bg-slate-900/60 backdrop-blur-xl text-center shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-400/30 flex items-center justify-center text-blue-400 text-2xl font-bold mb-4 animate-pulse">
          🛰️
        </div>
        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400 mb-2">
          2D GEOSPATIAL SIMULATION MODE
        </span>
        <h3 className="text-xl sm:text-2xl font-black font-outfit text-white mb-2">
          Interactive Aquifer Telemetry Engine
        </h3>
        <p className="text-xs text-slate-300 max-w-lg leading-relaxed mb-6 font-semibold">
          WebGL rendering is disabled or unavailable in this environment. Running full HUD control panel with live 2D telemetry, sensor relays, and multi-aquifer analytics feeds.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-2xl">
          <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 text-left">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">TELEMETRY</span>
            <span className="text-xs font-black text-emerald-400">ACTIVE LOGS</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 text-left">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">BASINS</span>
            <span className="text-xs font-black text-blue-400">12 REGIONS</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 text-left">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">AI FORECAST</span>
            <span className="text-xs font-black text-cyan-400">ONLINE</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 text-left">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">RENDER MODE</span>
            <span className="text-xs font-black text-amber-400">2D ENGINE</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DigitalTwin() {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setWebglSupported(isWebGLAvailable());
  }, []);

  return (
    <div className="fixed inset-0 bg-[var(--dt-bg)] text-[var(--dt-text-primary)] overflow-hidden z-40 select-none font-sans transition-colors duration-300">
      {/* Canvas background or 2D fallback */}
      <div className="absolute inset-0">
        {webglSupported === false ? (
          <DigitalTwin2DFallback />
        ) : (
          <WebGLErrorBoundary fallback={<DigitalTwin2DFallback />}>
            <Canvas
              shadows
              dpr={[1, 1.25]}
              gl={{ antialias: true, powerPreference: "high-performance" }}
            >
              <PerspectiveCamera makeDefault position={[140, 90, 140]} fov={45} near={0.1} far={2000} />
              <Scene />
            </Canvas>
          </WebGLErrorBoundary>
        )}
      </div>

      {/* HUD overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between overflow-hidden">
        <TopNav />
        <div className="flex-1 flex justify-between overflow-hidden">
          <LeftPanel />
          <div className="flex-1" />
          <RightPanel />
        </div>
        <div className="px-3 pb-3 flex items-end gap-3">
          <CameraControls />
          <TimeController />
          <LayerControls />
        </div>
      </div>
    </div>
  );
}
