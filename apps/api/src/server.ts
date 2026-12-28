import http from "node:http";
import { createApp } from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { initSocketServer } from "./services/socket.service";
import { startJobWorker, stopJobWorker } from "./services/jobQueue.service";
import { seedDatabaseIfEmpty } from "./seed/seed";
import { Restaurant } from "./models/Restaurant";

async function start() {
  const { isInMemory } = await connectDatabase();
  if ((env.SEED_ON_BOOT === "true" && !env.isProd) || isInMemory) {
    await seedDatabaseIfEmpty();
  }
  await Restaurant.createIndexes();

  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);
  startJobWorker(5000);

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, docs: `${env.API_URL}/api/docs` }, "FoodieHub API listening");
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Graceful shutdown started");
    await stopJobWorker();
    const forceTimer = setTimeout(() => process.exit(0), 5000);
    forceTimer.unref();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    server.closeAllConnections?.();
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

start().catch((err) => {
  logger.fatal({ err }, "Failed to start FoodieHub API");
  process.exit(1);
});
