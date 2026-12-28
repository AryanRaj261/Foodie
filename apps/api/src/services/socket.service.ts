import { Server as HttpServer } from "node:http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { Types } from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { verifyAccessToken } from "../utils/jwt";
import { Order } from "../models/Order";
import { Restaurant } from "../models/Restaurant";
import { User, type UserRole } from "../models/User";

let ioInstance: SocketIOServer | null = null;

type SocketUser = { id: string; role: UserRole; email: string };

function parseCookieHeader(header?: string): Record<string, string> {
  if (!header) return {};
  const map: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return map;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  // Authenticate every socket connection via HttpOnly cookie or handshake token,
  // verifying live account status and tokenVersion against MongoDB.
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers.cookie);
      const token =
        (socket.handshake.auth?.token as string | undefined) ||
        cookies.fh_access_token ||
        (socket.handshake.headers.authorization?.startsWith("Bearer ")
          ? socket.handshake.headers.authorization.slice(7)
          : undefined);
      if (!token) return next(new Error("Authentication required for real-time updates"));

      const payload = verifyAccessToken(token);
      if (!Types.ObjectId.isValid(payload.sub)) {
        return next(new Error("Invalid socket subject"));
      }
      const dbUser = await User.findById(payload.sub).select("email role isActive tokenVersion").lean();
      if (!dbUser || !dbUser.isActive || dbUser.tokenVersion !== payload.tokenVersion) {
        return next(new Error("Session has been revoked or account is inactive"));
      }

      (socket as Socket & { user?: SocketUser }).user = {
        id: dbUser._id.toString(),
        role: dbUser.role,
        email: dbUser.email,
      };
      return next();
    } catch {
      return next(new Error("Invalid or expired socket token"));
    }
  });

  io.on("connection", (socket) => {
    const user = (socket as Socket & { user?: SocketUser }).user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    // Personal room for notifications & delivery partner offers.
    socket.join(`user:${user.id}`);
    if (user.role === "ADMIN") socket.join("admin:overview");
    if (user.role === "DELIVERY_PARTNER") socket.join("delivery:partners");

    socket.on("order:join", async (orderId: string) => {
      try {
        if (typeof orderId !== "string" || !Types.ObjectId.isValid(orderId)) {
          socket.emit("error", { message: "Invalid order identifier" });
          return;
        }
        const order = await Order.findById(orderId).select("customerId restaurantId deliveryPartnerId").lean();
        if (!order) return;

        const isCustomer = order.customerId.toString() === user.id;
        const isPartner = order.deliveryPartnerId?.toString() === user.id;
        let isOwner = false;
        if (user.role === "RESTAURANT_OWNER") {
          const owned = await Restaurant.exists({ _id: order.restaurantId, ownerId: user.id });
          isOwner = Boolean(owned);
        }

        if (isCustomer || isPartner || isOwner || user.role === "ADMIN") {
          socket.join(`order:${orderId}`);
          socket.emit("order:joined", { orderId });
        } else {
          socket.emit("error", { message: "Not authorized to watch this order" });
        }
      } catch (err) {
        logger.warn({ err, orderId, userId: user.id }, "Socket order:join failed");
        socket.emit("error", { message: "Unable to join order room" });
      }
    });

    socket.on("restaurant:join", async (restaurantId: string) => {
      try {
        if (typeof restaurantId !== "string" || !Types.ObjectId.isValid(restaurantId)) {
          socket.emit("error", { message: "Invalid restaurant identifier" });
          return;
        }
        if (user.role === "ADMIN") {
          socket.join(`restaurant:${restaurantId}`);
          return;
        }
        if (user.role === "RESTAURANT_OWNER") {
          const owned = await Restaurant.exists({ _id: restaurantId, ownerId: user.id });
          if (owned) socket.join(`restaurant:${restaurantId}`);
        }
      } catch (err) {
        logger.warn({ err, restaurantId, userId: user.id }, "Socket restaurant:join failed");
      }
    });

    socket.on("disconnect", () => {
      logger.debug({ userId: user.id }, "Socket disconnected");
    });
  });

  ioInstance = io;
  return io;
}

export const realtime = {
  emitOrderUpdate(orderId: string, payload: Record<string, unknown>) {
    ioInstance?.to(`order:${orderId}`).emit("order:status", { orderId, ...payload });
    ioInstance?.to("admin:overview").emit("order:status", { orderId, ...payload });
  },
  emitRestaurantOrder(restaurantId: string, payload: Record<string, unknown>) {
    ioInstance?.to(`restaurant:${restaurantId}`).emit("restaurant:new-order", payload);
  },
  emitDeliveryAssignment(partnerId: string, payload: Record<string, unknown>) {
    ioInstance?.to(`user:${partnerId}`).emit("delivery:assigned", payload);
  },
  emitNotification(userId: string, payload: Record<string, unknown>) {
    ioInstance?.to(`user:${userId}`).emit("notification:new", payload);
  },
};
