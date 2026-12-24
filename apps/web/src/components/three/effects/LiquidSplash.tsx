"use client";
import { Float } from "@react-three/drei";
export function LiquidSplash() { return <Float speed={1.4} rotationIntensity={.5} floatIntensity={1}><group position={[1.9, .25, -.7]} rotation={[.3, .6, .1]}>{Array.from({ length: 14 }, (_, index) => <mesh key={index} position={[Math.sin(index * 2.1) * 1.3, Math.cos(index * 1.7) * .8, Math.sin(index) * .45]} scale={.05 + (index % 3) * .025}><sphereGeometry args={[1, 14, 14]}/><meshStandardMaterial color="#F07838" roughness={.25} metalness={.15}/></mesh>)}</group></Float>; }
