import { Request, Response } from "express";
import { Cart, type ICart } from "../models/Cart";
import { FoodItem } from "../models/FoodItem";
import { Restaurant } from "../models/Restaurant";
import { Address } from "../models/Address";
import { User } from "../models/User";
import { calculatePricing } from "../utils/pricing";
import { checkRestaurantAvailability } from "../utils/availability";
import { validateCouponForUser } from "../services/coupon.service";
import { isUserPlusMember } from "../services/loyalty.service";
import { Errors } from "../utils/errors";
import { sendSuccess } from "../utils/response";

async function serializeCart(cart: ICart | null, userId: string) {
  if (!cart || cart.items.length === 0) {
    return {
      items: [],
      restaurant: null,
      restaurantGroups: [],
      isMultiRestaurant: false,
      couponCode: null,
      pricing: calculatePricing([]),
    };
  }

  const restIds = [...new Set(cart.items.map((i) => (i.restaurantId ?? cart.restaurantId)?.toString()).filter(Boolean))] as string[];
  const [restaurants, user] = await Promise.all([
    Restaurant.find({ _id: { $in: restIds } })
      .select("name slug bannerImage city estimatedDeliveryTime minOrderAmount deliveryFee isOpen operatingHours holidays temporaryClosure")
      .lean(),
    User.findById(userId).select("loyalty").lean(),
  ]);
  const restMap = new Map(restaurants.map((r) => [r._id.toString(), r]));
  const isPlus = isUserPlusMember(user);

  const restaurantGroups = restIds.map((id) => {
    const rest = restMap.get(id);
    const items = cart.items.filter((item) => (item.restaurantId ?? cart.restaurantId)?.toString() === id);
    const subtotal = items.reduce(
      (sum, item) => sum + (item.unitPrice + item.selectedAddons.reduce((s, a) => s + a.price, 0)) * item.quantity,
      0,
    );
    const availability = rest ? checkRestaurantAvailability(rest) : { available: false, reason: "Unavailable" };
    return {
      restaurantId: id,
      restaurant: rest ?? null,
      availability,
      items,
      subtotal,
      meetsMinOrder: rest ? subtotal >= rest.minOrderAmount : true,
    };
  });

  const combinedSubtotal = restaurantGroups.reduce((s, g) => s + g.subtotal, 0);
  let validCoupon = null;
  if (cart.couponCode) {
    try {
      const evaluated = await validateCouponForUser({
        code: cart.couponCode,
        userId,
        subtotal: combinedSubtotal,
        restaurantIds: restIds,
      });
      validCoupon = evaluated.coupon;
    } catch {
      validCoupon = null;
    }
  }

  // Sum delivery fees across distinct restaurants (free if FoodieHub Plus or subtotal >= 499 per kitchen)
  const baseDeliveryTotal = restaurantGroups.reduce((sum, g) => {
    if (isPlus || g.subtotal >= 499) return sum;
    return sum + (g.restaurant?.deliveryFee ?? 39);
  }, 0);

  const pricing = calculatePricing(
    cart.items.map((item) => ({
      unitPrice: item.unitPrice,
      addonsTotal: item.selectedAddons.reduce((s, a) => s + a.price, 0),
      quantity: item.quantity,
    })),
    validCoupon
      ? {
          code: validCoupon.code,
          discountType: validCoupon.discountType,
          value: validCoupon.value,
          minOrderAmount: validCoupon.minOrderAmount,
          maxDiscount: validCoupon.maxDiscount,
        }
      : null,
    {
      freeDeliveryOverride: baseDeliveryTotal === 0,
      baseDeliveryFee: baseDeliveryTotal,
    },
  );

  return {
    items: cart.items,
    restaurant: restaurantGroups[0]?.restaurant ?? null,
    restaurantGroups,
    isMultiRestaurant: restaurantGroups.length > 1,
    couponCode: validCoupon ? validCoupon.code : null,
    pricing,
  };
}

export async function getCart(req: Request, res: Response) {
  const cart = await Cart.findOne({ userId: req.user!.id });
  return sendSuccess(res, await serializeCart(cart, req.user!.id));
}

