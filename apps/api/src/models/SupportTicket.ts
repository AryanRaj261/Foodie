import mongoose, { Schema, Document, Model, Types } from "mongoose";

export const TICKET_CATEGORIES = [
  "ORDER_ISSUE",
  "MISSING_ITEM",
  "LATE_DELIVERY",
  "PAYMENT_REFUND",
  "ACCOUNT",
  "OTHER",
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface ITicketMessage {
  senderId?: Types.ObjectId;
  senderRole: string;
  senderName: string;
  body: string;
  createdAt: Date;
}

export interface ISupportTicket extends Document {
  _id: Types.ObjectId;
  ticketNumber: string;
  userId: Types.ObjectId;
  orderId?: Types.ObjectId;
  category: TicketCategory;
  priority: "LOW" | "MEDIUM" | "HIGH";
  subject: string;
  description: string;
  status: TicketStatus;
  messages: ITicketMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", index: true },
    category: { type: String, enum: TICKET_CATEGORIES, default: "ORDER_ISSUE" },
    priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM" },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: TICKET_STATUSES, default: "OPEN", index: true },
    messages: [
      {
        senderId: { type: Schema.Types.ObjectId, ref: "User" },
        senderRole: { type: String, required: true },
        senderName: { type: String, required: true },
        body: { type: String, required: true, maxlength: 1200 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

export const SupportTicket: Model<ISupportTicket> =
  (mongoose.models.SupportTicket as Model<ISupportTicket>) ||
  mongoose.model<ISupportTicket>("SupportTicket", supportTicketSchema);
