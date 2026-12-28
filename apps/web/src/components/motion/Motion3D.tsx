"use client";

import React, { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Flame, Sparkles, Star } from "lucide-react";
import { cn } from "@/lib/utils";

type GlowTone = "orange" | "emerald" | "amber";

interface TiltGlowCardProps {
  children: React.ReactNode;
  className?: string;
  glowTone?: GlowTone;
  maxTilt?: number;
  lift?: number;
}

/**
 * 3D-Premium Perspective Card with spring-physics tilt, physical beveled glass depth,
 * and 60fps cursor-tracking glowing rim + crystal specular highlight.
 */
export function TiltGlowCard({
  children,
  className,
  glowTone = "orange",
  maxTilt = 8,
  lift = -6,
}: TiltGlowCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 240,
    damping: 20,
    mass: 0.6,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 240,
    damping: 20,
    mass: 0.6,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    el.style.setProperty("--mx", `${px}px`);
    el.style.setProperty("--my", `${py}px`);

    if (!prefersReduced) {
      x.set(px / rect.width - 0.5);
      y.set(py / rect.height - 0.5);
    }
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const toneClass =
    glowTone === "emerald"
      ? "fh-glow-emerald"
      : glowTone === "amber"
        ? "fh-glow-amber"
        : "";

  return (
    <div className="fh-perspective h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        whileHover={prefersReduced ? undefined : { y: lift, scale: 1.01 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className={cn(
          "fh-glow-tile fh-glass h-full rounded-2xl will-change-transform",
          toneClass,
          className,
        )}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Smooth 3D spatial entrance wrapper applied to every page transition.
 */
export function PageStage3D({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <>{children}</>;
  }

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 14, scale: 0.992 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="fh-perspective"
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth GPU-composited scroll-reveal entrance wrapper with subtle 3D depth settle.
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.58, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Glowing top scroll-progress ribbon.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#F59E0B] shadow-[0_0_16px_rgba(234,88,12,0.85)]"
    />
  );
}

/**
 * Site-wide 3D Spatial Backdrop: subtle architectural perspective grid + volumetric ambient light orbs +
 * floating frosted geometric spheres that give every page real depth for glassmorphism refraction.
 */
export function FloatingAmbientBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Subtle 3D Architectural Perspective Grid */}
      <div className="fh-3d-grid absolute -inset-x-24 -top-12 h-[540px] opacity-65" />

      {/* Volumetric Ambient Light Orbs */}
      <div className="fh-orb-drift absolute -left-24 top-12 h-[26rem] w-[26rem] rounded-full bg-[#F97316]/14 blur-[110px]" />
      <div
        className="fh-orb-drift absolute -right-24 top-1/4 h-[30rem] w-[30rem] rounded-full bg-[#F59E0B]/13 blur-[120px]"
        style={{ animationDelay: "-5s" }}
      />
      <div
        className="fh-orb-drift absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-[#15803D]/9 blur-[115px]"
        style={{ animationDelay: "-10s" }}
      />

      {/* Subtle Floating 3D Glass Spheres */}
      <div className="fh-float-slow absolute right-[8%] top-28 hidden h-16 w-16 rounded-full border border-white/75 bg-gradient-to-br from-white/70 via-orange-100/30 to-orange-300/20 shadow-[0_18px_36px_-12px_rgba(234,88,12,0.3)] backdrop-blur-md lg:block" />
      <div className="fh-float-mid absolute left-[4%] top-[58%] hidden h-12 w-12 rounded-2xl rotate-12 border border-white/70 bg-gradient-to-br from-white/65 via-emerald-100/25 to-emerald-200/20 shadow-[0_14px_30px_-10px_rgba(21,128,61,0.22)] backdrop-blur-md lg:block" />
    </div>
  );
}

const HERO_BOWLS = [
  {
    name: "Harvest Avocado & Quinoa Bowl",
    tag: "Fresh & Vibrant",
    rating: "4.9",
    eta: "22 min",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=88",
  },
  {
    name: "Wild Truffle Sourdough Pizza",
    tag: "Wood-Fired",
    rating: "4.9",
    eta: "25 min",
    image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1000&q=88",
  },
  {
    name: "Royal Saffron Dum Biryani",
    tag: "Chef Signature",
    rating: "4.8",
    eta: "26 min",
    image: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=1000&q=88",
  },
];

/**
 * Interactive 3D Floating Circular Gourmet Bowl Stage inspired by the clean overhead bowl hero:
 * - Sculpted 3D ceramic-rimmed circular plate floating over a warm sunlit orange wave
 * - Real spring-physics mouse-tracked 3D tilt + realistic floor contact shadow + orbiting 3D glow ring
 * - Subtle floating glass HUD chips & interactive 3-dish switcher
 */
