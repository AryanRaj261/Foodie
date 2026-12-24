"use client";
import { Float } from "@react-three/drei";

const toppings = [
  [-0.38, 0.08, 0.25],
  [0.24, 0.08, 0.42],
  [0.42, 0.08, -0.22],
  [-0.22, 0.08, -0.44],
  [0.02, 0.08, 0.06],
  [-0.48, 0.08, -0.18],
  [0.14, 0.08, -0.14],
] as const;

const basil = [
  [-0.14, 0.1, 0.34],
  [0.32, 0.1, 0.12],
  [-0.08, 0.1, -0.22],
] as const;

/** Stylized procedural wood-fired pizza centerpiece framed inside the hero halos. */
export function PizzaModel() {
  return (
    <Float speed={1.15} rotationIntensity={0.2} floatIntensity={0.42}>
      <group position={[1.15, -0.05, 0]} rotation={[0.52, -0.35, 0.18]} scale={1.06}>
        {/* Golden crust rim */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.92, 0.13, 18, 48]} />
          <meshStandardMaterial color="#c97b34" roughness={0.58} metalness={0.04} />
        </mesh>
        {/* Dough base */}
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.92, 0.88, 0.09, 48]} />
          <meshStandardMaterial color="#d9944c" roughness={0.62} />
        </mesh>
        {/* Tomato sauce layer */}
        <mesh position={[0, 0.032, 0]}>
          <cylinderGeometry args={[0.82, 0.82, 0.03, 44]} />
          <meshStandardMaterial color="#cf3e26" roughness={0.38} />
        </mesh>
        {/* Melted mozzarella layer */}
        <mesh position={[0, 0.052, 0]}>
          <cylinderGeometry args={[0.76, 0.78, 0.028, 40]} />
          <meshStandardMaterial color="#f6e6bd" roughness={0.32} emissive="#f4b942" emissiveIntensity={0.06} />
        </mesh>
        {/* Pepperoni slices */}
        {toppings.map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]}>
            <cylinderGeometry args={[0.14, 0.14, 0.03, 20]} />
            <meshStandardMaterial color="#a62b1c" roughness={0.42} />
          </mesh>
        ))}
        {/* Fresh basil leaves */}
        {basil.map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]} rotation={[0.1, index * 1.1, 0.2]} scale={[0.13, 0.025, 0.075]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#4e8a48" roughness={0.45} />
          </mesh>
        ))}
      </group>
    </Float>
  );
}
