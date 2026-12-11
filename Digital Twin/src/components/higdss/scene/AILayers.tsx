import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN, heightAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

export function AILayers() {
  const showHeat = useTwinStore((s) => s.layers.aiHeatmap);
  const showFlood = useTwinStore((s) => s.layers.floodZone);
  const showDrought = useTwinStore((s) => s.layers.droughtZone);
  const showLandslide = useTwinStore((s) => s.layers.landslide);
  const showWatershed = useTwinStore((s) => s.layers.watershed);
  const rainfall = useTwinStore((s) => s.rainfallMm);

  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMode: { value: 0 },
    }),
    [],
  );

  useFrame((_, dt) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += dt;
  });

  const size = TERRAIN.size;

  // Build a low-res heatmap plane
  const heatGeom = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 60, 60);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, heightAt(x, z) + 0.4);
    }
    g.computeVertexNormals();
    return g;
  }, [size]);

  return (
    <group>
      {showHeat && (
        <mesh geometry={heatGeom}>
          <shaderMaterial
            ref={matRef}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            vertexShader={`
              varying vec3 vPos;
              void main() {
                vPos = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform float uTime;
              varying vec3 vPos;
              float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
              float noise(vec2 p) {
                vec2 i = floor(p); vec2 f = fract(p);
                float a = hash(i), b = hash(i + vec2(1,0)), c = hash(i + vec2(0,1)), d = hash(i + vec2(1,1));
                vec2 u = f*f*(3.0-2.0*f);
                return mix(a,b,u.x)+(c-a)*u.y*(1.0-u.x)+(d-b)*u.x*u.y;
              }
              void main() {
                float n = noise(vPos.xz * 0.02 + uTime * 0.05);
                n += noise(vPos.xz * 0.06) * 0.5;
                n = clamp(n, 0.0, 1.0);
                vec3 cold = vec3(0.1, 0.3, 0.9);
                vec3 warm = vec3(0.95, 0.8, 0.1);
                vec3 hot = vec3(0.95, 0.15, 0.1);
                vec3 col = mix(cold, warm, smoothstep(0.3, 0.6, n));
                col = mix(col, hot, smoothstep(0.7, 0.95, n));
                gl_FragColor = vec4(col, 0.45);
              }
            `}
          />
        </mesh>
      )}

      {showFlood && rainfall > 40 && (
        <mesh position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial color="#ff3355" transparent opacity={0.15} />
        </mesh>
      )}

      {showDrought && rainfall < 15 && (
        <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial color="#e07800" transparent opacity={0.2} />
        </mesh>
      )}

      {showLandslide && (
        <mesh position={[-40, 10, -30]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[20, 32]} />
          <meshBasicMaterial color="#ff6600" transparent opacity={0.3} />
        </mesh>
      )}

      {showWatershed && (
        <mesh position={[0, 20, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[size * 0.35, size * 0.36, 64]} />
          <meshBasicMaterial color="#00ffcc" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
