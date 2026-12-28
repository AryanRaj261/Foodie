import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ICoupon extends Document {
  _id: Types.ObjectId;
  code: string;
  description: string;
  discountType: "PERCENT" | "FLAT";
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  firstOrderOnly: boolean;
  plusMembersOnly: boolean;
  applicableRestaurantIds: Types.ObjectId[];
  startsAt?: Date;
  expiresAt?: Date;
  usedBy: { userId: Types.ObjectId; count: number }[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    discountType: { type: String, enum: ["PERCENT", "FLAT"], required: true },
    value: { type: Number, required: true, min: 1 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    usageLimit: { type: Number, default: 1000, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    perUserLimit: { type: Number, default: 5, min: 1 },
    firstOrderOnly: { type: Boolean, default: false },
    plusMembersOnly: { type: Boolean, default: false },
    applicableRestaurantIds: [{ type: Schema.Types.ObjectId, ref: "Restaurant" }],
    startsAt: { type: Date },
    expiresAt: { type: Date },
    usedBy: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        count: { type: Number, default: 1 },
      },
    ],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const Coupon: Model<ICoupon> =
  (mongoose.models.Coupon as Model<ICoupon>) || mongoose.model<ICoupon>("Coupon", couponSchema);
