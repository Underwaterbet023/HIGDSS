import { useMemo } from "react";
import { Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import { useTwinStore } from "../state/useTwinStore";

export function SkyDome() {
  const t = useTwinStore((s) => s.timeOfDay);

  // t=0: dawn, 0.25: morning, 0.5: noon, 0.75: sunset, 1: dawn again
  const { sunPosition, isNight, azimuth } = useMemo(() => {
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const elevation = Math.sin(angle);
    const az = t * Math.PI * 2;
    const dist = 100;
    const y = elevation * dist;
    const x = Math.cos(az) * dist * 0.6;
    const z = Math.sin(az) * dist * 0.6;
    return {
      sunPosition: [x, Math.max(-20, y), z] as [number, number, number],
      isNight: elevation < -0.05,
      azimuth: az,
    };
  }, [t]);

  const inclination = Math.max(0.02, Math.sin(t * Math.PI * 2 - Math.PI / 2));

  return (
    <group>
      <Sky
        distance={4500}
        sunPosition={sunPosition}
        inclination={inclination}
        azimuth={azimuth / (Math.PI * 2)}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
        rayleigh={isNight ? 0.2 : 2}
        turbidity={isNight ? 20 : 8}
      />
      {isNight && <Stars radius={300} depth={60} count={5000} factor={4} fade speed={0.5} />}
    </group>
  );
}

export function SceneLights() {
  const t = useTwinStore((s) => s.timeOfDay);
  const rainfall = useTwinStore((s) => s.rainfallMm);

  const elevation = Math.sin(t * Math.PI * 2 - Math.PI / 2);
  const isNight = elevation < -0.05;
  const sunIntensity = Math.max(0.05, elevation) * (1 - rainfall / 200);

  // Sun color shifts warm at low sun
  const warmth = 1 - Math.max(0, elevation);
  const sunColor = new THREE.Color().setHSL(0.08 + warmth * 0.03, 0.5 + warmth * 0.5, 0.6);

  const az = t * Math.PI * 2;
  const dist = 80;
  const sunPos: [number, number, number] = [
    Math.cos(az) * dist * 0.6,
    Math.max(5, elevation * dist),
    Math.sin(az) * dist * 0.6,
  ];

  return (
    <>
      <ambientLight intensity={isNight ? 0.15 : 0.35} color={isNight ? "#4060a0" : "#ffffff"} />
      <directionalLight
        position={sunPos}
        intensity={sunIntensity * 2.5}
        color={sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-140}
        shadow-camera-right={140}
        shadow-camera-top={140}
        shadow-camera-bottom={-140}
        shadow-camera-near={0.5}
        shadow-camera-far={400}
      />
      {isNight && <pointLight position={[0, 60, 0]} intensity={0.4} color="#a0c0ff" distance={300} />}
    </>
  );
}
