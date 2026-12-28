import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IFoodAddon {
  name: string;
  price: number;
}

export interface IFoodItem extends Document {
  _id: Types.ObjectId;
  restaurantId: Types.ObjectId;
  categoryId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  ingredients: string[];
  price: number;
  compareAtPrice?: number;
  images: string[];
  isVeg: boolean;
  isAvailable: boolean;
  trackInventory: boolean;
  stockCount: number;
  isBestSeller: boolean;
  isRecommended: boolean;
  spiceLevel: "MILD" | "MEDIUM" | "SPICY";
  preparationTime: number;
  rating: number;
  reviewCount: number;
  addons: IFoodAddon[];
  createdAt: Date;
  updatedAt: Date;
}

const foodItemSchema = new Schema<IFoodItem>(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "FoodCategory", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 800 },
    ingredients: { type: [String], default: [] },
    price: { type: Number, required: true, min: 1 },
    compareAtPrice: { type: Number, min: 0 },
    images: { type: [String], required: true, validate: [(v: string[]) => v.length > 0, "At least one image is required"] },
    isVeg: { type: Boolean, default: true, index: true },
    isAvailable: { type: Boolean, default: true, index: true },
    trackInventory: { type: Boolean, default: true },
    stockCount: { type: Number, default: 25, min: 0 },
    isBestSeller: { type: Boolean, default: false, index: true },
    isRecommended: { type: Boolean, default: false, index: true },
    spiceLevel: { type: String, enum: ["MILD", "MEDIUM", "SPICY"], default: "MEDIUM" },
    preparationTime: { type: Number, default: 20, min: 5, max: 120 },
    rating: { type: Number, default: 4.6, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    addons: [
      {
        name: { type: String, required: true, trim: true },
        price: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true },
);

foodItemSchema.index({ restaurantId: 1, slug: 1 }, { unique: true });
foodItemSchema.index({ restaurantId: 1, isAvailable: 1, isBestSeller: -1, rating: -1 });
foodItemSchema.index({ categoryId: 1, isAvailable: 1, price: 1 });
foodItemSchema.index({ name: "text", description: "text", ingredients: "text" });

export const FoodItem: Model<IFoodItem> =
  (mongoose.models.FoodItem as Model<IFoodItem>) || mongoose.model<IFoodItem>("FoodItem", foodItemSchema);
