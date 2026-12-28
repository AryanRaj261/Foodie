import { Request, Response } from "express";
import { Restaurant } from "../models/Restaurant";
import { FoodItem } from "../models/FoodItem";
import { FoodCategory } from "../models/FoodCategory";
import { Order } from "../models/Order";
import { Address } from "../models/Address";
import { User } from "../models/User";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { SupportTicket } from "../models/SupportTicket";
import { checkDeliveryServiceability, checkRestaurantAvailability } from "../utils/availability";
import { buildGstInvoice } from "../services/invoice.service";
import { activatePlusMembership, isUserPlusMember } from "../services/loyalty.service";
import { cancelOrderWithPolicy, reorderToCart } from "../services/order.service";
import { createNotification } from "../services/notification.service";
import { Errors } from "../utils/errors";
import { sendSuccess } from "../utils/response";

/**
 * Global Search Autocomplete across restaurants, dishes, and categories.
 */
export async function searchSuggestions(req: Request, res: Response) {
  const q = String(req.query.q || "").trim();
  if (q.length < 1) {
    return sendSuccess(res, { restaurants: [], foods: [], categories: [] });
  }
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const [restaurants, foods, categories] = await Promise.all([
    Restaurant.find({
      approvalStatus: "APPROVED",
      $or: [{ name: regex }, { cuisines: regex }, { city: regex }],
    })
      .select("name slug city rating bannerImage cuisines estimatedDeliveryTime isOpen")
      .sort({ rating: -1 })
      .limit(5)
      .lean(),
    FoodItem.find({
      isAvailable: true,
      $or: [{ name: regex }, { description: regex }, { ingredients: regex }],
    })
      .populate("restaurantId", "name slug")
      .select("name price images isVeg rating restaurantId")
      .sort({ isBestSeller: -1, rating: -1 })
      .limit(6)
      .lean(),
    FoodCategory.find({ isActive: true, name: regex })
      .select("name slug image")
      .limit(4)
      .lean(),
  ]);

  return sendSuccess(res, { restaurants, foods, categories });
}

/**
 * Smart Recommendations based on order history, categories, favorites, and wishlist.
 * Also returns recently ordered dishes for 1-click re-ordering.
 */
