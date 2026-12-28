import mongoose, { Schema, Document, Model, Types } from "mongoose";
import { ORDER_STATUSES, type OrderStatus } from "../services/orderStateMachine";

export { ORDER_STATUSES, type OrderStatus };

export const PAYMENT_METHODS = ["RAZORPAY", "STRIPE", "COD"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "REFUND_PENDING", "REFUNDED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface IOrderItem {
  foodItemId: Types.ObjectId;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  selectedAddons: { name: string; price: number }[];
  lineTotal: number;
}

export interface IOrder extends Document {
  _id: Types.ObjectId;
  orderNumber: string;
  orderGroupId?: string;
  invoiceNumber: string;
  customerId: Types.ObjectId;
  restaurantId: Types.ObjectId;
  deliveryPartnerId?: Types.ObjectId;
  items: IOrderItem[];
  addressSnapshot: {
    label: string;
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  };
  deliveryInstructions?: string;
  isScheduled: boolean;
  scheduledFor?: Date;
  estimatedPrepMinutes?: number;
  estimatedDeliveryAt?: Date;
  pricingSnapshot?: {
    lockedAt: Date;
    currency: string;
    subtotal: number;
    couponDiscount: number;
    loyaltyDiscount: number;
    deliveryFee: number;
    tax: number;
    platformFee: number;
    total: number;
  };
  cancellationWindowExpiresAt?: Date;
  cancelReason?: string;
  cancelledBy?: string;
  isFavoriteOrder: boolean;
  subtotal: number;
  discount: number;
  loyaltyPointsRedeemed: number;
  loyaltyDiscount: number;
  loyaltyPointsEarned: number;
  deliveryFee: number;
  tax: number;
  gstBreakdown: {
    cgst: number;
    sgst: number;
    ratePercent: number;
    sacCode: string;
    supplierGstin: string;
  };
  platformFee: number;
  total: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; timestamp: Date; note?: string }[];
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    orderGroupId: { type: String, index: true },
    invoiceNumber: { type: String, required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    deliveryPartnerId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    items: [
      {
        foodItemId: { type: Schema.Types.ObjectId, ref: "FoodItem", required: true },
        name: { type: String, required: true },
        image: { type: String, required: true },
        unitPrice: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        selectedAddons: [{ name: String, price: Number }],
        lineTotal: { type: Number, required: true },
      },
    ],
    addressSnapshot: {
      label: { type: String, required: true },
      recipientName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: { type: String },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
    },
    deliveryInstructions: { type: String, maxlength: 300 },
    isScheduled: { type: Boolean, default: false },
    scheduledFor: { type: Date },
    estimatedPrepMinutes: { type: Number, default: 20 },
    estimatedDeliveryAt: { type: Date },
    pricingSnapshot: {
      lockedAt: { type: Date, immutable: true },
      currency: { type: String, default: "INR", immutable: true },
      subtotal: { type: Number, immutable: true },
      couponDiscount: { type: Number, immutable: true },
      loyaltyDiscount: { type: Number, immutable: true },
      deliveryFee: { type: Number, immutable: true },
      tax: { type: Number, immutable: true },
      platformFee: { type: Number, immutable: true },
      total: { type: Number, immutable: true },
    },
    cancellationWindowExpiresAt: { type: Date },
    cancelReason: { type: String, maxlength: 300 },
    cancelledBy: { type: String },
    isFavoriteOrder: { type: Boolean, default: false },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    loyaltyPointsRedeemed: { type: Number, default: 0, min: 0 },
    loyaltyDiscount: { type: Number, default: 0, min: 0 },
    loyaltyPointsEarned: { type: Number, default: 0, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    gstBreakdown: {
      cgst: { type: Number, default: 0 },
      sgst: { type: Number, default: 0 },
      ratePercent: { type: Number, default: 5 },
      sacCode: { type: String, default: "996331" },
      supplierGstin: { type: String, default: "29AABCF1234K1Z5" },
    },
    platformFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    couponCode: { type: String },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "PENDING", index: true },
    status: { type: String, enum: ORDER_STATUSES, default: "ORDER_PLACED", index: true },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES, required: true },
        timestamp: { type: Date, default: Date.now },
        note: { type: String },
      },
    ],
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ restaurantId: 1, status: 1, createdAt: -1 });
orderSchema.index({ deliveryPartnerId: 1, status: 1, createdAt: -1 });

export const Order: Model<IOrder> =
  (mongoose.models.Order as Model<IOrder>) || mongoose.model<IOrder>("Order", orderSchema);