export function Hero3DShowcase() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const plateRotateX = useSpring(useTransform(my, [-0.5, 0.5], [14, -14]), { stiffness: 170, damping: 20 });
  const plateRotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-16, 16]), { stiffness: 170, damping: 20 });
  const hudShiftX = useSpring(useTransform(mx, [-0.5, 0.5], [-18, 18]), { stiffness: 150, damping: 18 });
  const hudShiftY = useSpring(useTransform(my, [-0.5, 0.5], [-12, 12]), { stiffness: 150, damping: 18 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const current = HERO_BOWLS[activeIdx];

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="fh-perspective relative mx-auto flex max-w-[490px] flex-col items-center justify-center py-4"
    >
      {/* 3D Orbiting Halo Ring behind the circular bowl */}
      <div
        aria-hidden="true"
        className="fh-3d-orbit-ring pointer-events-none absolute -bottom-6 left-1/2 hidden h-60 w-[92%] -translate-x-1/2 rounded-full border-white/45 sm:block"
      />

      {/* Soft Realistic Floating Plate Drop Shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 h-16 w-72 -translate-x-1/2 rounded-full bg-[#1C1917]/30 blur-2xl"
      />

      {/* 3D Tilting Floating Gourmet Bowl */}
      <motion.div
        style={
          prefersReduced
            ? undefined
            : {
                rotateX: plateRotateX,
                rotateY: plateRotateY,
                transformStyle: "preserve-3d",
              }
        }
        className="relative flex items-center justify-center"
      >
        <div
          style={prefersReduced ? undefined : { transform: "translateZ(34px)" }}
          className="fh-glow-tile relative h-72 w-72 rounded-full border-[10px] border-white/85 bg-[#FAF6EE] p-1.5 shadow-[0_32px_70px_-16px_rgba(28,25,23,0.42),inset_0_2px_8px_rgba(255,255,255,0.95)] sm:h-[370px] sm:w-[370px] lg:h-[420px] lg:w-[420px]"
        >
          <div className="relative h-full w-full overflow-hidden rounded-full shadow-inner">
            <AnimatePresence mode="wait">
              <motion.img
                key={current.image}
                src={current.image}
                alt={current.name}
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.92, rotate: -8 }}
                animate={{ opacity: 1, scale: 1.03, rotate: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, rotate: 8 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full object-cover"
              />
            </AnimatePresence>
            {/* Subtle specular ceramic rim sheen */}
            <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-black/10 via-transparent to-white/25" />
          </div>
        </div>

        {/* Floating Top-Left 3D Glass Rating Pill */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { x: hudShiftX, y: hudShiftY, transform: "translateZ(68px)" }
          }
          className="fh-glass absolute -left-2 top-8 flex items-center gap-2 rounded-2xl px-3.5 py-2 shadow-xl sm:-left-6"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-[#FFA726] to-[#EA580C] text-white shadow-md">
            <Star className="h-4 w-4 fill-current" />
          </span>
          <div className="text-xs leading-tight">
            <p className="font-bold text-[#1C1917]">{current.rating} ★ Rated</p>
            <p className="text-[11px] text-[#57534E]">{current.tag}</p>
          </div>
        </motion.div>

        {/* Floating Bottom-Right 3D Glass Dish Badge */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { x: hudShiftX, y: hudShiftY, transform: "translateZ(64px)" }
          }
          className="fh-glass-dark absolute -right-1 bottom-10 flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs text-[#FAF6EE] shadow-2xl sm:-right-4"
        >
          <Flame className="h-4 w-4 text-[#FFA726]" />
          <div>
            <p className="font-bold">{current.name}</p>
            <p className="text-[11px] text-[#D6D3D1]">Hot in {current.eta}</p>
          </div>
        </motion.div>
      </motion.div>

      {/* Interactive Circular Dish Switcher */}
      <div className="fh-glass relative z-10 mt-6 inline-flex items-center gap-2 rounded-full px-3 py-1.5">
        <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
        {HERO_BOWLS.map((bowl, i) => (
          <button
            key={bowl.name}
            type="button"
            onClick={() => setActiveIdx(i)}
            aria-label={`Preview ${bowl.name}`}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer",
              i === activeIdx
                ? "bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white shadow-sm"
                : "text-[#57534E] hover:text-[#1C1917]",
            )}
          >
            <img src={bowl.image} alt="" className="h-4 w-4 rounded-full object-cover" />
            <span className="hidden sm:inline">{bowl.tag}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