export async function getSmartRecommendations(req: Request, res: Response) {
  const userId = req.user?.id;

  if (!userId) {
    const trending = await FoodItem.find({ isAvailable: true })
      .populate("restaurantId", "name slug city estimatedDeliveryTime isOpen")
      .populate("categoryId", "name slug")
      .sort({ isBestSeller: -1, rating: -1 })
      .limit(8)
      .lean();
    return sendSuccess(res, {
      personalized: false,
      reason: "Popular dishes across FoodieHub",
      recommendations: trending.map((f) => ({ food: f, reason: "Trending now" })),
      recentlyOrdered: [],
    });
  }

  const [orders, user] = await Promise.all([
    Order.find({ customerId: userId, status: { $ne: "CANCELLED" } })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    User.findById(userId).select("favoriteRestaurants wishlistFoods").lean(),
  ]);

  const orderedFoodIds = new Set<string>();
  const orderedRestaurantIds = new Set<string>();
  const recentFoodIdsOrdered: string[] = [];

  for (const order of orders) {
    orderedRestaurantIds.add(order.restaurantId.toString());
    for (const item of order.items) {
      const fid = item.foodItemId.toString();
      if (!orderedFoodIds.has(fid)) {
        recentFoodIdsOrdered.push(fid);
      }
      orderedFoodIds.add(fid);
    }
  }
  for (const r of user?.favoriteRestaurants ?? []) orderedRestaurantIds.add(r.toString());

  const previouslyOrderedDocs = await FoodItem.find({ _id: { $in: recentFoodIdsOrdered.slice(0, 8) } })
    .populate("restaurantId", "name slug city estimatedDeliveryTime isOpen")
    .populate("categoryId", "name slug")
    .lean();

  const preferredCategories = new Map<string, { count: number; name: string }>();
  for (const doc of previouslyOrderedDocs) {
    const cat = doc.categoryId as unknown as { _id?: { toString(): string }; name?: string } | undefined;
    const cid = cat?._id?.toString();
    if (cid) {
      const prev = preferredCategories.get(cid) ?? { count: 0, name: cat?.name || "your favorites" };
      prev.count += 1;
      preferredCategories.set(cid, prev);
    }
  }

  const topCategoryIds = [...preferredCategories.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 3)
    .map(([id]) => id);

  const candidates = await FoodItem.find({
    isAvailable: true,
    $or: [
      ...(topCategoryIds.length > 0 ? [{ categoryId: { $in: topCategoryIds } }] : []),
      ...(orderedRestaurantIds.size > 0 ? [{ restaurantId: { $in: [...orderedRestaurantIds] } }] : []),
      { isRecommended: true },
      { isBestSeller: true },
    ],
  })
    .populate("restaurantId", "name slug city estimatedDeliveryTime isOpen")
    .populate("categoryId", "name slug")
    .limit(24)
    .lean();

  const scored = candidates
    .map((food) => {
      let score = food.rating * 10 + (food.isBestSeller ? 6 : 0);
      let reason = "Chef recommended";
      const cat = food.categoryId as unknown as { _id?: { toString(): string }; name?: string };
      const rest = food.restaurantId as unknown as { _id?: { toString(): string }; name?: string };

      if (cat?._id && preferredCategories.has(cat._id.toString())) {
        score += 22;
        reason = `Because you enjoy ${cat.name}`;
      }
      if (rest?._id && orderedRestaurantIds.has(rest._id.toString())) {
        score += 15;
        if (reason === "Chef recommended") reason = `From ${rest.name}`;
      }
      if (user?.wishlistFoods?.some((w) => w.toString() === food._id.toString())) {
        score += 18;
        reason = "In your wishlist";
      }
      return { food, score, reason };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ food, reason }) => ({ food, reason }));

  return sendSuccess(res, {
    personalized: orders.length > 0 || (user?.favoriteRestaurants?.length ?? 0) > 0,
    reason: orders.length > 0 ? "Tailored to your order history & tastes" : "Curated highlights for you",
    recommendations: scored,
    recentlyOrdered: previouslyOrderedDocs.slice(0, 6),
  });
}

/**
 * Checks delivery serviceability & kitchen availability for one or more restaurants.
 */
export async function checkServiceability(req: Request, res: Response) {
  const { addressId, restaurantIds, scheduledFor } = req.body as {
    addressId: string;
    restaurantIds: string[];
    scheduledFor?: string;
  };
  const address = await Address.findOne({ _id: addressId, userId: req.user!.id }).lean();
  if (!address) throw Errors.notFound("Address not found");

  const restaurants = await Restaurant.find({ _id: { $in: restaurantIds } }).lean();
  const checkAt = scheduledFor ? new Date(scheduledFor) : new Date();

  const results = restaurants.map((restaurant) => ({
    restaurantId: restaurant._id.toString(),
    restaurantName: restaurant.name,
    availability: checkRestaurantAvailability(restaurant, checkAt),
    serviceability: checkDeliveryServiceability(restaurant, address),
  }));

  const allServiceable = results.every((r) => r.availability.available && r.serviceability.serviceable);
  return sendSuccess(res, { allServiceable, results });
}

/**
 * GST Tax Invoice for an order.
 */
export async function getOrderInvoice(req: Request, res: Response) {
  const order = await Order.findById(req.params.id)
    .populate("restaurantId", "name address city gstin phone ownerId")
    .lean();
  if (!order) throw Errors.notFound("Order not found");

  const rest = order.restaurantId as unknown as { ownerId?: { toString(): string } };
  const isCustomer = order.customerId.toString() === req.user!.id;
  const isOwner = rest?.ownerId?.toString() === req.user!.id;
  if (!isCustomer && !isOwner && req.user!.role !== "ADMIN") {
    throw Errors.forbidden("Not authorized to view this GST invoice");
  }

  return sendSuccess(res, buildGstInvoice(order as never));
}

/**
 * Cancel order using policy window & automatic refund compensation.
 */
export async function cancelOrder(req: Request, res: Response) {
  const order = await cancelOrderWithPolicy({
    orderId: String(req.params.id),
    actorId: req.user!.id,
    actorRole: req.user!.role,
    reason: req.body.reason || "Customer requested cancellation",
  });
  return sendSuccess(res, { order });
}

