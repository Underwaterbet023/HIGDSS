"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { TERRAIN, heightAt, biomeAt, distanceToRiver, riverWidthAt } from "../data/terrainConfig";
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

      const dRiver = distanceToRiver(x, z);
      const riverW = riverWidthAt(z);

      let r = 0.32, gr = 0.50, bl = 0.24; // Default grass green

      if (dRiver < riverW * 0.65) {
        // Wet Riverbed Sand & Gravel
        r = 0.18; gr = 0.30; bl = 0.36;
      } else if (dRiver < riverW * 0.95 + 4) {
        // Moist Riverbank Alluvial Soil
        const shoreT = (dRiver - riverW * 0.65) / (riverW * 0.3 + 4);
        r = 0.48 * (1 - shoreT) + 0.32 * shoreT;
        gr = 0.42 * (1 - shoreT) + 0.50 * shoreT;
        bl = 0.30 * (1 - shoreT) + 0.24 * shoreT;
      } else if (h > TERRAIN.snowLine) {
        // Alpine Glacier & Snowcap
        const snowPurity = Math.min(1.0, (h - TERRAIN.snowLine) / 6.0);
        r = 0.82 + snowPurity * 0.16;
        gr = 0.88 + snowPurity * 0.11;
        bl = 0.95 + snowPurity * 0.05;
      } else if (h > TERRAIN.treeLineHigh || (h > 14 && Math.abs(x) > 40)) {
        // Rocky Mountain Cliffs & Slate Slopes
        const rockType = (Math.sin(x * 0.2 + z * 0.15) + 1) * 0.5;
        r = 0.35 + rockType * 0.15;
        gr = 0.38 + rockType * 0.12;
        bl = 0.42 + rockType * 0.10;
      } else if (h < 12 && z > -20) {
        // Agricultural Field Patchwork (Lowland Plain)
        const cellX = Math.floor((x + 120) / 16);
        const cellZ = Math.floor((z + 120) / 16);
        const fieldType = Math.abs(Math.sin(cellX * 12.9898 + cellZ * 78.233)) % 1;

        if (fieldType < 0.25) {
          // Lush Green Crop
          r = 0.22; gr = 0.52; bl = 0.20;
        } else if (fieldType < 0.50) {
          // Ripe Golden Wheat
          r = 0.72; gr = 0.65; bl = 0.32;
        } else if (fieldType < 0.75) {
          // Harvested Tan Field
          r = 0.62; gr = 0.54; bl = 0.36;
        } else {
          // Fresh Tilled Soil
          r = 0.45; gr = 0.38; bl = 0.28;
        }

        // Add subtle field boundary borders
        const borderX = Math.abs(((x + 120) % 16) - 8);
        const borderZ = Math.abs(((z + 120) % 16) - 8);
        if (borderX > 7.3 || borderZ > 7.3) {
          r *= 0.7; gr *= 0.7; bl *= 0.7;
        }
      } else if (h > TERRAIN.treeLineLow) {
        // Dense Himalayan Pine / Evergreen Forest Floor
        r = 0.12; gr = 0.32; bl = 0.14;
      }

      // Add fine natural terrain micro-texture noise
      const microJitter = (Math.sin(x * 0.81 + z * 0.67) + 1) * 0.035;
      colors[i * 3] = Math.min(1.0, Math.max(0.0, r + microJitter));
      colors[i * 3 + 1] = Math.min(1.0, Math.max(0.0, gr + microJitter));
      colors[i * 3 + 2] = Math.min(1.0, Math.max(0.0, bl + microJitter));
    }

    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  if (!showTerrain) return null;

  const wetness = Math.min(1, rainfall / 60);
  const roughness = 0.92 - wetness * 0.4;
  const metalness = 0.02 + wetness * 0.15; // Specular wet soil sheen during rain

  return (
    <group>
      {/* Primary Surface Heightmap Terrain */}
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial
          vertexColors
          roughness={roughness}
          metalness={metalness}
          flatShading={false}
          envMapIntensity={showSatellite ? 1.1 : 0.7}
        />
      </mesh>

      {/* Solid Hydrogeological Earth Foundation Skirt Block (Eliminates Floating Mesh Tearing) */}
      <mesh position={[0, -22.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[TERRAIN.size, 45, TERRAIN.size]} />
        <meshStandardMaterial
          color="#27201a"
          roughness={0.95}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
