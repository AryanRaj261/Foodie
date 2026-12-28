import { Request, Response } from "express";
import { User } from "../models/User";
import { Restaurant } from "../models/Restaurant";
import { FoodItem } from "../models/FoodItem";
import { RefreshSession } from "../models/RefreshSession";
import { Order } from "../models/Order";
import { Address } from "../models/Address";
import { Review } from "../models/Review";
import { SupportTicket } from "../models/SupportTicket";
import { LoyaltyTransaction } from "../models/LoyaltyTransaction";
import {
  attachAuthCookies,
  clearAuthCookies,
  loginUser,
  refreshSession,
  registerUser,
  requestPasswordReset,
  resetUserPassword,
  serializeUser,
  verifyUserEmail,
} from "../services/auth.service";
import { recordAuditLog } from "../services/audit.service";
import { Errors } from "../utils/errors";
import { sendSuccess } from "../utils/response";

export async function register(req: Request, res: Response) {
  const { user, verificationToken } = await registerUser(req.body);
  const { accessToken } = await attachAuthCookies(res, user, req);
  return sendSuccess(
    res,
    {
      user: serializeUser(user),
      accessToken,
      ...(verificationToken ? { devVerificationToken: verificationToken } : {}),
    },
    undefined,
    201,
  );
}

export async function login(req: Request, res: Response) {
  const user = await loginUser(req.body.email, req.body.password);
  const { accessToken } = await attachAuthCookies(res, user, req);
  return sendSuccess(res, { user: serializeUser(user), accessToken });
}

export async function logout(req: Request, res: Response) {
  if (req.user) {
    await Promise.all([
      User.updateOne({ _id: req.user.id }, { $inc: { tokenVersion: 1 } }),
      RefreshSession.updateMany({ userId: req.user.id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } }),
    ]);
  }
  clearAuthCookies(res);
  return sendSuccess(res, { message: "Signed out successfully" });
}

export async function refresh(req: Request, res: Response) {
  const token = req.cookies?.fh_refresh_token;
  if (!token) throw Errors.unauthorized("Missing refresh cookie");
  const { user, accessToken } = await refreshSession(token, res, req);
  return sendSuccess(res, { user: serializeUser(user), accessToken });
}

export async function me(req: Request, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user) throw Errors.notFound("User not found");
  return sendSuccess(res, { user: serializeUser(user) });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user) throw Errors.notFound("User not found");
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone;
  if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
  if (req.body.preferredLanguage !== undefined) user.preferredLanguage = req.body.preferredLanguage;
  if (req.body.notificationPreferences) {
    user.notificationPreferences = {
      orderUpdates: req.body.notificationPreferences.orderUpdates ?? user.notificationPreferences?.orderUpdates ?? true,
      promotions: req.body.notificationPreferences.promotions ?? user.notificationPreferences?.promotions ?? true,
      emailNotifications: req.body.notificationPreferences.emailNotifications ?? user.notificationPreferences?.emailNotifications ?? true,
      pushNotifications: req.body.notificationPreferences.pushNotifications ?? user.notificationPreferences?.pushNotifications ?? true,
    };
  }
  if (req.body.deliveryProfile && user.role === "DELIVERY_PARTNER") {
    user.deliveryProfile = {
      vehicleType: req.body.deliveryProfile.vehicleType ?? user.deliveryProfile?.vehicleType ?? "SCOOTER",
      vehicleNumber: req.body.deliveryProfile.vehicleNumber ?? user.deliveryProfile?.vehicleNumber ?? "",
      isAvailable: req.body.deliveryProfile.isAvailable ?? user.deliveryProfile?.isAvailable ?? true,
      city: req.body.deliveryProfile.city ?? user.deliveryProfile?.city ?? "Bengaluru",
      totalEarnings: user.deliveryProfile?.totalEarnings ?? 0,
      completedDeliveries: user.deliveryProfile?.completedDeliveries ?? 0,
    };
  }
  await user.save();
  return sendSuccess(res, { user: serializeUser(user) });
}

export async function verifyEmail(req: Request, res: Response) {
  const user = await verifyUserEmail(req.body.token);
  return sendSuccess(res, { user: serializeUser(user), message: "Email verified successfully" });
}

export async function forgotPassword(req: Request, res: Response) {
  const { resetToken } = await requestPasswordReset(req.body.email);
  return sendSuccess(res, {
    message: "If an account exists for that email, a password reset link has been generated.",
    ...(resetToken ? { devResetToken: resetToken } : {}),
  });
}

