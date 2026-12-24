"use client";
import { Float } from "@react-three/drei";
export function WaterDroplets() { return <>{Array.from({ length: 12 }, (_, index) => <Float key={index} speed={.8 + index * .04} floatIntensity={.7}><mesh position={[-2 + (index % 4) * 1.25, -.9 + Math.floor(index / 4) * .95, -1]} scale={.04 + (index % 3) * .025}><sphereGeometry args={[1,12,12]}/><meshPhysicalMaterial color="#c7f5ff" transmission={.65} transparent opacity={.65} roughness={.05}/></mesh></Float>)}</>; }