export async function addCartItem(req: Request, res: Response) {
  const { foodItemId, quantity, selectedAddons, replaceCart, allowMultiRestaurant } = req.body;
  const food = await FoodItem.findById(foodItemId);
  if (!food || !food.isAvailable) {
    throw Errors.unprocessable("This dish is currently unavailable");
  }
  if (food.trackInventory && food.stockCount < quantity) {
    throw Errors.unprocessable(`Only ${food.stockCount} left in stock for ${food.name}`);
  }

  const restaurant = await Restaurant.findById(food.restaurantId);
  if (!restaurant || restaurant.approvalStatus !== "APPROVED") {
    throw Errors.unprocessable("Restaurant is currently unavailable");
  }

  const sanitizedAddons: { name: string; price: number }[] = [];
  for (const sel of selectedAddons ?? []) {
    const found = food.addons.find((a) => a.name.toLowerCase() === sel.name.toLowerCase());
    if (found) sanitizedAddons.push({ name: found.name, price: found.price });
  }

  let cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) {
    cart = await Cart.create({
      userId: req.user!.id,
      restaurantId: food.restaurantId,
      items: [],
    });
  }

  // Multi-restaurant cart rule:
  // If adding from another restaurant and replaceCart is explicitly requested, reset cart;
  // otherwise support multi-restaurant grouped ordering cleanly (capped at 3 kitchens per checkout).
  const distinctRestIds = new Set(
    cart.items.map((i) => (i.restaurantId ?? cart!.restaurantId)?.toString()).filter(Boolean),
  );
  const incomingRestId = food.restaurantId.toString();

  if (cart.items.length > 0 && !distinctRestIds.has(incomingRestId)) {
    if (replaceCart) {
      cart.items = [];
      cart.couponCode = undefined;
      cart.restaurantId = food.restaurantId;
    } else if (allowMultiRestaurant === false) {
      throw Errors.conflict(
        "Your cart has items from another restaurant. Enable multi-restaurant cart or clear your cart to switch kitchens.",
      );
    } else if (distinctRestIds.size >= 3) {
      throw Errors.unprocessable("You can combine items from up to 3 restaurants in one multi-restaurant order");
    }
  }

  if (!cart.restaurantId) {
    cart.restaurantId = food.restaurantId;
  }

  const addonKey = sanitizedAddons
    .map((a) => a.name)
    .sort()
    .join("|");
  const existingIdx = cart.items.findIndex(
    (item) =>
      item.foodItemId.toString() === food._id.toString() &&
      item.selectedAddons
        .map((a) => a.name)
        .sort()
        .join("|") === addonKey,
  );

  if (existingIdx >= 0) {
    const nextQty = Math.min(50, cart.items[existingIdx].quantity + quantity);
    if (food.trackInventory && nextQty > food.stockCount) {
      throw Errors.unprocessable(`Only ${food.stockCount} available in stock for ${food.name}`);
    }
    cart.items[existingIdx].quantity = nextQty;
  } else {
    cart.items.push({
      foodItemId: food._id,
      restaurantId: food.restaurantId,
      restaurantName: restaurant.name,
      name: food.name,
      image: food.images[0],
      unitPrice: food.price,
      quantity,
      isVeg: food.isVeg,
      selectedAddons: sanitizedAddons,
    });
  }

  await cart.save();
  return sendSuccess(res, await serializeCart(cart, req.user!.id));
}

export async function updateCartItem(req: Request, res: Response) {
  const { itemId } = req.params;
  const { quantity } = req.body;
  const cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) throw Errors.notFound("Cart not found");

  const idx = cart.items.findIndex(
    (item) => item._id?.toString() === itemId || item.foodItemId.toString() === itemId,
  );
  if (idx < 0) throw Errors.notFound("Cart item not found");

  if (quantity <= 0) {
    cart.items.splice(idx, 1);
  } else {
    const liveFood = await FoodItem.findById(cart.items[idx].foodItemId).select("trackInventory stockCount name").lean();
    if (liveFood?.trackInventory && quantity > liveFood.stockCount) {
      throw Errors.unprocessable(`Only ${liveFood.stockCount} left in stock for ${liveFood.name}`);
    }
    cart.items[idx].quantity = quantity;
  }

  if (cart.items.length === 0) {
    cart.restaurantId = undefined;
    cart.couponCode = undefined;
  } else {
    cart.restaurantId = cart.items[0].restaurantId;
  }
  await cart.save();
  return sendSuccess(res, await serializeCart(cart, req.user!.id));
}

export async function removeCartItem(req: Request, res: Response) {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) throw Errors.notFound("Cart not found");

  cart.items = cart.items.filter(
    (item) => item._id?.toString() !== itemId && item.foodItemId.toString() !== itemId,
  );
  if (cart.items.length === 0) {
    cart.restaurantId = undefined;
    cart.couponCode = undefined;
  } else {
    cart.restaurantId = cart.items[0].restaurantId;
  }
  await cart.save();
  return sendSuccess(res, await serializeCart(cart, req.user!.id));
}

export async function applyCartCoupon(req: Request, res: Response) {
  const code = String(req.body.code || "").trim().toUpperCase();
  const cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart || cart.items.length === 0) throw Errors.unprocessable("Add items to your cart first");

  if (!code) {
    cart.couponCode = undefined;
    await cart.save();
    return sendSuccess(res, await serializeCart(cart, req.user!.id));
  }

  const subtotal = cart.items.reduce(
    (sum, item) => sum + (item.unitPrice + item.selectedAddons.reduce((s, a) => s + a.price, 0)) * item.quantity,
    0,
  );
  const restIds = [...new Set(cart.items.map((i) => i.restaurantId.toString()))];
  const { coupon } = await validateCouponForUser({
    code,
    userId: req.user!.id,
    subtotal,
    restaurantIds: restIds,
  });

  cart.couponCode = coupon.code;
  await cart.save();
  return sendSuccess(res, await serializeCart(cart, req.user!.id));
}

export async function clearCart(req: Request, res: Response) {
  await Cart.findOneAndUpdate(
    { userId: req.user!.id },
    { items: [], restaurantId: undefined, couponCode: undefined },
    { upsert: true },
  );
  return sendSuccess(res, await serializeCart(null, req.user!.id));
}

// Customer Addresses
export async function listAddresses(req: Request, res: Response) {
  const addresses = await Address.find({ userId: req.user!.id }).sort({ isDefault: -1, createdAt: -1 }).lean();
  return sendSuccess(res, addresses);
}

export async function createAddress(req: Request, res: Response) {
  if (req.body.isDefault) {
    await Address.updateMany({ userId: req.user!.id }, { isDefault: false });
  }
  const count = await Address.countDocuments({ userId: req.user!.id });
  const address = await Address.create({
    ...req.body,
    userId: req.user!.id,
    isDefault: req.body.isDefault || count === 0,
  });
  return sendSuccess(res, address, undefined, 201);
}

export async function deleteAddress(req: Request, res: Response) {
  const deleted = await Address.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  if (!deleted) throw Errors.notFound("Address not found");
  return sendSuccess(res, { message: "Address removed" });
}
