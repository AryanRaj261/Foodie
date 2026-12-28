import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ILoyaltyTransaction extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  orderId?: Types.ObjectId;
  type: "EARN" | "REDEEM" | "REFERRAL_BONUS" | "MEMBERSHIP_BONUS" | "ADJUSTMENT";
  points: number; // positive for earn, negative for redeem
  description: string;
  createdAt: Date;
}

const loyaltyTransactionSchema = new Schema<ILoyaltyTransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    type: {
      type: String,
      enum: ["EARN", "REDEEM", "REFERRAL_BONUS", "MEMBERSHIP_BONUS", "ADJUSTMENT"],
      required: true,
    },
    points: { type: Number, required: true },
    description: { type: String, required: true, maxlength: 240 },
  },
  { timestamps: true },
);

export const LoyaltyTransaction: Model<ILoyaltyTransaction> =
  (mongoose.models.LoyaltyTransaction as Model<ILoyaltyTransaction>) ||
  mongoose.model<ILoyaltyTransaction>("LoyaltyTransaction", loyaltyTransactionSchema);
