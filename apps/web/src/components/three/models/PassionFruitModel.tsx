"use client";
import { Float } from "@react-three/drei";

const seeds = [
  [-0.22, 0.12, 0.64],
  [-0.36, 0.04, 0.6],
  [-0.14, -0.08, 0.64],
  [-0.32, -0.14, 0.6],
  [-0.25, -0.02, 0.68],
  [-0.42, 0.1, 0.52],
] as const;

/** Stylized procedural passion-fruit & glass splash centerpiece framed inside the hero halos. */
export function PassionFruitModel() {
  return (
    <Float speed={1.3} rotationIntensity={0.22} floatIntensity={0.58}>
      <group position={[1.15, -0.05, 0]} rotation={[0.14, -0.4, 0.06]} scale={1.12}>
        {/* Whole glossy passion fruit */}
        <mesh position={[0.28, 0.02, -0.05]}>
          <sphereGeometry args={[0.72, 36, 36]} />
          <meshStandardMaterial color="#6d1c68" roughness={0.26} metalness={0.14} />
        </mesh>
        {/* Cut half shell */}
        <mesh position={[-0.3, -0.04, 0.36]} rotation={[0.2, 0.28, 0]}>
          <sphereGeometry args={[0.5, 32, 24]} />
          <meshStandardMaterial color="#87247a" roughness={0.34} metalness={0.1} />
        </mesh>
        {/* Golden pulp face */}
        <mesh position={[-0.28, -0.02, 0.52]} rotation={[0.1, 0.28, 0]} scale={[0.92, 0.92, 0.35]}>
          <sphereGeometry args={[0.45, 28, 22]} />
          <meshStandardMaterial color="#F4B942" roughness={0.22} emissive="#F4B942" emissiveIntensity={0.18} />
        </mesh>
        {/* Seeds */}
        {seeds.map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]} scale={[0.042, 0.055, 0.032]}>
            <sphereGeometry args={[1, 10, 10]} />
            <meshStandardMaterial color="#281020" roughness={0.2} metalness={0.25} />
          </mesh>
        ))}
        {/* Citrus twist accent ring */}
        <mesh position={[0.48, 0.56, 0.32]} rotation={[0.8, 0.4, 0.5]}>
          <torusGeometry args={[0.26, 0.045, 12, 28]} />
          <meshStandardMaterial color="#F07838" roughness={0.3} emissive="#F07838" emissiveIntensity={0.18} />
        </mesh>
      </group>
    </Float>
  );
}
