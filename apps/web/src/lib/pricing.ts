export type PricedItem = {
  price: number;
  qty: number;
};

export type PricingBreakdown = {
  subtotal: number;
  discount: number;
  delivery: number;
  platformFee: number;
  tip: number;
  total: number;
};

export const DELIVERY_FEE = 29;
export const FREE_DELIVERY_THRESHOLD = 499;
export const PLATFORM_FEE = 12;

export function calculateDiscount(subtotal: number, coupon = ""): number {
  const safeSubtotal = Math.max(0, subtotal);
  const code = coupon.trim().toUpperCase();
  if (code === "FOODIE20") return Math.min(120, Math.round(safeSubtotal * 0.2));
  if (code === "NOORI150" && safeSubtotal >= 500) return Math.min(150, safeSubtotal);
  return 0;
}

export function calculateOrderPricing(
  items: PricedItem[],
  coupon = "",
  tip = 0,
): PricingBreakdown {
  const subtotal = items.reduce((sum, item) => sum + Math.max(0, item.price) * Math.max(0, item.qty), 0);
  const hasItems = items.some(item => item.qty > 0);
  const discount = Math.min(subtotal, calculateDiscount(subtotal, coupon));
  const delivery = !hasItems || subtotal > FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const platformFee = hasItems ? PLATFORM_FEE : 0;
  const safeTip = Math.max(0, Math.round(tip));
  const total = Math.max(0, subtotal - discount) + delivery + platformFee + safeTip;

  return { subtotal, discount, delivery, platformFee, tip: safeTip, total };
}
