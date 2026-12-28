import { Order } from "../models/Order";
import { Payment } from "../models/Payment";
import { SupportTicket } from "../models/SupportTicket";
import { env } from "../config/env";
import {
  getRazorpayClient,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
} from "../config/razorpay";
import { logger } from "../config/logger";
import { Errors } from "../utils/errors";
import { restoreInventory } from "./order.service";
import { createNotification } from "./notification.service";
import { enqueueJob, registerJobHandler } from "./jobQueue.service";
import { realtime } from "./socket.service";

registerJobHandler("PROCESS_REFUND_COMPENSATION", async (payload) => {
  const orderId = String(payload.orderId);
  const reason = String(payload.reason || "Automatic refund compensation");
  const payment = await Payment.findOne({ orderId });
  if (!payment || payment.status === "REFUNDED") return;

  if (payment.status === "VERIFIED") {
    await processAdminRefund(payment._id.toString(), reason);
  }
});

/**
 * Handles the critical edge case where a payment gateway succeeds/captures funds
 * AFTER the order was cancelled or cannot be confirmed.
 * Transitions to REFUND_PENDING, queues automatic refund compensation, and logs a support ticket.
 */
async function handleCapturedPaymentForUnconfirmableOrder(
  orderId: string,
  gatewayPaymentId: string,
  reason: string,
) {
  logger.error({ orderId, gatewayPaymentId, reason }, "Payment succeeded on unconfirmable order — triggering compensation refund");
  const order = await Order.findById(orderId);
  if (!order) return;

  order.status = "REFUND_PENDING";
  order.paymentStatus = "REFUND_PENDING";
  order.statusHistory.push({
    status: "REFUND_PENDING",
    timestamp: new Date(),
    note: `Payment ${gatewayPaymentId} captured after order could not be confirmed (${reason}). Automatic refund initiated.`,
  });
  await order.save();

  await SupportTicket.create({
    ticketNumber: `TKT-${Date.now().toString(36).toUpperCase()}`,
    userId: order.customerId,
    orderId: order._id,
    category: "PAYMENT_REFUND",
    priority: "HIGH",
    subject: `Auto-Refund Initiated for Order ${order.orderNumber}`,
    description: `Payment ${gatewayPaymentId} succeeded after order confirmation failed (${reason}). Automated refund compensation has been queued.`,
    status: "IN_PROGRESS",
    messages: [
      {
        senderRole: "SYSTEM",
        senderName: "FoodieHub Reliability Guard",
        body: "Automatic refund compensation job queued. No manual action needed unless gateway refund requires review.",
        createdAt: new Date(),
      },
    ],
  });

  await enqueueJob({
    type: "PROCESS_REFUND_COMPENSATION",
    idempotencyKey: `refund:compensation:${order._id}:${gatewayPaymentId}`,
    payload: { orderId: order._id.toString(), reason },
    runImmediately: true,
  });

  await createNotification({
    userId: order.customerId,
    title: `Automatic refund initiated for ${order.orderNumber}`,
    message: `Your payment was captured after the order could not be confirmed. We have queued a full refund.`,
    type: "ORDER",
    orderId: order._id,
  });
}

