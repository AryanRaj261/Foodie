import test from "node:test";
import assert from "node:assert/strict";
import { OrdersRepository } from "../dist/modules/orders/orders.repository.js";
import { OrdersService } from "../dist/modules/orders/orders.service.js";

test("order creation replays an idempotency key without creating a second order", () => {
  const repository = new OrdersRepository();
  const service = new OrdersService(repository);
  const request = {
    restaurantId: "mitti-and-co",
    items: [{ id: "paneer", quantity: 1 }],
    totalMinor: 34500,
    idempotencyKey: "test-order-key-001",
  };

  const first = service.create(request);
  const replay = service.create(request);

  assert.equal(replay.id, first.id);
  assert.equal(repository.findAll().length, 1);
});
