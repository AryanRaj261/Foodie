import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IPayment extends Document {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  userId: Types.ObjectId;
  gateway: "RAZORPAY" | "STRIPE" | "COD";
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  amount: number;
  currency: string;
  status: "CREATED" | "VERIFIED" | "FAILED" | "REFUNDED";
  failureReason?: string;
  refundId?: string;
  refundAmount?: number;
  refundReason?: string;
  idempotencyKey?: string;
  webhookEvents: string[];
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    gateway: { type: String, enum: ["RAZORPAY", "STRIPE", "COD"], required: true },
    gatewayOrderId: { type: String, index: true },
    gatewayPaymentId: { type: String, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    status: { type: String, enum: ["CREATED", "VERIFIED", "FAILED", "REFUNDED"], default: "CREATED", index: true },
    failureReason: { type: String },
    refundId: { type: String },
    refundAmount: { type: Number },
    refundReason: { type: String },
    idempotencyKey: { type: String, unique: true, sparse: true },
    webhookEvents: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const Payment: Model<IPayment> =
  (mongoose.models.Payment as Model<IPayment>) || mongoose.model<IPayment>("Payment", paymentSchema);
