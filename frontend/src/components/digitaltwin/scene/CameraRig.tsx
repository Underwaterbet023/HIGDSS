"use client";

import { useEffect, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { useTwinStore } from "../state/useTwinStore";

const PRESETS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  orbit: { pos: [140, 90, 140], target: [0, 0, 0] },
  drone: { pos: [60, 45, 60], target: [0, 5, 20] },
  ground: { pos: [10, 4, 40], target: [0, 3, 15] },
  underground: { pos: [70, -12, 50], target: [0, -18, 0] },
  well: { pos: [-10, 10, 36], target: [-10, -8, 20] },
};

export function CameraRig() {
  const mode = useTwinStore((s) => s.cameraMode);
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const targetRef = useRef(new THREE.Vector3(0, 0, 0));
  const droneT = useRef(0);

  useEffect(() => {
    const preset = PRESETS[mode];
    if (!preset) return;
    gsap.to(camera.position, {
      x: preset.pos[0],
      y: preset.pos[1],
      z: preset.pos[2],
      duration: 1.6,
      ease: "power2.inOut",
      onUpdate: () => camera.lookAt(targetRef.current),
    });
    gsap.to(targetRef.current, {
      x: preset.target[0],
      y: preset.target[1],
      z: preset.target[2],
      duration: 1.6,
      ease: "power2.inOut",
      onUpdate: () => {
        if (controlsRef.current) {
          controlsRef.current.target.copy(targetRef.current);
          controlsRef.current.update();
        }
      },
    });
  }, [mode, camera]);

  useFrame((_, dt) => {
    if (mode === "drone" && controlsRef.current) {
      droneT.current += dt * 0.08;
      const r = 90;
      camera.position.set(
        Math.cos(droneT.current) * r,
        45 + Math.sin(droneT.current * 0.7) * 8,
        Math.sin(droneT.current) * r,
      );
      controlsRef.current.target.set(0, 5, 20);
      controlsRef.current.update();
    }
  });

  // Dynamic Camera Polar Angle Limits:
  // Surface Modes: Strictly clamped to (Math.PI / 2 - 0.04) so camera CANNOT orbit below ground level!
  // Subsurface Modes: Allow controlled subterranean inspection angles.
  const isSubsurface = mode === "underground" || mode === "well";
  const maxPolarAngle = isSubsurface ? Math.PI * 0.58 : Math.PI / 2 - 0.04;
  const minPolarAngle = isSubsurface ? 0.2 : 0.05;

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={420}
      maxPolarAngle={maxPolarAngle}
      minPolarAngle={minPolarAngle}
    />
  );
}
