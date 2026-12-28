"use client";

import dynamic from "next/dynamic";
import { useApp } from "@/components/providers/AppProvider";

const LazyCartSheet = dynamic(
  () => import("@/components/cart/CartSheet").then((mod) => mod.CartSheet),
  { ssr: false },
);

/**
 * Defers downloading and hydrating the CartSheet drawer chunk until the user
 * actually opens their cart, keeping initial page load lighter.
 */
export function CartSheetLoader() {
  const { cartOpen } = useApp();
  if (!cartOpen) return null;
  return <LazyCartSheet />;
}
