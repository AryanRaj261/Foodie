import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface ICartAddon {
  name: string;
  price: number;
}

export interface ICartItem {
  _id?: Types.ObjectId;
  foodItemId: Types.ObjectId;
  restaurantId: Types.ObjectId;
  restaurantName: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  isVeg: boolean;
  selectedAddons: ICartAddon[];
}

export interface ICart extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  restaurantId?: Types.ObjectId;
  items: ICartItem[];
  couponCode?: string;
  updatedAt: Date;
}

const cartSchema = new Schema<ICart>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant" },
    items: [
      {
        foodItemId: { type: Schema.Types.ObjectId, ref: "FoodItem", required: true },
        restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
        restaurantName: { type: String, default: "" },
        name: { type: String, required: true },
        image: { type: String, required: true },
        unitPrice: { type: Number, required: true, min: 0 },
        quantity: { type: Number, required: true, min: 1, max: 50 },
        isVeg: { type: Boolean, default: true },
        selectedAddons: [
          {
            name: { type: String, required: true },
            price: { type: Number, required: true, min: 0 },
          },
        ],
      },
    ],
    couponCode: { type: String, uppercase: true, trim: true },
  },
  { timestamps: true },
);

export const Cart: Model<ICart> =
  (mongoose.models.Cart as Model<ICart>) || mongoose.model<ICart>("Cart", cartSchema);
