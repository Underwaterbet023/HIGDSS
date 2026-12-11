import { Html } from "@react-three/drei";
import { WELLS, RECHARGE_POND, heightAt, TERRAIN } from "../data/terrainConfig";
import { useTwinStore, deriveMetrics } from "../state/useTwinStore";

export function Wells() {
  const show = useTwinStore((s) => s.layers.wells);
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const year = useTwinStore((s) => s.year);
  const showPond = useTwinStore((s) => s.layers.recharge);
  const metrics = deriveMetrics(rainfall, year);

  return (
    <group>
      {/* Recharge pond */}
      {showPond && (
        <group position={[RECHARGE_POND.x, heightAt(RECHARGE_POND.x, RECHARGE_POND.z), RECHARGE_POND.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
            <circleGeometry args={[RECHARGE_POND.radius, 32]} />
            <meshStandardMaterial color="#2a7ab8" metalness={0.7} roughness={0.15} transparent opacity={0.85} />
          </mesh>
          <Html position={[0, 3, 0]} center distanceFactor={22} style={{ pointerEvents: "none" }}>
            <div style={hudLabel}>RECHARGE POND<br /><span style={{ opacity: 0.7 }}>18,700 m³</span></div>
          </Html>
        </group>
      )}

      {/* Observation wells */}
      {show && WELLS.map((w) => {
        const surface = heightAt(w.x, w.z);
        const waterY = surface - metrics.groundwaterLevel;
        return (
          <group key={w.name} position={[w.x, 0, w.z]}>
            {/* Well casing */}
            <mesh position={[0, surface + 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.35, 0.8, 12]} />
              <meshStandardMaterial color="#555" metalness={0.5} roughness={0.5} />
            </mesh>
            {/* Cap */}
            <mesh position={[0, surface + 0.85, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.1, 12]} />
              <meshStandardMaterial color="#e0301e" metalness={0.4} />
            </mesh>
            {/* Well shaft (transparent) going down */}
            <mesh position={[0, surface - w.depth / 2, 0]}>
              <cylinderGeometry args={[0.22, 0.22, w.depth, 8]} />
              <meshStandardMaterial color="#4dd0ff" transparent opacity={0.25} />
            </mesh>
            {/* Water column */}
            <mesh position={[0, waterY - (surface - waterY - w.depth) / 2 - w.depth / 2 + (surface - waterY) / 2, 0]}>
              <cylinderGeometry args={[0.2, 0.2, w.depth - metrics.groundwaterLevel, 8]} />
              <meshStandardMaterial color="#1e88e5" transparent opacity={0.7} emissive="#0044aa" emissiveIntensity={0.4} />
            </mesh>
            <Html position={[0, surface + 2, 0]} center distanceFactor={20} style={{ pointerEvents: "none" }}>
              <div style={hudLabel}>{w.name}<br /><span style={{ opacity: 0.7 }}>{metrics.groundwaterLevel.toFixed(2)} m BGL</span></div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

const hudLabel: React.CSSProperties = {
  background: "rgba(10,20,40,0.82)",
  border: "1px solid rgba(100,200,255,0.4)",
  color: "#dff2ff",
  padding: "4px 8px",
  borderRadius: 5,
  fontSize: 10,
  fontFamily: "ui-sans-serif, system-ui",
  whiteSpace: "nowrap",
  textAlign: "center",
  backdropFilter: "blur(6px)",
};

// Groundwater plane visualization
export function GroundwaterLayer() {
  const show = useTwinStore((s) => s.layers.groundwater);
  const showPred = useTwinStore((s) => s.layers.prediction);
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const year = useTwinStore((s) => s.year);
  const m = deriveMetrics(rainfall, year);

  if (!show && !showPred) return null;

  const size = TERRAIN.size * 0.9;
  return (
    <group>
      {show && (
        <mesh position={[0, -m.groundwaterLevel + 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[size, size]} />
          <meshStandardMaterial color="#4dd0ff" transparent opacity={0.28} emissive="#003366" emissiveIntensity={0.5} />
        </mesh>
      )}
      {showPred && [30, 90, 180].map((days, i) => {
        const rise = days * 0.004;
        return (
          <mesh key={days} position={[0, -m.groundwaterLevel + 2 + rise, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[size * (1 - i * 0.05), size * (1 - i * 0.05)]} />
            <meshBasicMaterial color={i === 0 ? "#7fd" : i === 1 ? "#5cf" : "#39c"} transparent opacity={0.12} />
          </mesh>
        );
      })}
    </group>
  );
}
