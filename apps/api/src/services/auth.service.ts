import crypto from "node:crypto";
import { Request, Response } from "express";
import { User, type IUser } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { Errors } from "../utils/errors";
import { generateSecureToken, hashPassword, hashToken, verifyPassword } from "../utils/password";
import { AUTH_COOKIE_OPTIONS, signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import { env } from "../config/env";
import { applyReferralBonus } from "./loyalty.service";

export function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone ?? "",
    role: user.role,
    avatar: user.avatar ?? "",
    preferredLanguage: user.preferredLanguage ?? "en",
    notificationPreferences: user.notificationPreferences ?? {
      orderUpdates: true,
      promotions: true,
      emailNotifications: true,
      pushNotifications: true,
    },
    isActive: user.isActive,
    isEmailVerified: user.isEmailVerified,
    favoriteRestaurants: (user.favoriteRestaurants ?? []).map((id) => id.toString()),
    wishlistFoods: (user.wishlistFoods ?? []).map((id) => id.toString()),
    loyalty: user.loyalty
      ? {
          points: user.loyalty.points ?? 0,
          lifetimePoints: user.loyalty.lifetimePoints ?? 0,
          tier: user.loyalty.tier ?? "BRONZE",
          referralCode: user.loyalty.referralCode ?? "",
          membershipPlan: user.loyalty.membershipPlan ?? "FREE",
          membershipExpiresAt: user.loyalty.membershipExpiresAt ?? null,
        }
      : {
          points: 0,
          lifetimePoints: 0,
          tier: "BRONZE",
          referralCode: "",
          membershipPlan: "FREE",
          membershipExpiresAt: null,
        },
    deliveryProfile: user.deliveryProfile,
    createdAt: user.createdAt,
  };
}

export async function attachAuthCookies(res: Response, user: IUser, req?: Request, familyId?: string) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    email: user.email,
    tokenVersion: user.tokenVersion,
  };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  // Persist hashed refresh token session for rotation & reuse detection
  const sessionFamily = familyId ?? crypto.randomUUID();
  const tokenHash = hashToken(refreshToken);
  await RefreshSession.create({
    userId: user._id,
    familyId: sessionFamily,
    tokenHash,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    ip: req?.ip,
    userAgent: req?.headers["user-agent"]?.slice(0, 200),
  });

  res.cookie("fh_access_token", accessToken, {
    ...AUTH_COOKIE_OPTIONS,
    maxAge: 15 * 60 * 1000,
  });
  res.cookie("fh_refresh_token", refreshToken, {
    ...AUTH_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return { accessToken, refreshToken, familyId: sessionFamily, tokenHash };
}

export function clearAuthCookies(res: Response) {
  res.clearCookie("fh_access_token", AUTH_COOKIE_OPTIONS);
  res.clearCookie("fh_refresh_token", AUTH_COOKIE_OPTIONS);
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: "CUSTOMER" | "RESTAURANT_OWNER" | "DELIVERY_PARTNER";
  vehicleType?: "BIKE" | "SCOOTER" | "BICYCLE" | "CAR";
  vehicleNumber?: string;
  city?: string;
  referralCode?: string;
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase() }).lean();
  if (existing) throw Errors.conflict("An account with this email already exists");

  const passwordHash = await hashPassword(input.password);
  const verifyToken = generateSecureToken();

  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    passwordHash,
    role: input.role,
    isEmailVerified: false,
    emailVerificationTokenHash: verifyToken.hashed,
    ...(input.role === "DELIVERY_PARTNER"
      ? {
          deliveryProfile: {
            vehicleType: input.vehicleType ?? "SCOOTER",
            vehicleNumber: input.vehicleNumber ?? "",
            isAvailable: true,
            city: input.city ?? "Bengaluru",
            totalEarnings: 0,
            completedDeliveries: 0,
          },
        }
      : {}),
  });

  if (input.referralCode) {
    await applyReferralBonus(user._id.toString(), input.referralCode);
  }
  const refreshed = (await User.findById(user._id)) ?? user;

  return {
    user: refreshed,
    // Exposed only outside production so local/test verification flows work without an external SMTP server.
    verificationToken: env.isProd ? undefined : verifyToken.raw,
  };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user) throw Errors.unauthorized("Invalid email or password");
  if (!user.isActive) throw Errors.forbidden("This account has been deactivated");

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw Errors.unauthorized("Invalid email or password");
  return user;
}

export async function refreshSession(refreshToken: string, res?: Response, req?: Request) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw Errors.unauthorized("Invalid or expired refresh token");
  }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
    throw Errors.unauthorized("Session is no longer valid");
  }

  const incomingHash = hashToken(refreshToken);
  const session = await RefreshSession.findOne({ tokenHash: incomingHash, userId: user._id });

  // Refresh token reuse detection: if a revoked/rotated token is replayed, revoke the entire session family!
  if (session?.revokedAt) {
    await RefreshSession.updateMany(
      { familyId: session.familyId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
    user.tokenVersion += 1;
    await user.save();
    throw Errors.unauthorized("Refresh token reuse detected. All sessions have been revoked for your security.");
  }

  if (session && res) {
    const rotated = await attachAuthCookies(res, user, req, session.familyId);
    session.revokedAt = new Date();
    session.replacedByHash = rotated.tokenHash;
    await session.save();
    return { user, accessToken: rotated.accessToken };
  }

  if (res) {
    const fresh = await attachAuthCookies(res, user, req);
    return { user, accessToken: fresh.accessToken };
  }

  return { user, accessToken: "" };
}

export async function verifyUserEmail(rawToken: string) {
  const hashed = hashToken(rawToken);
  const user = await User.findOne({ emailVerificationTokenHash: hashed }).select("+emailVerificationTokenHash");
  if (!user) throw Errors.badRequest("Invalid or expired verification token");
  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  await user.save();
  return user;
}

export async function requestPasswordReset(email: string) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Do not leak account existence.
    return { resetToken: undefined };
  }
  const token = generateSecureToken();
  user.passwordResetTokenHash = token.hashed;
  user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  return { resetToken: env.isProd ? undefined : token.raw };
}

export async function resetUserPassword(rawToken: string, newPassword: string) {
  const hashed = hashToken(rawToken);
  const user = await User.findOne({
    passwordResetTokenHash: hashed,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordResetTokenHash +passwordResetExpiresAt +passwordHash");
  if (!user) throw Errors.badRequest("Invalid or expired password reset token");

  user.passwordHash = await hashPassword(newPassword);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.tokenVersion += 1; // Invalidate all old sessions.
  await user.save();
  return user;
}
