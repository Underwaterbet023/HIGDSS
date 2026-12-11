"use client";

import { useMemo } from "react";
import { Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import { useTwinStore } from "../state/useTwinStore";

export function SkyDome() {
  const t = useTwinStore((s) => s.timeOfDay);

  const { sunPos, moonPos, isNight, isGoldenHour, inclination, azimuth } = useMemo(() => {
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const elevation = Math.sin(angle);
    const az = t * Math.PI * 2;
    const dist = 120;

    const ySun = elevation * dist;
    const xSun = Math.cos(az) * dist * 0.6;
    const zSun = Math.sin(az) * dist * 0.6;

    // Moon is exact opposite celestial body
    const xMoon = -xSun;
    const yMoon = -ySun;
    const zMoon = -zSun;

    const night = elevation < -0.05;
    const golden = Math.abs(elevation) < 0.28 && !night;

    return {
      sunPos: [xSun, Math.max(-20, ySun), zSun] as [number, number, number],
      moonPos: [xMoon, Math.max(10, yMoon), zMoon] as [number, number, number],
      isNight: night,
      isGoldenHour: golden,
      inclination: Math.max(0.02, elevation),
      azimuth: az,
    };
  }, [t]);

  return (
    <group>
      {/* Physically-Based Atmospheric Sky Dome Shader */}
      <Sky
        distance={5000}
        sunPosition={isNight ? moonPos : sunPos}
        inclination={inclination}
        azimuth={azimuth / (Math.PI * 2)}
        mieCoefficient={isGoldenHour ? 0.025 : 0.005}
        mieDirectionalG={0.82}
        rayleigh={isNight ? 0.15 : isGoldenHour ? 4.5 : 1.8}
        turbidity={isNight ? 25 : isGoldenHour ? 14 : 6}
      />

      {/* Twinkling Celestial Star Field during Night */}
      {isNight && (
        <Stars
          radius={380}
          depth={80}
          count={6500}
          factor={4.5}
          fade
          speed={0.8}
        />
      )}
    </group>
  );
}

export function SceneLights() {
  const t = useTwinStore((s) => s.timeOfDay);
  const rainfall = useTwinStore((s) => s.rainfallMm);

  const { sunPos, moonPos, isNight, isGoldenHour, sunColor, moonColor, sunIntensity, ambientColor, ambientIntensity } = useMemo(() => {
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const elevation = Math.sin(angle);
    const az = t * Math.PI * 2;
    const dist = 90;

    const ySun = elevation * dist;
    const xSun = Math.cos(az) * dist * 0.65;
    const zSun = Math.sin(az) * dist * 0.65;

    const xMoon = -xSun;
    const yMoon = Math.max(15, -ySun);
    const zMoon = -zSun;

    const night = elevation < -0.05;
    const golden = Math.abs(elevation) < 0.28 && !night;

    // Direct Sunlight Color Palette
    let sColor = new THREE.Color("#fff8ed");
    let sIntensity = Math.max(0, elevation) * 2.5;

    if (golden) {
      sColor = new THREE.Color("#f97316"); // Golden-orange sunset/dawn
      sIntensity *= 1.25;
    }

    if (rainfall > 35) {
      sIntensity *= 0.35; // Storm cloud attenuation
    }

    // Moonlight & Ambient Light Palette
    const mColor = new THREE.Color("#93c5fd"); // Cool silver moonlight
    let aColor = new THREE.Color("#e2e8f0");
    let aIntensity = 0.48;

    if (night) {
      aColor = new THREE.Color("#1e293b"); // Deep indigo ambient fill
      aIntensity = 0.38; // Keeps mountain silhouettes and terrain readable!
    } else if (golden) {
      aColor = new THREE.Color("#f472b6"); // Warm pink twilight fill
      aIntensity = 0.42;
    }

    return {
      sunPos: [xSun, Math.max(5, ySun), zSun] as [number, number, number],
      moonPos: [xMoon, yMoon, zMoon] as [number, number, number],
      isNight: night,
      isGoldenHour: golden,
      sunColor: sColor,
      moonColor: mColor,
      sunIntensity: sIntensity,
      ambientColor: aColor,
      ambientIntensity: aIntensity,
    };
  }, [t, rainfall]);

  return (
    <>
      {/* Ambient Atmospheric Fill Light */}
      <ambientLight intensity={ambientIntensity} color={ambientColor} />

      {/* Primary Directional Sun / Moon Light with Dynamic Shadows */}
      <directionalLight
        position={isNight ? moonPos : sunPos}
        intensity={isNight ? 0.95 : sunIntensity}
        color={isNight ? moonColor : sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-140}
        shadow-camera-right={140}
        shadow-camera-top={140}
        shadow-camera-bottom={-140}
        shadow-camera-near={0.5}
        shadow-camera-far={420}
      />

      {/* Secondary Soft Fill Light for Mountain Slopes */}
      <hemisphereLight
        args={[
          isNight ? "#1e1b4b" : isGoldenHour ? "#fed7aa" : "#e0f2fe",
          isNight ? "#0f172a" : "#334155",
          isNight ? 0.35 : 0.45,
        ]}
      />
    </>
  );
}
