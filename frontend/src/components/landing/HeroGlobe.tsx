"use client";

import React, {
  Suspense,
  useRef,
  useMemo,
  useState,
  useEffect,
} from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { isWebGLAvailable, WebGLErrorBoundary } from "@/utils/webgl";

// ─── Constants ─────────────────────────────────────────────────────────
const EARTH_RADIUS = 1.15;
const CLOUD_RADIUS = EARTH_RADIUS * 1.015;
const ATMOSPHERE_RADIUS = EARTH_RADIUS * 1.08;
const CAMERA_DISTANCE = 5.2;

// ─── Atmosphere Shader ──────────────────────────────────────────────────
const atmosphereVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const atmosphereFragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(-vPosition);
    float intensity = pow(1.0 - max(0.0, dot(viewDir, normal)), 3.5);
    vec3 atmosphereColor = vec3(0.3, 0.6, 1.0);
    gl_FragColor = vec4(atmosphereColor, intensity * 0.45);
  }
`;

// ─── Cloud Shader ───────────────────────────────────────────────────────
const cloudVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cloudFragmentShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.0;
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec2 uv = vUv * 5.0;
    float n = fbm(uv + uTime * 0.008);
    float cloud = smoothstep(0.42, 0.72, n);
    vec3 viewDir = normalize(-vPosition);
    float edge = 1.0 - dot(viewDir, vNormal);
    float edgeFade = smoothstep(0.8, 0.0, edge);
    float alpha = cloud * 0.35 * edgeFade;
    gl_FragColor = vec4(1.0, 1.0, 1.0, alpha);
  }
`;

// ─── Earth Sphere ───────────────────────────────────────────────────────
const EarthSphere = React.memo(function EarthSphere() {
  const meshRef = useRef<THREE.Mesh>(null);

  const [dayMap, bumpMap, specularMap, nightMap] = useLoader(THREE.TextureLoader, [
    "/Images/earth/day.jpg",
    "/Images/earth/topology.png",
    "/Images/earth/water.png",
    "/Images/earth/night.jpg",
  ]);

  return (
    <mesh ref={meshRef} rotation={[0.41, 0, 0.15]}>
      <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
      <meshStandardMaterial
        map={dayMap}
        bumpMap={bumpMap}
        bumpScale={0.05}
        roughnessMap={specularMap}
        roughness={0.7}
        metalness={0.08}
        emissiveMap={nightMap}
        emissive={new THREE.Color("#ffe8aa")}
        emissiveIntensity={1.6}
      />
    </mesh>
  );
});

