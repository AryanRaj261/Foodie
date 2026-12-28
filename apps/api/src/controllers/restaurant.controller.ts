import { Request, Response } from "express";
import { Restaurant } from "../models/Restaurant";
import { FoodItem } from "../models/FoodItem";
import { FoodCategory } from "../models/FoodCategory";
import { Review } from "../models/Review";
import { Order } from "../models/Order";
import { cache } from "../config/redis";
import { recordAuditLog } from "../services/audit.service";
import { haversineDistanceKm } from "../utils/availability";
import { Errors } from "../utils/errors";
import { sendPaginated, sendSuccess } from "../utils/response";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function listRestaurants(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const search = String(req.query.search || "").trim();
  const cuisine = String(req.query.cuisine || "").trim();
  const city = String(req.query.city || "").trim();
  const minRating = Number(req.query.minRating) || 0;
  const priceTier = Number(req.query.priceTier) || 0;
  const isOpen = req.query.isOpen;
  const vegOnly = req.query.vegOnly === "true";
  const featured = req.query.featured === "true";
  const sort = String(req.query.sort || "popular");

  const filter: Record<string, unknown> = { approvalStatus: "APPROVED" };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { cuisines: { $regex: search, $options: "i" } },
      { city: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }
  if (cuisine && cuisine !== "All") filter.cuisines = { $regex: `^${cuisine}$`, $options: "i" };
  if (city && city !== "All") filter.city = { $regex: city, $options: "i" };
  if (minRating > 0) filter.rating = { $gte: minRating };
  if (priceTier >= 1 && priceTier <= 3) filter.priceTier = priceTier;
  if (isOpen === "true") filter.isOpen = true;
  if (vegOnly) filter.isVegOnly = true;
  if (featured) filter.isFeatured = true;

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    popular: { isFeatured: -1, reviewCount: -1, rating: -1 },
    rating: { rating: -1, reviewCount: -1 },
    newest: { createdAt: -1 },
    priceLow: { priceTier: 1, rating: -1 },
  };
  const sortOrder = sortMap[sort] ?? sortMap.popular;

  const cacheKey = `restaurants:${JSON.stringify({ filter, sort, page, limit })}`;
  const cached = await cache.get<{ items: unknown[]; total: number }>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
    return sendPaginated(res, cached.items, page, limit, cached.total);
  }

  const [items, total] = await Promise.all([
    Restaurant.find(filter)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Restaurant.countDocuments(filter),
  ]);

  await cache.set(cacheKey, { items, total }, 30);
  res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
  return sendPaginated(res, items, page, limit, total);
}

export async function getRestaurantBySlug(req: Request, res: Response) {
  const slug = String(req.params.slug);
  const cacheKey = `restaurants:detail:${slug}`;
  const cached = await cache.get<Record<string, unknown>>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
    return sendSuccess(res, cached);
  }

  const restaurant = await Restaurant.findOne({
    $or: [{ slug }, ...(slug.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: slug }] : [])],
  }).lean();
  if (!restaurant) throw Errors.notFound("Restaurant not found");

  const [menu, reviews, categories] = await Promise.all([
    FoodItem.find({ restaurantId: restaurant._id })
      .populate("categoryId", "name slug")
      .sort({ isBestSeller: -1, rating: -1 })
      .lean(),
    Review.find({ restaurantId: restaurant._id })
      .populate("userId", "name avatar")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    FoodCategory.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
  ]);

  const payload = { restaurant, menu, reviews, categories };
  await cache.set(cacheKey, payload, 30);
  res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
  return sendSuccess(res, payload);
}

export async function listNearbyRestaurants(req: Request, res: Response) {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radiusKm = Math.min(50, Math.max(1, Number(req.query.radiusKm) || 15));

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw Errors.badRequest("Valid lat and lng query parameters are required");
  }

  const restaurants = await Restaurant.find({
    approvalStatus: "APPROVED",
    geoLocation: {
      $nearSphere: {
        $geometry: { type: "Point", coordinates: [lng, lat] },
        $maxDistance: radiusKm * 1000,
      },
    },
  })
    .limit(20)
    .lean();

  const withDistance = restaurants.map((r) => ({
    ...r,
    distanceKm:
      r.location && Number.isFinite(r.location.lat) && Number.isFinite(r.location.lng)
        ? haversineDistanceKm({ lat, lng }, r.location)
        : undefined,
  }));

  return sendSuccess(res, { lat, lng, radiusKm, restaurants: withDistance });
}

