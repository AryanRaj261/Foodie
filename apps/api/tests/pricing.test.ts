import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  BASE_DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  PLATFORM_FEE,
  calculatePricing,
} from "../src/utils/pricing";
import {
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
} from "../src/config/razorpay";
import {
  canRolePerformTransition,
  canTransitionOrder,
} from "../src/services/orderStateMachine";
import {
  checkDeliveryServiceability,
  checkRestaurantAvailability,
} from "../src/utils/availability";
import { hasValidImageSignature } from "../src/middleware/upload";
import { evaluateFlag } from "../src/services/featureFlags.service";

describe("calculatePricing", () => {
  it("returns zeros for an empty cart", () => {
    expect(calculatePricing([])).toEqual({
      subtotal: 0,
      discount: 0,
      loyaltyDiscount: 0,
      deliveryFee: 0,
      tax: 0,
      cgst: 0,
      sgst: 0,
      platformFee: 0,
      total: 0,
    });
  });

  it("charges base delivery fee below threshold and calculates 5% GST (CGST + SGST) + platform fee", () => {
    const summary = calculatePricing([{ unitPrice: 200, addonsTotal: 50, quantity: 1 }]);
    expect(summary.subtotal).toBe(250);
    expect(summary.discount).toBe(0);
    expect(summary.deliveryFee).toBe(BASE_DELIVERY_FEE);
    expect(summary.tax).toBe(Math.round(250 * 0.05));
    expect(summary.cgst + summary.sgst).toBe(summary.tax);
    expect(summary.platformFee).toBe(PLATFORM_FEE);
    expect(summary.total).toBe(250 + BASE_DELIVERY_FEE + 13 + PLATFORM_FEE);
  });

  it("grants free delivery at threshold or for FoodieHub Plus members and caps loyalty redemption", () => {
    const summary = calculatePricing([{ unitPrice: FREE_DELIVERY_THRESHOLD, quantity: 1 }]);
    expect(summary.deliveryFee).toBe(0);

    const plusSummary = calculatePricing(
      [{ unitPrice: 200, quantity: 1 }],
      null,
      { freeDeliveryOverride: true, loyaltyDiscount: 100 },
    );
    expect(plusSummary.deliveryFee).toBe(0);
    expect(plusSummary.loyaltyDiscount).toBe(50); // capped at 25% of 200
  });

  it("applies percentage coupon with maxDiscount cap", () => {
    const summary = calculatePricing(
      [{ unitPrice: 500, quantity: 2 }],
      {
        code: "FOODIE20",
        discountType: "PERCENT",
        value: 20,
        minOrderAmount: 299,
        maxDiscount: 150,
      },
    );
    expect(summary.subtotal).toBe(1000);
    expect(summary.discount).toBe(150);
    expect(summary.deliveryFee).toBe(0);
    expect(summary.tax).toBe(Math.round(850 * 0.05));
    expect(summary.total).toBe(850 + 43 + PLATFORM_FEE);
  });

  it("ignores coupon when subtotal is below minOrderAmount", () => {
    const summary = calculatePricing(
      [{ unitPrice: 200, quantity: 1 }],
      {
        code: "WELCOME100",
        discountType: "FLAT",
        value: 100,
        minOrderAmount: 449,
      },
    );
    expect(summary.discount).toBe(0);
  });
});