// ─── Atmosphere Glow ────────────────────────────────────────────────────
const AtmosphereGlow = React.memo(function AtmosphereGlow() {
  return (
    <mesh>
      <sphereGeometry args={[ATMOSPHERE_RADIUS, 64, 64]} />
      <shaderMaterial
        vertexShader={atmosphereVertexShader}
        fragmentShader={atmosphereFragmentShader}
        transparent
        side={THREE.FrontSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
});

// ─── Cloud Layer ────────────────────────────────────────────────────────
const CloudLayer = React.memo(function CloudLayer({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((state, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.y += 0.003 * delta;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[CLOUD_RADIUS, 64, 64]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={cloudVertexShader}
        fragmentShader={cloudFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.FrontSide}
      />
    </mesh>
  );
});

// ─── Orbit Lines ────────────────────────────────────────────────────────
const OrbitLines = React.memo(function OrbitLines({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const ring1Ref = useRef<THREE.Line>(null);
  const ring2Ref = useRef<THREE.Line>(null);

  const orbitCurve1 = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const r = EARTH_RADIUS * 1.35;
    for (let i = 0; i <= 128; i++) {
      const t = (i / 128) * Math.PI * 2;
      points.push(new THREE.Vector3(r * Math.cos(t), 0, r * Math.sin(t)));
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  const orbitCurve2 = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const r = EARTH_RADIUS * 1.55;
    for (let i = 0; i <= 128; i++) {
      const t = (i / 128) * Math.PI * 2;
      points.push(new THREE.Vector3(r * Math.cos(t), 0, r * Math.sin(t)));
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    if (ring1Ref.current) ring1Ref.current.rotation.z += 0.04 * delta;
    if (ring2Ref.current) ring2Ref.current.rotation.z -= 0.03 * delta;
  });

  return (
    <>
      {/* @ts-ignore */}
      <line ref={ring1Ref as any} geometry={orbitCurve1} rotation={[1.1, 0.3, 0.2]}>
        <lineBasicMaterial color="#88bbdd" transparent opacity={0.12} depthWrite={false} />
      </line>
      {/* @ts-ignore */}
      <line ref={ring2Ref as any} geometry={orbitCurve2} rotation={[0.5, -0.4, -0.7]}>
        <lineBasicMaterial color="#77aacc" transparent opacity={0.08} depthWrite={false} />
      </line>
    </>
  );
});

// ─── Satellite ──────────────────────────────────────────────────────────
const SatelliteOrbit = React.memo(function SatelliteOrbit({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const satRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!satRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime * 0.25;
    const r = EARTH_RADIUS * 1.35;
    const tilt = 1.1;
    const x = r * Math.cos(t);
    const y = r * Math.sin(t) * Math.sin(tilt);
    const z = r * Math.sin(t) * Math.cos(tilt);
    satRef.current.position.set(x, y, z);
  });

  return (
    <mesh ref={satRef}>
      <sphereGeometry args={[0.03, 8, 8]} />
      <meshBasicMaterial color="#ffffff" />
    </mesh>
  );
});

// ─── Star Field ─────────────────────────────────────────────────────────
const StarField = React.memo(function StarField() {
  const positions = useMemo(() => {
    const count = 800;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 20 + Math.random() * 40;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, []);

  return (
    <points>
      <bufferGeometry>
        {/* @ts-ignore */}
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffffff"
        size={0.04}
        transparent
        opacity={0.35}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
});

// ─── Scene ──────────────────────────────────────────────────────────────
function GlobeScene({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <>
      <ambientLight intensity={0.08} color="#223355" />
      <hemisphereLight color="#e8eeff" groundColor="#001133" intensity={0.15} />
      <directionalLight position={[-8, 3, 5]} intensity={1.8} color="#fff5e6" />
      <directionalLight position={[4, -1, -5]} intensity={0.15} color="#334466" />

      <StarField />
      <EarthSphere />
      <CloudLayer reducedMotion={reducedMotion} />
      <AtmosphereGlow />
      <OrbitLines reducedMotion={reducedMotion} />
      <SatelliteOrbit reducedMotion={reducedMotion} />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableRotate={true}
        autoRotate={true}
        autoRotateSpeed={0.2}
        enableDamping={true}
        dampingFactor={0.05}
        minDistance={CAMERA_DISTANCE}
        maxDistance={CAMERA_DISTANCE}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={5 * Math.PI / 6}
        rotateSpeed={0.3}
      />
    </>
  );
}

// ─── Loading Fallback ───────────────────────────────────────────────────
function GlobeLoadingFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border border-white/10 border-t-blue-500/50 animate-spin" />
    </div>
  );
}

// ─── Photorealistic Realistic Earth Engine (2D Canvas/CSS 3D Projection) ────────
function RealisticPhotorealisticEarth() {
  const [rotationOffset, setRotationOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const currentOffsetRef = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startXRef.current = e.clientX;
    currentOffsetRef.current = rotationOffset;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - startXRef.current;
    setRotationOffset(currentOffsetRef.current + deltaX * 0.8);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className="relative w-full h-full flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes earthSpin {
          0% { background-position-x: 0px; }
          100% { background-position-x: 1024px; }
        }
        @keyframes cloudSpin {
          0% { background-position-x: 0px; }
          100% { background-position-x: 1400px; }
        }
        .animate-earth-spin {
          animation: earthSpin 90s linear infinite;
        }
        .animate-cloud-spin {
          animation: cloudSpin 75s linear infinite;
        }
      `}} />

      {/* Outer Volumetric Atmosphere Glow */}
      <div className="absolute w-[360px] h-[360px] sm:w-[440px] sm:h-[440px] rounded-full bg-sky-400/10 blur-3xl animate-pulse pointer-events-none" />

      {/* Outer Orbit Line 1 */}
      <div className="absolute w-[460px] h-[460px] sm:w-[540px] sm:h-[540px] rounded-full border border-sky-400/20 border-dashed animate-[spin_60s_linear_infinite] pointer-events-none" />

      {/* Tilted Orbit Line 2 */}
      <div className="absolute w-[420px] h-[230px] sm:w-[500px] sm:h-[270px] rounded-full border border-cyan-400/25 border-dashed -rotate-12 animate-[spin_45s_linear_infinite_reverse] pointer-events-none" />

      {/* 3D Photorealistic Earth Sphere Container */}
      <div className="relative w-[280px] h-[280px] sm:w-[350px] sm:h-[350px] rounded-full overflow-hidden shadow-[0_0_80px_rgba(2,132,199,0.35),0_0_20px_rgba(56,189,248,0.25)] border border-sky-300/30">
        
        {/* Real Blue Marble Earth Texture Layer */}
        <div
          className="absolute inset-[-20px] bg-repeat-x bg-cover animate-earth-spin"
          style={{
            backgroundImage: "url('/Images/earth/day.jpg')",
            backgroundSize: "auto 100%",
            transform: `rotate(12deg) translateX(${rotationOffset}px)`,
          }}
        />

        {/* Real City Night Lights Layer (Emissive blend) */}
        <div
          className="absolute inset-[-20px] bg-repeat-x bg-cover animate-earth-spin opacity-35 mix-blend-screen"
          style={{
            backgroundImage: "url('/Images/earth/night.jpg')",
            backgroundSize: "auto 100%",
            transform: `rotate(12deg) translateX(${rotationOffset}px)`,
          }}
        />

        {/* Photorealistic 3D Curved Sphere Shading & Atmosphere Rim Sheen */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none z-10"
          style={{
            background: "radial-gradient(circle at 35% 32%, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.05) 25%, rgba(0,15,40,0.55) 65%, rgba(2,6,23,0.95) 98%)",
            boxShadow: "inset -25px -25px 45px rgba(2,6,23,0.9), inset 12px 12px 30px rgba(56,189,248,0.4), inset 0 0 25px rgba(56,189,248,0.3)"
          }}
        />

        {/* Moving Cloud Overlay */}
        <div
          className="absolute inset-[-20px] bg-repeat-x bg-cover animate-cloud-spin opacity-20 pointer-events-none z-20 mix-blend-screen"
          style={{
            backgroundImage: "url('/Images/earth/topology.png')",
            backgroundSize: "auto 100%",
            transform: "rotate(12deg)",
          }}
        />
      </div>

      {/* Orbiting Satellite Indicator Dot */}
      <div className="absolute top-[22%] right-[18%] z-30 flex items-center gap-1.5 pointer-events-none">
        <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_12px_#ffffff] animate-ping" />
        <span className="text-[9px] font-extrabold text-white tracking-widest bg-slate-900/80 px-2 py-0.5 rounded border border-white/20 uppercase backdrop-blur-md">
          NASA SMAP
        </span>
      </div>
    </div>
  );
}

// ─── Main Export ────────────────────────────────────────────────────────
export default function HeroGlobe(): JSX.Element {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setWebglSupported(isWebGLAvailable());
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
  }, []);

  // If WebGL context is disabled/unsupported in browser, render RealisticPhotorealisticEarth directly.
  // This bypasses Three.js WebGLRenderer instantiation completely, preventing unhandled WebGL console errors in Next.js.
  if (webglSupported === false) {
    return (
      <div className="relative w-full h-full flex items-center justify-center" style={{ maxWidth: "700px", margin: "0 auto" }}>
        <div className="relative w-full" style={{ aspectRatio: "1 / 1", maxWidth: "650px", maxHeight: "650px" }}>
          <RealisticPhotorealisticEarth />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full flex items-center justify-center"
      style={{ maxWidth: "700px", margin: "0 auto" }}
    >
      <div
        className="relative w-full"
        style={{ aspectRatio: "1 / 1", maxWidth: "650px", maxHeight: "650px" }}
      >
        <WebGLErrorBoundary fallback={<RealisticPhotorealisticEarth />}>
          <Suspense fallback={<GlobeLoadingFallback />}>
            <Canvas
              camera={{
                position: [0, 0, CAMERA_DISTANCE],
                fov: 40,
                near: 0.1,
                far: 100,
              }}
              dpr={[1, 1.25]}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: "high-performance",
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.2,
              }}
              style={{ background: "transparent" }}
            >
              <GlobeScene reducedMotion={reducedMotion} />
            </Canvas>
          </Suspense>
        </WebGLErrorBoundary>
      </div>
    </div>
  );
}
