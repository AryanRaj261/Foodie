"use client";

import { motion } from "framer-motion";
import { Monitor, Moon, Sun } from "lucide-react";
import { useApp, type ThemeMode } from "@/components/providers/AppProvider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  variant?: "pill" | "segmented";
  className?: string;
}

const MODES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

/**
 * Interactive Light / Dark / System theme switcher with smooth Framer Motion transitions.
 */
export function ThemeToggle({ variant = "pill", className }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useApp();

  if (variant === "segmented") {
    return (
      <div
        role="radiogroup"
        aria-label="Theme preference"
        className={cn(
          "inline-flex items-center gap-1 rounded-xl border border-[#E7DECB] bg-[#F3EADC] p-1",
          className,
        )}
      >
        {MODES.map((m) => {
          const active = theme === m.id;
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(m.id)}
              className={cn(
                "relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active ? "text-white" : "text-[#57534E] hover:text-[#1C1917]",
              )}
            >
              {active && (
                <motion.span
                  layoutId="fh-theme-segment"
                  className="absolute inset-0 -z-0 rounded-lg bg-gradient-to-b from-[#F97316] to-[#EA580C] shadow-sm"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{m.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Dark mode active — click for Light mode" : "Light mode active — click for Dark mode"}
      className={cn(
        "fh-pill-3d inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#E7DECB] bg-[#FFFDF9] px-3 text-xs font-bold text-[#1C1917] transition-all hover:border-[#EA580C]/70 hover:text-[#EA580C]",
        className,
      )}
    >
      <motion.span
        key={resolvedTheme}
        initial={{ rotate: -35, scale: 0.75, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="flex items-center justify-center"
      >
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-[#F59E0B]" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-[#EA580C]" />
        )}
      </motion.span>
      <span>{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}
