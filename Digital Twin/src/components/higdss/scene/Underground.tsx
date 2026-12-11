import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

const LAYERS = [
  { name: "Top Soil", top: 0, bottom: -3, color: "#4a3a24" },
  { name: "Clayey Layer", top: -3, bottom: -7, color: "#8a6a44" },
  { name: "Sandy Layer", top: -7, bottom: -12, color: "#c9a86a" },
  { name: "Weathered Zone", top: -12, bottom: -16, color: "#a68858" },
  { name: "Aquifer", top: -16, bottom: -22, color: "#2a5f8a" },
  { name: "Fractured Rock", top: -22, bottom: -26, color: "#5a5a5a" },
  { name: "Bedrock", top: -26, bottom: -30, color: "#2a2a2a" },
];

export function Underground() {
  const showAquifer = useTwinStore((s) => s.layers.aquifer);
  const showRecharge = useTwinStore((s) => s.layers.recharge);

  const size = TERRAIN.size;

  // Aquifer particles
  const particleGeo = useMemo(() => {
    const count = 800;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * size;
      positions[i * 3 + 1] = -19 + (Math.random() - 0.5) * 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * size;
      speeds[i] = 0.5 + Math.random() * 1.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("speed", new THREE.BufferAttribute(speeds, 1));
    return g;
  }, [size]);

  const particleRef = useRef<THREE.Points>(null);
  const rechargeRef = useRef<THREE.Points>(null);

  // Recharge particles - flowing down from surface into aquifer
  const rechargeGeo = useMemo(() => {
    const count = 300;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 55 + (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = -Math.random() * 22;
      positions[i * 3 + 2] = 30 + (Math.random() - 0.5) * 12;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  const rainfall = useTwinStore((s) => s.rainfallMm);

  useFrame((_, dt) => {
    if (particleRef.current) {
      const pos = particleRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const speeds = particleRef.current.geometry.attributes.speed as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        x += speeds.getX(i) * dt * 2;
        if (x > size / 2) x = -size / 2;
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
    if (rechargeRef.current) {
      const pos = rechargeRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const rate = 0.5 + (rainfall / 80) * 3;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        y -= dt * rate * (0.8 + (i % 5) * 0.1);
        if (y < -22) y = 0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Geological layers - back half only (cutaway) */}
      {LAYERS.map((l, i) => {
        const thickness = l.top - l.bottom;
        const yCenter = (l.top + l.bottom) / 2;
        const isAquifer = l.name === "Aquifer";
        return (
          <mesh key={l.name} position={[0, yCenter, -size / 4]} receiveShadow>
            <boxGeometry args={[size, thickness, size / 2]} />
            <meshStandardMaterial
              color={l.color}
              roughness={0.95}
              transparent={isAquifer}
              opacity={isAquifer ? 0.85 : 1}
              emissive={isAquifer ? "#001a33" : "#000"}
              emissiveIntensity={isAquifer ? 0.4 : 0}
            />
          </mesh>
        );
      })}

      {/* Aquifer particles */}
      {showAquifer && (
        <points ref={particleRef} geometry={particleGeo}>
          <pointsMaterial
            color="#5cdfff"
            size={0.6}
            transparent
            opacity={0.9}
            sizeAttenuation
            depthWrite={false}
          />
        </points>
      )}

      {/* Recharge particles */}
      {showRecharge && (
        <points ref={rechargeRef} geometry={rechargeGeo}>
          <pointsMaterial
            color="#7fdfff"
            size={0.5}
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
