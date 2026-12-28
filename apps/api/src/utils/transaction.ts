import mongoose, { ClientSession } from "mongoose";

/**
 * Executes `fn` inside a MongoDB ACID transaction when connected to a replica set
 * (e.g. MongoDB Atlas / production). On standalone single-node MongoDB (such as
 * local dev or mongodb-memory-server), runs without session transactions while
 * allowing callers to execute compensating rollbacks on error.
 */
export async function withTransaction<T>(
  fn: (session: ClientSession | null) => Promise<T>,
): Promise<T> {
  const client = mongoose.connection.getClient?.();
  // Detect replica set / mongos topology safely.
  const topologyType = (client as unknown as { topology?: { description?: { type?: string } } })
    ?.topology?.description?.type;
  const supportsTransactions =
    topologyType === "ReplicaSetWithPrimary" ||
    topologyType === "ReplicaSetNoPrimary" ||
    topologyType === "Sharded";

  if (!supportsTransactions) {
    return fn(null);
  }

  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