/**
 * One-click reorder into cart.
 */
export async function reorderOrder(req: Request, res: Response) {
  const result = await reorderToCart(String(req.params.id), req.user!.id);
  return sendSuccess(res, result);
}

/**
 * Toggle favorite saved order.
 */
export async function toggleFavoriteOrder(req: Request, res: Response) {
  const order = await Order.findOne({ _id: req.params.id, customerId: req.user!.id });
  if (!order) throw Errors.notFound("Order not found");
  order.isFavoriteOrder = !order.isFavoriteOrder;
  await order.save();
  return sendSuccess(res, { isFavoriteOrder: order.isFavoriteOrder, orderId: order._id.toString() });
}

/**
 * Loyalty summary, referral code & transactions.
 */
export async function getLoyaltySummary(req: Request, res: Response) {
  const [user, transactions] = await Promise.all([
    User.findById(req.user!.id).select("name loyalty").lean(),
    LoyaltyTransaction.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  if (!user) throw Errors.notFound("User not found");

  return sendSuccess(res, {
    points: user.loyalty?.points ?? 0,
    lifetimePoints: user.loyalty?.lifetimePoints ?? 0,
    tier: user.loyalty?.tier ?? "BRONZE",
    referralCode: user.loyalty?.referralCode || `FH${user._id.toString().slice(-6).toUpperCase()}`,
    isPlusMember: isUserPlusMember(user),
    membershipPlan: user.loyalty?.membershipPlan ?? "FREE",
    membershipExpiresAt: user.loyalty?.membershipExpiresAt ?? null,
    transactions,
  });
}

export async function subscribePlusMembership(req: Request, res: Response) {
  const months = Number(req.body.months || 3);
  const user = await activatePlusMembership(req.user!.id, Math.min(12, Math.max(1, months)));
  return sendSuccess(res, {
    membershipPlan: user.loyalty.membershipPlan,
    membershipExpiresAt: user.loyalty.membershipExpiresAt,
    points: user.loyalty.points,
    tier: user.loyalty.tier,
  });
}

/**
 * Customer Support Tickets & Order Issue Resolution.
 */
export async function listSupportTickets(req: Request, res: Response) {
  const filter = req.user!.role === "ADMIN" ? {} : { userId: req.user!.id };
  const tickets = await SupportTicket.find(filter)
    .populate("userId", "name email")
    .populate("orderId", "orderNumber status total")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return sendSuccess(res, tickets);
}

export async function createSupportTicket(req: Request, res: Response) {
  const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const ticket = await SupportTicket.create({
    ticketNumber,
    userId: req.user!.id,
    orderId: req.body.orderId || undefined,
    category: req.body.category,
    priority: req.body.category === "PAYMENT_REFUND" ? "HIGH" : "MEDIUM",
    subject: req.body.subject,
    description: req.body.description,
    messages: [
      {
        senderId: req.user!.id,
        senderRole: req.user!.role,
        senderName: req.user!.name,
        body: req.body.description,
        createdAt: new Date(),
      },
    ],
  });
  return sendSuccess(res, ticket, undefined, 201);
}

export async function replySupportTicket(req: Request, res: Response) {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw Errors.notFound("Support ticket not found");
  if (req.user!.role !== "ADMIN" && ticket.userId.toString() !== req.user!.id) {
    throw Errors.forbidden("Not authorized to reply to this ticket");
  }

  ticket.messages.push({
    senderId: req.user!.id as never,
    senderRole: req.user!.role,
    senderName: req.user!.name,
    body: req.body.body,
    createdAt: new Date(),
  });
  if (req.user!.role === "ADMIN" && req.body.status) {
    ticket.status = req.body.status;
  } else if (req.user!.role === "ADMIN" && ticket.status === "OPEN") {
    ticket.status = "IN_PROGRESS";
  }
  await ticket.save();

  if (req.user!.role === "ADMIN") {
    await createNotification({
      userId: ticket.userId,
      title: `Support update on ${ticket.ticketNumber}`,
      message: req.body.body.slice(0, 140),
      type: "SYSTEM",
    });
  }
  return sendSuccess(res, ticket);
}
