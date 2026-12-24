import test from "node:test";
import assert from "node:assert/strict";
import { answerAssistantQuery } from "../src/lib/assistant.ts";
import { saveLocalOrder } from "../src/lib/order-store.ts";

test("recommends vegetarian dishes within budget with addable cards", () => {
  const reply = answerAssistantQuery("veg dinner under 400", {
    locationArea: "Patia",
    lat: 20.3533,
    lng: 85.8266,
  });
  assert.equal(reply.intent, "dishes");
  assert.ok(reply.dishSuggestions && reply.dishSuggestions.length > 0);
  assert.ok(reply.dishSuggestions.every((c) => c.dish.veg && c.dish.price <= 400));
});

test("returns promo codes for coupon queries", () => {
  const reply = answerAssistantQuery("Any promo code or discount?");
  assert.equal(reply.intent, "coupons");
  assert.ok(reply.coupons?.some((c) => c.code === "FOODIE20"));
});

test("lists nearest deliverable kitchens sorted by distance", () => {
  const reply = answerAssistantQuery("Which kitchens are nearest to me?", {
    locationArea: "Khandagiri",
    lat: 20.2569,
    lng: 85.7792,
  });
  assert.equal(reply.intent, "nearby");
  assert.equal(reply.dishSuggestions?.[0].restaurant, "Kalinga Spice Co.");
});

test("tracks real stored orders when order ID exists", () => {
  saveLocalOrder(
    {
      orderId: "FD-AI9001",
      restaurantName: "Nori House",
      locationArea: "Jayanagar",
      distanceKm: 1.2,
      estimatedMinutes: 19,
      total: 436,
      status: "PREPARING",
      source: "next-demo-fallback",
      createdAt: new Date().toISOString(),
    },
    "idem-ai-9001",
  );
  const reply = answerAssistantQuery("Where is my order FD-AI9001?");
  assert.equal(reply.intent, "tracking");
  assert.ok(reply.answer.includes("Nori House"));
  assert.ok(reply.answer.includes("19 min"));
});

test("cites approved policy for cancellation questions", () => {
  const reply = answerAssistantQuery("Can I cancel an order?");
  assert.equal(reply.intent, "policy");
  assert.ok(reply.citations?.some((c) => c.id === "refunds"));
});
