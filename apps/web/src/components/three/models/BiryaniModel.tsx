"use client";
import { Float } from "@react-three/drei";

const grains = [
  [-0.36, 0.16, 0.18],
  [0.12, 0.22, 0.28],
  [0.34, 0.15, -0.16],
  [-0.18, 0.2, -0.26],
  [0.04, 0.24, -0.04],
  [-0.24, 0.18, 0.02],
  [0.24, 0.18, 0.08],
  [-0.04, 0.17, 0.34],
] as const;

/** Stylized procedural saffron biryani handi framed inside the hero halos. */
export function BiryaniModel() {
  return (
    <Float speed={0.95} rotationIntensity={0.18} floatIntensity={0.4}>
      <group position={[1.15, -0.12, 0]} rotation={[0.24, -0.45, 0.04]} scale={1.08}>
        {/* Terracotta handi bowl */}
        <mesh position={[0, -0.12, 0]} scale={[1, 0.78, 1]}>
          <sphereGeometry args={[0.92, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#8c4223" roughness={0.62} metalness={0.08} />
        </mesh>
        {/* Brass rim collar */}
        <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.88, 0.07, 14, 44]} />
          <meshStandardMaterial color="#d9a13b" roughness={0.28} metalness={0.72} />
        </mesh>
        {/* Basmati rice mound */}
        <mesh position={[0, -0.08, 0]} scale={[1, 0.42, 1]}>
          <sphereGeometry args={[0.84, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f5e6be" roughness={0.7} />
        </mesh>
        {/* Saffron swirls & spiced pieces */}
        {grains.map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]} rotation={[0.2, index * 0.9, 0.4]} scale={[0.14, 0.06, 0.08]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? "#F4B942" : "#C75A26"}
              emissive={index % 2 === 0 ? "#F4B942" : "#000000"}
              emissiveIntensity={index % 2 === 0 ? 0.14 : 0}
              roughness={0.48}
            />
          </mesh>
        ))}
        {/* Mint garnish on top */}
        <mesh position={[0.04, 0.3, 0.02]} rotation={[0.25, 0.5, 0.3]} scale={[0.16, 0.03, 0.09]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#4e8a48" roughness={0.42} />
        </mesh>
      </group>
    </Float>
  );
}
