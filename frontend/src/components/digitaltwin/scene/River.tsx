"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Instance, Instances } from "@react-three/drei";
import * as THREE from "three";
import { TERRAIN, riverCenterX, riverWidthAt, riverElevationAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

// -----------------------------------------------------------------------------
// Ultra-Realistic PBR River Shader Material
// -----------------------------------------------------------------------------
const RiverShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uRainfall: { value: 0 },
    uTimeOfDay: { value: 0.42 },
    uSunPos: { value: new THREE.Vector3(50, 40, 50) },
    uCameraPos: { value: new THREE.Vector3() },
    uDeepColor: { value: new THREE.Color("#002b66") },
    uShallowColor: { value: new THREE.Color("#00b4d8") },
    uFoamColor: { value: new THREE.Color("#f0fbff") },
    uMuddyColor: { value: new THREE.Color("#6b5842") },
    uSkyColor: { value: new THREE.Color("#80c0ff") },
  },
  vertexShader: `
    uniform float uTime;
    uniform float uRainfall;
    
    attribute float aShoreDist;
    attribute float aSlope;
    
    varying vec2 vUv;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying float vShoreDist;
    varying float vSlope;

    // Simplex / Perlin Noise Generator
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    void main() {
      vUv = uv;
      vShoreDist = aShoreDist;
      vSlope = aSlope;

      vec3 pos = position;
      
      // Dynamic 3D Wave Displacement proportional to flow speed and rainfall
      float flowSpeed = 1.6 + aSlope * 4.0 + uRainfall * 1.5;
      float wave1 = snoise(vec2(pos.x * 0.12 + uTime * 0.8, pos.z * 0.08 - uTime * flowSpeed)) * 0.35;
      float wave2 = snoise(vec2(pos.x * 0.35 - uTime * 1.2, pos.z * 0.25 - uTime * (flowSpeed * 1.4))) * 0.15;
      
      // Dampen wave height near shorelines
      float shoreFactor = sin(aShoreDist * 3.14159);
      pos.y += (wave1 + wave2) * shoreFactor;

      vec4 worldPos = modelMatrix * vec4(pos, 1.0);
      vWorldPos = worldPos.xyz;

      // Calculate dynamic perturbed normal for wave specular lighting
      float delta = 0.2;
      float wX = snoise(vec2((pos.x + delta) * 0.12 + uTime * 0.8, pos.z * 0.08 - uTime * flowSpeed)) * 0.35;
      float wZ = snoise(vec2(pos.x * 0.12 + uTime * 0.8, (pos.z + delta) * 0.08 - uTime * flowSpeed)) * 0.35;
      vec3 normalLocal = normalize(vec3(pos.y - wX, delta * 2.0, pos.y - wZ));
      vWorldNormal = normalize(mat3(modelMatrix) * normalLocal);

      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uRainfall;
    uniform float uTimeOfDay;
    uniform vec3 uSunPos;
    uniform vec3 uCameraPos;
    uniform vec3 uDeepColor;
    uniform vec3 uShallowColor;
    uniform vec3 uFoamColor;
    uniform vec3 uMuddyColor;
    uniform vec3 uSkyColor;

    varying vec2 vUv;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying float vShoreDist;
    varying float vSlope;

    // Simplex Noise Generator
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy) );
      vec2 x0 = v -   i + dot(i, C.xx);
      vec2 i1;
      i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
      m = m*m ;
      m = m*m ;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    void main() {
      vec3 viewDir = normalize(uCameraPos - vWorldPos);
      vec3 sunDir = normalize(uSunPos);

      // Flow speed & multi-octave UV scrolling
      float flowSpeed = 1.8 + vSlope * 5.0 + uRainfall * 2.0;
      vec2 flowUv1 = vec2(vUv.x * 8.0, vUv.y * 45.0 - uTime * flowSpeed);
      vec2 flowUv2 = vec2(vUv.x * 16.0 + uTime * 0.4, vUv.y * 90.0 - uTime * (flowSpeed * 1.4));
      
      float n1 = snoise(flowUv1);
      float n2 = snoise(flowUv2);
      float ripplePattern = (n1 * 0.6 + n2 * 0.4);

      // Optical Depth & Color Absorption
      // Deep channel in center (vShoreDist = 0.5), shallow at banks (vShoreDist = 0 or 1)
      float centerDist = abs(vShoreDist - 0.5) * 2.0; // 0 at center, 1 at edge
      float depthFactor = clamp(1.0 - pow(centerDist, 1.4), 0.0, 1.0);

      // Base water color gradient from shallow aquamarine to deep sapphire
      vec3 waterBaseColor = mix(uShallowColor, uDeepColor, depthFactor * 0.85);

      // Infuse storm sediment / mud during heavy rain
      if (uRainfall > 0.2) {
        float mudFactor = clamp((uRainfall - 0.2) * 1.5, 0.0, 0.75);
        waterBaseColor = mix(waterBaseColor, uMuddyColor, mudFactor);
      }

      // Animated Caustics in shallow clear water
      float caustic = max(0.0, snoise(vec2(vWorldPos.x * 0.5 + uTime * 0.6, vWorldPos.z * 0.5 - uTime * 0.8)));
      caustic = pow(caustic, 3.0) * (1.0 - depthFactor) * 0.35;
      waterBaseColor += vec3(0.4, 0.8, 1.0) * caustic;

      // Fresnel Reflection
      float fresnel = pow(1.0 - max(dot(viewDir, vWorldNormal), 0.0), 3.5);
      fresnel = clamp(fresnel, 0.15, 0.85);

      // Dynamic Sun Specular Glints (Blinn-Phong)
      vec3 halfDir = normalize(sunDir + viewDir);
      float specPower = 48.0;
      float spec = pow(max(dot(vWorldNormal, halfDir), 0.0), specPower);

      // Sunlight color shift based on time of day (golden hour dawn/dusk, bright white noon, silver night)
      vec3 sunColor = mix(vec3(1.0, 0.65, 0.3), vec3(1.0, 0.95, 0.8), clamp(sunDir.y * 2.0, 0.0, 1.0));
      if (sunDir.y < 0.0) sunColor = vec3(0.5, 0.7, 1.0); // moonlight

      vec3 reflectedSky = mix(uSkyColor, sunColor, spec * 0.6);
      vec3 finalColor = mix(waterBaseColor, reflectedSky, fresnel * 0.55);

      // Add sun specular highlights
      finalColor += sunColor * spec * (0.8 + ripplePattern * 0.3);

      // White-water Foam on Steep Slopes / Rapids & Shorelines
      float rapidFoam = smoothstep(0.08, 0.35, vSlope) * (0.5 + ripplePattern * 0.5);
      float shoreFoam = smoothstep(0.82, 0.98, centerDist) * (0.4 + n2 * 0.6);
      float totalFoam = clamp(rapidFoam + shoreFoam + uRainfall * 0.25 * (n1 + 0.5), 0.0, 1.0);

      finalColor = mix(finalColor, uFoamColor, totalFoam * 0.75);

      // Transparency: clear at edges so riverbed is visible, opaque in deep channel
      float alpha = clamp(0.45 + depthFactor * 0.5 + totalFoam * 0.4, 0.45, 0.95);

      gl_FragColor = vec4(finalColor, alpha);
    }
  `,
};

