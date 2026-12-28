import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IFoodCategory extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  image: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const foodCategorySchema = new Schema<IFoodCategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    image: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 300 },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const FoodCategory: Model<IFoodCategory> =
  (mongoose.models.FoodCategory as Model<IFoodCategory>) ||
  mongoose.model<IFoodCategory>("FoodCategory", foodCategorySchema);
