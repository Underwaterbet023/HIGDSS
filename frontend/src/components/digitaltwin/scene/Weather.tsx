"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN, heightAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

// -----------------------------------------------------------------------------
// Volumetric Atmospheric Cloud Cluster Component
// -----------------------------------------------------------------------------
function CloudMass({ position, scale, color, opacity }: {
  position: [number, number, number];
  scale: [number, number, number];
  color: THREE.Color;
  opacity: number;
}) {
  const blobs = useMemo(() => {
    return [
      { offset: [0, 0, 0] as [number, number, number], r: 1.0 },
      { offset: [0.8, 0.2, 0.4] as [number, number, number], r: 0.75 },
      { offset: [-0.9, -0.1, -0.3] as [number, number, number], r: 0.8 },
      { offset: [0.3, 0.4, -0.6] as [number, number, number], r: 0.65 },
      { offset: [-0.4, 0.3, 0.5] as [number, number, number], r: 0.7 },
      { offset: [1.2, -0.2, -0.2] as [number, number, number], r: 0.55 },
    ];
  }, []);

  return (
    <group position={position} scale={scale}>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.offset}>
          <sphereGeometry args={[b.r, 16, 16]} />
          <meshStandardMaterial
            color={color}
            transparent
            opacity={opacity}
            roughness={0.95}
            metalness={0.0}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export function Weather() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const timeOfDay = useTwinStore((s) => s.timeOfDay);
  const showRadar = useTwinStore((s) => s.layers.rainfallRadar);

  const rainRef = useRef<THREE.Points>(null);
  const splashRef = useRef<THREE.Points>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.PointLight>(null);

  // Volumetric cloud cluster data
  const cloudClusters = useMemo(() => {
    const list = [];
    const count = 14;
    for (let i = 0; i < count; i++) {
      list.push({
        x: (Math.random() - 0.5) * TERRAIN.size * 0.9,
        y: 42 + Math.random() * 14,
        z: (Math.random() - 0.5) * TERRAIN.size * 0.9,
        scale: [12 + Math.random() * 10, 4 + Math.random() * 3, 10 + Math.random() * 8] as [number, number, number],
      });
    }
    return list;
  }, []);

  // Directional rain drop geometry
  const rainGeo = useMemo(() => {
    const count = 8000;
    const positions = new Float32Array(count * 3);
    const s = TERRAIN.size;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * s;
      positions[i * 3 + 1] = Math.random() * 65;
      positions[i * 3 + 2] = (Math.random() - 0.5) * s;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  // Ground splash particles
  const splashGeo = useMemo(() => {
    const count = 900;
    const positions = new Float32Array(count * 3);
    const s = TERRAIN.size;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * s;
      const z = (Math.random() - 0.5) * s;
      const y = heightAt(x, z) + 0.15;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  // Dynamic cloud color based on sun timeOfDay & rainfall
  const cloudColor = useMemo(() => {
    const c = new THREE.Color("#f8fafc");
    if (rainfall > 35) {
      c.set("#334155"); // Dark monsoon storm
    } else if (timeOfDay < 0.22 || timeOfDay > 0.78) {
      c.set("#fb923c"); // Sunset/dawn golden hour
    } else {
      c.set("#f8fafc"); // Daytime white
    }
    return c;
  }, [timeOfDay, rainfall]);

  useFrame((_, dt) => {
    const intensity = rainfall / 80;

    // Wind drift for volumetric cloud layer
    if (cloudGroupRef.current) {
      cloudGroupRef.current.position.x += dt * (1.2 + intensity * 2.5);
      if (cloudGroupRef.current.position.x > TERRAIN.size * 0.5) {
        cloudGroupRef.current.position.x = -TERRAIN.size * 0.5;
      }
    }

    // Directional rain movement
    if (rainRef.current && intensity > 0.02) {
      const pos = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const speed = 48 + intensity * 48;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);

        y -= dt * speed;
        x -= dt * 4.5;

        if (y < 0) {
          y = 65;
          x = (Math.random() - 0.5) * TERRAIN.size;
        }
        pos.setX(i, x);
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Ground splash animation
    if (splashRef.current && intensity > 0.1) {
      const pos = splashRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        y += (Math.random() - 0.5) * 0.25;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Lightning flashes during heavy storm
    if (flashRef.current && intensity > 0.6) {
      flashRef.current.intensity = Math.random() < 0.015 ? 14 : Math.max(0, flashRef.current.intensity - dt * 30);
    } else if (flashRef.current) {
      flashRef.current.intensity = 0;
    }
  });

  const cloudOpacity = Math.min(0.85, 0.45 + (rainfall / 80) * 0.4);

  return (
    <group>
      {/* Volumetric Layered Cloud Clusters */}
      <group ref={cloudGroupRef}>
        {cloudClusters.map((c, i) => (
          <CloudMass
            key={i}
            position={[c.x, c.y, c.z]}
            scale={c.scale}
            color={cloudColor}
            opacity={cloudOpacity}
          />
        ))}
      </group>

      {/* Directional Rain Streaks */}
      {rainfall > 2 && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial
            color="#93c5fd"
            size={0.22}
            transparent
            opacity={Math.min(0.85, 0.35 + (rainfall / 60) * 0.5)}
            sizeAttenuation
          />
        </points>
      )}

      {/* Ground Rain Splash Particles */}
      {rainfall > 10 && (
        <points ref={splashRef} geometry={splashGeo}>
          <pointsMaterial
            color="#e0f2fe"
            size={0.35}
            transparent
            opacity={0.65}
            sizeAttenuation
            depthWrite={false}
          />
        </points>
      )}

      {/* Storm Lightning Flash */}
      <pointLight ref={flashRef} position={[0, 65, 0]} color="#e0f2fe" intensity={0} distance={450} />

      {/* Radar Overlay */}
      {showRadar && (
        <mesh position={[0, 52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[TERRAIN.size * 1.1, TERRAIN.size * 1.1, 32, 32]} />
          <meshBasicMaterial color="#0284c7" transparent opacity={0.18} wireframe />
        </mesh>
      )}
    </group>
  );
}
