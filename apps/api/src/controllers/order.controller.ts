import { Request, Response } from "express";
import { Order } from "../models/Order";
import { Restaurant } from "../models/Restaurant";
import { DeliveryAssignment } from "../models/DeliveryAssignment";
import { User } from "../models/User";
import { createOrderFromCart, transitionOrderStatus } from "../services/order.service";
import {
  createGatewayPaymentOrder,
  handleRazorpayWebhook,
  handleStripeWebhook,
  verifyRazorpayPaymentForOrder,
} from "../services/payment.service";
import { createNotification } from "../services/notification.service";
import { realtime } from "../services/socket.service";
import { Errors } from "../utils/errors";
import { sendSuccess } from "../utils/response";

export async function createOrder(req: Request, res: Response) {
  const rawKey = req.headers["idempotency-key"];
  const idempotencyKey =
    typeof rawKey === "string" && /^[A-Za-z0-9._:-]{6,128}$/.test(rawKey.trim()) ? rawKey.trim() : undefined;

  const { order, orders, orderGroupId, replayed } = await createOrderFromCart({
    userId: req.user!.id,
    addressId: req.body.addressId,
    paymentMethod: req.body.paymentMethod,
    deliveryInstructions: req.body.deliveryInstructions,
    couponCode: req.body.couponCode,
    scheduledFor: req.body.scheduledFor,
    loyaltyPointsToRedeem: req.body.loyaltyPointsToRedeem,
    idempotencyKey,
  });

  return sendSuccess(res, { order, orders, orderGroupId, replayed }, undefined, replayed ? 200 : 201);
}

export async function listMyOrders(req: Request, res: Response) {
  const orders = await Order.find({ customerId: req.user!.id })
    .populate("restaurantId", "name slug bannerImage city")
    .populate("deliveryPartnerId", "name phone deliveryProfile")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return sendSuccess(res, orders);
}

export async function getOrderById(req: Request, res: Response) {
  const order = await Order.findById(req.params.id)
    .populate("restaurantId", "name slug address city phone bannerImage")
    .populate("customerId", "name email phone")
    .populate("deliveryPartnerId", "name phone deliveryProfile")
    .lean();
  if (!order) throw Errors.notFound("Order not found");

  const isCustomer = order.customerId?._id?.toString() === req.user!.id;
  const isPartner = order.deliveryPartnerId?._id?.toString() === req.user!.id;
  let isOwner = false;
  if (req.user!.role === "RESTAURANT_OWNER") {
    isOwner = Boolean(await Restaurant.exists({ _id: order.restaurantId?._id, ownerId: req.user!.id }));
  }

  if (!isCustomer && !isPartner && !isOwner && req.user!.role !== "ADMIN") {
    throw Errors.forbidden("You do not have access to this order");
  }

  return sendSuccess(res, order);
}

export async function updateOrderStatus(req: Request, res: Response) {
  const order = await transitionOrderStatus({
    orderId: String(req.params.id),
    nextStatus: req.body.status,
    actorId: req.user!.id,
    actorRole: req.user!.role,
    note: req.body.note,
  });
  return sendSuccess(res, { order });
}

export async function createPaymentOrder(req: Request, res: Response) {
  const result = await createGatewayPaymentOrder(req.body.orderId, req.user!.id);
  return sendSuccess(res, result);
}

export async function verifyPayment(req: Request, res: Response) {
  const result = await verifyRazorpayPaymentForOrder({
    orderId: req.body.orderId,
    userId: req.user!.id,
    razorpayOrderId: req.body.razorpayOrderId,
    razorpayPaymentId: req.body.razorpayPaymentId,
    razorpaySignature: req.body.razorpaySignature,
  });
  return sendSuccess(res, result);
}

export async function razorpayWebhook(req: Request, res: Response) {
  const signature = String(req.headers["x-razorpay-signature"] || "");
  const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body));
  const result = await handleRazorpayWebhook(rawBody, signature);
  return sendSuccess(res, result);
}

export async function stripeWebhook(req: Request, res: Response) {
  const signature = String(req.headers["stripe-signature"] || "");
  const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body));
  const result = await handleStripeWebhook(rawBody, signature);
  return sendSuccess(res, result);
}

