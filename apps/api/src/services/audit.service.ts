import { Request } from "express";
import { Types } from "mongoose";
import { AuditLog } from "../models/AuditLog";
import { logger } from "../config/logger";

export async function recordAuditLog(input: {
  req?: Request;
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    const actorId = input.actorId ?? input.req?.user?.id;
    const actorEmail = input.actorEmail ?? input.req?.user?.email ?? "system@foodiehub";
    const actorRole = input.actorRole ?? input.req?.user?.role ?? "SYSTEM";
    const ip =
      input.req?.headers["x-forwarded-for"]?.toString().split(",")[0]?.trim() ||
      input.req?.ip ||
      undefined;
    const userAgent = input.req?.headers["user-agent"]?.slice(0, 200);

    await AuditLog.create({
      actorId: actorId && Types.ObjectId.isValid(actorId) ? new Types.ObjectId(actorId) : undefined,
      actorEmail,
      actorRole,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      metadata: input.metadata,
      ip,
      userAgent,
    });
  } catch (err) {
    // Audit write failures must be logged without crashing business requests.
    logger.error({ err, action: input.action }, "Failed to persist audit log");
  }
}
