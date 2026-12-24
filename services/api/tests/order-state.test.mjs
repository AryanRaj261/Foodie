import test from "node:test";
import assert from "node:assert/strict";
import { allowedTransitions } from "../dist/modules/orders/orders.types.js";

test("delivered orders are terminal", () => assert.equal(allowedTransitions.DELIVERED.length, 0));
test("kitchen cannot skip from accepted to delivery", () => assert.equal(allowedTransitions.RESTAURANT_ACCEPTED.includes("OUT_FOR_DELIVERY"), false));
