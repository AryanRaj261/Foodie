"use client";
import { create } from "zustand";
export type FoodCategory = "burgers" | "pizza" | "biryani" | "beverages" | "desserts" | "healthy" | "indian";
type ExperienceState = { category: FoodCategory; setCategory: (category: FoodCategory) => void };
export const useExperienceStore = create<ExperienceState>((set) => ({ category: "burgers", setCategory: (category) => set({ category }) }));
