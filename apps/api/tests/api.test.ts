import crypto from "node:crypto";
import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { connectDatabase, disconnectDatabase } from "../src/config/db";
import { seedDatabaseIfEmpty } from "../src/seed/seed";
import { Payment } from "../src/models/Payment";
import { Restaurant } from "../src/models/Restaurant";
import { FoodItem } from "../src/models/FoodItem";
import { Order } from "../src/models/Order";
import { DeliveryAssignment } from "../src/models/DeliveryAssignment";
import { env } from "../src/config/env";
import { expireStaleUnpaidOrders } from "../src/services/payment.service";

if (!process.env.MONGODB_URI) {
  process.env.USE_MEMORY_DB = "true";
}
process.env.NODE_ENV = "test";

const app = createApp();

async function loginAs(email: string, password = "Password@123") {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  return { agent, user: res.body.data.user };
}

describe("FoodieHub API Integration Suite", () => {
  beforeAll(async () => {
    const { isInMemory } = await connectDatabase();
    if (!isInMemory) {
      await mongoose.connection.dropDatabase();
    }
    await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
    await seedDatabaseIfEmpty();
  }, 180_000);

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("exposes health check with queue stats and OpenAPI documentation", async () => {
    const health = await request(app).get("/api/v1/health");
    expect(health.status).toBe(200);
    expect(health.body.data.status).toBe("ok");
    expect(health.body.data.database.connected).toBe(true);
    expect(health.body.data.queue).toBeDefined();

    const spec = await request(app).get("/api/docs.json");
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe("3.0.3");
    expect(spec.body.info.title).toBe("FoodieHub API");
  });

  it("registers with referral bonus, verifies email, authenticates with HttpOnly cookies, and resets password", async () => {
    const agent = request.agent(app);
    const email = "newguest@foodiehub.dev";

    const reg = await agent.post("/api/v1/auth/register").send({
      name: "Priya Sharma",
      email,
      password: "Password@123",
      phone: "+91 99887 76655",
      role: "CUSTOMER",
      referralCode: "FHARYAN26",
    });
    expect(reg.status).toBe(201);
    expect(reg.headers["set-cookie"]).toBeDefined();
    expect(reg.body.data.devVerificationToken).toBeTruthy();
    expect(reg.body.data.user.loyalty.points).toBe(75);

    const verify = await agent.post("/api/v1/auth/verify-email").send({
      token: reg.body.data.devVerificationToken,
    });
    expect(verify.status).toBe(200);

    const me = await agent.get("/api/v1/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(email);
    expect(me.body.data.user.isEmailVerified).toBe(true);

    const forgot = await agent.post("/api/v1/auth/forgot-password").send({ email });
    expect(forgot.status).toBe(200);
    expect(forgot.body.data.devResetToken).toBeTruthy();

    const reset = await agent.post("/api/v1/auth/reset-password").send({
      token: forgot.body.data.devResetToken,
      password: "NewPassword@456",
    });
    expect(reset.status).toBe(200);

    // Resetting password must invalidate existing sessions immediately.
    const revokedMe = await agent.get("/api/v1/auth/me");
    expect(revokedMe.status).toBe(401);

    const relogin = await agent
      .post("/api/v1/auth/login")
      .send({ email, password: "NewPassword@456" });
    expect(relogin.status).toBe(200);

    const logout = await agent.post("/api/v1/auth/logout");
    expect(logout.status).toBe(200);
  });

  it("enforces role-based authorization on protected routes", async () => {
    const anon = await request(app).get("/api/v1/orders");
    expect(anon.status).toBe(401);

    const { agent: customerAgent } = await loginAs("customer@foodiehub.dev");
    expect((await customerAgent.get("/api/v1/admin/overview")).status).toBe(403);
    expect((await customerAgent.get("/api/v1/restaurants/owner/dashboard")).status).toBe(403);
    expect((await customerAgent.get("/api/v1/delivery/dashboard")).status).toBe(403);
  });

  it("supports restaurant listing filters, search autocomplete, smart recommendations, and admin approval", async () => {
    const list = await request(app).get("/api/v1/restaurants?sort=rating&limit=3&page=1");
    expect(list.status).toBe(200);
    expect(list.body.data.length).toBeLessThanOrEqual(3);
    expect(list.body.meta.total).toBeGreaterThanOrEqual(6);

    const suggest = await request(app).get("/api/v1/search/suggest?q=paneer");
    expect(suggest.status).toBe(200);
    expect(suggest.body.data.foods.length).toBeGreaterThan(0);

    const { agent: customerAgent } = await loginAs("customer@foodiehub.dev");
    const recs = await customerAgent.get("/api/v1/recommendations");
    expect(recs.status).toBe(200);
    expect(recs.body.data.personalized).toBe(true);
    expect(recs.body.data.recommendations.length).toBeGreaterThan(0);

    const pending = await Restaurant.findOne({ approvalStatus: "PENDING" });
    expect(pending).toBeTruthy();

    const { agent: adminAgent } = await loginAs("admin@foodiehub.dev");
    const approve = await adminAgent
      .patch(`/api/v1/admin/restaurants/${pending!._id.toString()}/approval`)
      .send({ status: "APPROVED" });
    expect(approve.status).toBe(200);
    expect(approve.body.data.restaurant.approvalStatus).toBe("APPROVED");
  });

  it("allows restaurant owner to create, update stock/availability, and delete a menu item", async () => {
    const { agent: ownerAgent } = await loginAs("owner@foodiehub.dev");
    const dashboard = await ownerAgent.get("/api/v1/restaurants/owner/dashboard");
    expect(dashboard.status).toBe(200);
    const restaurantId = dashboard.body.data.restaurants[0]._id;

    const cats = await request(app).get("/api/v1/categories");
    const categoryId = cats.body.data[0]._id;

    const created = await ownerAgent.post("/api/v1/foods").send({
      restaurantId,
      categoryId,
      name: "Smoked Malai Broccoli",
      description: "Tandoor-roasted florets glazed with cardamom cream cheese and roasted almonds.",
      ingredients: ["Broccoli", "Cream Cheese", "Almonds"],
      price: 285,
      stockCount: 12,
      images: ["https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80"],
      isVeg: true,
      spiceLevel: "MILD",
      preparationTime: 18,
      addons: [{ name: "Mint Chutney", price: 30 }],
    });
    expect(created.status).toBe(201);
    const foodId = created.body.data.food._id;

    const updated = await ownerAgent.patch(`/api/v1/foods/${foodId}`).send({
      price: 299,
      stockCount: 5,
      isAvailable: false,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.data.food.price).toBe(299);
    expect(updated.body.data.food.stockCount).toBe(5);
    expect(updated.body.data.food.isAvailable).toBe(false);
    expect(updated.body.data.food.addons.length).toBe(1);

    const removed = await ownerAgent.delete(`/api/v1/foods/${foodId}`);
    expect(removed.status).toBe(200);
  });

  it("executes full 7-step lifecycle, GST invoice, loyalty points, reorder, and admin refund", async () => {
    const { agent: customerAgent } = await loginAs("customer@foodiehub.dev");
    const { agent: ownerAgent } = await loginAs("owner@foodiehub.dev");
    const { agent: riderAgent } = await loginAs("rider@foodiehub.dev");
    const { agent: adminAgent } = await loginAs("admin@foodiehub.dev");

    const foodsRes = await request(app).get("/api/v1/foods?limit=2");
    const food = foodsRes.body.data[0];

    const addrRes = await customerAgent.get("/api/v1/addresses");
    const addressId = addrRes.body.data[0]._id;

    // Serviceability check
    const servRes = await customerAgent.post("/api/v1/delivery/serviceability").send({
      addressId,
      restaurantIds: [food.restaurantId._id],
    });
    expect(servRes.status).toBe(200);
    expect(servRes.body.data.allServiceable).toBe(true);

    // Cart + coupon
    await customerAgent.delete("/api/v1/cart");
    const addRes = await customerAgent.post("/api/v1/cart/items").send({
      foodItemId: food._id,
      quantity: 2,
      selectedAddons: food.addons?.[0] ? [food.addons[0]] : [],
    });
    expect(addRes.status).toBe(200);

    const couponRes = await customerAgent.post("/api/v1/cart/coupon").send({ code: "FOODIE20" });
    expect(couponRes.status).toBe(200);
    expect(couponRes.body.data.pricing.discount).toBeGreaterThan(0);

    // Idempotent COD checkout with loyalty redemption
    const idemKey = `test-order-${Date.now()}`;
    const orderRes1 = await customerAgent
      .post("/api/v1/orders")
      .set("Idempotency-Key", idemKey)
      .send({
        addressId,
        paymentMethod: "COD",
        loyaltyPointsToRedeem: 20,
        deliveryInstructions: "Leave at reception",
      });
    expect(orderRes1.status).toBe(201);
    expect(orderRes1.body.data.order.status).toBe("PAYMENT_VERIFIED");
    expect(orderRes1.body.data.order.loyaltyDiscount).toBe(20);
    const orderId = orderRes1.body.data.order._id;

    const orderRes2 = await customerAgent
      .post("/api/v1/orders")
      .set("Idempotency-Key", idemKey)
      .send({ addressId, paymentMethod: "COD" });
    expect(orderRes2.status).toBe(200);
    expect(orderRes2.body.data.replayed).toBe(true);
    expect(orderRes2.body.data.order._id).toBe(orderId);

    // Reject forged Razorpay signature
    const forgedVerify = await customerAgent.post("/api/v1/payments/verify").send({
      orderId,
      razorpayOrderId: "order_fake",
      razorpayPaymentId: "pay_fake",
      razorpaySignature: "forged_signature_value",
    });
    expect(forgedVerify.status).toBe(400);

    // GST Tax Invoice
    const invoiceRes = await customerAgent.get(`/api/v1/orders/${orderId}/invoice`);
    expect(invoiceRes.status).toBe(200);
    expect(invoiceRes.body.data.sacCode).toBe("996331");
    expect(invoiceRes.body.data.summary.cgstRate).toBe(2.5);
    expect(invoiceRes.body.data.summary.sgstRate).toBe(2.5);

    // Kitchen 7-step progression: RESTAURANT_ACCEPTED -> FOOD_PREPARING -> READY_FOR_PICKUP
    for (const status of ["RESTAURANT_ACCEPTED", "FOOD_PREPARING", "READY_FOR_PICKUP"]) {
      const step = await ownerAgent.patch(`/api/v1/orders/${orderId}/status`).send({ status });
      expect(step.status).toBe(200);
      expect(step.body.data.order.status).toBe(status);
    }

    // Delivery partner accepts, picks up, and delivers
    const assignment = await DeliveryAssignment.findOne({ orderId });
    expect(assignment).toBeTruthy();

    expect((await riderAgent.patch(`/api/v1/delivery/assignments/${assignment!._id.toString()}`).send({ action: "ACCEPT" })).status).toBe(200);
    expect((await riderAgent.patch(`/api/v1/delivery/assignments/${assignment!._id.toString()}`).send({ action: "PICKUP" })).status).toBe(200);
    expect((await riderAgent.patch(`/api/v1/delivery/assignments/${assignment!._id.toString()}`).send({ action: "DELIVER" })).status).toBe(200);

    const finalOrder = await customerAgent.get(`/api/v1/orders/${orderId}`);
    expect(finalOrder.status).toBe(200);
    expect(finalOrder.body.data.status).toBe("DELIVERED");
    expect(finalOrder.body.data.paymentStatus).toBe("PAID");
    expect(finalOrder.body.data.loyaltyPointsEarned).toBeGreaterThan(0);

    // 1-click reorder + favorite order toggle
    expect((await customerAgent.post(`/api/v1/orders/${orderId}/favorite`)).body.data.isFavoriteOrder).toBe(true);
    const reorder = await customerAgent.post(`/api/v1/orders/${orderId}/reorder`);
    expect(reorder.status).toBe(200);
    expect(reorder.body.data.addedCount).toBe(1);

    // Admin processes verified refund -> transitions order to REFUNDED
    const payment = await Payment.findOne({ orderId });
    const refund = await adminAgent
      .post(`/api/v1/admin/payments/${payment!._id.toString()}/refund`)
      .send({ reason: "Customer reported spilled chutney" });
    expect(refund.status).toBe(200);
    expect(refund.body.data.payment.status).toBe("REFUNDED");
  });

  it("handles multi-restaurant carts, scheduled orders, atomic stock concurrency, cancellation, loyalty Plus, and support tickets", async () => {
    const { agent: customerAgent } = await loginAs("customer@foodiehub.dev");
    const { agent: adminAgent } = await loginAs("admin@foodiehub.dev");

    const addrRes = await customerAgent.get("/api/v1/addresses");
    const addressId = addrRes.body.data[0]._id;

    // 1. Multi-restaurant cart + Scheduled order
    const allFoods = await request(app).get("/api/v1/foods?limit=12");
    const foodA = allFoods.body.data.find((f: { restaurantId: { slug: string } }) => f.restaurantId.slug === "saffron-and-ember");
    const foodB = allFoods.body.data.find((f: { restaurantId: { slug: string } }) => f.restaurantId.slug === "forno-luna-pizzeria");

    await customerAgent.delete("/api/v1/cart");
    await customerAgent.post("/api/v1/cart/items").send({ foodItemId: foodA._id, quantity: 1 });
    const multiCart = await customerAgent.post("/api/v1/cart/items").send({ foodItemId: foodB._id, quantity: 1 });
    expect(multiCart.status).toBe(200);
    expect(multiCart.body.data.isMultiRestaurant).toBe(true);
    expect(multiCart.body.data.restaurantGroups.length).toBe(2);

    const futureIso = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const multiOrder = await customerAgent.post("/api/v1/orders").send({
      addressId,
      paymentMethod: "COD",
      scheduledFor: futureIso,
    });
    expect(multiOrder.status).toBe(201);
    expect(multiOrder.body.data.orders.length).toBe(2);
    expect(multiOrder.body.data.orderGroupId).toBeTruthy();
    expect(multiOrder.body.data.order.isScheduled).toBe(true);

    // 2. Customer cancellation within 5-minute window restores inventory
    const cancelRes = await customerAgent
      .post(`/api/v1/orders/${multiOrder.body.data.order._id}/cancel`)
      .send({ reason: "Testing free cancellation window" });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.order.status).toBe("CANCELLED");

    // 3. Atomic inventory concurrency: last 1 unit cannot be oversold
    await FoodItem.updateOne({ _id: foodA._id }, { $set: { stockCount: 1, trackInventory: true, isAvailable: true } });
    await customerAgent.delete("/api/v1/cart");
    await customerAgent.post("/api/v1/cart/items").send({ foodItemId: foodA._id, quantity: 1 });
    const lastUnitOrder = await customerAgent.post("/api/v1/orders").send({ addressId, paymentMethod: "COD" });
    expect(lastUnitOrder.status).toBe(201);
    const updatedFood = await FoodItem.findById(foodA._id).lean();
    expect(updatedFood?.stockCount).toBe(0);
    expect(updatedFood?.isAvailable).toBe(false);

    // 4. FoodieHub Plus membership unlocks PLUS50 coupon
    const plusRes = await customerAgent.post("/api/v1/loyalty/membership").send({ months: 3 });
    expect(plusRes.status).toBe(200);
    expect(plusRes.body.data.membershipPlan).toBe("PLUS");

    // 5. Customer support ticket creation + Admin resolution
    const ticket = await customerAgent.post("/api/v1/support/tickets").send({
      orderId: multiOrder.body.data.order._id,
      category: "MISSING_ITEM",
      subject: "Extra raita missing from parcel",
      description: "The burani garlic raita add-on was missing from the delivery bag.",
    });
    expect(ticket.status).toBe(201);

    const resolve = await adminAgent
      .post(`/api/v1/support/tickets/${ticket.body.data._id}/reply`)
      .send({ body: "Issued ₹45 credit and alerted the kitchen.", status: "RESOLVED" });
    expect(resolve.status).toBe(200);
    expect(resolve.body.data.status).toBe("RESOLVED");
  });

  it("verifies refresh token rotation with reuse detection, 2dsphere nearby search, feature flags, audit logs, metrics, and data privacy", async () => {
    // 1. Refresh token rotation + reuse detection
    const freshReg = await request(app).post("/api/v1/auth/register").send({
      name: "Rotation Test User",
      email: "rotation@foodiehub.dev",
      password: "Password@123",
      role: "CUSTOMER",
    });
    expect(freshReg.status).toBe(201);
    const initialCookies = freshReg.headers["set-cookie"] as unknown as string[];
    expect(initialCookies.length).toBeGreaterThan(0);

    // First refresh rotates token cleanly
    const refresh1 = await request(app).post("/api/v1/auth/refresh").set("Cookie", initialCookies);
    expect(refresh1.status).toBe(200);
    const rotatedCookies = refresh1.headers["set-cookie"] as unknown as string[];

    // Replaying the OLD refresh cookie triggers reuse detection and revokes the entire family!
    const replayOld = await request(app).post("/api/v1/auth/refresh").set("Cookie", initialCookies);
    expect(replayOld.status).toBe(401);

    // Even the newly rotated cookie is now invalidated because the family was compromised
    const afterCompromise = await request(app).get("/api/v1/auth/me").set("Cookie", rotatedCookies);
    expect(afterCompromise.status).toBe(401);

    // 2. Geospatial 2dsphere nearby restaurants query (Indiranagar, Bengaluru)
    const nearby = await request(app).get("/api/v1/restaurants/nearby?lat=12.9784&lng=77.6408&radiusKm=10");
    expect(nearby.status).toBe(200);
    expect(nearby.body.data.restaurants.length).toBeGreaterThanOrEqual(3);

    // 3. Feature flags + Admin toggle + Audit log trail
    const { agent: adminAgent } = await loginAs("admin@foodiehub.dev");
    const flagsBefore = await request(app).get("/api/v1/feature-flags");
    expect(flagsBefore.status).toBe(200);
    expect(flagsBefore.body.data.evaluated.scheduled_orders).toBe(true);

    const toggled = await adminAgent
      .patch("/api/v1/admin/feature-flags/scheduled_orders")
      .send({ enabled: false });
    expect(toggled.status).toBe(200);
    expect(toggled.body.data.enabled).toBe(false);

    // Restore flag
    await adminAgent.patch("/api/v1/admin/feature-flags/scheduled_orders").send({ enabled: true });

    const auditRes = await adminAgent.get("/api/v1/admin/audit-logs");
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.some((l: { action: string }) => l.action === "FEATURE_FLAG_UPDATE")).toBe(true);

    // 4. APM JSON & Prometheus metrics (protected: requires Admin role or METRICS_TOKEN)
    const metricsUnauth = await request(app).get("/api/v1/metrics");
    expect(metricsUnauth.status).toBe(401);

    const metricsJson = await adminAgent.get("/api/v1/metrics");
    expect(metricsJson.status).toBe(200);
    expect(metricsJson.body.data.totalRequests).toBeGreaterThan(0);

    const metricsProm = await adminAgent.get("/api/v1/metrics?format=prometheus");
    expect(metricsProm.status).toBe(200);
    expect(metricsProm.text).toContain("foodiehub_http_requests_total");

    // 5. Data Privacy: portable export & account anonymization
    const { agent: privacyAgent } = await loginAs("rotation@foodiehub.dev");
    const exported = await privacyAgent.get("/api/v1/auth/export-data");
    expect(exported.status).toBe(200);
    expect(exported.body.data.profile.email).toBe("rotation@foodiehub.dev");

    const deleted = await privacyAgent.delete("/api/v1/auth/account");
    expect(deleted.status).toBe(200);

    const loginAfterDelete = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "rotation@foodiehub.dev", password: "Password@123" });
    expect(loginAfterDelete.status).toBe(401);
  });

  it("Final Quality Gate: simultaneous inventory race, duplicate webhooks & payment timeout, reconciliation, consented GPS, failed delivery & manual admin fallback", async () => {
    const { agent: customer1 } = await loginAs("customer@foodiehub.dev");
    const { agent: riderAgent, user: riderUser } = await loginAs("rider@foodiehub.dev");
    const { agent: adminAgent } = await loginAs("admin@foodiehub.dev");

    // Register second concurrent customer + address
    const customer2 = request.agent(app);
    expect(
      (
        await customer2.post("/api/v1/auth/register").send({
          name: "Race Customer Two",
          email: "race2@foodiehub.dev",
          password: "Password@123",
          role: "CUSTOMER",
        })
      ).status,
    ).toBe(201);
    const addr2Res = await customer2.post("/api/v1/addresses").send({
      label: "Home",
      recipientName: "Race Customer Two",
      phone: "+91 98765 00112",
      line1: "22 Indiranagar 12th Main",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560038",
    });
    const addr1Res = await customer1.get("/api/v1/addresses");
    const addr1Id = addr1Res.body.data[0]._id;
    const addr2Id = addr2Res.body.data._id;

    // 1. TRUE SIMULTANEOUS ORDERING RACE: 2 customers compete for the last 1 unit in stock
    const allFoods = await request(app).get("/api/v1/foods?limit=12");
    const targetFood = allFoods.body.data.find((f: { slug: string }) => f.slug === "wild-truffle-burrata-sourdough-pizza");
    await FoodItem.updateOne({ _id: targetFood._id }, { $set: { stockCount: 1, trackInventory: true, isAvailable: true } });

    await customer1.delete("/api/v1/cart");
    await customer2.delete("/api/v1/cart");
    await customer1.post("/api/v1/cart/items").send({ foodItemId: targetFood._id, quantity: 1 });
    await customer2.post("/api/v1/cart/items").send({ foodItemId: targetFood._id, quantity: 1 });

    const [raceA, raceB] = await Promise.all([
      customer1.post("/api/v1/orders").send({ addressId: addr1Id, paymentMethod: "COD" }),
      customer2.post("/api/v1/orders").send({ addressId: addr2Id, paymentMethod: "COD" }),
    ]);

    const statuses = [raceA.status, raceB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const winningOrder = raceA.status === 201 ? raceA.body.data.order : raceB.body.data.order;
    expect(winningOrder.pricingSnapshot.total).toBe(winningOrder.total);
    expect(winningOrder.estimatedPrepMinutes).toBeGreaterThanOrEqual(12);

    const stockAfterRace = await FoodItem.findById(targetFood._id).lean();
    expect(stockAfterRace?.stockCount).toBe(0);
    expect(stockAfterRace?.isAvailable).toBe(false);

    // Restock for subsequent checks
    await FoodItem.updateOne({ _id: targetFood._id }, { $set: { stockCount: 20, isAvailable: true } });

    // 2. DUPLICATE RAZORPAY WEBHOOK IDEMPOTENCY & PAYMENT FAILURE
    const prevWebhookSecret = env.RAZORPAY_WEBHOOK_SECRET;
    env.RAZORPAY_WEBHOOK_SECRET = "test_whsec_enterprise_gate";
    try {
      await customer1.delete("/api/v1/cart");
      await customer1.post("/api/v1/cart/items").send({ foodItemId: targetFood._id, quantity: 1 });
      const onlineOrderRes = await customer1.post("/api/v1/orders").send({
        addressId: addr1Id,
        paymentMethod: "RAZORPAY",
      });
      expect(onlineOrderRes.status).toBe(201);
      const onlineOrderId = onlineOrderRes.body.data.order._id;
      await Payment.updateOne({ orderId: onlineOrderId }, { $set: { gatewayOrderId: "order_rzp_gate_1" } });

      const webhookPayload = JSON.stringify({
        event: "payment.captured",
        payload: { payment: { entity: { id: "pay_rzp_gate_1", order_id: "order_rzp_gate_1" } } },
      });
      const validSig = crypto.createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(webhookPayload).digest("hex");

      // Invalid signature rejected with 401
      const badWh = await request(app)
        .post("/api/v1/payments/webhook/razorpay")
        .set("X-Razorpay-Signature", "invalid_sig")
        .set("Content-Type", "application/json")
        .send(webhookPayload);
      expect(badWh.status).toBe(401);

      // Deliver valid webhook TWICE (idempotent deduplication)
      const wh1 = await request(app)
        .post("/api/v1/payments/webhook/razorpay")
        .set("X-Razorpay-Signature", validSig)
        .set("Content-Type", "application/json")
        .send(webhookPayload);
      const wh2 = await request(app)
        .post("/api/v1/payments/webhook/razorpay")
        .set("X-Razorpay-Signature", validSig)
        .set("Content-Type", "application/json")
        .send(webhookPayload);
      expect(wh1.status).toBe(200);
      expect(wh2.status).toBe(200);

      const paidPayment = await Payment.findOne({ orderId: onlineOrderId }).lean();
      expect(paidPayment?.status).toBe("VERIFIED");
      expect(paidPayment?.webhookEvents.length).toBe(1);

      // Stale unpaid order timeout expiry releases stock
      await customer2.delete("/api/v1/cart");
      await customer2.post("/api/v1/cart/items").send({ foodItemId: targetFood._id, quantity: 2 });
      const staleOrderRes = await customer2.post("/api/v1/orders").send({
        addressId: addr2Id,
        paymentMethod: "STRIPE",
      });
      const staleId = staleOrderRes.body.data.order._id;
      await Order.collection.updateOne(
        { _id: new Types.ObjectId(staleId) },
        { $set: { createdAt: new Date(Date.now() - 20 * 60 * 1000) } },
      );
      const expiredCount = await expireStaleUnpaidOrders(15);
      expect(expiredCount).toBeGreaterThanOrEqual(1);
      const staleAfter = await Order.findById(staleId).lean();
      expect(staleAfter?.status).toBe("PAYMENT_FAILED");
    } finally {
      env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    }

    // 3. PAYMENT RECONCILIATION REPORT
    const recon = await adminAgent.get("/api/v1/admin/reconciliation");
    expect(recon.status).toBe(200);
    expect(recon.body.data.discrepancyCount).toBe(0);
    expect(recon.body.data.totalOrders).toBeGreaterThan(0);

    // 4. CONSENTED LIVE DELIVERY LOCATION, FAILED DELIVERY & ADMIN MANUAL FALLBACK ASSIGNMENT
    const activeAssign = await DeliveryAssignment.findOne({ partnerId: riderUser.id, status: "ASSIGNED" });
    expect(activeAssign).toBeTruthy();

    await riderAgent.patch(`/api/v1/delivery/assignments/${activeAssign!._id.toString()}`).send({ action: "ACCEPT" });

    // Without consent -> 400
    const noConsentLoc = await riderAgent
      .patch(`/api/v1/delivery/assignments/${activeAssign!._id.toString()}/location`)
      .send({ lat: 12.9784, lng: 77.6408, consentGranted: false });
    expect(noConsentLoc.status).toBe(400);

    // With explicit consent -> 200
    const okLoc = await riderAgent
      .patch(`/api/v1/delivery/assignments/${activeAssign!._id.toString()}/location`)
      .send({ lat: 12.9784, lng: 77.6408, consentGranted: true });
    expect(okLoc.status).toBe(200);

    // Report delivery failure -> unassigns partner
    const failRes = await riderAgent
      .post(`/api/v1/delivery/assignments/${activeAssign!._id.toString()}/fail`)
      .send({ reason: "Gate locked and phone unreachable" });
    expect(failRes.status).toBe(200);
    expect(failRes.body.data.assignment.status).toBe("FAILED");

    // Admin manually reassigns partner as fallback
    const manualRes = await adminAgent
      .post(`/api/v1/admin/orders/${activeAssign!.orderId.toString()}/assign-partner`)
      .send({ partnerId: riderUser.id });
    expect(manualRes.status).toBe(200);
    expect(manualRes.body.data.assignment.status).toBe("ASSIGNED");

    // 5. NOTIFICATION PREFERENCES UPDATE
    const prefRes = await customer1.patch("/api/v1/auth/profile").send({
      notificationPreferences: { promotions: false, orderUpdates: true },
    });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.user.notificationPreferences.promotions).toBe(false);
  });
});
