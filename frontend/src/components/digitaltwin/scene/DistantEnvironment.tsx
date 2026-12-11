"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TERRAIN, riverCenterX, riverElevationAt } from "../data/terrainConfig";

// -----------------------------------------------------------------------------
// Distant Surrounding Environment & Mountain Ring
// Fades main watershed model seamlessly into atmospheric horizon fog
// -----------------------------------------------------------------------------
export function DistantEnvironment() {
  // 1. 360-Degree Distant Mountain Chain Ring
  const mountainGeo = useMemo(() => {
    const segments = 128;
    const innerRadius = TERRAIN.size * 0.95; // 228m
    const outerRadius = 550; // 550m

    const g = new THREE.RingGeometry(innerRadius, outerRadius, segments, 32);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.sqrt(x * x + z * z);
      const angle = Math.atan2(z, x);

      const rNorm = (dist - innerRadius) / (outerRadius - innerRadius);

      // Procedural alpine peak ridges
      const ridgeNoise =
        Math.sin(angle * 7) * 32.0 +
        Math.cos(angle * 13) * 22.0 +
        Math.sin(angle * 23 + dist * 0.05) * 14.0;

      const peakHeight = Math.max(0, ridgeNoise) * Math.sin(rNorm * Math.PI) * 1.8;
      pos.setY(i, peakHeight - 2.0);

      // Color tinting: Slate rock, snowcaps, dark forest base
      let r = 0.22, gr = 0.32, bl = 0.26;

      if (peakHeight > 38) {
        // Alpine snow
        r = 0.85; gr = 0.90; bl = 0.96;
      } else if (peakHeight > 20) {
        // Slate rock cliff
        r = 0.35; gr = 0.38; bl = 0.42;
      } else {
        // Distant forest canopy
        r = 0.14; gr = 0.28; bl = 0.16;
      }

      colors[i * 3] = r;
      colors[i * 3 + 1] = gr;
      colors[i * 3 + 2] = bl;
    }

    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  // 2. Upstream & Downstream River Extension into Horizon
  const upstreamRiverGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(36, 300, 16, 64);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i); // relative to -270
      const worldZ = z - 270;
      const cx = riverCenterX(-118);
      pos.setX(i, x + cx);
      pos.setZ(i, worldZ);
      pos.setY(i, riverElevationAt(-118) + (z / 300) * 12.0);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const downstreamRiverGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(48, 300, 16, 64);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i); // relative to +270
      const worldZ = z + 270;
      const cx = riverCenterX(120);
      pos.setX(i, x + cx);
      pos.setZ(i, worldZ);
      pos.setY(i, riverElevationAt(120) - (z / 300) * 4.0);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group>
      {/* 360-Degree Surrounding Mountain Chain */}
      <mesh geometry={mountainGeo} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={0.88} metalness={0.08} />
      </mesh>

      {/* Upstream Mountain Gorge River Extension */}
      <mesh geometry={upstreamRiverGeo}>
        <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.2} transparent opacity={0.85} />
      </mesh>

      {/* Downstream Plain River Extension */}
      <mesh geometry={downstreamRiverGeo}>
        <meshStandardMaterial color="#0284c7" metalness={0.7} roughness={0.2} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}
