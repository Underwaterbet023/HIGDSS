import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN, heightAt, biomeAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

const TREE_COUNT = 4500;

export function Forest() {
  const showForest = useTwinStore((s) => s.layers.forest);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageRef = useRef<THREE.InstancedMesh>(null);

  const { matrices, colors } = useMemo(() => {
    const mats: THREE.Matrix4[] = [];
    const cols: THREE.Color[] = [];
    const s = TERRAIN.size / 2 - 4;
    let tries = 0;
    while (mats.length < TREE_COUNT && tries < TREE_COUNT * 8) {
      tries++;
      const x = (Math.random() - 0.5) * s * 2;
      const z = (Math.random() - 0.5) * s * 2;
      const h = heightAt(x, z);
      const b = biomeAt(x, z, h);
      if (b !== "forest" && b !== "grass") continue;
      if (b === "grass" && Math.random() > 0.15) continue;
      const scale = 0.7 + Math.random() * 0.8;
      const rot = Math.random() * Math.PI * 2;
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, h, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)),
        new THREE.Vector3(scale, scale + Math.random() * 0.4, scale),
      );
      mats.push(m);
      const shade = 0.7 + Math.random() * 0.6;
      cols.push(new THREE.Color(0.09 * shade, 0.32 * shade, 0.14 * shade));
    }
    return { matrices: mats, colors: cols };
  }, []);

  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.15, 0.22, 1.6, 5), []);
  const foliageGeo = useMemo(() => new THREE.ConeGeometry(1.1, 3.2, 6), []);

  // Apply matrices once
  useMemo(() => {
    if (trunkRef.current && foliageRef.current) {
      const trunkOffset = new THREE.Matrix4().makeTranslation(0, 0.8, 0);
      const foliageOffset = new THREE.Matrix4().makeTranslation(0, 2.6, 0);
      matrices.forEach((m, i) => {
        const tm = new THREE.Matrix4().multiplyMatrices(m, trunkOffset);
        const fm = new THREE.Matrix4().multiplyMatrices(m, foliageOffset);
        trunkRef.current!.setMatrixAt(i, tm);
        foliageRef.current!.setMatrixAt(i, fm);
        foliageRef.current!.setColorAt(i, colors[i]);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      foliageRef.current.instanceMatrix.needsUpdate = true;
      if (foliageRef.current.instanceColor) foliageRef.current.instanceColor.needsUpdate = true;
    }
  }, [matrices, colors]);

  useFrame(({ clock }) => {
    if (!foliageRef.current) return;
    const t = clock.getElapsedTime();
    foliageRef.current.rotation.z = Math.sin(t * 0.6) * 0.015;
  });

  if (!showForest) return null;

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[trunkGeo, undefined, TREE_COUNT]}
        castShadow
      >
        <meshStandardMaterial color="#3b2a1a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={foliageRef}
        args={[foliageGeo, undefined, TREE_COUNT]}
        castShadow
      >
        <meshStandardMaterial vertexColors roughness={0.85} />
      </instancedMesh>
    </group>
  );
}
