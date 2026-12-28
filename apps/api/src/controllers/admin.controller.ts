import { Request, Response } from "express";
import { User } from "../models/User";
import { Restaurant } from "../models/Restaurant";
import { FoodCategory } from "../models/FoodCategory";
import { Order } from "../models/Order";
import { Payment } from "../models/Payment";
import { Coupon } from "../models/Coupon";
import { Review } from "../models/Review";
import { FoodItem } from "../models/FoodItem";
import { Notification, PromoBanner, NewsletterSubscriber } from "../models/Notification";
import { SupportTicket } from "../models/SupportTicket";
import { AuditLog } from "../models/AuditLog";
import { DeliveryAssignment } from "../models/DeliveryAssignment";
import { getPaymentReconciliationReport, processAdminRefund } from "../services/payment.service";
import { getQueueHealth } from "../services/jobQueue.service";
import { recordAuditLog } from "../services/audit.service";
import { listEvaluatedFeatureFlags, updateFeatureFlag } from "../services/featureFlags.service";
import { createNotification } from "../services/notification.service";
import { realtime } from "../services/socket.service";
import { cache } from "../config/redis";
import { Errors } from "../utils/errors";
import { sendSuccess } from "../utils/response";

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Public content helpers
export async function listActiveCoupons(_req: Request, res: Response) {
  const cacheKey = "coupons:active";
  const cached = await cache.get<unknown[]>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    return sendSuccess(res, cached);
  }
  const coupons = await Coupon.find({
    isActive: true,
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: new Date() } }],
  })
    .sort({ createdAt: -1 })
    .lean();
  await cache.set(cacheKey, coupons, 60);
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  return sendSuccess(res, coupons);
}

export async function listBanners(_req: Request, res: Response) {
  const cacheKey = "banners:active";
  const cached = await cache.get<unknown[]>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    return sendSuccess(res, cached);
  }
  const banners = await PromoBanner.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
  await cache.set(cacheKey, banners, 120);
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  return sendSuccess(res, banners);
}

export async function listRecentTestimonials(_req: Request, res: Response) {
  const cacheKey = "testimonials:recent";
  const cached = await cache.get<unknown[]>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    return sendSuccess(res, cached);
  }
  const reviews = await Review.find({ rating: { $gte: 4 } })
    .populate("userId", "name avatar")
    .populate("restaurantId", "name slug city")
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();
  await cache.set(cacheKey, reviews, 60);
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  return sendSuccess(res, reviews);
}

