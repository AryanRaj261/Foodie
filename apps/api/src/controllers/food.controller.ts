import { Request, Response } from "express";
import { FoodItem } from "../models/FoodItem";
import { FoodCategory } from "../models/FoodCategory";
import { Restaurant } from "../models/Restaurant";
import { Review } from "../models/Review";
import { cache } from "../config/redis";
import { recordAuditLog } from "../services/audit.service";
import { Errors } from "../utils/errors";
import { sendPaginated, sendSuccess } from "../utils/response";
import { env } from "../config/env";

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export async function listFoods(req: Request, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 16));
  const search = String(req.query.search || "").trim();
  const category = String(req.query.category || "").trim();
  const restaurantId = String(req.query.restaurantId || "").trim();
  const vegOnly = req.query.vegOnly === "true";
  const bestSeller = req.query.bestSeller === "true";
  const recommended = req.query.recommended === "true";
  const maxPrice = Number(req.query.maxPrice) || 0;
  const spiceLevel = String(req.query.spiceLevel || "").trim().toUpperCase();
  const sortParam = String(req.query.sort || "popular");

  const cacheKey = `foods:list:${JSON.stringify({
    page,
    limit,
    search,
    category,
    restaurantId,
    vegOnly,
    bestSeller,
    recommended,
    maxPrice,
    spiceLevel,
    sortParam,
    availableOnly: req.query.availableOnly !== "false",
  })}`;
  const cached = await cache.get<{ items: unknown[]; total: number }>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
    return sendPaginated(res, cached.items, page, limit, cached.total);
  }

  let approvedIds = await cache.get<string[]>("restaurants:approved-ids");
  if (!approvedIds) {
    const rawIds = await Restaurant.find({ approvalStatus: "APPROVED" }).distinct("_id");
    approvedIds = rawIds.map((id) => id.toString());
    await cache.set("restaurants:approved-ids", approvedIds, 60);
  }
  const filter: Record<string, unknown> = { restaurantId: { $in: approvedIds } };

  if (restaurantId) filter.restaurantId = restaurantId;
  if (vegOnly) filter.isVeg = true;
  if (bestSeller) filter.isBestSeller = true;
  if (recommended) filter.isRecommended = true;
  if (maxPrice > 0) filter.price = { $lte: maxPrice };
  if (["MILD", "MEDIUM", "SPICY"].includes(spiceLevel)) filter.spiceLevel = spiceLevel;
  if (req.query.availableOnly !== "false") filter.isAvailable = true;

  if (category && category !== "All") {
    const cat = await FoodCategory.findOne({
      $or: [{ slug: category.toLowerCase() }, { name: { $regex: `^${category}$`, $options: "i" } }],
    }).lean();
    if (cat) filter.categoryId = cat._id;
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { ingredients: { $regex: search, $options: "i" } },
    ];
  }

  const sortSpec: Record<string, 1 | -1> =
    sortParam === "rating"
      ? { rating: -1, reviewCount: -1 }
      : sortParam === "priceLow"
        ? { price: 1 }
        : sortParam === "priceHigh"
          ? { price: -1 }
          : sortParam === "fastest"
            ? { preparationTime: 1 }
            : { isBestSeller: -1, rating: -1, createdAt: -1 };

  const [items, total] = await Promise.all([
    FoodItem.find(filter)
      .populate("restaurantId", "name slug city rating estimatedDeliveryTime isOpen")
      .populate("categoryId", "name slug")
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    FoodItem.countDocuments(filter),
  ]);

  await cache.set(cacheKey, { items, total }, 30);
  res.setHeader("Cache-Control", "public, max-age=15, stale-while-revalidate=60");
  return sendPaginated(res, items, page, limit, total);
}

