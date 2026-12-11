"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { WELLS, RECHARGE_POND, heightAt, TERRAIN } from "../data/terrainConfig";
import { useTwinStore, deriveMetrics } from "../state/useTwinStore";

// -----------------------------------------------------------------------------
// Scientific Telemetry Station & Subsurface Well Component
// Built based on official hydrogeological engineering reference model
// -----------------------------------------------------------------------------
function MonitoringWellStation({
  x,
  z,
  name,
  depth,
  groundwaterLevel,
}: {
  x: number;
  z: number;
  name: string;
  depth: number;
  groundwaterLevel: number;
}) {
  const surfaceY = heightAt(x, z);
  const casingDepth = depth; // Terminates within unconfined aquifer
  const waterY = surfaceY - groundwaterLevel;
  const waterColumnHeight = Math.max(1.2, casingDepth - groundwaterLevel);

  const signalRef = useRef<THREE.Mesh>(null);
  const ledRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (signalRef.current) {
      const s = (t * 0.7) % 1.0;
      signalRef.current.scale.setScalar(1.0 + s * 4.5);
      (signalRef.current.material as THREE.MeshBasicMaterial).opacity = (1.0 - s) * 0.6;
    }
    if (ledRef.current) {
      ledRef.current.opacity = Math.sin(t * 4) > 0 ? 1.0 : 0.2;
    }
  });

  return (
    <group position={[x, 0, z]}>
      {/* ===================================================================== */}
      {/* 1. ABOVE-GROUND TELEMETRY & SENSOR ENCLOSURE                          */}
      {/* ===================================================================== */}
      
      {/* Heavy Reinforced Concrete Base Foundation Collar Ring */}
      <mesh position={[0, surfaceY + 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.3, 0.5, 24]} />
        <meshStandardMaterial color="#64748b" roughness={0.9} />
      </mesh>

      {/* Primary Steel Mounting Mast */}
      <mesh position={[0, surfaceY + 2.8, -0.2]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 5.0, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Weatherproof Telemetry Enclosure Cabinet (HIGDSS Branded) */}
      <group position={[0, surfaceY + 2.2, -0.2]}>
        {/* Enclosure Box */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.5, 0.7]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.2} roughness={0.3} />
        </mesh>
        
        {/* HIGDSS Blue Water Drop Logo Badge */}
        <mesh position={[0, 0.2, 0.36]}>
          <boxGeometry args={[0.6, 0.4, 0.02]} />
          <meshStandardMaterial color="#0284c7" emissive="#0284c7" emissiveIntensity={0.4} />
        </mesh>
        
        {/* Green Status LED */}
        <mesh position={[0.4, 0.5, 0.36]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial ref={ledRef} color="#10b981" transparent opacity={1} />
        </mesh>

        {/* Door Latch Details */}
        <mesh position={[-0.52, 0, 0]}>
          <boxGeometry args={[0.04, 0.6, 0.1]} />
          <meshStandardMaterial color="#475569" metalness={0.9} />
        </mesh>
      </group>

      {/* Solar Panel Power Assembly */}
      <group position={[-0.4, surfaceY + 4.2, -0.2]} rotation={[0.4, 0, -0.2]}>
        {/* Panel Frame */}
        <mesh castShadow>
          <boxGeometry args={[1.6, 0.05, 1.2]} />
          <meshStandardMaterial color="#334155" metalness={0.8} />
        </mesh>
        {/* Photovoltaic Glass Surface */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[1.5, 0.02, 1.1]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.15} emissive="#001e4d" emissiveIntensity={0.3} />
        </mesh>
        {/* Grid Cell Lines */}
        {[-0.5, 0, 0.5].map((gx, i) => (
          <mesh key={i} position={[gx, 0.04, 0]}>
            <boxGeometry args={[0.02, 0.01, 1.1]} />
            <meshBasicMaterial color="#94a3b8" />
          </mesh>
        ))}
      </group>

      {/* Multi-Element Telemetry Antenna Mast */}
      <group position={[0.4, surfaceY + 4.8, -0.2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.03, 0.04, 2.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Multi-Ring Element Stack */}
        {[0.6, 0.8, 1.0, 1.2].map((ry, i) => (
          <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.02, 8, 16]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.95} />
          </mesh>
        ))}

        {/* Animated Wireless Pulse Ring */}
        <mesh ref={signalRef} position={[0, 1.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 0.45, 32]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Conduit Power Cables & Signal Wires from Cabinet down into Base */}
      {[-0.2, -0.07, 0.07, 0.2].map((cx, i) => (
        <mesh key={i} position={[cx, surfaceY + 1.1, -0.2]}>
          <cylinderGeometry args={[0.03, 0.03, 1.2, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
      ))}

      {/* ===================================================================== */}
      {/* 2. SUBSURFACE BOREHOLE & TRANSDUCER ASSEMBLY                          */}
      {/* ===================================================================== */}

      {/* Transparent Glass / PVC Outer Observation Casing */}
      <mesh position={[0, surfaceY - casingDepth / 2, 0]}>
        <cylinderGeometry args={[0.75, 0.75, casingDepth, 24, 1, true]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={0.35}
          metalness={0.1}
          roughness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Central Transducer Drop Pipe */}
      <mesh position={[0, surfaceY - casingDepth / 2, 0]}>
        <cylinderGeometry args={[0.12, 0.12, casingDepth, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Internal Liquid Column Inside Borehole */}
      <mesh position={[0, waterY - waterColumnHeight / 2, 0]}>
        <cylinderGeometry args={[0.72, 0.72, waterColumnHeight, 24]} />
        <meshStandardMaterial
          color="#00e5ff"
          emissive="#0066aa"
          emissiveIntensity={0.65}
          transparent
          opacity={0.82}
          roughness={0.1}
        />
      </mesh>

      {/* Water Level Reflective Indicator Discs */}
      {[0, -0.8, -1.6].map((dy, i) => (
        <mesh key={i} position={[0, waterY + dy, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.13, 0.74, 32]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.7 - i * 0.15} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Slotted Well Intake Screen & Filter Pack at Borehole Base */}
      <mesh position={[0, surfaceY - casingDepth + 1.2, 0]}>
        <cylinderGeometry args={[0.76, 0.76, 2.4, 24, 1, true]} />
        <meshStandardMaterial color="#94a3b8" wireframe metalness={0.9} roughness={0.2} side={THREE.DoubleSide} />
      </mesh>

      {/* Gravel Filter Pack Outer Ring */}
      <mesh position={[0, surfaceY - casingDepth + 1.2, 0]}>
        <cylinderGeometry args={[0.88, 0.88, 2.5, 16, 1, true]} />
        <meshStandardMaterial color="#b89355" roughness={0.95} transparent opacity={0.6} />
      </mesh>

      {/* Surface Telemetry HUD Label */}
      <Html position={[0, surfaceY + 5.5, 0]} center distanceFactor={20} style={{ pointerEvents: "none" }}>
        <div style={hudLabel}>
          <div style={{ fontWeight: 800, color: "#38bdf8", letterSpacing: "0.5px" }}>{name} TELEMETRY</div>
          <div style={{ color: "#ffffff", fontWeight: 700, fontSize: 11 }}>Depth: {groundwaterLevel.toFixed(2)} m BGL</div>
          <div style={{ opacity: 0.7, fontSize: 8, color: "#34d399" }}>Status: Active Transducer</div>
        </div>
      </Html>

      {/* Subterranean Hydrogeology Card */}
      <Html position={[2.8, surfaceY - 14, 0]} center distanceFactor={18} style={{ pointerEvents: "none" }}>
        <div style={strataCard}>
          <div style={{ fontWeight: 800, color: "#38bdf8" }}>HYDROGEOLOGY</div>
          <div style={{ color: "#e2e8f0" }}>• Topsoil: 0 - 4.5 m</div>
          <div style={{ color: "#fbbf24" }}>• Clay Lens: 4.5 - 11 m</div>
          <div style={{ color: "#34d399" }}>• Main Aquifer: 11 - 28 m</div>
          <div style={{ color: "#94a3b8" }}>• Fractured Bedrock: 28 m+</div>
        </div>
      </Html>
    </group>
  );
}

export function Wells() {
  const show = useTwinStore((s) => s.layers.wells);
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const year = useTwinStore((s) => s.year);
  const showPond = useTwinStore((s) => s.layers.recharge);
  const metrics = deriveMetrics(rainfall, year);

  return (
    <group>
      {/* Managed Aquifer Recharge Basin */}
      {showPond && (
        <group position={[RECHARGE_POND.x, heightAt(RECHARGE_POND.x, RECHARGE_POND.z), RECHARGE_POND.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
            <circleGeometry args={[RECHARGE_POND.radius, 32]} />
            <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.15} transparent opacity={0.88} />
          </mesh>
          <Html position={[0, 3.5, 0]} center distanceFactor={22} style={{ pointerEvents: "none" }}>
            <div style={hudLabel}>
              <div style={{ fontWeight: 800, color: "#7dd3fc" }}>RECHARGE BASIN</div>
              <div style={{ opacity: 0.8, fontSize: 9 }}>Vol: 18,700 m³ · Active Infiltration</div>
            </div>
          </Html>
        </group>
      )}

      {/* Scientific Hydrogeological Telemetry Wells */}
      {show && WELLS.map((w) => (
        <MonitoringWellStation
          key={w.name}
          x={w.x}
          z={w.z}
          name={w.name}
          depth={w.depth}
          groundwaterLevel={metrics.groundwaterLevel}
        />
      ))}
    </group>
  );
}

const hudLabel: React.CSSProperties = {
  background: "rgba(2, 6, 23, 0.88)",
  border: "1px solid rgba(56, 189, 248, 0.5)",
  color: "#f8fafc",
  padding: "6px 10px",
  borderRadius: "8px",
  fontSize: 10,
  fontFamily: "ui-sans-serif, system-ui",
  whiteSpace: "nowrap",
  textAlign: "center",
  boxShadow: "0 10px 25px -5px rgba(2, 6, 23, 0.8)",
  backdropFilter: "blur(8px)",
};

const strataCard: React.CSSProperties = {
  background: "rgba(15, 23, 42, 0.90)",
  border: "1px solid rgba(56, 189, 248, 0.4)",
  color: "#f8fafc",
  padding: "6px 10px",
  borderRadius: "8px",
  fontSize: 9,
  fontFamily: "ui-sans-serif, system-ui",
  whiteSpace: "nowrap",
  boxShadow: "0 10px 20px rgba(0, 0, 0, 0.5)",
  backdropFilter: "blur(8px)",
};

export function GroundwaterLayer() {
  const show = useTwinStore((s) => s.layers.groundwater);
  const showPred = useTwinStore((s) => s.layers.prediction);
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const year = useTwinStore((s) => s.year);
  const m = deriveMetrics(rainfall, year);

  if (!show && !showPred) return null;

  const size = TERRAIN.size * 0.95;
  return (
    <group>
      {show && (
        <mesh position={[0, -m.groundwaterLevel + 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[size, size]} />
          <meshStandardMaterial color="#00d4ff" transparent opacity={0.35} emissive="#0044aa" emissiveIntensity={0.6} metalness={0.5} roughness={0.1} />
        </mesh>
      )}
      {showPred && [30, 90, 180].map((days, i) => {
        const rise = days * 0.004;
        return (
          <mesh key={days} position={[0, -m.groundwaterLevel + 2 + rise, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[size * (1 - i * 0.05), size * (1 - i * 0.05)]} />
            <meshBasicMaterial color={i === 0 ? "#34d399" : i === 1 ? "#38bdf8" : "#818cf8"} transparent opacity={0.15} />
          </mesh>
        );
      })}
    </group>
  );
}
