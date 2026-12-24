import type { Dish } from "../../lib/catalog";

export type CartLine = Dish & { qty: number; restaurant: string };

export const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
