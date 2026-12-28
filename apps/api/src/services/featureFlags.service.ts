import crypto from "node:crypto";
import { FeatureFlag, type IFeatureFlag } from "../models/FeatureFlag";
import { cache } from "../config/redis";

export const DEFAULT_FEATURE_FLAGS: Array<{
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  rolloutPercentage: number;
}> = [
  {
    key: "multi_restaurant_cart",
    name: "Multi-Restaurant Cart",
    description: "Allow combining dishes from up to 3 kitchens in a single checkout",
    enabled: true,
    rolloutPercentage: 100,
  },
  {
    key: "scheduled_orders",
    name: "Scheduled Orders",
    description: "Allow customers to schedule deliveries up to 7 days in advance",
    enabled: true,
    rolloutPercentage: 100,
  },
  {
    key: "loyalty_program",
    name: "Loyalty & FoodieHub Plus",
    description: "Points earning, redemption, referrals, and FoodieHub Plus membership",
    enabled: true,
    rolloutPercentage: 100,
  },
  {
    key: "smart_recommendations",
    name: "Smart Recommendations",
    description: "Personalized dish ranking based on order history and category affinity",
    enabled: true,
    rolloutPercentage: 100,
  },
  {
    key: "nearby_geosearch",
    name: "Geospatial Nearby Search",
    description: "2dsphere coordinate radius discovery for nearby kitchens",
    enabled: true,
    rolloutPercentage: 100,
  },
];

export async function ensureDefaultFeatureFlags() {
  for (const flag of DEFAULT_FEATURE_FLAGS) {
    await FeatureFlag.updateOne(
      { key: flag.key },
      { $setOnInsert: flag },
      { upsert: true },
    );
  }
}

function deterministicBucket(seed: string): number {
  const hash = crypto.createHash("sha256").update(seed).digest();
  return hash.readUInt16BE(0) % 100;
}

export function evaluateFlag(
  flag: Pick<IFeatureFlag, "key" | "enabled" | "rolloutPercentage" | "allowedRoles">,
  ctx?: { userId?: string; role?: string },
): boolean {
  if (!flag.enabled) return false;
  if (flag.allowedRoles && flag.allowedRoles.length > 0 && ctx?.role) {
    if (!flag.allowedRoles.includes(ctx.role)) return false;
  }
  if (flag.rolloutPercentage >= 100) return true;
  if (flag.rolloutPercentage <= 0) return false;
  const bucket = deterministicBucket(`${flag.key}:${ctx?.userId ?? "anonymous"}`);
  return bucket < flag.rolloutPercentage;
}

export async function listEvaluatedFeatureFlags(ctx?: { userId?: string; role?: string }) {
  const cached = await cache.get<IFeatureFlag[]>("feature_flags:all");
  const flags = cached ?? (await FeatureFlag.find().sort({ key: 1 }).lean());
  if (!cached) await cache.set("feature_flags:all", flags, 30);

  const map: Record<string, boolean> = {};
  for (const f of flags) {
    map[f.key] = evaluateFlag(f, ctx);
  }
  return { flags, evaluated: map };
}

export async function isFeatureEnabled(key: string, ctx?: { userId?: string; role?: string }): Promise<boolean> {
  const { evaluated } = await listEvaluatedFeatureFlags(ctx);
  return evaluated[key] ?? false;
}

export async function updateFeatureFlag(
  key: string,
  patch: Partial<Pick<IFeatureFlag, "enabled" | "rolloutPercentage" | "allowedRoles" | "description">>,
  updatedBy: string,
) {
  const updated = await FeatureFlag.findOneAndUpdate(
    { key: key.toLowerCase() },
    { $set: { ...patch, updatedBy } },
    { new: true },
  );
  await cache.invalidatePrefix("feature_flags:");
  return updated;
}
