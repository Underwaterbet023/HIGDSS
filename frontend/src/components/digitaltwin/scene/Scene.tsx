"use client";

import { Suspense, useMemo } from "react";
import { Terrain } from "./Terrain";
import { DistantEnvironment } from "./DistantEnvironment";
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
  const t = useTwinStore((s) => s.timeOfDay);

  const { fogColor, fogNear, fogFar } = useMemo(() => {
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const elevation = Math.sin(angle);
    const isNight = elevation < -0.05;
    const isGoldenHour = Math.abs(elevation) < 0.28 && !isNight;

    if (isNight) {
      return { fogColor: "#0f172a", fogNear: 220, fogFar: 820 };
    } else if (isGoldenHour) {
      return { fogColor: "#fed7aa", fogNear: 280, fogFar: 900 };
    } else {
      return { fogColor: "#cbd5e1", fogNear: 320, fogFar: 980 };
    }
  }, [t]);

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />
      <SkyDome />
      <SceneLights />
      <CameraRig />
      <Suspense fallback={null}>
        <Terrain />
        <DistantEnvironment />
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
    </>
  );
}
