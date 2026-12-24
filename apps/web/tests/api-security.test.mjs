import test from "node:test";
import assert from "node:assert/strict";
import { findDishById, findRestaurantBySlug, slugifyRestaurant } from "../src/lib/catalog.ts";
import { getOrderById, getOrderByIdempotencyKey, saveLocalOrder } from "../src/lib/order-store.ts";
import { checkRateLimit } from "../src/lib/rate-limit.ts";

test("resolves authoritative dish price and restaurant by ID", () => {
  const match = findDishById(11);
  assert.ok(match);
  assert.equal(match.dish.name, "Smoked butter paneer");
  assert.equal(match.dish.price, 345);
  assert.equal(match.restaurant.name, "Mitti & Co.");
  assert.equal(findDishById(999999), undefined);
  assert.equal(findDishById("not-an-id"), undefined);
});

test("enforces sliding-window rate limits and resets after window", () => {
  const key = "test:client-1";
  const t0 = 1_000_000;
  assert.equal(checkRateLimit(key, 2, 10_000, t0).allowed, true);
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 1000).allowed, true);
  const blocked = checkRateLimit(key, 2, 10_000, t0 + 2000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 10_001).allowed, true);
});

test("stores and retrieves orders by ID and idempotency key", () => {
  const sample = {
    orderId: "FD-TEST01",
    restaurantName: "Luna Pizzeria",
    locationArea: "Indiranagar",
    distanceKm: 2.1,
    estimatedMinutes: 27,
    total: 507,
    status: "PAYMENT_CONFIRMED",
    source: "nest-api",
    createdAt: new Date().toISOString(),
  };
  saveLocalOrder(sample, "idem-test-01");
  assert.equal(getOrderById("FD-TEST01")?.restaurantName, "Luna Pizzeria");
  assert.equal(getOrderById("FD-TEST01")?.source, "nest-api");
  assert.equal(getOrderByIdempotencyKey("idem-test-01")?.orderId, "FD-TEST01");
});

test("slugifies and resolves restaurants by slug or ID", () => {
  assert.equal(slugifyRestaurant("Mitti & Co."), "mitti-and-co");
  assert.equal(findRestaurantBySlug("mitti-and-co")?.name, "Mitti & Co.");
  assert.equal(findRestaurantBySlug("2")?.name, "Luna Pizzeria");
  assert.equal(findRestaurantBySlug("unknown-kitchen"), undefined);
});
