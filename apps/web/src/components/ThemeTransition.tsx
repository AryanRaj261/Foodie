"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useTheme } from "../providers/theme-provider";

/** Dedicated subtle cinematic transition pulse when theme mode or food category shifts. */
export function ThemeTransition() {
  const { transitionKey } = useTheme();
  const [activeKey, setActiveKey] = useState<number | null>(null);

  useEffect(() => {
    if (transitionKey === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raf = window.requestAnimationFrame(() => setActiveKey(transitionKey));
    const timer = window.setTimeout(() => setActiveKey(null), 520);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [transitionKey]);

  return (
    <AnimatePresence>
      {activeKey !== null && (
        <motion.div
          key={activeKey}
          className="theme-transition-veil"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 0.42, scale: 1.08 }}
          exit={{ opacity: 0, scale: 1.18 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        />
      )}
    </AnimatePresence>
  );
}
