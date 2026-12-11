import { Suspense } from "react";
import { EffectComposer, Bloom, Vignette, SMAA } from "@react-three/postprocessing";
import { Terrain } from "./Terrain";
import { River } from "./River";
import { Forest } from "./Forest";
import { Villages } from "./Village";
import { IoTStation } from "./IoTStation";
import { Wells, GroundwaterLayer } from "./Wells";
import { Underground } from "./Underground";
import { Weather } from "./Weather";
import { SkyDome, SceneLights } from "./SkyDome";
import { AILayers } from "./AILayers";
import { CameraRig } from "./CameraRig";
import { useTwinStore } from "../state/useTwinStore";

export function Scene() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  return (
    <>
      <color attach="background" args={["#0a1428"]} />
      <fog attach="fog" args={["#a8c4e0", 320, 900]} />
      <SkyDome />
      <SceneLights />
      <CameraRig />
      <Suspense fallback={null}>
        <Terrain />
        <River />
        <Forest />
        <Villages />
        <IoTStation />
        <Wells />
        <GroundwaterLayer />
        <Underground />
        <AILayers />
        <Weather />
      </Suspense>
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.6} luminanceThreshold={0.7} luminanceSmoothing={0.3} mipmapBlur />
        <Vignette eskil={false} offset={0.15} darkness={0.8} />
        <SMAA />
      </EffectComposer>
    </>
  );
}
