import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { env } from "./env";
import { logger } from "./logger";

let memoryServer: MongoMemoryServer | null = null;
let connectedUri: string | null = null;

export async function connectDatabase(): Promise<{ uri: string; isInMemory: boolean }> {
  if (mongoose.connection.readyState === 1 && connectedUri) {
    return { uri: connectedUri, isInMemory: Boolean(memoryServer) };
  }

  let uri = env.MONGODB_URI;
  let isInMemory = false;

  if (!uri || env.USE_MEMORY_DB === "true") {
    if (env.isProd) {
      throw new Error("MONGODB_URI is required in production.");
    }
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: "foodiehub" },
    });
    uri = memoryServer.getUri();
    isInMemory = true;
    logger.info({ uri }, "Started mongodb-memory-server for local development/testing");
  }

  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    autoIndex: true,
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
  });
  connectedUri = uri;
  logger.info({ isInMemory, db: mongoose.connection.name }, "MongoDB connected");
  return { uri, isInMemory };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectedUri = null;
}

export function getDatabaseHealth(): { connected: boolean; mode: "mongodb" | "memory-server" | "disconnected" } {
  const connected = mongoose.connection.readyState === 1;
  if (!connected) return { connected: false, mode: "disconnected" };
  return { connected: true, mode: memoryServer ? "memory-server" : "mongodb" };
}
