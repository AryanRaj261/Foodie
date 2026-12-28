import { UserRole } from "../models/User";

export const ORDER_STATUSES = [
  "ORDER_PLACED",
  "PAYMENT_VERIFIED",
  "RESTAURANT_ACCEPTED",
  "FOOD_PREPARING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "PAYMENT_FAILED",
  "CANCELLED",
  "REFUND_PENDING",
  "REFUNDED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Validated Order Lifecycle State Machine.
 * Normal progression:
 *   ORDER_PLACED -> PAYMENT_VERIFIED -> RESTAURANT_ACCEPTED -> FOOD_PREPARING
 *   -> READY_FOR_PICKUP -> OUT_FOR_DELIVERY -> DELIVERED
 * Separate exception/compensation transitions:
 *   PAYMENT_FAILED, CANCELLED, REFUND_PENDING -> REFUNDED
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  ORDER_PLACED: ["PAYMENT_VERIFIED", "PAYMENT_FAILED", "RESTAURANT_ACCEPTED", "CANCELLED"],
  PAYMENT_VERIFIED: ["RESTAURANT_ACCEPTED", "CANCELLED", "REFUND_PENDING"],
  RESTAURANT_ACCEPTED: ["FOOD_PREPARING", "CANCELLED", "REFUND_PENDING"],
  FOOD_PREPARING: ["READY_FOR_PICKUP", "CANCELLED", "REFUND_PENDING"],
  READY_FOR_PICKUP: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: ["REFUND_PENDING"],
  PAYMENT_FAILED: ["PAYMENT_VERIFIED", "CANCELLED"],
  CANCELLED: ["REFUND_PENDING", "REFUNDED"],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
};

export const CANCELLABLE_BY_CUSTOMER: readonly OrderStatus[] = [
  "ORDER_PLACED",
  "PAYMENT_VERIFIED",
  "RESTAURANT_ACCEPTED",
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; stepIndex: number; isTerminal: boolean; isException: boolean }
> = {
  ORDER_PLACED: { label: "Order Placed", stepIndex: 0, isTerminal: false, isException: false },
  PAYMENT_VERIFIED: { label: "Payment Verified", stepIndex: 1, isTerminal: false, isException: false },
  RESTAURANT_ACCEPTED: { label: "Restaurant Accepted", stepIndex: 2, isTerminal: false, isException: false },
  FOOD_PREPARING: { label: "Food Preparing", stepIndex: 3, isTerminal: false, isException: false },
  READY_FOR_PICKUP: { label: "Ready for Pickup", stepIndex: 4, isTerminal: false, isException: false },
  OUT_FOR_DELIVERY: { label: "Out for Delivery", stepIndex: 5, isTerminal: false, isException: false },
  DELIVERED: { label: "Delivered", stepIndex: 6, isTerminal: true, isException: false },
  PAYMENT_FAILED: { label: "Payment Failed", stepIndex: -1, isTerminal: false, isException: true },
  CANCELLED: { label: "Cancelled", stepIndex: -1, isTerminal: true, isException: true },
  REFUND_PENDING: { label: "Refund Pending", stepIndex: -1, isTerminal: false, isException: true },
  REFUNDED: { label: "Refunded", stepIndex: -1, isTerminal: true, isException: true },
};

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canRolePerformTransition(role: UserRole, from: OrderStatus, to: OrderStatus): boolean {
  if (role === "ADMIN") return true;
  if (role === "CUSTOMER") {
    return to === "CANCELLED" && CANCELLABLE_BY_CUSTOMER.includes(from);
  }
  if (role === "RESTAURANT_OWNER") {
    return ["RESTAURANT_ACCEPTED", "FOOD_PREPARING", "READY_FOR_PICKUP", "CANCELLED"].includes(to);
  }
  if (role === "DELIVERY_PARTNER") {
    return ["OUT_FOR_DELIVERY", "DELIVERED"].includes(to);
  }
  return false;
}