export async function createGatewayPaymentOrder(orderId: string, userId: string) {
  const order = await Order.findOne({ _id: orderId, customerId: userId });
  if (!order) throw Errors.notFound("Order not found");
  if (order.paymentStatus === "PAID") throw Errors.conflict("Order is already paid");
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    throw Errors.unprocessable("Cannot initiate payment for a cancelled order");
  }

  if (order.paymentMethod === "COD") {
    return {
      gateway: "COD",
      orderId: order._id.toString(),
      amount: order.total,
      currency: "INR",
      message: "Cash on Delivery confirmed — pay the partner upon delivery.",
    };
  }

  // Prevent duplicate gateway order creation if one already exists and is active
  const existingPayment = await Payment.findOne({ orderId: order._id });
  if (existingPayment?.gatewayOrderId && existingPayment.status === "CREATED" && order.paymentMethod === "RAZORPAY") {
    return {
      gateway: "RAZORPAY",
      keyId: env.RAZORPAY_KEY_ID,
      gatewayOrderId: existingPayment.gatewayOrderId,
      amount: Math.round(order.total * 100),
      currency: "INR",
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      replayed: true,
    };
  }

  if (order.paymentMethod === "RAZORPAY") {
    const client = getRazorpayClient();
    if (!client) {
      throw Errors.serviceUnavailable(
        "Razorpay is not configured on this server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in apps/api/.env, or select Cash on Delivery.",
      );
    }

    const rzpOrder = await client.orders.create({
      amount: Math.round(order.total * 100),
      currency: "INR",
      receipt: order.orderNumber,
      notes: { orderId: order._id.toString(), userId },
    });

    await Payment.findOneAndUpdate(
      { orderId: order._id },
      {
        gateway: "RAZORPAY",
        gatewayOrderId: rzpOrder.id,
        amount: order.total,
        currency: "INR",
        status: "CREATED",
      },
      { upsert: true, new: true },
    );

    return {
      gateway: "RAZORPAY",
      keyId: env.RAZORPAY_KEY_ID,
      gatewayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
    };
  }

  if (!env.hasStripe) {
    throw Errors.serviceUnavailable(
      "Stripe is not configured on this server. Set STRIPE_SECRET_KEY in apps/api/.env, or select Razorpay / Cash on Delivery.",
    );
  }

  const body = new URLSearchParams({
    amount: String(Math.round(order.total * 100)),
    currency: "inr",
    "metadata[orderId]": order._id.toString(),
  });
  const res = await fetch("https://api.stripe.com/v1/payment_intents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  if (!res.ok) {
    throw Errors.serviceUnavailable("Unable to initialize Stripe PaymentIntent");
  }
  const intent = (await res.json()) as { id: string; client_secret: string; amount: number; currency: string };
  await Payment.findOneAndUpdate(
    { orderId: order._id },
    { gateway: "STRIPE", gatewayOrderId: intent.id, amount: order.total, currency: "INR", status: "CREATED" },
    { upsert: true },
  );
  return {
    gateway: "STRIPE",
    gatewayOrderId: intent.id,
    clientSecret: intent.client_secret,
    amount: intent.amount,
    currency: intent.currency,
    orderId: order._id.toString(),
  };
}

export async function verifyRazorpayPaymentForOrder(input: {
  orderId: string;
  userId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const order = await Order.findOne({ _id: input.orderId, customerId: input.userId });
  if (!order) throw Errors.notFound("Order not found");

  const payment = await Payment.findOne({ orderId: order._id });
  if (!payment || payment.gatewayOrderId !== input.razorpayOrderId) {
    throw Errors.badRequest("Payment record does not match the provided Razorpay order ID");
  }

  // Idempotent guard: already verified with same payment ID
  if (payment.status === "VERIFIED" && payment.gatewayPaymentId === input.razorpayPaymentId) {
    return { order, payment, replayed: true };
  }

  const valid = verifyRazorpaySignature(
    input.razorpayOrderId,
    input.razorpayPaymentId,
    input.razorpaySignature,
  );
  if (!valid) {
    payment.status = "FAILED";
    payment.failureReason = "Invalid Razorpay signature";
    await payment.save();
    order.paymentStatus = "FAILED";
    if (order.status === "ORDER_PLACED") {
      order.status = "PAYMENT_FAILED";
      order.statusHistory.push({
        status: "PAYMENT_FAILED",
        timestamp: new Date(),
        note: "Signature verification failed",
      });
    }
    await order.save();
    throw Errors.badRequest("Payment signature verification failed");
  }

  payment.gatewayPaymentId = input.razorpayPaymentId;
  payment.status = "VERIFIED";
  await payment.save();

  // Critical edge case: payment succeeded AFTER order was cancelled or expired -> auto-compensate
  if (order.status === "CANCELLED") {
    await handleCapturedPaymentForUnconfirmableOrder(
      order._id.toString(),
      input.razorpayPaymentId,
      "Order was already cancelled prior to payment capture",
    );
    const refreshed = await Order.findById(order._id);
    return { order: refreshed, payment, compensated: true };
  }

  order.paymentStatus = "PAID";
  if (order.status === "ORDER_PLACED" || order.status === "PAYMENT_FAILED") {
    order.status = "PAYMENT_VERIFIED";
    order.statusHistory.push({
      status: "PAYMENT_VERIFIED",
      timestamp: new Date(),
      note: `Razorpay payment ${input.razorpayPaymentId} verified server-side`,
    });
  }
  await order.save();

  await createNotification({
    userId: order.customerId,
    title: `Payment verified for ${order.orderNumber}`,
    message: `₹${order.total} verified via Razorpay. Sent to kitchen for acceptance.`,
    type: "ORDER",
    orderId: order._id,
    idempotencyKey: `notif:paid:${order._id}`,
  });

  realtime.emitOrderUpdate(order._id.toString(), {
    status: order.status,
    paymentStatus: order.paymentStatus,
    statusHistory: order.statusHistory,
  });

  return { order, payment };
}

export async function handleRazorpayWebhook(rawBody: Buffer, signature: string) {
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    throw Errors.unauthorized("Invalid Razorpay webhook signature");
  }

  const event = JSON.parse(rawBody.toString("utf8")) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; error_description?: string } };
    };
  };

  const eventName = event.event ?? "unknown";
  const paymentEntity = event.payload?.payment?.entity;
  const eventKey = `${eventName}:${paymentEntity?.id ?? "none"}`;

  if (eventName === "payment.captured" && paymentEntity?.order_id) {
    const payment = await Payment.findOne({ gatewayOrderId: paymentEntity.order_id });
    if (payment && !payment.webhookEvents.includes(eventKey)) {
      payment.gatewayPaymentId = paymentEntity.id;
      payment.status = "VERIFIED";
      payment.webhookEvents.push(eventKey);
      await payment.save();

      const order = await Order.findById(payment.orderId);
      if (order) {
        if (order.status === "CANCELLED") {
          await handleCapturedPaymentForUnconfirmableOrder(
            order._id.toString(),
            paymentEntity.id || "webhook",
            "Webhook captured payment on cancelled order",
          );
        } else {
          order.paymentStatus = "PAID";
          if (order.status === "ORDER_PLACED" || order.status === "PAYMENT_FAILED") {
            order.status = "PAYMENT_VERIFIED";
            order.statusHistory.push({
              status: "PAYMENT_VERIFIED",
              timestamp: new Date(),
              note: "Verified via idempotent Razorpay webhook",
            });
          }
          await order.save();
          realtime.emitOrderUpdate(order._id.toString(), {
            status: order.status,
            paymentStatus: order.paymentStatus,
          });
        }
      }
    }
  } else if (eventName === "payment.failed" && paymentEntity?.order_id) {
    const payment = await Payment.findOne({ gatewayOrderId: paymentEntity.order_id });
    if (payment && !payment.webhookEvents.includes(eventKey)) {
      payment.status = "FAILED";
      payment.failureReason = paymentEntity.error_description || "Payment failed at gateway";
      payment.webhookEvents.push(eventKey);
      await payment.save();
      const order = await Order.findById(payment.orderId);
      if (order && order.status === "ORDER_PLACED") {
        order.paymentStatus = "FAILED";
        order.status = "PAYMENT_FAILED";
        order.statusHistory.push({
          status: "PAYMENT_FAILED",
          timestamp: new Date(),
          note: payment.failureReason,
        });
        await order.save();
      }
    }
  }

  return { received: true, event: eventName };
}

