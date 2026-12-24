"use client";

import { useTheme } from "../../providers/theme-provider";

export function ThemeToggle() {
  const { theme, resolvedTheme, cycleTheme } = useTheme();
  const icon = theme === "system" ? "◐" : resolvedTheme === "dark" ? "☾" : "☀";
  const label =
    theme === "system"
      ? `Theme: System (${resolvedTheme}). Click for Light.`
      : theme === "dark"
        ? "Theme: Dark. Click for System."
        : "Theme: Light. Click for Dark.";

  return (
    <button
      type="button"
      className="round-button theme-toggle"
      onClick={cycleTheme}
      aria-label={label}
      title={label}
    >
      {icon}
    </button>
  );
}
