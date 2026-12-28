import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFeatureFlag extends Document {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number; // 0..100 deterministic rollout bucket
  allowedRoles: string[];
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const featureFlagSchema = new Schema<IFeatureFlag>(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
    rolloutPercentage: { type: Number, default: 100, min: 0, max: 100 },
    allowedRoles: { type: [String], default: [] },
    updatedBy: { type: String },
  },
  { timestamps: true },
);

export const FeatureFlag: Model<IFeatureFlag> =
  (mongoose.models.FeatureFlag as Model<IFeatureFlag>) ||
  mongoose.model<IFeatureFlag>("FeatureFlag", featureFlagSchema);
