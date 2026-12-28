import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface INotification extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  title: string;
  message: string;
  type: "ORDER" | "DELIVERY" | "PROMO" | "SYSTEM";
  orderId?: Types.ObjectId;
  read: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 500 },
    type: { type: String, enum: ["ORDER", "DELIVERY", "PROMO", "SYSTEM"], default: "ORDER" },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ||
  mongoose.model<INotification>("Notification", notificationSchema);

export interface IPromoBanner extends Document {
  _id: Types.ObjectId;
  title: string;
  subtitle: string;
  badge: string;
  couponCode?: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  isActive: boolean;
  sortOrder: number;
}

const promoBannerSchema = new Schema<IPromoBanner>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subtitle: { type: String, required: true, trim: true, maxlength: 260 },
    badge: { type: String, required: true, trim: true, maxlength: 40 },
    couponCode: { type: String, uppercase: true, trim: true },
    image: { type: String, required: true },
    ctaLabel: { type: String, default: "Order now" },
    ctaHref: { type: String, default: "/restaurants" },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const PromoBanner: Model<IPromoBanner> =
  (mongoose.models.PromoBanner as Model<IPromoBanner>) ||
  mongoose.model<IPromoBanner>("PromoBanner", promoBannerSchema);

export interface INewsletterSubscriber extends Document {
  _id: Types.ObjectId;
  email: string;
  createdAt: Date;
}

const newsletterSchema = new Schema<INewsletterSubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true },
);

export const NewsletterSubscriber: Model<INewsletterSubscriber> =
  (mongoose.models.NewsletterSubscriber as Model<INewsletterSubscriber>) ||
  mongoose.model<INewsletterSubscriber>("NewsletterSubscriber", newsletterSchema);