export async function handleStripeWebhook(rawBody: Buffer, sigHeader: string) {
  if (!verifyStripeWebhookSignature(rawBody, sigHeader)) {
    throw Errors.unauthorized("Invalid Stripe webhook signature");
  }
  const event = JSON.parse(rawBody.toString("utf8")) as {
    id?: string;
    type?: string;
    data?: { object?: { id?: string; metadata?: { orderId?: string } } };
  };
  const eventKey = `stripe:${event.type}:${event.id}`;
  const intentId = event.data?.object?.id;

  if (event.type === "payment_intent.succeeded" && intentId) {
    const payment = await Payment.findOne({ gatewayOrderId: intentId });
    if (payment && !payment.webhookEvents.includes(eventKey)) {
      payment.gatewayPaymentId = intentId;
      payment.status = "VERIFIED";
      payment.webhookEvents.push(eventKey);
      await payment.save();

      const order = await Order.findById(payment.orderId);
      if (order) {
        if (order.status === "CANCELLED") {
          await handleCapturedPaymentForUnconfirmableOrder(
            order._id.toString(),
            intentId,
            "Stripe webhook succeeded on cancelled order",
          );
        } else {
          order.paymentStatus = "PAID";
          if (order.status === "ORDER_PLACED" || order.status === "PAYMENT_FAILED") {
            order.status = "PAYMENT_VERIFIED";
            order.statusHistory.push({
              status: "PAYMENT_VERIFIED",
              timestamp: new Date(),
              note: "Verified via idempotent Stripe webhook",
            });
          }
          await order.save();
          realtime.emitOrderUpdate(order._id.toString(), {
            status: order.status,
            paymentStatus: order.paymentStatus,
          });
        }
      }
    }
  }
  return { received: true, event: event.type ?? "unknown" };
}

