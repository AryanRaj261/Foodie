"use client";
import { Float } from "@react-three/drei";

const seeds = [
  [-0.36, 0.62, 0.48],
  [0.14, 0.72, 0.46],
  [0.45, 0.56, 0.25],
  [-0.12, 0.66, -0.45],
  [0.28, 0.64, -0.42],
  [-0.5, 0.54, -0.1],
  [0.02, 0.8, 0.16],
  [-0.28, 0.74, 0.08],
] as const;

/** Stylized procedural burger centerpiece; photographic hero renders behind it as fallback. */
export function BurgerModel() {
  return (
    <Float speed={1.25} rotationIntensity={0.22} floatIntensity={0.44}>
      <group position={[1.15, -0.05, 0]} rotation={[0.16, -0.5, 0.04]} scale={1.08}>
        {/* Rounded top bun */}
        <mesh position={[0, 0.26, 0]} scale={[1, 0.68, 1]}>
          <sphereGeometry args={[0.82, 42, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#c97b34" roughness={0.42} metalness={0.04} />
        </mesh>
        {/* Sesame accents */}
        {seeds.map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]} scale={[0.055, 0.022, 0.03]} rotation={[0.2, index * 0.7, 0.3]}>
            <sphereGeometry args={[1, 10, 10]} />
            <meshStandardMaterial color="#f6e3be" roughness={0.5} />
          </mesh>
        ))}
        {/* Crisp lettuce ring */}
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.66, 0.18, 12, 36]} />
          <meshStandardMaterial color="#73ad5d" roughness={0.56} />
        </mesh>
        {/* Tomato slice */}
        <mesh position={[0.03, 0.02, 0.02]}>
          <cylinderGeometry args={[0.76, 0.76, 0.09, 36]} />
          <meshStandardMaterial color="#d44b2c" roughness={0.34} metalness={0.05} />
        </mesh>
        {/* Melted cheddar slice tilted slightly */}
        <mesh position={[0, -0.08, 0]} rotation={[0.04, 0.48, -0.05]}>
          <boxGeometry args={[1.32, 0.075, 1.32]} />
          <meshStandardMaterial color="#f4b942" roughness={0.28} metalness={0.08} emissive="#f4b942" emissiveIntensity={0.08} />
        </mesh>
        {/* Seared patty */}
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.77, 0.75, 0.28, 40]} />
          <meshStandardMaterial color="#4e2c21" roughness={0.68} metalness={0.06} />
        </mesh>
        {/* Bottom bun */}
        <mesh position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.76, 0.68, 0.22, 40]} />
          <meshStandardMaterial color="#c7742e" roughness={0.48} metalness={0.04} />
        </mesh>
      </group>
    </Float>
  );
}