describe("Order State Machine", () => {
  it("enforces valid 7-step lifecycle and rejects invalid jumps", () => {
    expect(canTransitionOrder("ORDER_PLACED", "PAYMENT_VERIFIED")).toBe(true);
    expect(canTransitionOrder("PAYMENT_VERIFIED", "RESTAURANT_ACCEPTED")).toBe(true);
    expect(canTransitionOrder("RESTAURANT_ACCEPTED", "FOOD_PREPARING")).toBe(true);
    expect(canTransitionOrder("FOOD_PREPARING", "READY_FOR_PICKUP")).toBe(true);
    expect(canTransitionOrder("READY_FOR_PICKUP", "OUT_FOR_DELIVERY")).toBe(true);
    expect(canTransitionOrder("OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);

    expect(canTransitionOrder("ORDER_PLACED", "DELIVERED")).toBe(false);
    expect(canTransitionOrder("DELIVERED", "FOOD_PREPARING")).toBe(false);
    expect(canTransitionOrder("REFUNDED", "ORDER_PLACED")).toBe(false);
  });

  it("enforces role permissions on transitions", () => {
    expect(canRolePerformTransition("CUSTOMER", "ORDER_PLACED", "CANCELLED")).toBe(true);
    expect(canRolePerformTransition("CUSTOMER", "FOOD_PREPARING", "CANCELLED")).toBe(false);
    expect(canRolePerformTransition("RESTAURANT_OWNER", "PAYMENT_VERIFIED", "RESTAURANT_ACCEPTED")).toBe(true);
    expect(canRolePerformTransition("RESTAURANT_OWNER", "READY_FOR_PICKUP", "DELIVERED")).toBe(false);
    expect(canRolePerformTransition("DELIVERY_PARTNER", "OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);
  });
});

describe("Restaurant Availability & Delivery Serviceability", () => {
  it("detects holiday closures, temporary closures, and operating hours", () => {
    const closedHoliday = checkRestaurantAvailability(
      { isOpen: true, holidays: [{ date: "2026-10-20", reason: "Diwali" }] },
      new Date("2026-10-20T12:00:00Z"),
    );
    expect(closedHoliday.available).toBe(false);
    expect(closedHoliday.reason).toContain("Diwali");

    const tempClosed = checkRestaurantAvailability(
      { isOpen: true, temporaryClosure: { isClosed: true, reason: "Oven maintenance" } },
      new Date(),
    );
    expect(tempClosed.available).toBe(false);
  });

  it("checks GPS radius and city delivery serviceability", () => {
    const near = checkDeliveryServiceability(
      { city: "Bengaluru", deliveryRadiusKm: 10, location: { lat: 12.9716, lng: 77.5946 } },
      { city: "Bengaluru", postalCode: "560038", coordinates: { lat: 12.9784, lng: 77.6408 } },
    );
    expect(near.serviceable).toBe(true);
    expect(near.distanceKm).toBeLessThan(10);

    const far = checkDeliveryServiceability(
      { city: "Bengaluru", deliveryRadiusKm: 10, location: { lat: 12.9716, lng: 77.5946 } },
      { city: "Mumbai", postalCode: "400001", coordinates: { lat: 19.076, lng: 72.8777 } },
    );
    expect(far.serviceable).toBe(false);
  });
});

describe("Payment gateway cryptographic signature verification", () => {
  it("verifies valid Razorpay checkout HMAC-SHA256 signatures and rejects tampered ones", () => {
    const secret = "rzp_test_secret_12345";
    const orderId = "order_Q123456789";
    const paymentId = "pay_Q987654321";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpaySignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpaySignature(orderId, paymentId, "0".repeat(validSig.length), secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, paymentId, validSig, "")).toBe(false);
  });

  it("verifies valid Razorpay webhook signatures", () => {
    const secret = "whsec_rzp_secret";
    const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });
    const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + " ", sig, secret)).toBe(false);
  });

  it("verifies valid Stripe v1 webhook signatures", () => {
    const secret = "whsec_stripe_secret";
    const ts = "1730000000";
    const rawBody = JSON.stringify({ id: "evt_123", type: "payment_intent.succeeded" });
    const v1 = crypto.createHmac("sha256", secret).update(`${ts}.${rawBody}`).digest("hex");

    expect(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=${v1}`, secret)).toBe(true);
    expect(verifyStripeWebhookSignature(rawBody, `t=${ts},v1=tampered`, secret)).toBe(false);
  });
});

describe("Security Controls: Image Magic Bytes & Feature Flag Rollout", () => {
  it("validates real JPEG/PNG/WEBP magic bytes and rejects spoofed HTML/scripts", () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const spoofedHtml = Buffer.from("<script>alert(1)</script>");

    expect(hasValidImageSignature(validPng)).toBe(true);
    expect(hasValidImageSignature(validJpeg)).toBe(true);
    expect(hasValidImageSignature(spoofedHtml)).toBe(false);
  });

  it("evaluates feature flags deterministically with role and rollout guards", () => {
    expect(
      evaluateFlag(
        { key: "test_flag", enabled: false, rolloutPercentage: 100, allowedRoles: [] },
        { userId: "u1", role: "CUSTOMER" },
      ),
    ).toBe(false);
    expect(
      evaluateFlag(
        { key: "admin_only", enabled: true, rolloutPercentage: 100, allowedRoles: ["ADMIN"] },
        { userId: "u1", role: "CUSTOMER" },
      ),
    ).toBe(false);
    const first = evaluateFlag(
      { key: "gradual", enabled: true, rolloutPercentage: 50, allowedRoles: [] },
      { userId: "stable-user-42", role: "CUSTOMER" },
    );
    const second = evaluateFlag(
      { key: "gradual", enabled: true, rolloutPercentage: 50, allowedRoles: [] },
      { userId: "stable-user-42", role: "CUSTOMER" },
    );
    expect(first).toBe(second);
  });
});
