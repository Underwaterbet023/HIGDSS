"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

// Realistic Hydrogeological Strata Layers with realistic soil & rock parameters
const STRATA_LAYERS = [
  { name: "Topsoil & Organic Humus", top: 0.0, bottom: -4.5, color: "#3d2d1d", roughness: 0.95 },
  { name: "Alluvial Clay & Silt Lens", top: -4.5, bottom: -11.0, color: "#7c5535", roughness: 0.90 },
  { name: "Coarse River Sand & Gravel", top: -11.0, bottom: -18.0, color: "#b89355", roughness: 0.85 },
  { name: "Unconfined Water-Bearing Aquifer", top: -18.0, bottom: -28.0, color: "#0284c7", roughness: 0.4, isAquifer: true },
  { name: "Weathered & Fractured Bedrock", top: -28.0, bottom: -38.0, color: "#292d34", roughness: 0.95, isBedrock: true },
];

export function Underground() {
  const showAquifer = useTwinStore((s) => s.layers.aquifer);
  const showGeology = useTwinStore((s) => s.layers.geology);
  const showRecharge = useTwinStore((s) => s.layers.recharge);
  const cameraMode = useTwinStore((s) => s.cameraMode);
  const rainfall = useTwinStore((s) => s.rainfallMm);

  const showCutaway = showGeology || cameraMode === "underground" || cameraMode === "well";
  const size = TERRAIN.size;

  // Animated Groundwater Flow Particles inside Aquifer
  const particleGeo = useMemo(() => {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (size * 0.95);
      positions[i * 3 + 1] = -23.0 + (Math.random() - 0.5) * 7.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * (size * 0.95);
      speeds[i] = 0.8 + Math.random() * 1.8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("speed", new THREE.BufferAttribute(speeds, 1));
    return g;
  }, [size]);

  // Downward Rain Infiltration / Recharge Percolation Particles
  const rechargeGeo = useMemo(() => {
    const count = 600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (size * 0.8);
      positions[i * 3 + 1] = -1.0 - Math.random() * 17.0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * (size * 0.8);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, [size]);

  const particleRef = useRef<THREE.Points>(null);
  const rechargeRef = useRef<THREE.Points>(null);

  useFrame((_, dt) => {
    // Saturated flow through porous media
    if (particleRef.current) {
      const pos = particleRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const speeds = particleRef.current.geometry.attributes.speed as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        x += speeds.getX(i) * dt * 2.2;
        if (x > size * 0.48) x = -size * 0.48;
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    // Rain percolation downward through unsaturated vadose zone
    if (rechargeRef.current) {
      const pos = rechargeRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const rate = 1.2 + (rainfall / 80) * 4.5;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        y -= dt * rate * (0.9 + (i % 4) * 0.1);
        if (y < -23.0) y = -1.0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 3D Hydrogeological Strata Cutaway Block - Seamlessly aligned under full terrain footprint */}
      {showCutaway && (
        <group position={[0, 0, 0]}>
          {STRATA_LAYERS.map((layer) => {
            const thickness = layer.top - layer.bottom;
            const yCenter = (layer.top + layer.bottom) / 2;

            return (
              <mesh key={layer.name} position={[0, yCenter, 0]} receiveShadow castShadow>
                <boxGeometry args={[size, thickness, size]} />
                <meshStandardMaterial
                  color={layer.color}
                  roughness={layer.roughness}
                  metalness={layer.isAquifer ? 0.4 : 0.05}
                  transparent={layer.isAquifer}
                  opacity={layer.isAquifer ? 0.82 : 1.0}
                  emissive={layer.isAquifer ? "#0284c7" : "#000000"}
                  emissiveIntensity={layer.isAquifer ? 0.35 : 0}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Groundwater Saturated Flow Particles */}
      {showAquifer && (
        <points ref={particleRef} geometry={particleGeo}>
          <pointsMaterial
            color="#38bdf8"
            size={0.75}
            transparent
            opacity={0.9}
            sizeAttenuation
            depthWrite={false}
          />
        </points>
      )}

      {/* Downward Percolation / Recharge Particles */}
      {(showRecharge || rainfall > 5) && (
        <points ref={rechargeRef} geometry={rechargeGeo}>
          <pointsMaterial
            color="#7dd3fc"
            size={0.55}
            transparent
            opacity={0.85}
            sizeAttenuation
            depthWrite={false}
          />
        </points>
      )}
    </group>
  );
}