export async function getFoodById(req: Request, res: Response) {
  const food = await FoodItem.findById(req.params.id)
    .populate("restaurantId", "name slug city rating estimatedDeliveryTime deliveryFee minOrderAmount isOpen")
    .populate("categoryId", "name slug")
    .lean();
  if (!food) throw Errors.notFound("Food item not found");

  const [related, reviews] = await Promise.all([
    FoodItem.find({
      _id: { $ne: food._id },
      isAvailable: true,
      $or: [{ categoryId: food.categoryId }, { restaurantId: food.restaurantId }],
    })
      .populate("restaurantId", "name slug city")
      .limit(4)
      .lean(),
    Review.find({ foodItemId: food._id })
      .populate("userId", "name avatar")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  return sendSuccess(res, { food, related, reviews });
}

export async function createFood(req: Request, res: Response) {
  let restaurant;
  if (req.body.restaurantId) {
    restaurant = await Restaurant.findById(req.body.restaurantId);
  } else {
    restaurant = await Restaurant.findOne({ ownerId: req.user!.id });
  }
  if (!restaurant) throw Errors.notFound("Register your restaurant before adding food items");
  if (req.user!.role !== "ADMIN" && restaurant.ownerId.toString() !== req.user!.id) {
    throw Errors.forbidden("You do not own this restaurant");
  }

  const slug = `${slugify(req.body.name)}-${Date.now().toString(36).slice(-4)}`;
  const food = await FoodItem.create({
    ...req.body,
    restaurantId: restaurant._id,
    slug,
  });
  await Promise.all([cache.invalidatePrefix("restaurants:"), cache.invalidatePrefix("foods:")]);
  await recordAuditLog({
    req,
    action: "FOOD_CREATE",
    resourceType: "FoodItem",
    resourceId: food._id.toString(),
    metadata: { name: food.name, price: food.price },
  });
  return sendSuccess(res, { food }, undefined, 201);
}

export async function updateFood(req: Request, res: Response) {
  const food = await FoodItem.findById(req.params.id);
  if (!food) throw Errors.notFound("Food item not found");

  const restaurant = await Restaurant.findById(food.restaurantId);
  if (!restaurant) throw Errors.notFound("Restaurant not found");
  if (req.user!.role !== "ADMIN" && restaurant.ownerId.toString() !== req.user!.id) {
    throw Errors.forbidden("You do not own this restaurant");
  }

  Object.assign(food, req.body);
  await food.save();
  await Promise.all([cache.invalidatePrefix("restaurants:"), cache.invalidatePrefix("foods:")]);
  await recordAuditLog({
    req,
    action: "FOOD_UPDATE",
    resourceType: "FoodItem",
    resourceId: food._id.toString(),
    metadata: req.body,
  });
  return sendSuccess(res, { food });
}

export async function deleteFood(req: Request, res: Response) {
  const food = await FoodItem.findById(req.params.id);
  if (!food) throw Errors.notFound("Food item not found");

  const restaurant = await Restaurant.findById(food.restaurantId);
  if (!restaurant) throw Errors.notFound("Restaurant not found");
  if (req.user!.role !== "ADMIN" && restaurant.ownerId.toString() !== req.user!.id) {
    throw Errors.forbidden("You do not own this restaurant");
  }

  await food.deleteOne();
  await Promise.all([cache.invalidatePrefix("restaurants:"), cache.invalidatePrefix("foods:")]);
  await recordAuditLog({
    req,
    action: "FOOD_DELETE",
    resourceType: "FoodItem",
    resourceId: food._id.toString(),
    metadata: { name: food.name },
  });
  return sendSuccess(res, { message: "Food item deleted" });
}

export async function uploadFoodImage(req: Request, res: Response) {
  const file = req.file;
  if (!file) throw Errors.badRequest("Please upload an image file");
  const base = (env.CDN_IMAGE_BASE_URL || `${env.API_URL}/uploads`).replace(/\/$/, "");
  const url = `${base}/${file.filename}`;
  return sendSuccess(res, { url, filename: file.filename, size: file.size }, undefined, 201);
}

export async function listCategories(_req: Request, res: Response) {
  const cacheKey = "categories:active";
  const cached = await cache.get<unknown[]>(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    return sendSuccess(res, cached);
  }
  const categories = await FoodCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  await cache.set(cacheKey, categories, 120);
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  return sendSuccess(res, categories);
}
