"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

const specks = Array.from({ length: 24 }, (_, index) => {
  const angle = (index / 24) * Math.PI * 2;
  const radius = 1.9 + (index % 4) * 0.48;
  return {
    id: index,
    x: Math.cos(angle) * radius,
    y: -1.35 + ((index * 0.63) % 2.7),
    z: Math.sin(angle) * radius * 0.62 - 0.35,
    scale: 0.032 + (index % 5) * 0.015,
    kind: index % 3,
    phase: index * 0.9,
  };
});

export function FloatingIngredients({ accent = "#F07838" }: { accent?: string }) {
  const orbitRef = useRef<Group>(null);

  useFrame((state) => {
    const group = orbitRef.current;
    if (!group) return;
    const t = state.clock.getElapsedTime();
    group.rotation.y = t * 0.14;
    group.rotation.x = Math.sin(t * 0.25) * 0.08;
    group.children.forEach((child, index) => {
      const speck = specks[index];
      if (!speck) return;
      child.position.y = speck.y + Math.sin(t * 0.8 + speck.phase) * 0.18;
      child.rotation.x = t * 0.5 + speck.phase;
      child.rotation.z = t * 0.35;
    });
  });

  return (
    <group ref={orbitRef}>
      {specks.map((speck) => {
        const color = speck.kind === 0 ? "#F4B942" : speck.kind === 1 ? accent : "#79A96A";
        return (
          <mesh key={speck.id} position={[speck.x, speck.y, speck.z]} scale={speck.scale}>
            {speck.kind === 0 ? (
              <octahedronGeometry args={[1, 0]} />
            ) : speck.kind === 1 ? (
              <torusGeometry args={[0.9, 0.32, 10, 18]} />
            ) : (
              <sphereGeometry args={[1, 12, 12]} />
            )}
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={speck.kind === 0 ? 0.45 : 0.15}
              roughness={0.32}
              metalness={0.18}
            />
          </mesh>
        );
      })}
    </group>
  );
}
