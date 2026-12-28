import { Coupon, type ICoupon } from "../models/Coupon";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { Errors } from "../utils/errors";

export type CouponEvaluation = {
  coupon: ICoupon;
  discount: number;
};

export async function validateCouponForUser(input: {
  code: string;
  userId: string;
  subtotal: number;
  restaurantIds?: string[];
}): Promise<CouponEvaluation> {
  const normalized = input.code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized, isActive: true });
  if (!coupon) {
    throw Errors.notFound("Coupon code is invalid or inactive");
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    throw Errors.unprocessable("This coupon is not active yet");
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    throw Errors.unprocessable("This coupon has expired");
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw Errors.unprocessable("This coupon has reached its global redemption limit");
  }
  if (input.subtotal < coupon.minOrderAmount) {
    throw Errors.unprocessable(
      `Minimum order value of ₹${coupon.minOrderAmount} is required for ${coupon.code}`,
    );
  }

  // Per-user usage limit
  const userUsage = coupon.usedBy?.find((u) => u.userId.toString() === input.userId)?.count ?? 0;
  if (userUsage >= (coupon.perUserLimit ?? 5)) {
    throw Errors.unprocessable(`You have already used ${coupon.code} the maximum number of times`);
  }

  // First-order eligibility
  if (coupon.firstOrderOnly) {
    const priorOrders = await Order.countDocuments({
      customerId: input.userId,
      status: { $ne: "CANCELLED" },
    });
    if (priorOrders > 0) {
      throw Errors.unprocessable(`${coupon.code} is valid on your first FoodieHub order only`);
    }
  }

  // FoodieHub Plus membership eligibility
  if (coupon.plusMembersOnly) {
    const user = await User.findById(input.userId).select("loyalty").lean();
    const isPlus =
      user?.loyalty?.membershipPlan === "PLUS" &&
      (!user.loyalty.membershipExpiresAt || new Date(user.loyalty.membershipExpiresAt) > now);
    if (!isPlus) {
      throw Errors.unprocessable(`${coupon.code} is exclusive to FoodieHub Plus members`);
    }
  }

  // Applicable restaurant restriction
  if (
    coupon.applicableRestaurantIds &&
    coupon.applicableRestaurantIds.length > 0 &&
    input.restaurantIds &&
    input.restaurantIds.length > 0
  ) {
    const allowed = new Set(coupon.applicableRestaurantIds.map((id) => id.toString()));
    const eligible = input.restaurantIds.some((id) => allowed.has(id));
    if (!eligible) {
      throw Errors.unprocessable(`${coupon.code} is not valid for the selected restaurant(s)`);
    }
  }

  let discount = 0;
  if (coupon.discountType === "PERCENT") {
    discount = Math.round((input.subtotal * coupon.value) / 100);
    if (coupon.maxDiscount && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = Math.round(coupon.value);
  }
  discount = Math.min(discount, input.subtotal);

  return { coupon, discount };
}

export async function recordCouponRedemption(couponId: string, userId: string): Promise<void> {
  // Atomic guard ensures concurrent orders cannot exceed global usageLimit.
  const updated = await Coupon.updateOne(
    { _id: couponId, "usedBy.userId": userId, $expr: { $lt: ["$usedCount", "$usageLimit"] } },
    { $inc: { usedCount: 1, "usedBy.$.count": 1 } },
  );
  if (updated.modifiedCount === 0) {
    await Coupon.updateOne(
      { _id: couponId, $expr: { $lt: ["$usedCount", "$usageLimit"] } },
      { $inc: { usedCount: 1 }, $push: { usedBy: { userId, count: 1 } } },
    );
  }
}
