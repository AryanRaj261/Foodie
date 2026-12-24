"use client";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

type ScrollParallaxProps = {
  children: ReactNode;
  className?: string;
  /** Vertical travel in pixels from entry to exit of viewport. */
  offset?: number;
  /** Subtle 3D tilt angle in degrees across scroll travel. */
  tilt?: number;
  /** Scale interpolation range [start, center, end]. */
  scaleRange?: [number, number, number];
};

export function ScrollParallax({
  children,
  className = "",
  offset = 36,
  tilt = 0,
  scaleRange,
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.35,
  });

  const y = useTransform(smooth, [0, 1], [offset, -offset]);
  const rotateX = useTransform(smooth, [0, 0.5, 1], [tilt, 0, -tilt]);
  const scale = useTransform(smooth, [0, 0.5, 1], scaleRange ?? [1, 1, 1]);

  return (
    <div ref={ref} className={`parallax-wrap ${className}`}>
      <motion.div
        style={{
          y,
          rotateX: tilt ? rotateX : undefined,
          scale: scaleRange ? scale : undefined,
          transformPerspective: tilt ? 1100 : undefined,
        }}
        className="parallax-inner"
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Smooth continuous 3D elevation + subtle rotation for cards as you scroll past. */
export function ScrollDepthSection({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });

  const smooth = useSpring(scrollYProgress, { stiffness: 110, damping: 24 });
  const opacity = useTransform(smooth, [0, 0.45, 1], [0.4, 0.92, 1]);
  const y = useTransform(smooth, [0, 1], [44, 0]);
  const rotateX = useTransform(smooth, [0, 1], [6, 0]);
  const scale = useTransform(smooth, [0, 1], [0.96, 1]);

  return (
    <div ref={ref} className={`depth-section-wrap ${className}`}>
      <motion.div
        style={{ opacity, y, rotateX, scale, transformPerspective: 1200, transformOrigin: "50% 100%" }}
        className="depth-section-inner"
      >
        {children}
      </motion.div>
    </div>
  );
}