export async function resetPassword(req: Request, res: Response) {
  await resetUserPassword(req.body.token, req.body.password);
  clearAuthCookies(res);
  return sendSuccess(res, { message: "Password updated. Please sign in with your new password." });
}

export async function toggleFavoriteRestaurant(req: Request, res: Response) {
  const { restaurantId } = req.params;
  const exists = await Restaurant.exists({ _id: restaurantId });
  if (!exists) throw Errors.notFound("Restaurant not found");

  const user = await User.findById(req.user!.id);
  if (!user) throw Errors.notFound("User not found");

  const already = user.favoriteRestaurants.some((id) => id.toString() === restaurantId);
  if (already) {
    user.favoriteRestaurants = user.favoriteRestaurants.filter((id) => id.toString() !== restaurantId);
  } else {
    user.favoriteRestaurants.push(restaurantId as never);
  }
  await user.save();
  return sendSuccess(res, {
    favorited: !already,
    favoriteRestaurants: user.favoriteRestaurants.map((id) => id.toString()),
  });
}

export async function toggleWishlistFood(req: Request, res: Response) {
  const { foodId } = req.params;
  const exists = await FoodItem.exists({ _id: foodId });
  if (!exists) throw Errors.notFound("Food item not found");

  const user = await User.findById(req.user!.id);
  if (!user) throw Errors.notFound("User not found");

  const already = user.wishlistFoods.some((id) => id.toString() === foodId);
  if (already) {
    user.wishlistFoods = user.wishlistFoods.filter((id) => id.toString() !== foodId);
  } else {
    user.wishlistFoods.push(foodId as never);
  }
  await user.save();
  return sendSuccess(res, {
    wishlisted: !already,
    wishlistFoods: user.wishlistFoods.map((id) => id.toString()),
  });
}

export async function getSavedCollections(req: Request, res: Response) {
  const user = await User.findById(req.user!.id)
    .populate("favoriteRestaurants")
    .populate({ path: "wishlistFoods", populate: { path: "restaurantId", select: "name slug city" } });
  if (!user) throw Errors.notFound("User not found");
  return sendSuccess(res, {
    favoriteRestaurants: user.favoriteRestaurants,
    wishlistFoods: user.wishlistFoods,
  });
}

/**
 * Data privacy: portable JSON export of the authenticated user's personal data (DPDP/GDPR).
 */
export async function exportMyData(req: Request, res: Response) {
  const userId = req.user!.id;
  const [user, addresses, orders, reviews, tickets, loyaltyTx] = await Promise.all([
    User.findById(userId).select("-passwordHash").lean(),
    Address.find({ userId }).lean(),
    Order.find({ customerId: userId }).sort({ createdAt: -1 }).limit(100).lean(),
    Review.find({ userId }).lean(),
    SupportTicket.find({ userId }).lean(),
    LoyaltyTransaction.find({ userId }).lean(),
  ]);
  if (!user) throw Errors.notFound("User not found");

  await recordAuditLog({
    req,
    action: "USER_DATA_EXPORT",
    resourceType: "User",
    resourceId: userId,
  });

  return sendSuccess(res, {
    exportedAt: new Date().toISOString(),
    retentionPolicy: "Order tax invoices retained 8 years per Indian GST law; audit logs expire after 365 days.",
    profile: user,
    addresses,
    orders,
    reviews,
    supportTickets: tickets,
    loyaltyTransactions: loyaltyTx,
  });
}

/**
 * Data privacy: account deletion & PII anonymization while retaining anonymized GST tax records.
 */
export async function deleteMyAccount(req: Request, res: Response) {
  const userId = req.user!.id;
  const user = await User.findById(userId);
  if (!user) throw Errors.notFound("User not found");

  const anonymizedEmail = `deleted-${user._id.toString()}@anonymized.foodiehub.local`;
  user.name = "Deleted User";
  user.email = anonymizedEmail;
  user.phone = undefined;
  user.avatar = undefined;
  user.isActive = false;
  user.tokenVersion += 1;
  user.favoriteRestaurants = [];
  user.wishlistFoods = [];
  await user.save();

  await Promise.all([
    Address.deleteMany({ userId }),
    RefreshSession.updateMany({ userId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } }),
  ]);

  await recordAuditLog({
    req,
    action: "USER_ACCOUNT_ANONYMIZED",
    resourceType: "User",
    resourceId: userId,
  });

  clearAuthCookies(res);
  return sendSuccess(res, {
    message: "Your account has been deactivated and personal identifiers anonymized.",
  });
}
