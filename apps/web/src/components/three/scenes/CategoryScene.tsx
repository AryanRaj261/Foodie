"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import type { Group, Mesh } from "three";
import { BurgerModel } from "../models/BurgerModel";
import { PizzaModel } from "../models/PizzaModel";
import { BiryaniModel } from "../models/BiryaniModel";
import { PassionFruitModel } from "../models/PassionFruitModel";
import { DessertModel } from "../models/DessertModel";
import { FloatingIngredients } from "../effects/FloatingIngredients";
import { LiquidSplash } from "../effects/LiquidSplash";
import { WaterDroplets } from "../effects/WaterDroplets";
import { SteamEffect } from "../effects/SteamEffect";
import type { FoodCategory } from "../../../stores/experience.store";

const palette: Record<FoodCategory, string> = {
  burgers: "#F07838",
  pizza: "#DE4A2C",
  biryani: "#F4B942",
  beverages: "#B32C9D",
  desserts: "#9A3452",
  healthy: "#79A96A",
  indian: "#C76B2D",
};

function OrbitalHalos({ color }: { color: string }) {
  const ref = useRef<Group>(null);
  const coreRef = useRef<Mesh>(null);

  useFrame((state) => {
    const group = ref.current;
    const t = state.clock.getElapsedTime();
    if (group) {
      group.children[0].rotation.z = t * 0.24;
      group.children[1].rotation.z = -t * 0.18;
      group.children[1].rotation.x = Math.PI / 2.6 + Math.sin(t * 0.45) * 0.12;
      group.children[2].rotation.y = t * 0.2;
      group.children[2].rotation.x = Math.PI / 1.9 + Math.cos(t * 0.32) * 0.08;
    }
    if (coreRef.current) {
      const pulse = 1 + Math.sin(t * 1.4) * 0.06;
      coreRef.current.scale.set(pulse, pulse, pulse);
    }
  });

  return (
    <group position={[1.15, 0, -0.45]}>
      <group ref={ref}>
        <mesh rotation={[Math.PI / 3.2, 0.3, 0]}>
          <torusGeometry args={[1.9, 0.02, 12, 96]} />
          <meshStandardMaterial color="#F4B942" emissive="#F4B942" emissiveIntensity={1.2} roughness={0.2} metalness={0.65} />
        </mesh>
        <mesh rotation={[Math.PI / 2.6, -0.45, 0.5]}>
          <torusGeometry args={[2.32, 0.015, 12, 96]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.05} roughness={0.25} metalness={0.55} />
        </mesh>
        <mesh rotation={[Math.PI / 1.9, 0.15, 0.8]}>
          <torusGeometry args={[2.7, 0.01, 10, 120]} />
          <meshStandardMaterial color="#98c4a6" emissive="#98c4a6" emissiveIntensity={0.65} roughness={0.3} metalness={0.4} transparent opacity={0.65} />
        </mesh>
      </group>
      {/* Pulsing ambient aura ring behind centerpiece */}
      <mesh ref={coreRef} position={[0, 0, -0.5]}>
        <ringGeometry args={[1.05, 1.58, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.14} />
      </mesh>
    </group>
  );
}

export function CategoryScene({ category }: { category: FoodCategory }) {
  const accent = palette[category];
  const stageRef = useRef<Group>(null);

  useFrame((state) => {
    const stage = stageRef.current;
    if (!stage) return;
    const t = state.clock.getElapsedTime();
    stage.rotation.y = Math.sin(t * 0.25) * 0.14;
  });

  const model =
    category === "pizza" ? <PizzaModel /> :
    category === "biryani" || category === "indian" ? <BiryaniModel /> :
    category === "beverages" ? <PassionFruitModel /> :
    category === "desserts" ? <DessertModel /> :
    <BurgerModel />;

  return (
    <group>
      <fog attach="fog" args={["#183A2B", 6.5, 16]} />
      <OrbitalHalos color={accent} />
      <group ref={stageRef}>
        {model}
      </group>
      <FloatingIngredients accent={accent} />
      {category === "burgers" || category === "beverages" ? <LiquidSplash /> : null}
      {category === "beverages" ? <WaterDroplets /> : null}
      {category === "biryani" || category === "indian" ? <SteamEffect /> : null}
      <Sparkles count={category === "beverages" ? 110 : 72} scale={[10, 5.4, 4.4]} size={2.5} speed={0.4} color={accent} />
    </group>
  );
}
