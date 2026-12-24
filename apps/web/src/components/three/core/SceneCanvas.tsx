"use client";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Component, Suspense, useState, type ReactNode } from "react";
import { CameraController } from "./CameraController";
import { SceneLighting } from "./SceneLighting";
import { CategoryScene } from "../scenes/CategoryScene";
import type { FoodCategory } from "../../../stores/experience.store";

class WebGLErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() { return this.state.hasError ? this.props.fallback : this.props.children; }
}

export function SceneCanvas({ category }: { category: FoodCategory }) {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) return null;

  return (
    <WebGLErrorBoundary fallback={null}>
      <div className="scene-canvas" aria-hidden="true">
        <Canvas
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
          camera={{ position: [0, 0.1, 5.6], fov: 38 }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (event: Event) => {
              event.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener("webglcontextlost", handleLost, false);
          }}
        >
          <Suspense fallback={null}>
            <SceneLighting />
            <CameraController />
            <CategoryScene category={category} />
            <EffectComposer multisampling={0}>
              <Bloom intensity={0.72} luminanceThreshold={0.62} mipmapBlur />
              <Vignette eskil={false} offset={0.2} darkness={0.38} />
            </EffectComposer>
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