// -----------------------------------------------------------------------------
// 3D River Mesh Generator
// -----------------------------------------------------------------------------
export function River() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const show = useTwinStore((s) => s.layers.rivers);
  const timeOfDay = useTwinStore((s) => s.timeOfDay);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  // Generate dense elevation-following 3D river mesh
  const geometry = useMemo(() => {
    const zSegs = 240;
    const xSegs = 36;
    const g = new THREE.BufferGeometry();

    const numVerts = (zSegs + 1) * (xSegs + 1);
    const positions = new Float32Array(numVerts * 3);
    const uvs = new Float32Array(numVerts * 2);
    const normals = new Float32Array(numVerts * 3);
    const shoreDist = new Float32Array(numVerts);
    const slopeAttr = new Float32Array(numVerts);

    let idx = 0;
    const minZ = -118;
    const maxZ = 120;

    for (let i = 0; i <= zSegs; i++) {
      const v = i / zSegs;
      const z = minZ + v * (maxZ - minZ);
      const cx = riverCenterX(z);
      const w = riverWidthAt(z);
      const yElev = riverElevationAt(z);

      // Calculate mountain slope at this Z
      const nextZ = Math.min(maxZ, z + 1.0);
      const nextY = riverElevationAt(nextZ);
      const slope = Math.abs(yElev - nextY) / 1.0;

      for (let j = 0; j <= xSegs; j++) {
        const u = j / xSegs;
        
        // Shoreline noise perturbation for organic wobbly edges
        const edgeNoise = (Math.sin(z * 0.18 + u * 4.0) * 0.8 + Math.cos(z * 0.09) * 1.2);
        const currentWidth = w + edgeNoise;

        const x = cx + (u - 0.5) * currentWidth;

        // Arching convex water surface: deeper in middle, meeting shoreline height at banks
        const arch = Math.sin(u * Math.PI);
        const y = yElev + arch * 0.45;

        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;

        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;

        normals[idx * 3] = 0;
        normals[idx * 3 + 1] = 1;
        normals[idx * 3 + 2] = 0;

        shoreDist[idx] = u; // 0 to 1 across width
        slopeAttr[idx] = slope;

        idx++;
      }
    }

    const indices = [];
    for (let i = 0; i < zSegs; i++) {
      for (let j = 0; j < xSegs; j++) {
        const a = i * (xSegs + 1) + j;
        const b = (i + 1) * (xSegs + 1) + j;
        const c = (i + 1) * (xSegs + 1) + (j + 1);
        const d = i * (xSegs + 1) + (j + 1);

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    g.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    g.setAttribute("aShoreDist", new THREE.BufferAttribute(shoreDist, 1));
    g.setAttribute("aSlope", new THREE.BufferAttribute(slopeAttr, 1));
    g.setIndex(indices);
    g.computeVertexNormals();

    return g;
  }, []);

  const uniforms = useMemo(() => {
    return THREE.UniformsUtils.clone(RiverShaderMaterial.uniforms);
  }, []);

  useFrame(({ clock, camera }) => {
    if (matRef.current) {
      const u = matRef.current.uniforms;
      u.uTime.value = clock.getElapsedTime();
      u.uRainfall.value = rainfall / 80;
      u.uTimeOfDay.value = timeOfDay;

      // Update camera position uniform
      u.uCameraPos.value.copy(camera.position);

      // Astronomical celestial position (sun by day, moon by night)
      const angle = timeOfDay * Math.PI * 2 - Math.PI / 2;
      const elevation = Math.sin(angle);
      const isNight = elevation < -0.05;
      const az = timeOfDay * Math.PI * 2;
      const dist = 100;

      if (isNight) {
        // Moon position for silver moonlight water glints
        u.uSunPos.value.set(
          -Math.cos(az) * dist * 0.6,
          Math.max(15, -elevation * dist),
          -Math.sin(az) * dist * 0.6
        );
      } else {
        u.uSunPos.value.set(
          Math.cos(az) * dist * 0.6,
          Math.max(5, elevation * dist),
          Math.sin(az) * dist * 0.6
        );
      }
    }
  });

  if (!show) return null;

  return (
    <group>
      {/* Primary Physically Rendered 3D River Surface */}
      <mesh geometry={geometry}>
        <shaderMaterial
          ref={matRef}
          vertexShader={RiverShaderMaterial.vertexShader}
          fragmentShader={RiverShaderMaterial.fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={true}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Mountain Waterfall Cascade Component */}
      <MountainWaterfall />

      {/* Procedural River Boulders & Shoreline Rocks */}
      <RiverRocks />
    </group>
  );
}

// -----------------------------------------------------------------------------
// Mountain Waterfall Cascade Component
// -----------------------------------------------------------------------------
function MountainWaterfall() {
  const show = useTwinStore((s) => s.layers.rivers);
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const waterfallMatRef = useRef<THREE.ShaderMaterial>(null);

  // Geometry for mountain plunge waterfall stream at Z = -105 to -85
  const waterfallGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(12, 30, 16, 32);
    g.rotateX(-Math.PI / 3); // angled downward cliff slope
    return g;
  }, []);

  useFrame(({ clock }) => {
    if (waterfallMatRef.current) {
      waterfallMatRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  if (!show) return null;

  return (
    <group position={[-14, 12, -96]}>
      {/* Falling Water Sheet */}
      <mesh geometry={waterfallGeo} rotation={[0, 0.4, 0]}>
        <shaderMaterial
          ref={waterfallMatRef}
          transparent
          uniforms={{
            uTime: { value: 0 },
            uRainfall: { value: rainfall / 80 },
          }}
          vertexShader={`
            varying vec2 vUv;
            uniform float uTime;
            void main() {
              vUv = uv;
              vec3 pos = position;
              pos.z += sin(pos.y * 0.5 + uTime * 6.0) * 0.4;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
          `}
          fragmentShader={`
            varying vec2 vUv;
            uniform float uTime;
            uniform float uRainfall;
            void main() {
              float stream = sin(vUv.x * 20.0 + vUv.y * 40.0 - uTime * 12.0) * 0.5 + 0.5;
              vec3 water = mix(vec3(0.0, 0.6, 0.9), vec3(0.95, 0.98, 1.0), stream);
              float alpha = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.8, vUv.y) * 0.85;
              gl_FragColor = vec4(water, alpha);
            }
          `}
        />
      </mesh>

      {/* Waterfall Plunge Pool Mist / Foam Rings */}
      <WaterfallMist />
    </group>
  );
}

// -----------------------------------------------------------------------------
// Waterfall Spray Mist Particles
// -----------------------------------------------------------------------------
function WaterfallMist() {
  const count = 40;
  const particlesRef = useRef<THREE.Group>(null);

  const particles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      x: (Math.random() - 0.5) * 14,
      y: Math.random() * 3,
      z: (Math.random() - 0.5) * 8,
      speed: 0.5 + Math.random() * 1.5,
      scale: 0.8 + Math.random() * 1.5,
    }));
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (particlesRef.current) {
      particlesRef.current.children.forEach((child, i) => {
        const p = particles[i];
        child.position.y = (p.y + t * p.speed) % 4;
        const op = 1.0 - child.position.y / 4;
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = op * 0.45;
      });
    }
  });

  return (
    <group ref={particlesRef} position={[0, -2, 0]}>
      {particles.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[p.scale, 8, 8]} />
          <meshBasicMaterial color="#e0f4ff" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Procedural Shoreline & Riverbed Boulders & Pebbles
// -----------------------------------------------------------------------------
function RiverRocks() {
  const show = useTwinStore((s) => s.layers.rivers);

  // Generate 45 realistic boulders along river banks and rapid zones
  const rockData = useMemo(() => {
    const list = [];
    for (let i = 0; i < 45; i++) {
      const z = -100 + i * 4.8 + (Math.sin(i * 1.7) * 2);
      const cx = riverCenterX(z);
      const w = riverWidthAt(z);
      
      // Place rocks near edges (some in water, some on shore)
      const side = i % 2 === 0 ? 1 : -1;
      const offset = (w * 0.45 + (Math.sin(i * 2.3) * 2.5)) * side;
      const x = cx + offset;
      const y = riverElevationAt(z) - 0.2;

      const scaleX = 0.8 + Math.abs(Math.sin(i * 3.1)) * 1.4;
      const scaleY = 0.5 + Math.abs(Math.cos(i * 2.1)) * 0.9;
      const scaleZ = 0.8 + Math.abs(Math.sin(i * 1.4)) * 1.4;
      const rotY = (i * 1.3) % (Math.PI * 2);

      list.push({ x, y, z, scale: [scaleX, scaleY, scaleZ] as [number, number, number], rotY });
    }
    return list;
  }, []);

  if (!show) return null;

  return (
    <Instances limit={50}>
      <dodecahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color="#5a6572" roughness={0.85} metalness={0.15} />
      {rockData.map((r, i) => (
        <Instance
          key={i}
          position={[r.x, r.y, r.z]}
          scale={r.scale}
          rotation={[0.2, r.rotY, 0.1]}
        />
      ))}
    </Instances>
  );
}