// Delivery partner endpoints
export async function getDeliveryDashboard(req: Request, res: Response) {
  const partnerId = req.user!.id;
  const [user, assignments, openOrders] = await Promise.all([
    User.findById(partnerId).select("name email phone deliveryProfile").lean(),
    DeliveryAssignment.find({ partnerId })
      .populate({
        path: "orderId",
        populate: [
          { path: "restaurantId", select: "name address city phone" },
          { path: "customerId", select: "name phone" },
        ],
      })
      .sort({ createdAt: -1 })
      .lean(),
    Order.find({ status: "READY_FOR_PICKUP", deliveryPartnerId: { $exists: false } })
      .populate("restaurantId", "name address city")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const completed = assignments.filter((a) => a.status === "DELIVERED");
  const totalEarnings = completed.reduce((sum, a) => sum + a.payoutAmount, 0);

  return sendSuccess(res, {
    profile: user,
    assignments,
    openOrders,
    earnings: {
      totalEarnings,
      completedCount: completed.length,
      activeCount: assignments.filter((a) => ["ASSIGNED", "ACCEPTED", "PICKED_UP"].includes(a.status)).length,
    },
  });
}

export async function claimDeliveryOrder(req: Request, res: Response) {
  const order = await Order.findById(req.params.orderId);
  if (!order) throw Errors.notFound("Order not found");
  if (order.status !== "READY_FOR_PICKUP" || order.deliveryPartnerId) {
    throw Errors.conflict("Order is no longer available to claim");
  }
  const assignment = await DeliveryAssignment.create({
    orderId: order._id,
    partnerId: req.user!.id,
    restaurantId: order.restaurantId,
    status: "ACCEPTED",
    payoutAmount: Math.max(45, Math.round(order.total * 0.12)),
  });
  order.deliveryPartnerId = req.user!.id as never;
  await order.save();
  return sendSuccess(res, { assignment }, undefined, 201);
}

export async function respondDeliveryAssignment(req: Request, res: Response) {
  const { id } = req.params;
  const { action } = req.body as { action: "ACCEPT" | "REJECT" | "PICKUP" | "DELIVER" };
  const assignment = await DeliveryAssignment.findOne({ _id: id, partnerId: req.user!.id });
  if (!assignment) throw Errors.notFound("Delivery assignment not found");

  const order = await Order.findById(assignment.orderId);
  if (!order) throw Errors.notFound("Linked order not found");

  if (action === "ACCEPT") {
    assignment.status = "ACCEPTED";
    await assignment.save();
  } else if (action === "REJECT") {
    assignment.status = "REJECTED";
    await assignment.save();
    order.deliveryPartnerId = undefined;
    await order.save();
  } else if (action === "PICKUP") {
    assignment.status = "PICKED_UP";
    assignment.pickupAt = new Date();
    await assignment.save();
    await transitionOrderStatus({
      orderId: order._id.toString(),
      nextStatus: "OUT_FOR_DELIVERY",
      actorId: req.user!.id,
      actorRole: "DELIVERY_PARTNER",
      note: "Picked up from restaurant and heading to customer",
    });
  } else if (action === "DELIVER") {
    assignment.status = "DELIVERED";
    assignment.deliveredAt = new Date();
    await assignment.save();
    await transitionOrderStatus({
      orderId: order._id.toString(),
      nextStatus: "DELIVERED",
      actorId: req.user!.id,
      actorRole: "DELIVERY_PARTNER",
      note: "Delivered to customer",
    });
    await User.updateOne(
      { _id: req.user!.id },
      {
        $inc: {
          "deliveryProfile.totalEarnings": assignment.payoutAmount,
          "deliveryProfile.completedDeliveries": 1,
        },
      },
    );
    await createNotification({
      userId: req.user!.id,
      title: `Delivery payout earned`,
      message: `₹${assignment.payoutAmount} added to your earnings for order ${order.orderNumber}.`,
      type: "DELIVERY",
      orderId: order._id,
    });
  } else {
    throw Errors.badRequest("Invalid delivery action");
  }

  realtime.emitOrderUpdate(order._id.toString(), { deliveryStatus: assignment.status });
  return sendSuccess(res, { assignment });
}

/**
 * Consented delivery partner live GPS location updates (broadcast only to authorized order room).
 */
export async function updateDeliveryLocation(req: Request, res: Response) {
  const { id } = req.params;
  const { lat, lng, consentGranted } = req.body as { lat: number; lng: number; consentGranted: boolean };
  if (!consentGranted) {
    throw Errors.badRequest("Explicit location sharing consent is required before transmitting GPS coordinates");
  }

  const assignment = await DeliveryAssignment.findOne({ _id: id, partnerId: req.user!.id });
  if (!assignment) throw Errors.notFound("Delivery assignment not found");
  if (!["ACCEPTED", "PICKED_UP"].includes(assignment.status)) {
    throw Errors.unprocessable("Live location can only be shared during an active pickup or delivery");
  }

  assignment.locationConsentGranted = true;
  assignment.currentLocation = { lat, lng, updatedAt: new Date() };
  await assignment.save();

  realtime.emitOrderUpdate(assignment.orderId.toString(), {
    orderId: assignment.orderId.toString(),
    partnerLocation: { lat, lng, updatedAt: assignment.currentLocation.updatedAt },
  });

  return sendSuccess(res, {
    assignmentId: assignment._id.toString(),
    currentLocation: assignment.currentLocation,
  });
}

/**
 * Handles failed delivery attempt (unassigns partner for admin manual fallback reassignment & notifies customer).
 */
export async function reportDeliveryFailure(req: Request, res: Response) {
  const { id } = req.params;
  const reason = String(req.body.reason || "Customer unreachable at delivery address");
  const assignment = await DeliveryAssignment.findOne({ _id: id, partnerId: req.user!.id });
  if (!assignment) throw Errors.notFound("Delivery assignment not found");

  assignment.status = "FAILED";
  assignment.failureReason = reason;
  await assignment.save();

  const order = await Order.findById(assignment.orderId);
  if (order) {
    order.deliveryPartnerId = undefined;
    order.statusHistory.push({
      status: order.status,
      timestamp: new Date(),
      note: `Delivery attempt failed (${reason}) — queued for manual dispatch reassignment`,
    });
    await order.save();

    await createNotification({
      userId: order.customerId,
      title: `Delivery issue on ${order.orderNumber}`,
      message: `${reason}. Our dispatch team is reassigning your delivery right away.`,
      type: "DELIVERY",
      orderId: order._id,
    });
  }

  return sendSuccess(res, { assignment });
}
