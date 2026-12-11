import { createNoise2D } from "simplex-noise";

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(1337);
const noise1 = createNoise2D(rand);
const noise2 = createNoise2D(rand);
const noise3 = createNoise2D(rand);

export const TERRAIN = {
  size: 240,
  segments: 200,
  maxHeight: 42,
  snowLine: 26,
  treeLineLow: 3,
  treeLineHigh: 22,
  riverElevation: -0.2,
  undergroundDepth: 28,
};

export function riverCenterX(z: number): number {
  return Math.sin(z * 0.035) * 14 + Math.sin(z * 0.011) * 22 + Math.sin(z * 0.08) * 2.5;
}

export function riverWidthAt(z: number): number {
  if (z < -70) {
    const t = Math.max(0, (z + 120) / 50);
    return Math.max(5, 6 + t * 6 + Math.sin(z * 0.15) * 1.5);
  } else if (z < 0) {
    const t = (z + 70) / 70;
    return 12 + t * 7 + Math.sin(z * 0.08) * 2.5;
  } else {
    const t = Math.min(1, z / 120);
    return 19 + t * 11 + Math.sin(z * 0.05) * 4;
  }
}

export function riverElevationAt(z: number): number {
  if (z < -60) {
    const mountainRatio = Math.max(0, (-z - 60) / 60);
    return 1.8 + Math.pow(mountainRatio, 1.7) * 16.5;
  } else {
    const valleyRatio = (z + 60) / 180;
    return 1.8 - valleyRatio * 1.9;
  }
}

export function distanceToRiver(x: number, z: number): number {
  return Math.abs(x - riverCenterX(z));
}

export function heightAt(x: number, z: number): number {
  const s = TERRAIN.size;
  const nx = x / (s / 2);
  const nz = z / (s / 2);

  const n =
    noise1(x * 0.012, z * 0.012) * 1.0 +
    noise2(x * 0.03, z * 0.03) * 0.45 +
    noise3(x * 0.08, z * 0.08) * 0.18;
  let h = (n + 0.2) * 8;

  const backT = Math.max(0, (-nz - 0.15) / 0.85);
  const ridgeNoise = noise1(x * 0.02, z * 0.02) * 0.5 + 0.5;
  h += Math.pow(backT, 1.6) * (28 + ridgeNoise * 20);

  const sideT = Math.max(0, Math.abs(nx) - 0.35);
  h += sideT * 12;

  const frontT = Math.max(0, (nz - 0.2) / 0.8);
  h -= frontT * 3;

  const d = distanceToRiver(x, z);
  const riverW = riverWidthAt(z);
  const riverElev = riverElevationAt(z);

  // Carve out a physical riverbed channel sloped toward riverElev
  if (d < riverW * 1.4) {
    const channelT = Math.max(0, 1 - d / (riverW * 1.4));
    const targetRiverbedY = riverElev - 1.5 * Math.pow(channelT, 0.8);
    h = Math.min(h, h * (1 - Math.pow(channelT, 1.2)) + targetRiverbedY * Math.pow(channelT, 1.2));
  }

  return h;
}

export function slopeAt(x: number, z: number): number {
  const e = 1.5;
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.sqrt(hx * hx + hz * hz) / (2 * e);
}

export type Biome = "riverbed" | "farm" | "grass" | "forest" | "rock" | "snow";

export function biomeAt(x: number, z: number, h: number): Biome {
  const d = distanceToRiver(x, z);
  const riverW = riverWidthAt(z);
  if (d < riverW * 0.65) return "riverbed";
  if (h > TERRAIN.snowLine) return "snow";
  const slope = slopeAt(x, z);
  if (h > TERRAIN.treeLineHigh || slope > 3.5) return "rock";
  if (h < 1.5 && z > 20) return "farm";
  if (h > TERRAIN.treeLineLow && slope < 2.2) return "forest";
  return "grass";
}

// Natural riverbed wet gravel/sand & stones
export const BIOME_COLORS: Record<Biome, [number, number, number]> = {
  riverbed: [0.18, 0.32, 0.38],
  farm: [0.55, 0.58, 0.28],
  grass: [0.32, 0.5, 0.24],
  forest: [0.14, 0.32, 0.16],
  rock: [0.45, 0.42, 0.38],
  snow: [0.95, 0.97, 1.0],
};

export const VILLAGES = [
  { x: -42, z: 50, name: "Roorkee" },
  { x: 48, z: 62, name: "Solani" },
  { x: -35, z: 82, name: "Bhagwanpur" },
  { x: 38, z: 32, name: "Manglaur" },
];

export const RECHARGE_POND = { x: 58, z: 36, radius: 8 };

export const WELLS = [
  { x: -18, z: 25, name: "OW-01", depth: 22 },
  { x: 35, z: 55, name: "OW-02", depth: 25 },
  { x: -38, z: 68, name: "OW-03", depth: 20 },
];

export const HIGDSS_STATION = { x: 14, z: 18 };

/**
 * Strict GIS rule check to prevent any building, road pillar or structure
 * from spawning inside rivers, floodplains, or steep mountain cliffs.
 */
export function isPositionSafeForBuilding(x: number, z: number): boolean {
  const d = distanceToRiver(x, z);
  const riverW = riverWidthAt(z);
  const h = heightAt(x, z);
  const riverElev = riverElevationAt(z);
  const slope = slopeAt(x, z);

  // Must be well clear of river channel and 100-year floodplain
  if (d < riverW * 0.95 + 7.0) return false;
  // Must not be underwater or in low-lying marsh
  if (h < riverElev + 0.9) return false;
  // Must not be on steep mountain cliffs
  if (slope > 1.8) return false;
  // Must not be on snowline
  if (h > TERRAIN.snowLine - 4) return false;

  return true;
}