export async function processAdminRefund(paymentId: string, reason: string, amount?: number) {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw Errors.notFound("Payment record not found");
  if (payment.status !== "VERIFIED") {
    throw Errors.unprocessable("Only verified/paid transactions can be refunded");
  }

  const refundAmount = amount ? Math.min(amount, payment.amount) : payment.amount;
  let gatewayRefundId = `RFND-${Date.now().toString(36).toUpperCase()}`;

  if (payment.gateway === "RAZORPAY" && payment.gatewayPaymentId && env.hasRazorpay) {
    const client = getRazorpayClient();
    if (client) {
      const rzpRefund = await client.payments.refund(payment.gatewayPaymentId, {
        amount: Math.round(refundAmount * 100),
        notes: { reason },
      });
      gatewayRefundId = rzpRefund.id;
    }
  }

  payment.status = "REFUNDED";
  payment.refundId = gatewayRefundId;
  payment.refundAmount = refundAmount;
  payment.refundReason = reason;
  await payment.save();

  const order = await Order.findById(payment.orderId);
  if (order) {
    order.paymentStatus = "REFUNDED";
    order.status = "REFUNDED";
    order.statusHistory.push({
      status: "REFUNDED",
      timestamp: new Date(),
      note: `Refund ₹${refundAmount} processed (${reason}) · Ref ${gatewayRefundId}`,
    });
    await order.save();

    await createNotification({
      userId: order.customerId,
      title: `Refund completed for ${order.orderNumber}`,
      message: `₹${refundAmount} refunded (${reason}). Reference: ${gatewayRefundId}.`,
      type: "ORDER",
      orderId: order._id,
    });
    realtime.emitOrderUpdate(order._id.toString(), {
      status: order.status,
      paymentStatus: order.paymentStatus,
      statusHistory: order.statusHistory,
    });
  }

  return payment;
}

/**
 * Payment timeout handler: expires unpaid online orders older than `timeoutMinutes`,
 * marks payment FAILED, and atomically restores reserved inventory.
 */
export async function expireStaleUnpaidOrders(timeoutMinutes = 15): Promise<number> {
  const cutoff = new Date(Date.now() - timeoutMinutes * 60 * 1000);
  const staleOrders = await Order.find({
    status: "ORDER_PLACED",
    paymentStatus: "PENDING",
    paymentMethod: { $in: ["RAZORPAY", "STRIPE"] },
    createdAt: { $lte: cutoff },
  });

  let expired = 0;
  for (const order of staleOrders) {
    order.status = "PAYMENT_FAILED";
    order.paymentStatus = "FAILED";
    order.statusHistory.push({
      status: "PAYMENT_FAILED",
      timestamp: new Date(),
      note: `Payment timed out after ${timeoutMinutes} minutes; reserved inventory released`,
    });
    await order.save();

    await Payment.updateOne(
      { orderId: order._id, status: "CREATED" },
      { $set: { status: "FAILED", failureReason: `Payment timeout (${timeoutMinutes}m)` } },
    );
    await restoreInventory(order.items.map((i) => ({ foodItemId: i.foodItemId, quantity: i.quantity })));
    expired += 1;
  }
  return expired;
}

/**
 * Financial reconciliation report comparing Orders against Payment ledger records.
 */
export async function getPaymentReconciliationReport() {
  const [orders, payments] = await Promise.all([
    Order.find().select("orderNumber total paymentMethod paymentStatus status createdAt").lean(),
    Payment.find().select("orderId gateway amount status refundAmount createdAt").lean(),
  ]);

  const paymentByOrder = new Map(payments.map((p) => [p.orderId.toString(), p]));
  let grossOrderValue = 0;
  let verifiedOnlineTotal = 0;
  let codCollectedTotal = 0;
  let codPendingTotal = 0;
  let refundedTotal = 0;
  const discrepancies: { orderNumber: string; orderTotal: number; paymentAmount?: number; issue: string }[] = [];

  for (const o of orders) {
    const pay = paymentByOrder.get(o._id.toString());
    if (!["CANCELLED", "PAYMENT_FAILED", "REFUNDED"].includes(o.status)) {
      grossOrderValue += o.total;
    }
    if (!pay) {
      discrepancies.push({ orderNumber: o.orderNumber, orderTotal: o.total, issue: "Missing payment ledger entry" });
      continue;
    }
    if (pay.amount !== o.total) {
      discrepancies.push({
        orderNumber: o.orderNumber,
        orderTotal: o.total,
        paymentAmount: pay.amount,
        issue: "Order total does not match payment ledger amount",
      });
    }
    if (pay.status === "VERIFIED" && pay.gateway !== "COD") verifiedOnlineTotal += pay.amount;
    if (pay.status === "VERIFIED" && pay.gateway === "COD") codCollectedTotal += pay.amount;
    if (pay.status === "CREATED" && pay.gateway === "COD" && o.status !== "CANCELLED") codPendingTotal += pay.amount;
    if (pay.status === "REFUNDED") refundedTotal += pay.refundAmount ?? pay.amount;
  }

  return {
    generatedAt: new Date().toISOString(),
    totalOrders: orders.length,
    totalPayments: payments.length,
    grossOrderValue,
    verifiedOnlineTotal,
    codCollectedTotal,
    codPendingTotal,
    refundedTotal,
    netSettledValue: verifiedOnlineTotal + codCollectedTotal - refundedTotal,
    discrepancyCount: discrepancies.length,
    discrepancies,
  };
}
