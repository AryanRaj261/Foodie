"use client";
import { FormEvent, type PointerEvent, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { CATEGORY_LIST } from "../../config/theme.config";
import type { UserLocation } from "../../lib/geo";
import { useTheme } from "../../providers/theme-provider";
import { MagneticButton } from "../animations/MagneticButton";

type MidnightCitrusHeroProps = {
  location: UserLocation;
  onLocation: () => void;
  onSearch: (query: string) => void;
  onExplore: () => void;
};

export function MidnightCitrusHero({
  location,
  onLocation,
  onSearch,
  onExplore,
}: MidnightCitrusHeroProps) {
  const { category, atmosphere, setCategory } = useTheme();
  const [query, setQuery] = useState("");
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const mediaY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.12]);
  const watermarkX = useTransform(scrollYProgress, [0, 1], ["0%", "-8%"]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim()) onSearch(query.trim());
    else onExplore();
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = heroRef.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    node.style.setProperty("--mc-px", `${((event.clientX - box.left) / box.width - 0.5) * 2}`);
    node.style.setProperty("--mc-py", `${((event.clientY - box.top) / box.height - 0.5) * 2}`);
  };

  const handlePointerLeave = () => {
    heroRef.current?.style.setProperty("--mc-px", "0");
    heroRef.current?.style.setProperty("--mc-py", "0");
  };

  return (
    <section
      ref={heroRef}
      className="mc-hero"
      aria-label="Midnight Citrus culinary showcase"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Animated gradient atmosphere synced to selected food category */}
      <div className="mc-hero-atmosphere" aria-hidden="true" />

      {/* Photorealistic commercial food background with crossfade */}
      <motion.div className="mc-hero-media" style={{ y: mediaY, scale: mediaScale }} aria-hidden="true">
        <AnimatePresence mode="wait">
          <motion.img
            key={atmosphere.id}
            src={atmosphere.image}
            alt=""
            className="mc-hero-photo"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />
        </AnimatePresence>
      </motion.div>

      {/* Deep forest readability scrim */}
      <div className="mc-hero-scrim" aria-hidden="true" />

      {/* Oversized layered Clash Display watermark */}
      <motion.div className="mc-watermark" style={{ x: watermarkX }} aria-hidden="true">
        <AnimatePresence mode="wait">
          <motion.span
            key={atmosphere.watermark}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
            {atmosphere.watermark}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      {/* Foreground Commercial Layout */}
      <div className="mc-hero-grid">
        <div className="mc-hero-copy">
          <motion.div
            className="mc-live-pill"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <i className="mc-pulse-dot" />
            <span>
              Midnight Citrus · Live in{" "}
              {[location.area, location.city !== location.area ? location.city : "", location.state]
                .filter(Boolean)
                .join(", ") || "Bhubaneswar"}
            </span>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.h1
              key={atmosphere.id}
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            >
              <span>{atmosphere.headlineTop}</span>
              <em>{atmosphere.headlineAccent}</em>
            </motion.h1>
          </AnimatePresence>

          <p className="mc-hero-desc">{atmosphere.description}</p>

          <form className="mc-search-glass" onSubmit={handleSubmit}>
            <button
              type="button"
              className="mc-loc-trigger"
              onClick={onLocation}
              aria-label="Change delivery location"
            >
              <span>⌖</span>
              <b>{location.area}</b>
              <i>⌄</i>
            </button>
            <span className="mc-search-sep" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search dishes, kitchens, or flavours…"
              aria-label="Search dishes, kitchens, or flavours"
            />
            <MagneticButton type="submit" className="mc-cta-btn pro-shimmer-btn">
              Order now →
            </MagneticButton>
          </form>

          <div className="mc-quick-cravings" aria-label="Popular cravings">
            <span>Popular:</span>
            {["Biryani", "Pizza", "Dalma", "Momos", "Chhena Poda"].map((item) => (
              <button key={item} type="button" onClick={() => onSearch(item)}>
                {item}
              </button>
            ))}
          </div>

          <div className="mc-hero-trust" aria-label="Service highlights">
            <span><b>★ 4.8</b> Guest rating</span>
            <i aria-hidden="true">·</i>
            <span><b>24 min</b> Avg local ETA</span>
            <i aria-hidden="true">·</i>
            <span><b>Free</b> delivery above ₹499</span>
            <i aria-hidden="true">·</i>
            <span>Code <b>FOODIE20</b></span>
          </div>

          <div className="mc-ingredient-note">
            <span>✦</span>
            <p>{atmosphere.ingredientNote}</p>
          </div>
        </div>

        {/* Asymmetric floating glass spotlight card with layered 3D depth */}
        <motion.div
          className="mc-hero-spotlight-wrap"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mc-spot-ring-3d" aria-hidden="true" />
          <aside className="mc-hero-spotlight">
            <span className="mc-spot-kicker">SPOTLIGHT</span>
            <b>{atmosphere.spotlightDish}</b>
            <small>{atmosphere.spotlightKitchen} · {location.area}</small>
            <button type="button" onClick={() => onSearch(atmosphere.spotlightQuery)}>
              Explore dish →
            </button>
          </aside>
        </motion.div>
      </div>

      {/* Dynamic Category Atmosphere Switcher */}
      <div className="mc-category-dock" role="tablist" aria-label="Switch food atmosphere">
        {CATEGORY_LIST.map((item) => {
          const active = item.id === category;
          return (
            <motion.button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? "mc-dock-pill active" : "mc-dock-pill"}
              onClick={() => setCategory(item.id)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.96 }}
            >
              {active && (
                <motion.span
                  layoutId="mc-dock-active-bg"
                  className="mc-dock-active-bg"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  aria-hidden="true"
                />
              )}
              <b>{item.label}</b>
              <small>{item.caption}</small>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
