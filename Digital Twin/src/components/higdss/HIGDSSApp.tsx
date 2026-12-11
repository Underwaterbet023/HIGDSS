import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Scene } from "./scene/Scene";
import { TopNav } from "./hud/TopNav";
import { LeftPanel } from "./hud/LeftPanel";
import { RightPanel } from "./hud/RightPanel";
import { CameraControls } from "./hud/CameraControls";
import { TimeController } from "./hud/TimeController";
import { LayerControls } from "./hud/LayerControls";

export function HIGDSSApp() {
  return (
    <div className="fixed inset-0 bg-slate-950 text-cyan-50 overflow-hidden">
      {/* 3D Canvas fills entire screen */}
      <div className="absolute inset-0">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <PerspectiveCamera makeDefault position={[140, 90, 140]} fov={45} near={0.1} far={2000} />
          <Scene />
        </Canvas>
      </div>

      {/* HUD overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col">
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
