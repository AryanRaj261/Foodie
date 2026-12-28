import crypto from "node:crypto";
import mongoose, { Schema, Document, Model, Types } from "mongoose";

export const USER_ROLES = ["CUSTOMER", "RESTAURANT_OWNER", "DELIVERY_PARTNER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: UserRole;
  avatar?: string;
  preferredLanguage: "en" | "hi" | "od" | "kn";
  notificationPreferences: {
    orderUpdates: boolean;
    promotions: boolean;
    emailNotifications: boolean;
    pushNotifications: boolean;
  };
  isActive: boolean;
  isEmailVerified: boolean;
  emailVerificationTokenHash?: string;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  tokenVersion: number;
  favoriteRestaurants: Types.ObjectId[];
  wishlistFoods: Types.ObjectId[];
  loyalty: {
    points: number;
    lifetimePoints: number;
    tier: "BRONZE" | "SILVER" | "GOLD";
    referralCode: string;
    referredBy?: Types.ObjectId;
    membershipPlan: "FREE" | "PLUS";
    membershipExpiresAt?: Date;
  };
  deliveryProfile?: {
    vehicleType: "BIKE" | "SCOOTER" | "BICYCLE" | "CAR";
    vehicleNumber: string;
    isAvailable: boolean;
    city: string;
    totalEarnings: number;
    completedDeliveries: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const generateReferralCode = () =>
  `FH${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 20 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: "CUSTOMER", index: true },
    avatar: { type: String },
    preferredLanguage: { type: String, enum: ["en", "hi", "od", "kn"], default: "en" },
    notificationPreferences: {
      orderUpdates: { type: Boolean, default: true },
      promotions: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
    },
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    tokenVersion: { type: Number, default: 0 },
    favoriteRestaurants: [{ type: Schema.Types.ObjectId, ref: "Restaurant" }],
    wishlistFoods: [{ type: Schema.Types.ObjectId, ref: "FoodItem" }],
    loyalty: {
      points: { type: Number, default: 0, min: 0 },
      lifetimePoints: { type: Number, default: 0, min: 0 },
      tier: { type: String, enum: ["BRONZE", "SILVER", "GOLD"], default: "BRONZE" },
      referralCode: { type: String, unique: true, sparse: true, default: generateReferralCode },
      referredBy: { type: Schema.Types.ObjectId, ref: "User" },
      membershipPlan: { type: String, enum: ["FREE", "PLUS"], default: "FREE" },
      membershipExpiresAt: { type: Date },
    },
    deliveryProfile: {
      vehicleType: { type: String, enum: ["BIKE", "SCOOTER", "BICYCLE", "CAR"], default: "SCOOTER" },
      vehicleNumber: { type: String, trim: true, default: "" },
      isAvailable: { type: Boolean, default: true },
      city: { type: String, trim: true, default: "Bengaluru" },
      totalEarnings: { type: Number, default: 0 },
      completedDeliveries: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

export const User: Model<IUser> = (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>("User", userSchema);
