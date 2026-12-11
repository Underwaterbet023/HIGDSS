import { useMemo } from "react";
import * as THREE from "three";
import { VILLAGES, heightAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

function House({
  position,
  rotation,
  scale,
}: {
  position: [number, number, number];
  rotation: number;
  scale: number;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      {/* Base */}
      <mesh castShadow receiveShadow position={[0, 0.8, 0]}>
        <boxGeometry args={[2.4, 1.6, 2]} />
        <meshStandardMaterial color="#d8c9a8" roughness={0.9} />
      </mesh>
      {/* Roof */}
      <mesh castShadow position={[0, 1.9, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.9, 1.1, 4]} />
        <meshStandardMaterial color="#8b3a2a" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Village({ x, z }: { x: number; z: number }) {
  const houses = useMemo(() => {
    const arr: { pos: [number, number, number]; rot: number; scale: number }[] = [];
    const count = 14 + Math.floor(Math.random() * 8);
    for (let i = 0; i < count; i++) {
      const dx = (Math.random() - 0.5) * 20;
      const dz = (Math.random() - 0.5) * 20;
      const wx = x + dx;
      const wz = z + dz;
      const h = heightAt(wx, wz);
      arr.push({
        pos: [wx, h, wz],
        rot: Math.random() * Math.PI * 2,
        scale: 0.8 + Math.random() * 0.6,
      });
    }
    return arr;
  }, [x, z]);

  return (
    <group>
      {houses.map((h, i) => (
        <House key={i} position={h.pos} rotation={h.rot} scale={h.scale} />
      ))}
    </group>
  );
}

// Roads - simple extruded ribbon
function Roads() {
  const geometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < 60; i++) {
      const t = i / 60;
      const z = -80 + t * 160;
      const x = Math.sin(t * 3) * 30 + 10;
      const y = heightAt(x, z) + 0.15;
      points.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const shape = new THREE.Shape();
    shape.moveTo(-1.2, 0);
    shape.lineTo(1.2, 0);
    shape.lineTo(1.2, 0.05);
    shape.lineTo(-1.2, 0.05);
    return new THREE.TubeGeometry(curve, 80, 1.5, 4, false);
  }, []);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#2a2a2a" roughness={0.95} />
    </mesh>
  );
}

// Agricultural fields
function Fields() {
  const fields = useMemo(() => {
    const arr: { pos: [number, number, number]; color: string; size: [number, number] }[] = [];
    for (let i = 0; i < 40; i++) {
      const x = -40 + Math.random() * 80;
      const z = 30 + Math.random() * 60;
      const h = heightAt(x, z);
      if (h > 5 || h < -1) continue;
      arr.push({
        pos: [x, h + 0.05, z],
        color: ["#a8b45a", "#8fa04a", "#c7c26a", "#7a8e3d"][Math.floor(Math.random() * 4)],
        size: [4 + Math.random() * 6, 4 + Math.random() * 6],
      });
    }
    return arr;
  }, []);
  return (
    <group>
      {fields.map((f, i) => (
        <mesh key={i} position={f.pos} rotation={[-Math.PI / 2, 0, Math.random()]} receiveShadow>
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
  return (
    <group>
      {showLanduse && <Fields />}
      {showRoads && <Roads />}
      {showVillages && VILLAGES.map((v) => <Village key={v.name} x={v.x} z={v.z} />)}
    </group>
  );
}
