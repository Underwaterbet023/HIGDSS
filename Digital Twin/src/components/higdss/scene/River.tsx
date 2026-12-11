import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN, riverCenterX } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

export function River() {
  const rainfall = useTwinStore((s) => s.rainfallMm);
  const show = useTwinStore((s) => s.layers.rivers);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const s = TERRAIN.size;
    const segs = 120;
    const widthSegs = 12;
    const g = new THREE.PlaneGeometry(1, s, widthSegs, segs);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      // widen based on original x offset
      const originalX = pos.getX(i);
      const cx = riverCenterX(z);
      pos.setX(i, cx + originalX);
      pos.setY(i, TERRAIN.riverElevation);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRainfall: { value: 0 },
      uColorClear: { value: new THREE.Color("#3ea8d6") },
      uColorMud: { value: new THREE.Color("#7a6a3d") },
      uWidth: { value: 1 },
    }),
    [],
  );

  useFrame((_, dt) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += dt;
      matRef.current.uniforms.uRainfall.value = rainfall / 80;
    }
  });

  const width = 8 + (rainfall / 80) * 8;

  if (!show) return null;

  return (
    <mesh geometry={geometry} scale={[width, 1, 1]}>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        vertexShader={`
          varying vec2 vUv;
          varying vec3 vPos;
          void main() {
            vUv = uv;
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uRainfall;
          uniform vec3 uColorClear;
          uniform vec3 uColorMud;
          varying vec2 vUv;
          varying vec3 vPos;

          float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p);
            float a = hash(i), b = hash(i + vec2(1,0)), c = hash(i + vec2(0,1)), d = hash(i + vec2(1,1));
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
          }

          void main() {
            float flow = noise(vec2(vUv.x * 6.0, vUv.y * 22.0 - uTime * 0.8));
            float ripple = noise(vec2(vUv.x * 30.0 + uTime * 1.2, vUv.y * 60.0 - uTime * 2.0));
            vec3 base = mix(uColorClear, uColorMud, uRainfall * 0.7);
            vec3 col = base + vec3(ripple * 0.15);
            // foam on banks
            float edge = smoothstep(0.35, 0.5, abs(vUv.x - 0.5));
            col = mix(col, vec3(0.9, 0.95, 1.0), edge * (0.4 + ripple * 0.6));
            float alpha = 0.88;
            gl_FragColor = vec4(col + flow * 0.08, alpha);
          }
        `}
      />
    </mesh>
  );
}
