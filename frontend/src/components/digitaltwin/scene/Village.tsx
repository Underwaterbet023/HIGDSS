"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { VILLAGES, heightAt, riverCenterX, riverWidthAt, riverElevationAt, isPositionSafeForBuilding } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

// -----------------------------------------------------------------------------
// Detailed Himalayan Village House Component
// -----------------------------------------------------------------------------
function House({
  position,
  rotation,
  scale,
  isNight,
}: {
  position: [number, number, number];
  rotation: number;
  scale: number;
  isNight?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      {/* Concrete Foundation Base */}
      <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
        <boxGeometry args={[2.6, 0.4, 2.2]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      
      {/* Plastered Walls */}
      <mesh castShadow receiveShadow position={[0, 1.2, 0]}>
        <boxGeometry args={[2.4, 1.6, 2.0]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
      </mesh>

      {/* Illuminated Night Windows */}
      <mesh position={[0.6, 1.3, 1.01]}>
        <planeGeometry args={[0.5, 0.5]} />
        <meshStandardMaterial
          color={isNight ? "#fef08a" : "#475569"}
          emissive={isNight ? "#fde047" : "#000000"}
          emissiveIntensity={isNight ? 2.2 : 0}
        />
      </mesh>
      <mesh position={[-0.6, 1.3, 1.01]}>
        <planeGeometry args={[0.5, 0.5]} />
        <meshStandardMaterial
          color={isNight ? "#fef08a" : "#475569"}
          emissive={isNight ? "#fde047" : "#000000"}
          emissiveIntensity={isNight ? 2.2 : 0}
        />
      </mesh>

      {/* Pitched Roof (Terra-cotta / Slate Tiles) */}
      <mesh castShadow position={[0, 2.3, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.0, 1.1, 4]} />
        <meshStandardMaterial color="#991b1b" roughness={0.65} />
      </mesh>

      {/* Rooftop Water Tank */}
      <mesh castShadow position={[0.6, 2.9, 0.4]}>
        <cylinderGeometry args={[0.25, 0.25, 0.5, 12]} />
        <meshStandardMaterial color="#0284c7" roughness={0.3} metalness={0.2} />
      </mesh>
    </group>
  );
}

// -----------------------------------------------------------------------------
// Terrain-Aware Village Settlement Generator
// -----------------------------------------------------------------------------
function Village({ x, z, isNight }: { x: number; z: number; isNight?: boolean }) {
  const houses = useMemo(() => {
    const arr: { pos: [number, number, number]; rot: number; scale: number }[] = [];
    let attempts = 0;
    const targetCount = 16;

    // Search around village center for safe elevated ground
    for (let radius = 2; radius < 24 && arr.length < targetCount; radius += 3) {
      for (let angle = 0; angle < Math.PI * 2 && arr.length < targetCount; angle += Math.PI / 4) {
        attempts++;
        if (attempts > 120) break;

        const testX = x + Math.cos(angle) * radius + (Math.random() - 0.5) * 2;
        const testZ = z + Math.sin(angle) * radius + (Math.random() - 0.5) * 2;

        if (isPositionSafeForBuilding(testX, testZ)) {
          const h = heightAt(testX, testZ);
          arr.push({
            pos: [testX, h, testZ],
            rot: Math.random() * Math.PI * 2,
            scale: 0.85 + Math.random() * 0.4,
          });
        }
      }
    }
    return arr;
  }, [x, z]);

  return (
    <group>
      {houses.map((h, i) => (
        <House key={i} position={h.pos} rotation={h.rot} scale={h.scale} isNight={isNight} />
      ))}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Surface-Conforming Asphalt Highway & Painted Road Markings
// -----------------------------------------------------------------------------
function Roads() {
  const { geometry, centerlinePoints } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const minZ = -95;
    const maxZ = 110;
    const steps = 180;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = minZ + t * (maxZ - minZ);
      
      // Highway path running along valley terrace
      const cx = riverCenterX(z);
      const rWidth = riverWidthAt(z);
      
      // Keep road offset on safe terrace beside river
      const side = Math.sin(z * 0.05) > 0 ? 1 : -1;
      const x = cx + (rWidth * 0.9 + 14.0) * side;
      const h = heightAt(x, z);

      pts.push(new THREE.Vector3(x, h + 0.12, z));
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 160, 1.4, 8, false);
    return { geometry: tubeGeo, centerlinePoints: pts };
  }, []);

  return (
    <group>
      {/* Asphalt Highway surface */}
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.82} metalness={0.1} />
      </mesh>

      {/* 3D River Highway Bridge */}
      <RiverBridge />

      {/* Electric Utility Poles along road */}
      <UtilityPoles points={centerlinePoints} />

      {/* Moving Highway Traffic Dots */}
      <HighwayTraffic curvePoints={centerlinePoints} />
    </group>
  );
}

