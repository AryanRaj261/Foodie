"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Camera } from "three";

export function CameraController() {
  const { pointer, camera } = useThree();
  const cameraRef = useRef<Camera | null>(null);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    cameraRef.current = camera;
    const updateScroll = () => {
      const heroHeight = Math.max(window.innerHeight, 700);
      scrollProgressRef.current = Math.max(0, Math.min(window.scrollY / heroHeight, 1.4));
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, [camera]);

  useFrame(() => {
    const activeCamera = cameraRef.current;
    if (!activeCamera) return;
    const s = scrollProgressRef.current;
    const targetX = pointer.x * 0.42 + s * 0.55;
    const targetY = pointer.y * 0.24 - s * 0.35 + 0.1;
    const targetZ = 5.6 - s * 1.1;

    activeCamera.position.x += (targetX - activeCamera.position.x) * 0.045;
    activeCamera.position.y += (targetY - activeCamera.position.y) * 0.045;
    activeCamera.position.z += (targetZ - activeCamera.position.z) * 0.045;
    activeCamera.lookAt(0.35, -s * 0.15, 0);
  });

  return null;
}
