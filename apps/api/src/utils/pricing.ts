export type PricingLine = {
  unitPrice: number;
  addonsTotal?: number;
  quantity: number;
};

export type CouponSpec = {
  code: string;
  discountType: "PERCENT" | "FLAT";
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
};

export type PricingOptions = {
  loyaltyDiscount?: number;
  freeDeliveryOverride?: boolean;
  baseDeliveryFee?: number;
};

export type PricingSummary = {
  subtotal: number;
  discount: number;
  loyaltyDiscount: number;
  deliveryFee: number;
  tax: number;
  cgst: number;
  sgst: number;
  platformFee: number;
  total: number;
};

export const FREE_DELIVERY_THRESHOLD = 499;
export const BASE_DELIVERY_FEE = 39;
export const PLATFORM_FEE = 10;
export const GST_RATE = 0.05;

export function calculatePricing(
  lines: PricingLine[],
  coupon?: CouponSpec | null,
  options: PricingOptions = {},
): PricingSummary {
  const subtotal = Math.round(
    lines.reduce(
      (sum, line) => sum + Math.max(0, line.unitPrice + (line.addonsTotal ?? 0)) * Math.max(0, line.quantity),
      0,
    ),
  );

  if (subtotal <= 0) {
    return {
      subtotal: 0,
      discount: 0,
      loyaltyDiscount: 0,
      deliveryFee: 0,
      tax: 0,
      cgst: 0,
      sgst: 0,
      platformFee: 0,
      total: 0,
    };
  }

  let discount = 0;
  if (coupon && subtotal >= coupon.minOrderAmount) {
    if (coupon.discountType === "PERCENT") {
      discount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount && coupon.maxDiscount > 0) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else {
      discount = Math.round(coupon.value);
    }
    discount = Math.min(discount, subtotal);
  }

  const afterCoupon = Math.max(0, subtotal - discount);
  const maxLoyaltyAllowed = Math.floor(afterCoupon * 0.25);
  const loyaltyDiscount = Math.min(Math.max(0, Math.round(options.loyaltyDiscount ?? 0)), maxLoyaltyAllowed);
  const taxableValue = Math.max(0, afterCoupon - loyaltyDiscount);

  const fee = options.baseDeliveryFee ?? BASE_DELIVERY_FEE;
  const deliveryFee =
    options.freeDeliveryOverride || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : fee;
  const tax = Math.round(taxableValue * GST_RATE);
  const cgst = Math.round((tax / 2) * 100) / 100;
  const sgst = Math.round((tax - cgst) * 100) / 100;
  const platformFee = PLATFORM_FEE;
  const total = taxableValue + deliveryFee + tax + platformFee;

  return {
    subtotal,
    discount,
    loyaltyDiscount,
    deliveryFee,
    tax,
    cgst,
    sgst,
    platformFee,
    total,
  };
}
