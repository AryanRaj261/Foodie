import mongoose, { Schema, Document, Model, Types } from "mongoose";

export const DELIVERY_STATUSES = ["ASSIGNED", "ACCEPTED", "REJECTED", "PICKED_UP", "DELIVERED", "FAILED"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface IDeliveryAssignment extends Document {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  partnerId: Types.ObjectId;
  restaurantId: Types.ObjectId;
  status: DeliveryStatus;
  payoutAmount: number;
  pickupAt?: Date;
  deliveredAt?: Date;
  failureReason?: string;
  locationConsentGranted: boolean;
  currentLocation?: { lat: number; lng: number; updatedAt: Date };
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryAssignmentSchema = new Schema<IDeliveryAssignment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, unique: true, index: true },
    partnerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
    status: { type: String, enum: DELIVERY_STATUSES, default: "ASSIGNED", index: true },
    payoutAmount: { type: Number, default: 55, min: 0 },
    pickupAt: { type: Date },
    deliveredAt: { type: Date },
    failureReason: { type: String, maxlength: 300 },
    locationConsentGranted: { type: Boolean, default: false },
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date },
    },
    notes: { type: String, maxlength: 300 },
  },
  { timestamps: true },
);

export const DeliveryAssignment: Model<IDeliveryAssignment> =
  (mongoose.models.DeliveryAssignment as Model<IDeliveryAssignment>) ||
  mongoose.model<IDeliveryAssignment>("DeliveryAssignment", deliveryAssignmentSchema);
