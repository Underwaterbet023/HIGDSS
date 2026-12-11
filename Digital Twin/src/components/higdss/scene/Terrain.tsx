import { useMemo } from "react";
import * as THREE from "three";
import { TERRAIN, heightAt, biomeAt, BIOME_COLORS } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

export function Terrain() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const showTerrain = useTwinStore((s) => s.layers.terrain);
  const showSatellite = useTwinStore((s) => s.layers.satellite);

  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(
      TERRAIN.size,
      TERRAIN.size,
      TERRAIN.segments,
      TERRAIN.segments,
    );
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      const b = biomeAt(x, z, h);
      const [r, gr, bl] = BIOME_COLORS[b];
      // slight noise variation
      const jitter = (Math.sin(x * 0.31 + z * 0.27) + 1) * 0.05;
      colors[i * 3] = r + jitter * 0.3;
      colors[i * 3 + 1] = gr + jitter * 0.3;
      colors[i * 3 + 2] = bl + jitter * 0.2;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  if (!showTerrain) return null;

  const wetness = Math.min(1, rainfall / 60);
  const roughness = 0.95 - wetness * 0.35;

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        roughness={roughness}
        metalness={0.02}
        flatShading={false}
        envMapIntensity={showSatellite ? 0.9 : 0.6}
      />
    </mesh>
  );
}
