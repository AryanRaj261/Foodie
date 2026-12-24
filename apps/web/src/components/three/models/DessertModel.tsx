"use client";
import { Float } from "@react-three/drei";

/** Stylized procedural berry ganache dessert centerpiece framed inside the hero halos. */
export function DessertModel() {
  return (
    <Float speed={1.0} rotationIntensity={0.18} floatIntensity={0.42}>
      <group position={[1.15, -0.1, 0]} rotation={[0.2, -0.45, 0.04]} scale={1.08}>
        {/* Ceramic dessert plate */}
        <mesh position={[0, -0.46, 0]}>
          <cylinderGeometry args={[1.05, 0.88, 0.08, 48]} />
          <meshStandardMaterial color="#f5efe2" roughness={0.22} metalness={0.08} />
        </mesh>
        {/* Dark chocolate cake base */}
        <mesh position={[0, -0.16, 0]}>
          <cylinderGeometry args={[0.68, 0.72, 0.5, 42]} />
          <meshStandardMaterial color="#421e1a" roughness={0.5} metalness={0.08} />
        </mesh>
        {/* Glossy berry ganache glaze */}
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.7, 0.69, 0.11, 42]} />
          <meshStandardMaterial color="#8a2342" roughness={0.16} metalness={0.22} emissive="#8a2342" emissiveIntensity={0.1} />
        </mesh>
        {/* Whipped cream swirl */}
        <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.22, 0.1, 14, 30]} />
          <meshStandardMaterial color="#faf4e8" roughness={0.48} />
        </mesh>
        {/* Top raspberry & gold leaf accent */}
        <mesh position={[0, 0.42, 0]}>
          <sphereGeometry args={[0.15, 20, 20]} />
          <meshStandardMaterial color="#b32048" roughness={0.28} emissive="#b32048" emissiveIntensity={0.16} />
        </mesh>
        <mesh position={[0.26, 0.24, 0.22]} rotation={[0.4, 0.5, 0.3]} scale={[0.12, 0.02, 0.08]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#F4B942" roughness={0.18} metalness={0.92} emissive="#F4B942" emissiveIntensity={0.2} />
        </mesh>
      </group>
    </Float>
  );
}
