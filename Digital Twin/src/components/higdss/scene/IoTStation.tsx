import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { HIGDSS_STATION, heightAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

export function IoTStation() {
  const show = useTwinStore((s) => s.layers.sensors);
  const anemoRef = useRef<THREE.Group>(null);
  const led1 = useRef<THREE.MeshStandardMaterial>(null);
  const led2 = useRef<THREE.MeshStandardMaterial>(null);
  const led3 = useRef<THREE.MeshStandardMaterial>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const signalRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (anemoRef.current) anemoRef.current.rotation.y = t * 3;
    if (led1.current) led1.current.emissiveIntensity = (Math.sin(t * 3) + 1) * 1.2;
    if (led2.current) led2.current.emissiveIntensity = (Math.sin(t * 5 + 1) + 1) * 1.2;
    if (led3.current) led3.current.emissiveIntensity = (Math.sin(t * 4 + 2) + 1) * 1.2;
    if (pulseRef.current) {
      const s = ((t * 0.5) % 1);
      pulseRef.current.scale.setScalar(1 + s * 8);
      (pulseRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - s) * 0.5;
    }
    if (signalRef.current) {
      const s = ((t * 0.8 + 0.5) % 1);
      signalRef.current.scale.setScalar(1 + s * 12);
      (signalRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - s) * 0.35;
    }
  });

  const y = heightAt(HIGDSS_STATION.x, HIGDSS_STATION.z);

  if (!show) return null;

  return (
    <group position={[HIGDSS_STATION.x, y, HIGDSS_STATION.z]}>
      {/* Concrete pad */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[4, 0.3, 4]} />
        <meshStandardMaterial color="#9a9a95" roughness={0.9} />
      </mesh>
      {/* Main pole */}
      <mesh position={[0, 3, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.15, 6, 8]} />
        <meshStandardMaterial color="#c8c8c8" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* Battery cabinet */}
      <mesh position={[-1, 0.75, -0.5]} castShadow>
        <boxGeometry args={[0.9, 1.2, 0.6]} />
        <meshStandardMaterial color="#2a3a4a" metalness={0.4} roughness={0.6} />
      </mesh>
      {/* Gateway LEDs on cabinet */}
      <mesh position={[-1.2, 1.2, -0.19]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial ref={led1} color="#0f0" emissive="#0f0" emissiveIntensity={2} />
      </mesh>
      <mesh position={[-1.0, 1.2, -0.19]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial ref={led2} color="#0af" emissive="#0af" emissiveIntensity={2} />
      </mesh>
      <mesh position={[-0.8, 1.2, -0.19]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial ref={led3} color="#fa0" emissive="#fa0" emissiveIntensity={2} />
      </mesh>
      {/* Solar panel */}
      <group position={[0, 4.2, 0]} rotation={[Math.PI / 6, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.4, 0.05, 1.6]} />
          <meshStandardMaterial color="#0a1a3a" metalness={0.6} roughness={0.2} emissive="#001133" emissiveIntensity={0.3} />
        </mesh>
        {/* Cell grid */}
        {[-0.8, -0.4, 0, 0.4, 0.8].map((x, i) => (
          <mesh key={i} position={[x, 0.03, 0]}>
            <boxGeometry args={[0.02, 0.01, 1.5]} />
            <meshStandardMaterial color="#333" />
          </mesh>
        ))}
      </group>
      {/* Anemometer (wind) */}
      <group ref={anemoRef} position={[0, 5.5, 0]}>
        <mesh>
          <cylinderGeometry args={[0.05, 0.05, 0.3, 6]} />
          <meshStandardMaterial color="#eee" metalness={0.8} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh position={[0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.02, 0.02, 0.8, 4]} />
                <meshStandardMaterial color="#ccc" />
              </mesh>
              <mesh position={[0.8, 0, 0]}>
                <sphereGeometry args={[0.12, 12, 12]} />
                <meshStandardMaterial color="#fff" metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
      </group>
      {/* Rain gauge */}
      <mesh position={[0.6, 4.5, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.15, 0.5, 12]} />
        <meshStandardMaterial color="#ddd" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Weather station box */}
      <mesh position={[-0.5, 4.8, 0]} castShadow>
        <boxGeometry args={[0.4, 0.6, 0.3]} />
        <meshStandardMaterial color="#f0f0f0" roughness={0.5} />
      </mesh>
      {/* Camera */}
      <mesh position={[0.4, 5.2, 0.2]} castShadow>
        <boxGeometry args={[0.25, 0.15, 0.35]} />
        <meshStandardMaterial color="#111" metalness={0.4} />
      </mesh>
      {/* LoRa antenna */}
      <mesh position={[0, 7, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 2, 6]} />
        <meshStandardMaterial color="#eee" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 8.1, 0]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshStandardMaterial color="#f00" emissive="#f00" emissiveIntensity={2} />
      </mesh>
      {/* Wireless pulses */}
      <mesh ref={pulseRef} position={[0, 8.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.4, 32]} />
        <meshBasicMaterial color="#4dd0ff" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={signalRef} position={[0, 8.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.35, 32]} />
        <meshBasicMaterial color="#4dd0ff" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      <Html position={[0, 9.5, 0]} center distanceFactor={20} style={{ pointerEvents: "none" }}>
        <div style={{
          background: "rgba(10,20,40,0.85)",
          border: "1px solid rgba(100,200,255,0.6)",
          color: "#dff2ff",
          padding: "6px 10px",
          borderRadius: 6,
          fontSize: 11,
          fontFamily: "ui-sans-serif, system-ui",
          whiteSpace: "nowrap",
          backdropFilter: "blur(6px)",
        }}>
          <div style={{ fontWeight: 700, letterSpacing: 1 }}>HIGDSS STATION</div>
          <div style={{ opacity: 0.7 }}>ID: HG-01 · Online</div>
        </div>
      </Html>
    </group>
  );
}
