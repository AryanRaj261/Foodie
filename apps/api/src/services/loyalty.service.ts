import { Types } from "mongoose";
import { User } from "../models/User";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import { enqueueJob, registerJobHandler } from "./jobQueue.service";
import { Errors } from "../utils/errors";

export function computeTier(lifetimePoints: number): "BRONZE" | "SILVER" | "GOLD" {
  if (lifetimePoints >= 1500) return "GOLD";
  if (lifetimePoints >= 500) return "SILVER";
  return "BRONZE";
}

export function isUserPlusMember(user?: {
  loyalty?: { membershipPlan?: string; membershipExpiresAt?: Date | string };
} | null): boolean {
  if (!user?.loyalty || user.loyalty.membershipPlan !== "PLUS") return false;
  if (!user.loyalty.membershipExpiresAt) return true;
  return new Date(user.loyalty.membershipExpiresAt) > new Date();
}

export async function awardLoyaltyPoints(input: {
  userId: string;
  points: number;
  type: "EARN" | "REFERRAL_BONUS" | "MEMBERSHIP_BONUS" | "ADJUSTMENT";
  description: string;
  orderId?: string;
}) {
  if (input.points <= 0) return;
  const user = await User.findById(input.userId);
  if (!user) return;

  const nextPoints = (user.loyalty?.points ?? 0) + input.points;
  const nextLifetime = (user.loyalty?.lifetimePoints ?? 0) + input.points;
  user.loyalty = {
    points: nextPoints,
    lifetimePoints: nextLifetime,
    tier: computeTier(nextLifetime),
    referralCode: user.loyalty?.referralCode || `FH${user._id.toString().slice(-6).toUpperCase()}`,
    referredBy: user.loyalty?.referredBy,
    membershipPlan: user.loyalty?.membershipPlan ?? "FREE",
    membershipExpiresAt: user.loyalty?.membershipExpiresAt,
  };
  await user.save();

  await LoyaltyTransaction.create({
    userId: user._id,
    orderId: input.orderId ? new Types.ObjectId(input.orderId) : undefined,
    type: input.type,
    points: input.points,
    description: input.description,
  });
}

export async function redeemLoyaltyPoints(input: {
  userId: string;
  points: number;
  orderId?: string;
  description: string;
}) {
  if (input.points <= 0) return 0;
  const updated = await User.findOneAndUpdate(
    { _id: input.userId, "loyalty.points": { $gte: input.points } },
    { $inc: { "loyalty.points": -input.points } },
    { new: true },
  );
  if (!updated) {
    throw Errors.unprocessable("Insufficient loyalty points balance");
  }
  await LoyaltyTransaction.create({
    userId: updated._id,
    orderId: input.orderId ? new Types.ObjectId(input.orderId) : undefined,
    type: "REDEEM",
    points: -input.points,
    description: input.description,
  });
  return input.points;
}

export async function applyReferralBonus(newUserId: string, referralCode: string) {
  const normalized = referralCode.trim().toUpperCase();
  if (!normalized) return;
  const referrer = await User.findOne({ "loyalty.referralCode": normalized });
  if (!referrer || referrer._id.toString() === newUserId) return;

  await User.updateOne({ _id: newUserId }, { $set: { "loyalty.referredBy": referrer._id } });
  await awardLoyaltyPoints({
    userId: referrer._id.toString(),
    points: 100,
    type: "REFERRAL_BONUS",
    description: "Referral reward: a friend joined FoodieHub with your code",
  });
  await awardLoyaltyPoints({
    userId: newUserId,
    points: 75,
    type: "REFERRAL_BONUS",
    description: `Welcome bonus via referral code ${normalized}`,
  });
}

export async function activatePlusMembership(userId: string, months = 3) {
  const user = await User.findById(userId);
  if (!user) throw Errors.notFound("User not found");
  const base =
    user.loyalty?.membershipExpiresAt && user.loyalty.membershipExpiresAt > new Date()
      ? user.loyalty.membershipExpiresAt
      : new Date();
  const expiresAt = new Date(base.getTime() + months * 30 * 24 * 60 * 60 * 1000);
  user.loyalty = {
    points: user.loyalty?.points ?? 0,
    lifetimePoints: user.loyalty?.lifetimePoints ?? 0,
    tier: user.loyalty?.tier ?? "BRONZE",
    referralCode: user.loyalty?.referralCode || `FH${user._id.toString().slice(-6).toUpperCase()}`,
    referredBy: user.loyalty?.referredBy,
    membershipPlan: "PLUS",
    membershipExpiresAt: expiresAt,
  };
  await user.save();

  await awardLoyaltyPoints({
    userId,
    points: 150,
    type: "MEMBERSHIP_BONUS",
    description: `FoodieHub Plus activated (${months} months) — free delivery & 2× rewards`,
  });

  return user;
}

registerJobHandler("AWARD_LOYALTY_POINTS", async (payload) => {
  await awardLoyaltyPoints({
    userId: String(payload.userId),
    points: Number(payload.points),
    type: "EARN",
    description: String(payload.description),
    orderId: payload.orderId ? String(payload.orderId) : undefined,
  });
});

export async function enqueueOrderLoyaltyAward(input: {
  userId: string;
  orderId: string;
  orderNumber: string;
  orderTotal: number;
  isPlus: boolean;
}) {
  // Base 5% points (10% for FoodieHub Plus members)
  const multiplier = input.isPlus ? 0.1 : 0.05;
  const points = Math.max(5, Math.round(input.orderTotal * multiplier));
  await enqueueJob({
    type: "AWARD_LOYALTY_POINTS",
    idempotencyKey: `loyalty:order:${input.orderId}`,
    payload: {
      userId: input.userId,
      orderId: input.orderId,
      points,
      description: `Earned on delivered order ${input.orderNumber}${input.isPlus ? " (2× Plus)" : ""}`,
    },
    runImmediately: true,
  });
  return points;
}