export async function createRestaurant(req: Request, res: Response) {
  const baseSlug = slugify(req.body.name);
  const existingSlug = await Restaurant.exists({ slug: baseSlug });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const geoLocation =
    req.body.location && Number.isFinite(req.body.location.lat) && Number.isFinite(req.body.location.lng)
      ? { type: "Point" as const, coordinates: [req.body.location.lng, req.body.location.lat] as [number, number] }
      : undefined;

  const restaurant = await Restaurant.create({
    ...req.body,
    ...(geoLocation ? { geoLocation } : {}),
    slug,
    ownerId: req.user!.id,
    approvalStatus: req.user!.role === "ADMIN" ? "APPROVED" : "PENDING",
  });
  await Promise.all([cache.invalidatePrefix("restaurants:"), cache.invalidatePrefix("foods:")]);
  await recordAuditLog({
    req,
    action: "RESTAURANT_CREATE",
    resourceType: "Restaurant",
    resourceId: restaurant._id.toString(),
    metadata: { name: restaurant.name, city: restaurant.city },
  });
  return sendSuccess(res, { restaurant }, undefined, 201);
}

export async function updateRestaurant(req: Request, res: Response) {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw Errors.notFound("Restaurant not found");
  if (req.user!.role !== "ADMIN" && restaurant.ownerId.toString() !== req.user!.id) {
    throw Errors.forbidden("You do not own this restaurant");
  }

  Object.assign(restaurant, req.body);
  if (req.body.location && Number.isFinite(req.body.location.lat) && Number.isFinite(req.body.location.lng)) {
    restaurant.geoLocation = {
      type: "Point",
      coordinates: [req.body.location.lng, req.body.location.lat],
    };
  }
  await restaurant.save();
  await Promise.all([cache.invalidatePrefix("restaurants:"), cache.invalidatePrefix("foods:")]);
  await recordAuditLog({
    req,
    action: "RESTAURANT_UPDATE",
    resourceType: "Restaurant",
    resourceId: restaurant._id.toString(),
    metadata: req.body,
  });
  return sendSuccess(res, { restaurant });
}

export async function getOwnerDashboard(req: Request, res: Response) {
  const restaurants = await Restaurant.find({ ownerId: req.user!.id }).lean();
  const restaurantIds = restaurants.map((r) => r._id);

  const [foods, orders, categories] = await Promise.all([
    FoodItem.find({ restaurantId: { $in: restaurantIds } })
      .populate("categoryId", "name slug")
      .sort({ createdAt: -1 })
      .lean(),
    Order.find({ restaurantId: { $in: restaurantIds } })
      .populate("customerId", "name email phone")
      .populate("restaurantId", "name slug")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    FoodCategory.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
  ]);

  const paidOrders = orders.filter((o) => o.status !== "CANCELLED");
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const activeOrdersCount = orders.filter((o) =>
    ["ORDER_PLACED", "PAYMENT_VERIFIED", "RESTAURANT_ACCEPTED", "FOOD_PREPARING", "READY_FOR_PICKUP"].includes(o.status),
  ).length;

  // Group revenue by day for chart analytics.
  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const order of paidOrders) {
    const day = new Date(order.createdAt).toISOString().slice(0, 10);
    const cur = dailyMap.get(day) ?? { date: day, revenue: 0, orders: 0 };
    cur.revenue += order.total;
    cur.orders += 1;
    dailyMap.set(day, cur);
  }

  return sendSuccess(res, {
    restaurants,
    foods,
    orders,
    categories,
    analytics: {
      totalRevenue,
      totalOrders: orders.length,
      activeOrdersCount,
      avgOrderValue: paidOrders.length ? Math.round(totalRevenue / paidOrders.length) : 0,
      revenueSeries: [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
    },
  });
}
