import test from "node:test";
import assert from "node:assert/strict";
import { calculateDiscount, calculateOrderPricing, DELIVERY_FEE, PLATFORM_FEE } from "../src/lib/pricing.ts";

test("applies delivery and platform fees below free-delivery threshold", () => {
  const result = calculateOrderPricing([{ price: 300, qty: 1 }], "", 20);
  assert.equal(result.subtotal, 300);
  assert.equal(result.discount, 0);
  assert.equal(result.delivery, DELIVERY_FEE);
  assert.equal(result.platformFee, PLATFORM_FEE);
  assert.equal(result.total, 300 + DELIVERY_FEE + PLATFORM_FEE + 20);
});

test("waives delivery fee above free-delivery threshold", () => {
  const result = calculateOrderPricing([{ price: 500, qty: 1 }], "FOODIE20", 20);
  assert.equal(result.discount, 100);
  assert.equal(result.delivery, 0);
  assert.equal(result.platformFee, PLATFORM_FEE);
  assert.equal(result.total, 432);
});

test("enforces coupon caps and minimums without negative totals", () => {
  assert.equal(calculateDiscount(1000, "foodie20"), 120);
  assert.equal(calculateDiscount(499, "NOORI150"), 0);
  assert.equal(calculateDiscount(500, "NOORI150"), 150);
  assert.equal(calculateOrderPricing([]).total, 0);
});
