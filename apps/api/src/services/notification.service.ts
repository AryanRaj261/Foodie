import { Types } from "mongoose";
import { Notification } from "../models/Notification";
import { User } from "../models/User";
import { realtime } from "./socket.service";
import { enqueueJob, registerJobHandler } from "./jobQueue.service";

registerJobHandler("SEND_NOTIFICATION", async (payload) => {
  const userId = String(payload.userId);
  const type = (payload.type as "ORDER" | "DELIVERY" | "PROMO" | "SYSTEM") ?? "ORDER";

  // Respect customer notification preferences (never block critical SYSTEM notices)
  if (type === "PROMO" || type === "ORDER" || type === "DELIVERY") {
    const user = await User.findById(userId).select("notificationPreferences").lean();
    if (type === "PROMO" && user?.notificationPreferences?.promotions === false) return;
    if ((type === "ORDER" || type === "DELIVERY") && user?.notificationPreferences?.orderUpdates === false) return;
  }

  const doc = await Notification.create({
    userId: new Types.ObjectId(userId),
    title: String(payload.title),
    message: String(payload.message),
    type,
    orderId: payload.orderId ? new Types.ObjectId(String(payload.orderId)) : undefined,
  });

  realtime.emitNotification(userId, {
    id: doc._id.toString(),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    orderId: doc.orderId?.toString(),
    createdAt: doc.createdAt,
  });
});

/**
 * Queues a notification through the durable notification queue with automatic retry.
 */
export async function createNotification(input: {
  userId: string | Types.ObjectId;
  title: string;
  message: string;
  type?: "ORDER" | "DELIVERY" | "PROMO" | "SYSTEM";
  orderId?: string | Types.ObjectId;
  idempotencyKey?: string;
}) {
  const userId = input.userId.toString();
  await enqueueJob({
    type: "SEND_NOTIFICATION",
    idempotencyKey: input.idempotencyKey,
    payload: {
      userId,
      title: input.title,
      message: input.message,
      type: input.type ?? "ORDER",
      orderId: input.orderId?.toString(),
    },
    runImmediately: true,
  });
}
