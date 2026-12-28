"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Flame, Leaf, ShieldCheck, Sparkles, Star, Truck, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type GlowTone = "orange" | "emerald" | "amber";

let cachedCoarsePointer: boolean | null = null;
function isCoarsePointer(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedCoarsePointer === null) {
    cachedCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  }
  return cachedCoarsePointer;
}

interface TiltGlowCardProps {
  children: React.ReactNode;
  className?: string;
  glowTone?: GlowTone;
  maxTilt?: number;
  lift?: number;
  conicGlow?: boolean;
  prism?: boolean;
}

/**
 * Advanced 3D Perspective Card with spring-physics tilt, dynamic cursor-reactive
 * glare sheen, glowing spotlight tile border, and optional animated conic rim.
 */
export function TiltGlowCard({
  children,
  className,
  glowTone = "orange",
  maxTilt = 9,
  lift = -7,
  conicGlow = false,
  prism = false,
}: TiltGlowCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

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
  const glareBg = useMotionTemplate`radial-gradient(240px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.22), transparent 72%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCoarsePointer()) return;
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
      glareX.set((px / rect.width) * 100);
      glareY.set((py / rect.height) * 100);
    }
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    glareX.set(50);
    glareY.set(50);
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
        whileHover={prefersReduced ? undefined : { y: lift, scale: 1.015 }}
        whileTap={prefersReduced ? undefined : { scale: 0.985 }}
        transition={{ type: "spring", stiffness: 290, damping: 21 }}
        className={cn(
          "fh-glow-tile h-full rounded-2xl will-change-transform",
          prism ? "fh-glass-prism" : "fh-glass",
          conicGlow && "fh-conic-glow",
          toneClass,
          className,
        )}
      >
        {!prefersReduced && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            className="pointer-events-none absolute inset-0 z-1 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Magnetic spring-physics wrapper that gently attracts CTA buttons toward the cursor.
 */
export function MagneticButton({
  children,
  className,
  strength = 10,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 260, damping: 18, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 260, damping: 18, mass: 0.4 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    mx.set(dx * strength);
    my.set(dy * strength);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={prefersReduced ? undefined : { x: sx, y: sy }}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.div>
  );
}

/**
 * Global ambient spotlight aura that smoothly follows the desktop pointer,
 * giving frosted glass cards a responsive atmospheric glow as you explore.
 */
export function CursorGlowAura() {
  const prefersReduced = useReducedMotion();
  const rawX = useMotionValue(-400);
  const rawY = useMotionValue(-400);
  const x = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.5 });

  useEffect(() => {
    if (prefersReduced || typeof window === "undefined" || isCoarsePointer()) return;
    const onMove = (e: MouseEvent) => {
      rawX.set(e.clientX - 210);
      rawY.set(e.clientY - 210);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [prefersReduced, rawX, rawY]);

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      className="pointer-events-none fixed left-0 top-0 -z-10 hidden h-105 w-105 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.13)_0%,rgba(245,158,11,0.06)_42%,transparent_72%)] blur-2xl lg:block"
    />
  );
}

/**
 * 3D Perspective Stagger Container & Tile for cascading scroll entrances.
 */
export function StaggerGrid3D({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.065 } },
      }}
      className={cn("fh-perspective", className)}
    >
      {children}
    </motion.div>
  );
}

export function StaggerTile3D({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24, rotateX: 10, scale: 0.96 },
        visible: {
          opacity: 1,
          y: 0,
          rotateX: 0,
          scale: 1,
          transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const MARQUEE_PERKS = [
  { icon: Flame, label: "Wood-Fired Artisanal Kitchens", tone: "text-orange-primary" },
  { icon: Truck, label: "Live Socket.IO Order Tracking", tone: "text-veg" },
  { icon: Sparkles, label: "Multi-Restaurant Smart Cart", tone: "text-[#F59E0B]" },
  { icon: ShieldCheck, label: "Server-Verified GST & Payments", tone: "text-orange-primary" },
  { icon: Leaf, label: "Pure Veg & Spice-Level Filters", tone: "text-veg" },
  { icon: Zap, label: "Scheduled & 1-Click Reorder", tone: "text-[#F59E0B]" },
];

/**
 * Infinite glowing 3D glass ribbon strip highlighting live platform perks.
 */
export function KineticMarquee() {
  const items = [...MARQUEE_PERKS, ...MARQUEE_PERKS];
  return (
    <div
      aria-label="FoodieHub highlights"
      className="fh-marquee-wrap relative overflow-hidden border-y border-border-warm/75 bg-white/55 py-3.5 backdrop-blur-md"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-linear-to-r from-cream to-transparent dark:from-[#13110F]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-linear-to-l from-cream to-transparent dark:from-[#13110F]" />
      <div className="fh-marquee-track gap-4">
        {items.map((item, idx) => (
          <span
            key={`${item.label}-${idx}`}
            className="fh-glass fh-pill-3d inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold text-charcoal"
          >
            <item.icon className={cn("h-3.5 w-3.5", item.tone)} />
            {item.label}
          </span>
        ))}
      </div>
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
      viewport={{ once: true, amount: 0.08 }}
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
      className="fixed inset-x-0 top-0 z-50 h-0.75 origin-left bg-linear-to-r from-orange-primary via-orange-bright to-[#F59E0B] shadow-[0_0_18px_rgba(234,88,12,0.9)]"
    />
  );
}

/**
 * Site-wide 3D Spatial Backdrop: architectural perspective horizon grid + volumetric ambient orbs +
 * levitating frosted geometric prisms for authentic glassmorphism depth.
 */
export function FloatingAmbientBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Subtle 3D Architectural Perspective Grid */}
      <div className="fh-3d-grid absolute -inset-x-24 -top-12 h-135 opacity-70" />

      {/* Volumetric Ambient Light Orbs */}
      <div className="fh-orb-drift absolute -left-24 top-12 h-112 w-md rounded-full bg-orange-bright/16 blur-[115px]" />
      <div
        className="fh-orb-drift absolute -right-24 top-1/4 h-128 w-lg rounded-full bg-[#F59E0B]/14 blur-[125px]"
        style={{ animationDelay: "-5s" }}
      />
      <div
        className="fh-orb-drift absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-veg/10 blur-[115px]"
        style={{ animationDelay: "-10s" }}
      />

      {/* Levitating 3D Glass Prisms */}
      <div className="fh-float-slow absolute right-[7%] top-28 hidden h-16 w-16 rounded-full border border-white/75 bg-linear-to-br from-white/75 via-orange-100/35 to-orange-400/25 shadow-[0_20px_42px_-12px_rgba(234,88,12,0.36)] backdrop-blur-md lg:block" />
      <div className="fh-float-mid absolute left-[4%] top-[56%] hidden h-12 w-12 rounded-2xl rotate-12 border border-white/70 bg-linear-to-br from-white/65 via-emerald-100/30 to-emerald-300/20 shadow-[0_16px_34px_-10px_rgba(21,128,61,0.28)] backdrop-blur-md lg:block" />
      <div className="fh-float-slow absolute bottom-[18%] right-[12%] hidden h-10 w-10 rounded-xl -rotate-12 border border-white/65 bg-linear-to-br from-amber-100/50 via-orange-200/30 to-transparent shadow-[0_14px_30px_-8px_rgba(245,158,11,0.32)] backdrop-blur-md xl:block" />
    </div>
  );
}

const HERO_BOWLS = [
  {
    name: "Harvest Avocado & Quinoa Bowl",
    tag: "Fresh & Vibrant",
    rating: "4.9",
    eta: "22 min",
    kcal: "420 kcal",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=88",
  },
  {
    name: "Wild Truffle Sourdough Pizza",
    tag: "Wood-Fired",
    rating: "4.9",
    eta: "25 min",
    kcal: "640 kcal",
    image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1000&q=88",
  },
  {
    name: "Royal Saffron Dum Biryani",
    tag: "Chef Signature",
    rating: "4.8",
    eta: "26 min",
    kcal: "580 kcal",
    image: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=1000&q=88",
  },
];

/**
 * Advanced Interactive 3D Floating Circular Gourmet Bowl Stage:
 * - Dual counter-rotating 3D orbital rings + animated conic glow halo
 * - Multi-depth spring-physics mouse parallax (`translateZ(34px / 68px / 82px)`)
 * - Levitating frosted glass garnish orbs & floating HUD cards
 */
export function Hero3DShowcase() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const plateRotateX = useSpring(useTransform(my, [-0.5, 0.5], [16, -16]), { stiffness: 170, damping: 20 });
  const plateRotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-18, 18]), { stiffness: 170, damping: 20 });
  const hudShiftX = useSpring(useTransform(mx, [-0.5, 0.5], [-22, 22]), { stiffness: 150, damping: 18 });
  const hudShiftY = useSpring(useTransform(my, [-0.5, 0.5], [-15, 15]), { stiffness: 150, damping: 18 });
  const counterShiftX = useSpring(useTransform(mx, [-0.5, 0.5], [16, -16]), { stiffness: 140, damping: 18 });
  const counterShiftY = useSpring(useTransform(my, [-0.5, 0.5], [12, -12]), { stiffness: 140, damping: 18 });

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
      className="fh-perspective relative mx-auto flex max-w-125 flex-col items-center justify-center py-4"
    >
      {/* Dual Counter-Rotating 3D Orbital Halo Rings */}
      <div
        aria-hidden="true"
        className="fh-3d-orbit-ring pointer-events-none absolute -bottom-5 left-1/2 hidden h-64 w-[96%] -translate-x-1/2 rounded-full sm:block"
      />
      <div
        aria-hidden="true"
        className="fh-3d-orbit-ring-reverse pointer-events-none absolute -bottom-1 left-1/2 hidden h-52 w-[82%] -translate-x-1/2 rounded-full sm:block"
      />

      {/* Soft Realistic Floating Plate Drop Shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 h-16 w-72 -translate-x-1/2 rounded-full bg-charcoal/35 blur-2xl"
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
          style={prefersReduced ? undefined : { transform: "translateZ(36px)" }}
          className="fh-glow-tile fh-conic-glow relative h-60 w-60 rounded-full border-8 border-white/88 bg-cream p-1.5 shadow-[0_34px_76px_-16px_rgba(28,25,23,0.48),inset_0_2px_10px_rgba(255,255,255,0.96)] sm:h-90 sm:w-90 sm:border-10 lg:h-105 lg:w-105"
        >
          <div className="relative h-full w-full overflow-hidden rounded-full shadow-inner">
            <AnimatePresence mode="wait">
              <motion.img
                key={current.image}
                src={current.image}
                alt={current.name}
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.9, rotate: -10 }}
                animate={{ opacity: 1, scale: 1.04, rotate: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, rotate: 10 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full object-cover"
              />
            </AnimatePresence>
            {/* Subtle specular ceramic rim sheen */}
            <div className="pointer-events-none absolute inset-0 rounded-full bg-linear-to-tr from-black/12 via-transparent to-white/28" />
          </div>
        </div>

        {/* Floating Top-Left 3D Glass Rating Pill */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { x: hudShiftX, y: hudShiftY, transform: "translateZ(72px)" }
          }
          className="fh-glass-prism fh-glow-tile absolute left-0 top-2 flex items-center gap-2 rounded-2xl px-2.5 py-1.5 shadow-xl sm:-left-6 sm:top-8 sm:gap-2.5 sm:px-3.5 sm:py-2"
        >
          <span className="fh-beacon flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-b from-[#FFA726] to-orange-primary text-white shadow-md">
            <Star className="h-4 w-4 fill-current" />
          </span>
          <div className="text-xs leading-tight">
            <p className="font-bold text-charcoal">{current.rating} ★ Rated</p>
            <p className="text-[11px] text-charcoal-muted">{current.tag}</p>
          </div>
        </motion.div>

        {/* Floating Top-Right Counter-Parallax Freshness Chip */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { x: counterShiftX, y: counterShiftY, transform: "translateZ(62px)" }
          }
          className="fh-glass-prism absolute -right-1 top-14 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-veg shadow-lg sm:flex"
        >
          <Leaf className="h-3.5 w-3.5" />
          <span>{current.kcal} · Fresh</span>
        </motion.div>

        {/* Floating Bottom-Right 3D Obsidian Glass Dish Badge */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { x: hudShiftX, y: hudShiftY, transform: "translateZ(78px)" }
          }
          className="fh-glass-dark absolute bottom-3 right-0 flex max-w-53.75 items-center gap-2 rounded-2xl px-3 py-2 text-[11px] text-cream shadow-2xl sm:-right-4 sm:bottom-10 sm:max-w-none sm:gap-2.5 sm:px-4 sm:py-2.5 sm:text-xs"
        >
          <Flame className="h-4 w-4 text-[#FFA726]" />
          <div>
            <p className="font-bold">{current.name}</p>
            <p className="text-[11px] text-[#D6D3D1]">Hot in {current.eta} · Live GPS</p>
          </div>
        </motion.div>
      </motion.div>

      {/* Interactive Circular Dish Switcher */}
      <div className="fh-glass-prism relative z-10 mt-6 inline-flex items-center gap-2 rounded-full px-3 py-1.5 shadow-lg">
        <Sparkles className="h-3.5 w-3.5 text-orange-primary" />
        {HERO_BOWLS.map((bowl, i) => (
          <button
            key={bowl.name}
            type="button"
            onClick={() => setActiveIdx(i)}
            aria-label={`Preview ${bowl.name}`}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer",
              i === activeIdx
                ? "bg-linear-to-r from-orange-bright to-orange-primary text-white shadow-[0_6px_16px_-4px_rgba(234,88,12,0.75)]"
                : "text-charcoal-muted hover:text-charcoal",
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
