export type StoredOrder = {
  orderId: string;
  restaurantName: string;
  locationArea: string;
  distanceKm?: number;
  estimatedMinutes: number;
  total: number;
  status: string;
  source: "nest-api" | "next-demo-fallback";
  createdAt: string;
};

const MAX_ORDERS = 500;
const ordersById = new Map<string, StoredOrder>();
const ordersByIdempotency = new Map<string, StoredOrder>();

export function saveLocalOrder(order: StoredOrder, idempotencyKey: string): void {
  if (ordersById.size >= MAX_ORDERS) {
    const oldestId = ordersById.keys().next().value;
    if (oldestId !== undefined) ordersById.delete(oldestId);
  }
  if (ordersByIdempotency.size >= MAX_ORDERS) {
    const oldestKey = ordersByIdempotency.keys().next().value;
    if (oldestKey !== undefined) ordersByIdempotency.delete(oldestKey);
  }
  ordersById.set(order.orderId, order);
  ordersByIdempotency.set(idempotencyKey, order);
}

export function getOrderById(orderId: string): StoredOrder | undefined {
  return ordersById.get(orderId);
}

export function getOrderByIdempotencyKey(key: string): StoredOrder | undefined {
  return ordersByIdempotency.get(key);
}
