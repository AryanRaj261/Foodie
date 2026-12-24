"use client";
import { Environment, Lightformer } from "@react-three/drei";

export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.65} color="#f5efe2" />
      <hemisphereLight args={["#ffdf9e", "#10281c", 0.9]} />
      <directionalLight position={[4, 5, 4]} intensity={3.1} color="#F4B942" />
      <pointLight position={[-4, 1.2, 2.4]} intensity={20} distance={14} decay={2} color="#F07838" />
      <pointLight position={[3.2, -2, -2.5]} intensity={14} distance={12} decay={2} color="#79c496" />
      <Environment resolution={128}>
        <Lightformer form="ring" color="#F4B942" intensity={2.4} scale={[9, 9, 1]} position={[0, 2, -4]} />
        <Lightformer form="rect" color="#F07838" intensity={1.4} scale={[6, 3, 1]} position={[-4, 1, 2]} rotation={[0, Math.PI / 3, 0]} />
        <Lightformer form="circle" color="#a6d8b5" intensity={1.2} scale={4} position={[4, -1, 3]} />
      </Environment>
    </>
  );
}
