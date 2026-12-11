import { createNoise2D } from "simplex-noise";

// Deterministic seed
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
  size: 240, // world units wide/deep
  segments: 200,
  maxHeight: 42,
  snowLine: 26,
  treeLineLow: 3,
  treeLineHigh: 22,
  riverElevation: -0.4,
  undergroundDepth: 28,
};

/**
 * River path in world XZ. Returns center X for a given Z.
 * Meanders through the valley.
 */
export function riverCenterX(z: number): number {
  return Math.sin(z * 0.035) * 14 + Math.sin(z * 0.011) * 22;
}

/**
 * Distance from point (x,z) to river spline.
 */
export function distanceToRiver(x: number, z: number): number {
  return Math.abs(x - riverCenterX(z));
}

/**
 * Height at world XZ. Combines noise + valley carve + back-ridge Himalaya.
 */
export function heightAt(x: number, z: number): number {
  const s = TERRAIN.size;
  // Normalized [-1,1]
  const nx = x / (s / 2);
  const nz = z / (s / 2);

  // Base rolling terrain
  const n =
    noise1(x * 0.012, z * 0.012) * 1.0 +
    noise2(x * 0.03, z * 0.03) * 0.45 +
    noise3(x * 0.08, z * 0.08) * 0.18;
  let h = (n + 0.2) * 8;

  // Himalayan backdrop: ridge along back (z < -0.3)
  const backT = Math.max(0, (-nz - 0.15) / 0.85);
  const ridgeNoise = noise1(x * 0.02, z * 0.02) * 0.5 + 0.5;
  h += Math.pow(backT, 1.6) * (28 + ridgeNoise * 20);

  // Side hills
  const sideT = Math.max(0, Math.abs(nx) - 0.35);
  h += sideT * 12;

  // Front lowland (villages, farms)
  const frontT = Math.max(0, (nz - 0.2) / 0.8);
  h -= frontT * 3;

  // Carve river valley
  const d = distanceToRiver(x, z);
  const valleyWidth = 8 + Math.sin(z * 0.02) * 2;
  const valleyDepth = 5;
  if (d < valleyWidth * 3) {
    const t = Math.max(0, 1 - d / (valleyWidth * 3));
    h -= valleyDepth * Math.pow(t, 1.4);
  }

  return h;
}

/**
 * Approximate slope magnitude at (x,z).
 */
export function slopeAt(x: number, z: number): number {
  const e = 1.5;
  const hx = heightAt(x + e, z) - heightAt(x - e, z);
  const hz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.sqrt(hx * hx + hz * hz) / (2 * e);
}

export type Biome = "riverbed" | "farm" | "grass" | "forest" | "rock" | "snow";

export function biomeAt(x: number, z: number, h: number): Biome {
  const d = distanceToRiver(x, z);
  if (d < 5 && h < 4) return "riverbed";
  if (h > TERRAIN.snowLine) return "snow";
  const slope = slopeAt(x, z);
  if (h > TERRAIN.treeLineHigh || slope > 3.5) return "rock";
  if (h < 1.5 && z > 20) return "farm";
  if (h > TERRAIN.treeLineLow && slope < 2.2) return "forest";
  return "grass";
}

export const BIOME_COLORS: Record<Biome, [number, number, number]> = {
  riverbed: [0.42, 0.36, 0.28],
  farm: [0.55, 0.58, 0.28],
  grass: [0.32, 0.5, 0.24],
  forest: [0.14, 0.32, 0.16],
  rock: [0.45, 0.42, 0.38],
  snow: [0.95, 0.97, 1.0],
};

// Village anchor points (world XZ)
export const VILLAGES = [
  { x: -35, z: 45, name: "Roorkee" },
  { x: 40, z: 55, name: "Solani" },
  { x: -20, z: 70, name: "Bhagwanpur" },
  { x: 25, z: 25, name: "Manglaur" },
];

// Recharge pond
export const RECHARGE_POND = { x: 55, z: 30, radius: 8 };

// Observation wells
export const WELLS = [
  { x: -10, z: 20, name: "OW-01", depth: 22 },
  { x: 30, z: 50, name: "OW-02", depth: 25 },
  { x: -30, z: 60, name: "OW-03", depth: 20 },
];

// HIGDSS station location
export const HIGDSS_STATION = { x: 0, z: 15 };
