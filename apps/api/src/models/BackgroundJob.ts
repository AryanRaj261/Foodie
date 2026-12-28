import mongoose, { Schema, Document, Model } from "mongoose";

export const JOB_TYPES = [
  "SEND_NOTIFICATION",
  "PROCESS_REFUND_COMPENSATION",
  "AWARD_LOYALTY_POINTS",
  "RELEASE_EXPIRED_ORDER",
] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const JOB_STATUSES = ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "DEAD_LETTER"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export interface IBackgroundJob extends Document {
  type: JobType;
  idempotencyKey?: string;
  payload: Record<string, unknown>;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  nextRunAt: Date;
  lastError?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const backgroundJobSchema = new Schema<IBackgroundJob>(
  {
    type: { type: String, enum: JOB_TYPES, required: true, index: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: JOB_STATUSES, default: "PENDING", index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 4 },
    nextRunAt: { type: Date, default: Date.now, index: true },
    lastError: { type: String },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

backgroundJobSchema.index({ status: 1, nextRunAt: 1 });

export const BackgroundJob: Model<IBackgroundJob> =
  (mongoose.models.BackgroundJob as Model<IBackgroundJob>) ||
  mongoose.model<IBackgroundJob>("BackgroundJob", backgroundJobSchema);
