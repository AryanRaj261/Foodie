"use client";

import { create } from "zustand";
import type { Dish } from "../lib/catalog";
import type { CartLine } from "../components/foodie/types";

const STORAGE_KEY = "foodie-cart";
const COUPON_KEY = "foodie-coupon";

function persistCart(items: CartLine[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

function persistCoupon(coupon: string) {
  if (typeof window === "undefined") return;
  try {
    if (coupon) window.localStorage.setItem(COUPON_KEY, coupon);
    else window.localStorage.removeItem(COUPON_KEY);
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

function isValidCartLine(entry: unknown): entry is CartLine {
  if (!entry || typeof entry !== "object") return false;
  const line = entry as Partial<CartLine>;
  return (
    typeof line.id === "number" &&
    Number.isFinite(line.id) &&
    typeof line.name === "string" &&
    typeof line.restaurant === "string" &&
    typeof line.price === "number" &&
    Number.isFinite(line.price) &&
    line.price >= 0 &&
    typeof line.qty === "number" &&
    Number.isInteger(line.qty) &&
    line.qty > 0
  );
}

type CartState = {
  items: CartLine[];
  coupon: string;
  hydrated: boolean;
  hydrate: () => void;
  addItem: (dish: Dish, restaurant: string) => void;
  changeQty: (id: number, delta: number) => void;
  setCoupon: (code: string) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>((set) => ({
  items: [],
  coupon: "",
  hydrated: false,
  hydrate: () => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      const items = Array.isArray(parsed) ? parsed.filter(isValidCartLine) : [];
      const coupon = (window.localStorage.getItem(COUPON_KEY) ?? "").trim().toUpperCase().slice(0, 40);
      set({ items, coupon, hydrated: true });
    } catch {
      set({ items: [], coupon: "", hydrated: true });
    }
  },
  addItem: (dish, restaurant) =>
    set((state) => {
      const found = state.items.find((item) => item.id === dish.id);
      const next = found
        ? state.items.map((item) => (item.id === dish.id ? { ...item, qty: item.qty + 1 } : item))
        : [...state.items, { ...dish, restaurant, qty: 1 }];
      persistCart(next);
      return { items: next };
    }),
  changeQty: (id, delta) =>
    set((state) => {
      const next = state.items.flatMap((item) =>
        item.id === id && item.qty + delta <= 0
          ? []
          : item.id === id
            ? [{ ...item, qty: item.qty + delta }]
            : [item],
      );
      persistCart(next);
      return { items: next };
    }),
  setCoupon: (code) => {
    const normalized = code.trim().toUpperCase().slice(0, 40);
    persistCoupon(normalized);
    set({ coupon: normalized });
  },
  clear: () => {
    persistCart([]);
    persistCoupon("");
    set({ items: [], coupon: "" });
  },
}));
