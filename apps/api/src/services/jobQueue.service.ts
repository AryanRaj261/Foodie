import { Queue, Worker } from "bullmq";
import { BackgroundJob, type IBackgroundJob, type JobType } from "../models/BackgroundJob";
import { env } from "../config/env";
import { logger } from "../config/logger";

type JobHandler = (payload: Record<string, unknown>) => Promise<void>;

const handlers = new Map<JobType, JobHandler>();
let pollTimer: NodeJS.Timeout | null = null;
let isPolling = false;
let bullQueue: Queue | null = null;
let bullWorker: Worker | null = null;

function getBullConnectionOptions() {
  if (!env.REDIS_URL || env.isTest) return null;
  try {
    const parsed = new URL(env.REDIS_URL);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 6379),
      password: parsed.password || undefined,
      username: parsed.username || undefined,
      maxRetriesPerRequest: null,
    };
  } catch {
    return null;
  }
}

export function registerJobHandler(type: JobType, handler: JobHandler) {
  handlers.set(type, handler);
}

/**
 * Enqueues a background job.
 * - Uses BullMQ on Redis when REDIS_URL is configured (distributed worker pool + exponential backoff).
 * - Falls back seamlessly to MongoDB-backed durable BackgroundJob queue when running without Redis.
 */
export async function enqueueJob(input: {
  type: JobType;
  payload: Record<string, unknown>;
  idempotencyKey?: string;
  maxAttempts?: number;
  runImmediately?: boolean;
}): Promise<IBackgroundJob | null> {
  if (bullQueue) {
    try {
      await bullQueue.add(input.type, input.payload, {
        jobId: input.idempotencyKey,
        attempts: input.maxAttempts ?? 4,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 500,
        removeOnFail: 200,
      });
      return null;
    } catch (err) {
      logger.warn({ err, type: input.type }, "BullMQ enqueue failed; falling back to MongoDB durable queue");
    }
  }

  if (input.idempotencyKey) {
    const existing = await BackgroundJob.findOne({ idempotencyKey: input.idempotencyKey });
    if (existing) return existing;
  }

  const job = await BackgroundJob.create({
    type: input.type,
    payload: input.payload,
    idempotencyKey: input.idempotencyKey,
    maxAttempts: input.maxAttempts ?? 4,
    status: "PENDING",
    nextRunAt: new Date(),
  });

  if (input.runImmediately !== false) {
    await executeJob(job._id.toString());
  }
  return job;
}

export async function executeJob(jobId: string): Promise<boolean> {
  const job = await BackgroundJob.findOneAndUpdate(
    { _id: jobId, status: { $in: ["PENDING", "FAILED"] } },
    { $set: { status: "PROCESSING" }, $inc: { attempts: 1 } },
    { new: true },
  );
  if (!job) return false;

  const handler = handlers.get(job.type);
  if (!handler) {
    job.status = "DEAD_LETTER";
    job.lastError = `No handler registered for job type ${job.type}`;
    await job.save();
    return false;
  }

  try {
    await handler(job.payload);
    job.status = "COMPLETED";
    job.completedAt = new Date();
    job.lastError = undefined;
    await job.save();
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    job.lastError = message;
    if (job.attempts >= job.maxAttempts) {
      job.status = "DEAD_LETTER";
      logger.error({ jobId: job._id, type: job.type, attempts: job.attempts, err: message }, "Job moved to dead-letter queue");
    } else {
      const delayMs = Math.pow(4, job.attempts) * 500;
      job.status = "FAILED";
      job.nextRunAt = new Date(Date.now() + delayMs);
      logger.warn({ jobId: job._id, type: job.type, attempts: job.attempts, retryInMs: delayMs }, "Job failed; scheduled retry");
    }
    await job.save();
    return false;
  }
}

export async function processDueJobs(limit = 20): Promise<number> {
  if (isPolling) return 0;
  isPolling = true;
  let processed = 0;
  try {
    const due = await BackgroundJob.find({
      status: { $in: ["PENDING", "FAILED"] },
      nextRunAt: { $lte: new Date() },
    })
      .sort({ nextRunAt: 1 })
      .limit(limit)
      .select("_id")
      .lean();

    for (const item of due) {
      await executeJob(item._id.toString());
      processed += 1;
    }
  } catch (err) {
    logger.error({ err }, "Background job poll error");
  } finally {
    isPolling = false;
  }
  return processed;
}

export function startJobWorker(intervalMs = 5000) {
  const bullConn = getBullConnectionOptions();
  if (bullConn && !bullQueue) {
    bullQueue = new Queue("foodiehub-jobs", { connection: bullConn });
    bullWorker = new Worker(
      "foodiehub-jobs",
      async (job) => {
        const handler = handlers.get(job.name as JobType);
        if (!handler) throw new Error(`Unknown job handler ${job.name}`);
        await handler(job.data as Record<string, unknown>);
      },
      { connection: bullConn, concurrency: 5 },
    );
    bullWorker.on("failed", (job, err) => {
      logger.error({ jobId: job?.id, type: job?.name, err: err.message }, "BullMQ job failed");
    });
    logger.info("BullMQ Redis worker started");
  }

  if (!pollTimer) {
    pollTimer = setInterval(() => {
      void processDueJobs();
    }, intervalMs);
    pollTimer.unref?.();
  }
}

export async function stopJobWorker() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  if (bullWorker) {
    await bullWorker.close().catch(() => undefined);
    bullWorker = null;
  }
  if (bullQueue) {
    await bullQueue.close().catch(() => undefined);
    bullQueue = null;
  }
}

export async function getQueueHealth() {
  const [pending, failed, deadLetter, completed] = await Promise.all([
    BackgroundJob.countDocuments({ status: "PENDING" }),
    BackgroundJob.countDocuments({ status: "FAILED" }),
    BackgroundJob.countDocuments({ status: "DEAD_LETTER" }),
    BackgroundJob.countDocuments({ status: "COMPLETED" }),
  ]);
  return {
    engine: bullQueue ? "bullmq-redis" : "mongodb-durable",
    pending,
    failed,
    deadLetter,
    completed,
  };
}
