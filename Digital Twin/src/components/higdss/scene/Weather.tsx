import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Cloud, Clouds } from "@react-three/drei";
import { TERRAIN } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

export function Weather() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const showRadar = useTwinStore((s) => s.layers.rainfallRadar);

  const rainRef = useRef<THREE.Points>(null);
  const flashRef = useRef<THREE.PointLight>(null);

  const rainGeo = useMemo(() => {
    const count = 6000;
    const positions = new Float32Array(count * 3);
    const s = TERRAIN.size;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * s;
      positions[i * 3 + 1] = Math.random() * 60;
      positions[i * 3 + 2] = (Math.random() - 0.5) * s;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  useFrame((_, dt) => {
    const intensity = rainfall / 80;
    if (rainRef.current && intensity > 0.05) {
      const pos = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const speed = 40 + intensity * 40;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        y -= dt * speed;
        if (y < 0) y = 60;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
    if (flashRef.current && intensity > 0.6) {
      // random lightning
      flashRef.current.intensity = Math.random() < 0.01 ? 8 : Math.max(0, flashRef.current.intensity - dt * 20);
    } else if (flashRef.current) {
      flashRef.current.intensity = 0;
    }
  });

  const cloudCount = Math.max(4, Math.floor(4 + rainfall / 10));

  return (
    <group>
      {/* Clouds */}
      <Clouds material={THREE.MeshBasicMaterial}>
        {Array.from({ length: cloudCount }).map((_, i) => (
          <Cloud
            key={i}
            seed={i + 1}
            position={[
              (Math.random() - 0.5) * TERRAIN.size,
              45 + Math.random() * 15,
              (Math.random() - 0.5) * TERRAIN.size,
            ]}
            speed={0.1 + rainfall / 200}
            opacity={0.5 + (rainfall / 80) * 0.35}
            volume={20 + rainfall / 3}
            color={rainfall > 40 ? "#5a6070" : "#ffffff"}
            fade={100}
          />
        ))}
      </Clouds>

      {/* Rain */}
      {rainfall > 4 && (
        <points ref={rainRef} geometry={rainGeo}>
          <pointsMaterial
            color="#a8d0ff"
            size={0.18}
            transparent
            opacity={Math.min(0.8, rainfall / 60)}
            sizeAttenuation
          />
        </points>
      )}

      {/* Lightning */}
      <pointLight ref={flashRef} position={[20, 60, 0]} color="#e8f0ff" intensity={0} distance={300} />

      {/* Rainfall radar plane overlay */}
      {showRadar && (
        <mesh position={[0, 55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[TERRAIN.size * 1.2, TERRAIN.size * 1.2, 32, 32]} />
          <meshBasicMaterial color="#00d4ff" transparent opacity={0.15} wireframe />
        </mesh>
      )}
    </group>
  );
}
