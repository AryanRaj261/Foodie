"use client";

import { create } from "zustand";

const STORAGE_KEY = "foodie-favourites";

function persist(ids: number[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

type FavouritesState = {
  ids: number[];
  hydrated: boolean;
  hydrate: () => void;
  toggle: (id: number) => boolean;
};

export const useFavouritesStore = create<FavouritesState>((set, get) => ({
  ids: [],
  hydrated: false,
  hydrate: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      set({
        ids: Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === "number") : [],
        hydrated: true,
      });
    } catch {
      set({ ids: [], hydrated: true });
    }
  },
  toggle: (id) => {
    const current = get().ids;
    const exists = current.includes(id);
    const next = exists ? current.filter((item) => item !== id) : [...current, id];
    persist(next);
    set({ ids: next });
    return !exists;
  },
}));
