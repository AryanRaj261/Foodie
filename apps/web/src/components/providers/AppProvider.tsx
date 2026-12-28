"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import type { Socket } from "socket.io-client";
import { WifiOff } from "lucide-react";
import { apiFetch, SOCKET_BASE } from "@/lib/api";
import { translate, type Locale } from "@/lib/i18n";
import type { CartState, FoodAddon, Restaurant, User } from "@/types";

type ToastItem = { id: number; message: string; tone: "success" | "error" | "info" };

export type ThemeMode = "light" | "dark" | "system";

export type RecentlyViewedRestaurant = Pick<
  Restaurant,
  "_id" | "name" | "slug" | "bannerImage" | "city" | "rating" | "estimatedDeliveryTime" | "cuisines"
>;

const EMPTY_CART: CartState = {
  restaurant: null,
  restaurantGroups: [],
  isMultiRestaurant: false,
  items: [],
  couponCode: "",
  pricing: { subtotal: 0, discount: 0, deliveryFee: 0, tax: 0, platformFee: 0, total: 0 },
};

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  city: string;
  setCity: (city: string) => void;
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
  isOnline: boolean;
  pushEnabled: boolean;
  enablePushNotifications: () => Promise<void>;
  recentlyViewed: RecentlyViewedRestaurant[];
  trackRestaurantView: (restaurant: RecentlyViewedRestaurant) => void;
  cart: CartState;
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  socket: Socket | null;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<{ user: User; devVerificationToken?: string }>;
  logout: () => Promise<void>;
  addToCart: (foodItemId: string, quantity?: number, selectedAddons?: FoodAddon[], replaceCart?: boolean) => Promise<void>;
  updateCartQty: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  clearCart: () => Promise<void>;
  reorderOrder: (orderId: string) => Promise<boolean>;
  toggleFavorite: (restaurantId: string) => Promise<void>;
  toggleWishlist: (foodId: string) => Promise<void>;
  notify: (message: string, tone?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [city, setCityState] = useState("Bengaluru");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [locale, setLocaleState] = useState<Locale>("en");
  const [isOnline, setIsOnline] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedRestaurant[]>([]);
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [cartOpen, setCartOpen] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const t = useCallback((key: string, fallback?: string) => translate(locale, key, fallback), [locale]);

  const notify = useCallback((message: string, tone: "success" | "error" | "info" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const setCity = useCallback((next: string) => {
    setCityState(next);
    try {
      window.localStorage.setItem("fh-city", next);
    } catch {
      // ignore
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem("fh-locale", next);
    } catch {
      // ignore
    }
  }, []);

  const applyThemeToDom = useCallback((mode: ThemeMode) => {
    if (typeof window === "undefined") return;
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    const effective: "light" | "dark" = mode === "system" ? (prefersDark ? "dark" : "light") : mode;
    document.documentElement.classList.toggle("dark", effective === "dark");
    setResolvedTheme(effective);
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      try {
        window.localStorage.setItem("fh-theme", next);
      } catch {
        // ignore
      }
      applyThemeToDom(next);
    },
    [applyThemeToDom],
  );

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  const trackRestaurantView = useCallback((restaurant: RecentlyViewedRestaurant) => {
    setRecentlyViewed((prev) => {
      const next = [restaurant, ...prev.filter((r) => r._id !== restaurant._id)].slice(0, 6);
      try {
        window.localStorage.setItem("fh-recently-viewed", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const enablePushNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      notify("Browser push notifications are not supported on this device", "info");
      return;
    }
    const permission = await Notification.requestPermission();
    const granted = permission === "granted";
    setPushEnabled(granted);
    notify(
      granted ? "Live desktop push notifications enabled!" : "Push notification permission denied",
      granted ? "success" : "info",
    );
  }, [notify]);

  const refreshCart = useCallback(async () => {
    try {
      const { data } = await apiFetch<CartState>("/cart");
      setCart(data);
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await apiFetch<{ user: User }>("/auth/me");
      setUser(data.user);
      await refreshCart();
    } catch {
      setUser(null);
      setCart(EMPTY_CART);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshCart]);

  useEffect(() => {
    let active = true;
    const hydrateTimer = window.setTimeout(() => {
      if (!active) return;
      try {
        const savedCity = window.localStorage.getItem("fh-city");
        if (savedCity) setCityState(savedCity);
        const savedTheme = window.localStorage.getItem("fh-theme") as ThemeMode | null;
        const initialTheme: ThemeMode =
          savedTheme && ["light", "dark", "system"].includes(savedTheme) ? savedTheme : "light";
        setThemeState(initialTheme);
        applyThemeToDom(initialTheme);
        const savedLocale = window.localStorage.getItem("fh-locale") as Locale | null;
        if (savedLocale && ["en", "hi", "od", "kn"].includes(savedLocale)) setLocaleState(savedLocale);
        const savedRecent = window.localStorage.getItem("fh-recently-viewed");
        if (savedRecent) setRecentlyViewed(JSON.parse(savedRecent));
        if ("Notification" in window && Notification.permission === "granted") {
          setPushEnabled(true);
        }
        setIsOnline(navigator.onLine);
      } catch {
        // ignore
      }
      void refreshUser();
    }, 0);

    const onOnline = () => {
      setIsOnline(true);
      notify("Connection restored!", "success");
    };
    const onOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      const current = (window.localStorage.getItem("fh-theme") as ThemeMode | null) || "light";
      if (current === "system") applyThemeToDom("system");
    };
    mq?.addEventListener?.("change", onSchemeChange);
    return () => {
      active = false;
      window.clearTimeout(hydrateTimer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      mq?.removeEventListener?.("change", onSchemeChange);
    };
  }, [refreshUser, notify, applyThemeToDom]);

  // Connect authenticated Socket.IO client lazily only when signed in, keyed on user.id
  // so profile mutations (e.g. toggling favorites/wishlist) never drop & reconnect the socket.
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId) {
      const clearTimer = window.setTimeout(() => {
        setSocket((prev) => {
          prev?.disconnect();
          return null;
        });
      }, 0);
      return () => window.clearTimeout(clearTimer);
    }

    let cancelled = false;
    let activeSocket: Socket | null = null;

    void import("socket.io-client").then(({ io }) => {
      if (cancelled) return;
      const s = io(SOCKET_BASE, {
        withCredentials: true,
        transports: ["websocket", "polling"],
      });
      activeSocket = s;
      s.on("notification:new", (payload: { title?: string; message?: string }) => {
        if (payload?.title) {
          notify(`${payload.title} — ${payload.message ?? ""}`, "info");
          if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
            new Notification(payload.title, { body: payload.message ?? "" });
          }
        }
      });
      setSocket(s);
    });

    return () => {
      cancelled = true;
      activeSocket?.disconnect();
    };
  }, [userId, notify]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await apiFetch<{ user: User }>("/auth/login", {
        method: "POST",
        json: { email, password },
      });
      setUser(data.user);
      await refreshCart();
      notify(`Welcome back, ${data.user.name}!`);
      return data.user;
    },
    [refreshCart, notify],
  );

  const register = useCallback(
    async (payload: Record<string, unknown>) => {
      const { data } = await apiFetch<{ user: User; devVerificationToken?: string }>("/auth/register", {
        method: "POST",
        json: payload,
      });
      setUser(data.user);
      await refreshCart();
      notify(`Account created for ${data.user.name}!`);
      return data;
    },
    [refreshCart, notify],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Clear local session regardless.
    }
    setUser(null);
    setCart(EMPTY_CART);
    notify("Signed out successfully", "info");
  }, [notify]);

  const addToCart = useCallback(
    async (foodItemId: string, quantity = 1, selectedAddons: FoodAddon[] = [], replaceCart = false) => {
      if (!user) {
        notify("Please sign in to add dishes to your cart", "info");
        return;
      }
      try {
        const { data } = await apiFetch<CartState>("/cart/items", {
          method: "POST",
          json: { foodItemId, quantity, selectedAddons, replaceCart, allowMultiRestaurant: true },
        });
        setCart(data);
        notify(
          data.isMultiRestaurant
            ? "Added! Your cart now combines dishes from multiple restaurants."
            : "Added to your cart!",
        );
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not add item", "error");
      }
    },
    [user, notify],
  );

  const updateCartQty = useCallback(async (itemId: string, quantity: number) => {
    const { data } = await apiFetch<CartState>(`/cart/items/${itemId}`, {
      method: "PATCH",
      json: { quantity },
    });
    setCart(data);
  }, []);

  const removeCartItem = useCallback(async (itemId: string) => {
    const { data } = await apiFetch<CartState>(`/cart/items/${itemId}`, { method: "DELETE" });
    setCart(data);
  }, []);

  const applyCoupon = useCallback(
    async (code: string) => {
      const { data } = await apiFetch<CartState>("/cart/coupon", {
        method: "POST",
        json: { code },
      });
      setCart(data);
      notify(code ? `Coupon ${code.toUpperCase()} applied!` : "Coupon removed");
    },
    [notify],
  );

  const clearCart = useCallback(async () => {
    const { data } = await apiFetch<CartState>("/cart", { method: "DELETE" });
    setCart(data);
  }, []);

  const reorderOrder = useCallback(
    async (orderId: string) => {
      if (!user) {
        notify("Please sign in to reorder", "info");
        return false;
      }
      try {
        const { data } = await apiFetch<{ addedCount: number; skipped: string[] }>(
          `/orders/${orderId}/reorder`,
          { method: "POST" },
        );
        await refreshCart();
        setCartOpen(true);
        notify(
          data.skipped.length > 0
            ? `Loaded ${data.addedCount} items (${data.skipped.length} unavailable skipped)`
            : `Loaded ${data.addedCount} items for 1-click reorder!`,
        );
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : "Reorder failed", "error");
        return false;
      }
    },
    [user, refreshCart, notify],
  );

  const toggleFavorite = useCallback(
    async (restaurantId: string) => {
      if (!user) {
        notify("Sign in to save favorite restaurants", "info");
        return;
      }
      const { data } = await apiFetch<{ favorited: boolean; favoriteRestaurants: string[] }>(
        `/auth/favorites/${restaurantId}`,
        { method: "POST" },
      );
      setUser((prev) => (prev ? { ...prev, favoriteRestaurants: data.favoriteRestaurants } : prev));
      notify(data.favorited ? "Saved to favorites" : "Removed from favorites", "info");
    },
    [user, notify],
  );

  const toggleWishlist = useCallback(
    async (foodId: string) => {
      if (!user) {
        notify("Sign in to save dishes to wishlist", "info");
        return;
      }
      const { data } = await apiFetch<{ wishlisted: boolean; wishlistFoods: string[] }>(
        `/auth/wishlist/${foodId}`,
        { method: "POST" },
      );
      setUser((prev) => (prev ? { ...prev, wishlistFoods: data.wishlistFoods } : prev));
      notify(data.wishlisted ? "Saved to wishlist" : "Removed from wishlist", "info");
    },
    [user, notify],
  );

  const cartCount = useMemo(
    () => cart.items.reduce((sum, i) => sum + i.quantity, 0),
    [cart.items],
  );

  const contextValue = useMemo<AppContextValue>(
    () => ({
      user,
      authLoading,
      city,
      setCity,
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      locale,
      setLocale,
      t,
      isOnline,
      pushEnabled,
      enablePushNotifications,
      recentlyViewed,
      trackRestaurantView,
      cart,
      cartCount,
      cartOpen,
      setCartOpen,
      socket,
      refreshUser,
      refreshCart,
      login,
      register,
      logout,
      addToCart,
      updateCartQty,
      removeCartItem,
      applyCoupon,
      clearCart,
      reorderOrder,
      toggleFavorite,
      toggleWishlist,
      notify,
    }),
    [
      user,
      authLoading,
      city,
      setCity,
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      locale,
      setLocale,
      t,
      isOnline,
      pushEnabled,
      enablePushNotifications,
      recentlyViewed,
      trackRestaurantView,
      cart,
      cartCount,
      cartOpen,
      socket,
      refreshUser,
      refreshCart,
      login,
      register,
      logout,
      addToCart,
      updateCartQty,
      removeCartItem,
      applyCoupon,
      clearCart,
      reorderOrder,
      toggleFavorite,
      toggleWishlist,
      notify,
    ],
  );

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider value={contextValue}>
        {!isOnline && (
          <div
            role="alert"
            className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-charcoal px-4 py-2 text-xs font-semibold text-cream"
          >
            <WifiOff className="h-3.5 w-3.5 text-orange-bright" />
            <span>{t("offline.banner")}</span>
          </div>
        )}
        {children}
        {/* Toast viewport — lifted above mobile bottom navigation on small screens */}
        <div className="fixed bottom-24 right-4 z-50 flex flex-col gap-2 max-w-sm md:bottom-5 md:right-5" aria-live="polite">
          {toasts.map((item) => (
            <div
              key={item.id}
              role="status"
              className={
                item.tone === "error"
                  ? "rounded-xl border border-red-200 bg-red-600 px-4 py-3 text-sm font-medium text-white shadow-lg"
                  : item.tone === "info"
                    ? "rounded-xl border border-[#292524] bg-charcoal px-4 py-3 text-sm font-medium text-cream shadow-lg"
                    : "rounded-xl border border-emerald-200 bg-veg px-4 py-3 text-sm font-medium text-white shadow-lg"
              }
            >
              {item.message}
            </div>
          ))}
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
