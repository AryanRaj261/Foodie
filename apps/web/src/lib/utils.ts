import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; color: string; step: number }
> = {
  ORDER_PLACED: { label: "Order Placed", color: "bg-amber-100 text-amber-800 border-amber-200", step: 1 },
  PAYMENT_VERIFIED: { label: "Payment Verified", color: "bg-teal-100 text-teal-800 border-teal-200", step: 2 },
  RESTAURANT_ACCEPTED: { label: "Restaurant Accepted", color: "bg-orange-100 text-orange-800 border-orange-200", step: 3 },
  FOOD_PREPARING: { label: "Food Preparing", color: "bg-orange-100 text-orange-900 border-orange-300", step: 4 },
  READY_FOR_PICKUP: { label: "Ready for Pickup", color: "bg-sky-100 text-sky-800 border-sky-200", step: 5 },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", color: "bg-indigo-100 text-indigo-800 border-indigo-200", step: 6 },
  DELIVERED: { label: "Delivered", color: "bg-emerald-100 text-emerald-800 border-emerald-200", step: 7 },
  PAYMENT_FAILED: { label: "Payment Failed", color: "bg-red-100 text-red-800 border-red-200", step: -1 },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-800 border-red-200", step: -1 },
  REFUND_PENDING: { label: "Refund Pending", color: "bg-purple-100 text-purple-800 border-purple-200", step: -1 },
  REFUNDED: { label: "Refunded", color: "bg-stone-200 text-stone-800 border-stone-300", step: -1 },
};
