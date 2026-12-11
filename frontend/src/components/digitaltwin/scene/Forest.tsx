"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TERRAIN, heightAt, biomeAt, distanceToRiver, riverWidthAt } from "../data/terrainConfig";
import { useTwinStore } from "../state/useTwinStore";

const TREE_COUNT = 3800;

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

      // Ensure trees NEVER spawn inside rivers or floodplains
      const dRiver = distanceToRiver(x, z);
      const rWidth = riverWidthAt(z);
      if (dRiver < rWidth * 0.95 + 4.5) continue;

      const h = heightAt(x, z);
      const b = biomeAt(x, z, h);
      if (b !== "forest" && b !== "grass") continue;
      if (b === "grass" && Math.random() > 0.18) continue;

      const scale = 0.75 + Math.random() * 0.75;
      const rot = Math.random() * Math.PI * 2;

      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(x, h, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)),
        new THREE.Vector3(scale, scale + Math.random() * 0.5, scale),
      );
      mats.push(m);

      // Himalayan Pine & Deodar Green color variation
      const isConifer = h > 10 || Math.random() > 0.4;
      const shade = 0.65 + Math.random() * 0.5;

      if (isConifer) {
        cols.push(new THREE.Color(0.08 * shade, 0.32 * shade, 0.16 * shade)); // Pine Dark Green
      } else {
        cols.push(new THREE.Color(0.22 * shade, 0.45 * shade, 0.18 * shade)); // Broadleaf Vibrant Green
      }
    }
    return { matrices: mats, colors: cols };
  }, []);

  const trunkGeo = useMemo(() => new THREE.CylinderGeometry(0.14, 0.24, 1.6, 6), []);
  const foliageGeo = useMemo(() => new THREE.ConeGeometry(1.15, 3.4, 7), []);

  useEffect(() => {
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
    foliageRef.current.rotation.z = Math.sin(t * 0.6) * 0.012;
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
        <meshStandardMaterial vertexColors roughness={0.82} />
      </instancedMesh>
    </group>
  );
}
