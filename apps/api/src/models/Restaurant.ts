import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { DEFAULT_OPERATING_HOURS, type DayHours, type HolidayEntry, type TemporaryClosure } from "../utils/availability";

export const APPROVAL_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export interface IRestaurant extends Document {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  bannerImage: string;
  logoImage?: string;
  address: string;
  city: string;
  phone: string;
  gstin: string;
  location?: { lat: number; lng: number };
  geoLocation?: { type: "Point"; coordinates: [number, number] }; // [lng, lat] for MongoDB 2dsphere index
  deliveryRadiusKm: number;
  serviceablePostalCodes: string[];
  operatingHours: DayHours[];
  holidays: HolidayEntry[];
  temporaryClosure?: TemporaryClosure;
  rating: number;
  reviewCount: number;
  estimatedDeliveryTime: string;
  minOrderAmount: number;
  deliveryFee: number;
  priceTier: 1 | 2 | 3;
  isVegOnly: boolean;
  isOpen: boolean;
  isFeatured: boolean;
  approvalStatus: ApprovalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const restaurantSchema = new Schema<IRestaurant>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 800 },
    cuisines: { type: [String], required: true, index: true },
    bannerImage: { type: String, required: true },
    logoImage: { type: String },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    gstin: { type: String, default: "29AABCF1234K1Z5", trim: true },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    geoLocation: {
      type: { type: String, enum: ["Point"] },
      coordinates: { type: [Number] },
    },
    deliveryRadiusKm: { type: Number, default: 15, min: 1, max: 50 },
    serviceablePostalCodes: { type: [String], default: [] },
    operatingHours: {
      type: [
        {
          day: { type: Number, min: 0, max: 6, required: true },
          open: { type: String, required: true },
          close: { type: String, required: true },
          closed: { type: Boolean, default: false },
        },
      ],
      default: () => DEFAULT_OPERATING_HOURS,
    },
    holidays: {
      type: [
        {
          date: { type: String, required: true },
          reason: { type: String, required: true },
        },
      ],
      default: [],
    },
    temporaryClosure: {
      isClosed: { type: Boolean, default: false },
      reason: { type: String },
      reopenAt: { type: Date },
    },
    rating: { type: Number, default: 4.5, min: 0, max: 5, index: true },
    reviewCount: { type: Number, default: 0, min: 0 },
    estimatedDeliveryTime: { type: String, default: "25-35 min" },
    minOrderAmount: { type: Number, default: 149, min: 0 },
    deliveryFee: { type: Number, default: 39, min: 0 },
    priceTier: { type: Number, enum: [1, 2, 3], default: 2, index: true },
    isVegOnly: { type: Boolean, default: false },
    isOpen: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    approvalStatus: { type: String, enum: APPROVAL_STATUSES, default: "PENDING", index: true },
  },
  { timestamps: true },
);

restaurantSchema.index({ name: "text", description: "text", cuisines: "text", city: "text" });
restaurantSchema.index({ geoLocation: "2dsphere" });

export const Restaurant: Model<IRestaurant> =
  (mongoose.models.Restaurant as Model<IRestaurant>) || mongoose.model<IRestaurant>("Restaurant", restaurantSchema);
