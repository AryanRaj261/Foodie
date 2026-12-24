"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  CATEGORY_ATMOSPHERES,
  type CategoryAtmosphere,
  type ResolvedTheme,
  type ThemeMode,
} from "../config/theme.config";
import { useExperienceStore, type FoodCategory } from "../stores/experience.store";

type ThemeContextValue = {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  category: FoodCategory;
  atmosphere: CategoryAtmosphere;
  transitionKey: number;
  setTheme: (theme: ThemeMode) => void;
  cycleTheme: () => void;
  toggleTheme: () => void;
  setCategory: (category: FoodCategory) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const storageKey = "foodie-theme";

function readSystemTheme(): ResolvedTheme {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved === "light" || saved === "dark" || saved === "system"
      ? saved
      : "system";
  } catch {
    return "system";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("dark");
  const [transitionKey, setTransitionKey] = useState(0);
  const category = useExperienceStore((state) => state.category);
  const setStoreCategory = useExperienceStore((state) => state.setCategory);

  const resolvedTheme = theme === "system" ? systemTheme : theme;
  const atmosphere = CATEGORY_ATMOSPHERES[category] ?? CATEGORY_ATMOSPHERES.burgers;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncInitial = () => {
      setThemeState(readStoredTheme());
      setSystemTheme(readSystemTheme());
    };
    const update = () => setSystemTheme(media.matches ? "dark" : "light");
    const frame = window.requestAnimationFrame(syncInitial);
    media.addEventListener("change", update);
    return () => {
      window.cancelAnimationFrame(frame);
      media.removeEventListener("change", update);
    };
  }, []);

  // Apply light/dark theme + dynamic category atmosphere tokens on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.category = category;
    root.style.colorScheme = resolvedTheme;
    root.style.setProperty("--mc-accent", atmosphere.accent);
    root.style.setProperty("--mc-accent-2", atmosphere.accentSecondary);
    root.style.setProperty("--mc-glow", atmosphere.glow);
    root.style.setProperty(
      "--mc-ambient",
      resolvedTheme === "dark" ? atmosphere.darkSurface : atmosphere.lightSurface,
    );
  }, [resolvedTheme, category, atmosphere]);

  const setTheme = useCallback((next: ThemeMode) => {
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Storage may be unavailable in private browsing or restricted contexts.
    }
    setThemeState(next);
    setTransitionKey((k) => k + 1);
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
  }, [theme, setTheme]);

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  const setCategory = useCallback(
    (next: FoodCategory) => {
      if (next === category) return;
      setStoreCategory(next);
      setTransitionKey((k) => k + 1);
    },
    [category, setStoreCategory],
  );

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      category,
      atmosphere,
      transitionKey,
      setTheme,
      cycleTheme,
      toggleTheme,
      setCategory,
    }),
    [theme, resolvedTheme, category, atmosphere, transitionKey, setTheme, cycleTheme, toggleTheme, setCategory],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