export async function createReview(req: Request, res: Response) {
  const review = await Review.create({
    ...req.body,
    userId: req.user!.id,
  });

  // Recalculate restaurant rating.
  const agg = await Review.aggregate([
    { $match: { restaurantId: review.restaurantId } },
    { $group: { _id: "$restaurantId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  if (agg[0]) {
    await Restaurant.updateOne(
      { _id: review.restaurantId },
      { rating: Math.round(agg[0].avg * 10) / 10, reviewCount: agg[0].count },
    );
  }
  if (review.foodItemId) {
    const foodAgg = await Review.aggregate([
      { $match: { foodItemId: review.foodItemId } },
      { $group: { _id: "$foodItemId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    if (foodAgg[0]) {
      await FoodItem.updateOne(
        { _id: review.foodItemId },
        { rating: Math.round(foodAgg[0].avg * 10) / 10, reviewCount: foodAgg[0].count },
      );
    }
  }
  await Promise.all([
    cache.invalidatePrefix("restaurants:"),
    cache.invalidatePrefix("foods:"),
    cache.invalidatePrefix("testimonials:"),
  ]);
  return sendSuccess(res, review, undefined, 201);
}

export async function listMyReviews(req: Request, res: Response) {
  const reviews = await Review.find({ userId: req.user!.id })
    .populate("restaurantId", "name slug")
    .populate("foodItemId", "name")
    .sort({ createdAt: -1 })
    .lean();
  return sendSuccess(res, reviews);
}

export async function subscribeNewsletter(req: Request, res: Response) {
  const email = req.body.email.toLowerCase();
  const existing = await NewsletterSubscriber.findOne({ email });
  if (existing) {
    return sendSuccess(res, { subscribed: true, message: "You are already subscribed to FoodieHub offers!" });
  }
  await NewsletterSubscriber.create({ email });
  return sendSuccess(res, { subscribed: true, message: "Subscribed! Fresh deals are headed your way." }, undefined, 201);
}

export async function listMyNotifications(req: Request, res: Response) {
  const items = await Notification.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(30).lean();
  return sendSuccess(res, items);
}

export async function markNotificationsRead(req: Request, res: Response) {
  await Notification.updateMany({ userId: req.user!.id, read: false }, { read: true });
  return sendSuccess(res, { message: "Notifications marked as read" });
}

// Admin panel endpoints
export async function getAdminOverview(_req: Request, res: Response) {
  const [users, restaurants, orders, payments, coupons, categories, banners, tickets, queueHealth, auditLogs, featureFlags] = await Promise.all([
    User.find().select("-passwordHash").sort({ createdAt: -1 }).limit(100).lean(),
    Restaurant.find().populate("ownerId", "name email").sort({ createdAt: -1 }).lean(),
    Order.find()
      .populate("customerId", "name email")
      .populate("restaurantId", "name slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    Payment.find()
      .populate("orderId", "orderNumber status")
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    Coupon.find().sort({ createdAt: -1 }).lean(),
    FoodCategory.find().sort({ sortOrder: 1 }).lean(),
    PromoBanner.find().sort({ sortOrder: 1 }).lean(),
    SupportTicket.find()
      .populate("userId", "name email")
      .populate("orderId", "orderNumber status total")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    getQueueHealth(),
    AuditLog.find().sort({ createdAt: -1 }).limit(50).lean(),
    listEvaluatedFeatureFlags(),
  ]);

  const activeOrders = orders.filter((o) => !["CANCELLED", "REFUNDED", "PAYMENT_FAILED"].includes(o.status));
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);

  const revenueByDay = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const o of activeOrders) {
    const day = new Date(o.createdAt).toISOString().slice(0, 10);
    const entry = revenueByDay.get(day) ?? { date: day, revenue: 0, orders: 0 };
    entry.revenue += o.total;
    entry.orders += 1;
    revenueByDay.set(day, entry);
  }

  return sendSuccess(res, {
    kpis: {
      totalUsers: users.length,
      totalRestaurants: restaurants.length,
      pendingApprovals: restaurants.filter((r) => r.approvalStatus === "PENDING").length,
      totalOrders: orders.length,
      totalRevenue,
      refundedCount: payments.filter((p) => p.status === "REFUNDED").length,
      openTickets: tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length,
    },
    queueHealth,
    revenueSeries: [...revenueByDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
    users,
    restaurants,
    orders,
    payments,
    coupons,
    categories,
    banners,
    tickets,
    auditLogs,
    featureFlags: featureFlags.flags,
  });
}

export async function listAuditLogs(_req: Request, res: Response) {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
  return sendSuccess(res, logs);
}

export async function getFeatureFlags(req: Request, res: Response) {
  const result = await listEvaluatedFeatureFlags(
    req.user ? { userId: req.user.id, role: req.user.role } : undefined,
  );
  return sendSuccess(res, result);
}

export async function patchFeatureFlag(req: Request, res: Response) {
  const key = String(req.params.key);
  const updated = await updateFeatureFlag(key, req.body, req.user!.email);
  if (!updated) throw Errors.notFound("Feature flag not found");
  await recordAuditLog({
    req,
    action: "FEATURE_FLAG_UPDATE",
    resourceType: "FeatureFlag",
    resourceId: key,
    metadata: req.body,
  });
  return sendSuccess(res, updated);
}

export async function approveRestaurant(req: Request, res: Response) {
  const { status } = req.body as { status: "APPROVED" | "REJECTED" | "PENDING" };
  if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
    throw Errors.badRequest("Invalid approval status");
  }
  const restaurant = await Restaurant.findByIdAndUpdate(
    req.params.id,
    { approvalStatus: status },
    { new: true },
  );
  if (!restaurant) throw Errors.notFound("Restaurant not found");
  await Promise.all([cache.invalidatePrefix("restaurants:"), cache.invalidatePrefix("foods:")]);
  await recordAuditLog({
    req,
    action: "RESTAURANT_APPROVAL_CHANGE",
    resourceType: "Restaurant",
    resourceId: restaurant._id.toString(),
    metadata: { name: restaurant.name, approvalStatus: status },
  });
  return sendSuccess(res, { restaurant });
}

export async function updateUserRole(req: Request, res: Response) {
  const user = await User.findById(req.params.id);
  if (!user) throw Errors.notFound("User not found");
  const prevRole = user.role;
  user.role = req.body.role;
  if (typeof req.body.isActive === "boolean") user.isActive = req.body.isActive;
  user.tokenVersion += 1;
  await user.save();
  await recordAuditLog({
    req,
    action: "USER_ROLE_CHANGE",
    resourceType: "User",
    resourceId: user._id.toString(),
    metadata: { email: user.email, from: prevRole, to: user.role, isActive: user.isActive },
  });
  return sendSuccess(res, { user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role, isActive: user.isActive } });
}

export async function createCategory(req: Request, res: Response) {
  const slug = slugify(req.body.name);
  const category = await FoodCategory.create({ ...req.body, slug });
  await cache.invalidatePrefix("categories:");
  return sendSuccess(res, category, undefined, 201);
}

export async function deleteCategory(req: Request, res: Response) {
  const deleted = await FoodCategory.findByIdAndDelete(req.params.id);
  if (!deleted) throw Errors.notFound("Category not found");
  await cache.invalidatePrefix("categories:");
  return sendSuccess(res, { message: "Category removed" });
}

export async function createCoupon(req: Request, res: Response) {
  const coupon = await Coupon.create({ ...req.body, code: req.body.code.toUpperCase() });
  await cache.invalidatePrefix("coupons:");
  return sendSuccess(res, coupon, undefined, 201);
}

export async function toggleCoupon(req: Request, res: Response) {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw Errors.notFound("Coupon not found");
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  await cache.invalidatePrefix("coupons:");
  return sendSuccess(res, coupon);
}

export async function deleteCoupon(req: Request, res: Response) {
  const deleted = await Coupon.findByIdAndDelete(req.params.id);
  if (!deleted) throw Errors.notFound("Coupon not found");
  await cache.invalidatePrefix("coupons:");
  return sendSuccess(res, { message: "Coupon deleted" });
}

export async function createBanner(req: Request, res: Response) {
  const banner = await PromoBanner.create(req.body);
  await cache.invalidatePrefix("banners:");
  return sendSuccess(res, banner, undefined, 201);
}

export async function deleteBanner(req: Request, res: Response) {
  const deleted = await PromoBanner.findByIdAndDelete(req.params.id);
  if (!deleted) throw Errors.notFound("Banner not found");
  await cache.invalidatePrefix("banners:");
  return sendSuccess(res, { message: "Banner deleted" });
}

export async function refundPayment(req: Request, res: Response) {
  const payment = await processAdminRefund(String(req.params.id), req.body.reason, req.body.amount);
  await recordAuditLog({
    req,
    action: "PAYMENT_REFUND",
    resourceType: "Payment",
    resourceId: payment._id.toString(),
    metadata: { amount: payment.refundAmount, reason: req.body.reason, refundId: payment.refundId },
  });
  return sendSuccess(res, { payment });
}

export async function getReconciliationReport(_req: Request, res: Response) {
  const report = await getPaymentReconciliationReport();
  return sendSuccess(res, report);
}

/**
 * Manual fallback delivery partner assignment for unassigned or failed deliveries.
 */
export async function manualAssignDeliveryPartner(req: Request, res: Response) {
  const orderId = String(req.params.id);
  const partnerId = String(req.body.partnerId);

  const [order, partner] = await Promise.all([
    Order.findById(orderId),
    User.findOne({ _id: partnerId, role: "DELIVERY_PARTNER", isActive: true }),
  ]);
  if (!order) throw Errors.notFound("Order not found");
  if (!partner) throw Errors.notFound("Active delivery partner not found");
  if (["DELIVERED", "CANCELLED", "REFUNDED"].includes(order.status)) {
    throw Errors.unprocessable("Cannot assign a partner to a completed or cancelled order");
  }

  order.deliveryPartnerId = partner._id;
  order.statusHistory.push({
    status: order.status,
    timestamp: new Date(),
    note: `Manually assigned to delivery partner ${partner.name} by Admin`,
  });
  await order.save();

  const payout = Math.max(45, Math.round(order.total * 0.12));
  const assignment = await DeliveryAssignment.findOneAndUpdate(
    { orderId: order._id },
    {
      orderId: order._id,
      partnerId: partner._id,
      restaurantId: order.restaurantId,
      status: "ASSIGNED",
      payoutAmount: payout,
      failureReason: undefined,
    },
    { upsert: true, new: true },
  );

  await createNotification({
    userId: partner._id,
    title: `Manual dispatch: ${order.orderNumber}`,
    message: `Assigned by dispatch admin · Estimated payout ₹${payout}.`,
    type: "DELIVERY",
    orderId: order._id,
  });
  realtime.emitDeliveryAssignment(partner._id.toString(), {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    payoutAmount: payout,
  });

  await recordAuditLog({
    req,
    action: "MANUAL_DELIVERY_ASSIGNMENT",
    resourceType: "Order",
    resourceId: order._id.toString(),
    metadata: { partnerId: partner._id.toString(), partnerName: partner.name },
  });

  return sendSuccess(res, { order, assignment });
}