// -----------------------------------------------------------------------------
// 3D Concrete River Bridge Component
// -----------------------------------------------------------------------------
function RiverBridge() {
  const zBridge = 35;
  const rx = riverCenterX(zBridge);
  const rw = riverWidthAt(zBridge);
  const ry = riverElevationAt(zBridge) + 2.8; // Elevated high above water

  return (
    <group position={[rx, ry, zBridge]}>
      {/* Main Reinforced Concrete Bridge Deck */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[rw + 14, 0.8, 4.5]} />
        <meshStandardMaterial color="#64748b" roughness={0.7} />
      </mesh>

      {/* Road Deck Surface */}
      <mesh receiveShadow position={[0, 0.42, 0]}>
        <boxGeometry args={[rw + 13.8, 0.05, 3.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>

      {/* Concrete Support Pillars anchored into riverbed */}
      {[-rw * 0.35, 0, rw * 0.35].map((px, i) => (
        <mesh key={i} position={[px, -1.8, 0]} castShadow>
          <cylinderGeometry args={[0.8, 1.1, 3.8, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>
      ))}

      {/* Safety Guard Rails */}
      {[-2.0, 2.0].map((rz, i) => (
        <group key={i} position={[0, 0.8, rz]}>
          <mesh castShadow>
            <boxGeometry args={[rw + 13.8, 0.5, 0.15]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Electric Utility Poles along Highway
// -----------------------------------------------------------------------------
function UtilityPoles({ points }: { points: THREE.Vector3[] }) {
  const poles = useMemo(() => {
    const list = [];
    for (let i = 5; i < points.length; i += 18) {
      const p = points[i];
      list.push({ x: p.x + 2.2, y: p.y, z: p.z });
    }
    return list;
  }, [points]);

  return (
    <group>
      {poles.map((p, i) => (
        <group key={i} position={[p.x, p.y + 2.5, p.z]}>
          {/* Wooden Pole */}
          <mesh castShadow>
            <cylinderGeometry args={[0.12, 0.16, 5.0, 8]} />
            <meshStandardMaterial color="#451a03" roughness={0.95} />
          </mesh>
          {/* Crossbar */}
          <mesh position={[0, 2.1, 0]}>
            <boxGeometry args={[1.2, 0.1, 0.1]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Moving Traffic Vehicles Component
// -----------------------------------------------------------------------------
function HighwayTraffic({ curvePoints }: { curvePoints: THREE.Vector3[] }) {
  const vehicleRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (vehicleRef.current && curvePoints.length > 2) {
      const t = (clock.getElapsedTime() * 0.08) % 1.0;
      const idx = Math.floor(t * (curvePoints.length - 1));
      const p = curvePoints[idx];
      vehicleRef.current.position.set(p.x, p.y + 0.5, p.z);
    }
  });

  return (
    <group ref={vehicleRef}>
      <mesh castShadow>
        <boxGeometry args={[1.2, 0.6, 2.2]} />
        <meshStandardMaterial color="#0284c7" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Headlights */}
      <mesh position={[0.4, 0.1, 1.1]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh position={[-0.4, 0.1, 1.1]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
    </group>
  );
}

// -----------------------------------------------------------------------------
// Terraced Agricultural Fields
// -----------------------------------------------------------------------------
function Fields() {
  const fields = useMemo(() => {
    const arr: { pos: [number, number, number]; color: string; size: [number, number] }[] = [];
    for (let i = 0; i < 45; i++) {
      const x = -60 + Math.random() * 120;
      const z = 20 + Math.random() * 70;
      if (!isPositionSafeForBuilding(x, z)) continue;

      const h = heightAt(x, z);
      arr.push({
        pos: [x, h + 0.06, z],
        color: ["#a8b45a", "#8fa04a", "#c7c26a", "#7a8e3d", "#5b8c34"][Math.floor(Math.random() * 5)],
        size: [5 + Math.random() * 7, 5 + Math.random() * 7],
      });
    }
    return arr;
  }, []);

  return (
    <group>
      {fields.map((f, i) => (
        <mesh key={i} position={f.pos} rotation={[-Math.PI / 2, 0, Math.random() * 0.5]} receiveShadow>
          <planeGeometry args={f.size} />
          <meshStandardMaterial color={f.color} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

export function Villages() {
  const showVillages = useTwinStore((s) => s.layers.villages);
  const showRoads = useTwinStore((s) => s.layers.roads);
  const showLanduse = useTwinStore((s) => s.layers.landuse) || useTwinStore((s) => s.layers.forest);
  const t = useTwinStore((s) => s.timeOfDay);

  const isNight = useMemo(() => {
    const angle = t * Math.PI * 2 - Math.PI / 2;
    return Math.sin(angle) < -0.05;
  }, [t]);

  return (
    <group>
      {showLanduse && <Fields />}
      {showRoads && <Roads />}
      {showVillages && VILLAGES.map((v) => <Village key={v.name} x={v.x} z={v.z} isNight={isNight} />)}
    </group>
  );
}
