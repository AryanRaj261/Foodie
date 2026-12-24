import { NextResponse } from "next/server";
import { z } from "zod";
import { findDishById, isOutsideHomeHub, locateRestaurantsForCity, type RestaurantRecord } from "../../../lib/catalog";
import { estimateDeliveryMinutes, haversineDistanceKm, isValidCoordinates } from "../../../lib/geo";
import { getOrderByIdempotencyKey, saveLocalOrder } from "../../../lib/order-store";
import { calculateOrderPricing } from "../../../lib/pricing";
import { checkRateLimit, getClientKey } from "../../../lib/rate-limit";

const checkoutSchema = z.object({
  items: z.array(z.object({
    id: z.union([z.string(), z.number()]),
    qty: z.number().int().positive().max(50),
  })).min(1).max(30),
  address: z.string().trim().min(5).max(300),
  paymentMethod: z.string().trim().min(1).max(80),
  coupon: z.string().trim().max(40).optional(),
  tip: z.number().finite().nonnegative().max(2000).optional(),
  location: z.object({
    lat: z.number().finite(),
    lng: z.number().finite(),
    label: z.string().trim().max(120).optional(),
  }).optional(),
});

type OrderResponse = {
  orderId: string;
  status: string;
  restaurantName: string;
  estimatedMinutes: number;
  distanceKm?: number;
  total: number;
  source: "nest-api" | "next-demo-fallback";
};

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "orders"), 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout attempts. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Checkout requests must contain valid JSON." }, { status: 400 });
  }
  const parsed = checkoutSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid delivery address, payment method, and at least one item are required." },
      { status: 422 },
    );
  }
  const body = parsed.data;

  // Resolve authoritative dish prices & enforce single-restaurant cart server-side.
  const authoritativeItems: Array<{ id: number; name: string; price: number; qty: number; restaurant: string }> = [];
  let orderedRestaurant: RestaurantRecord | null = null;

  for (const item of body.items) {
    const match = findDishById(item.id);
    if (!match) {
      return NextResponse.json({ error: `Unknown menu item (${String(item.id)}). Refresh your bag and try again.` }, { status: 422 });
    }
    if (!orderedRestaurant) {
      orderedRestaurant = match.restaurant;
    } else if (orderedRestaurant.id !== match.restaurant.id) {
      return NextResponse.json(
        {
          error: `Please order from one kitchen at a time (${orderedRestaurant.name} and ${match.restaurant.name} are both in your bag).`,
        },
        { status: 422 },
      );
    }
    authoritativeItems.push({
      id: match.dish.id,
      name: match.dish.name,
      price: match.dish.price,
      qty: item.qty,
      restaurant: match.restaurant.name,
    });
  }

  if (!orderedRestaurant) {
    return NextResponse.json({ error: "Your bag is empty." }, { status: 422 });
  }

  let estimatedMinutes = orderedRestaurant.basePrepMinutes + 6;
  let distanceKm: number | undefined;
  if (body.location) {
    if (!isValidCoordinates(body.location.lat, body.location.lng)) {
      return NextResponse.json({ error: "Invalid delivery coordinates provided." }, { status: 422 });
    }
    if (isOutsideHomeHub(body.location)) {
      const localized = locateRestaurantsForCity(body.location, 25).find((r) => r.id === orderedRestaurant.id);
      distanceKm = localized?.distanceKm ?? 2.4;
      estimatedMinutes = localized?.estimatedMinutes ?? estimateDeliveryMinutes(distanceKm, orderedRestaurant.basePrepMinutes);
    } else {
      distanceKm = haversineDistanceKm(body.location, {
        lat: orderedRestaurant.lat,
        lng: orderedRestaurant.lng,
      });
      if (distanceKm > orderedRestaurant.deliveryRadiusKm) {
        return NextResponse.json(
          {
            error: `${orderedRestaurant.name} delivers within ${orderedRestaurant.deliveryRadiusKm} km (${distanceKm} km away from your selected location). Choose a closer kitchen or update your delivery address.`,
          },
          { status: 422 },
        );
      }
      estimatedMinutes = estimateDeliveryMinutes(distanceKm, orderedRestaurant.basePrepMinutes);
    }
  }

  const pricing = calculateOrderPricing(authoritativeItems, body.coupon ?? "", body.tip ?? 0);
  const rawIdemKey = request.headers.get("idempotency-key")?.trim() ?? "";
  const idempotencyKey =
    rawIdemKey && rawIdemKey.length <= 128 && /^[A-Za-z0-9._:-]+$/.test(rawIdemKey)
      ? rawIdemKey
      : crypto.randomUUID();
  const replay = getOrderByIdempotencyKey(idempotencyKey);
  if (replay) {
    return NextResponse.json({
      orderId: replay.orderId,
      status: replay.status,
      restaurantName: replay.restaurantName,
      estimatedMinutes: replay.estimatedMinutes,
      distanceKm: replay.distanceKm,
      total: replay.total,
      source: replay.source,
      replayed: true,
    });
  }

  const locationArea = body.location?.label || "Bhubaneswar";
  const upstream = process.env.FOODIE_API_URL;
  if (upstream) {
    try {
      const response = await fetch(upstream, {
        method: "POST",
        headers: { "Content-Type": "application/json", "idempotency-key": idempotencyKey },
        body: JSON.stringify({
          items: authoritativeItems,
          restaurantId: orderedRestaurant.name,
          totalMinor: Math.round(pricing.total * 100),
          idempotencyKey,
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        const payload = await response.json();
        const order: OrderResponse = {
          orderId: payload.data.id,
          status: payload.data.status,
          restaurantName: orderedRestaurant.name,
          estimatedMinutes,
          distanceKm,
          total: pricing.total,
          source: "nest-api",
        };
        saveLocalOrder(
          {
            orderId: order.orderId,
            restaurantName: orderedRestaurant.name,
            locationArea,
            distanceKm,
            estimatedMinutes,
            total: pricing.total,
            status: order.status,
            source: order.source,
            createdAt: new Date().toISOString(),
          },
          idempotencyKey,
        );
        return NextResponse.json(order, { status: 201 });
      }
    } catch {
      // The demo fallback remains available when the optional local API is offline.
    }
  }

  const order: OrderResponse = {
    orderId: `FD-${String(Date.now()).slice(-6)}`,
    status: body.paymentMethod === "Cash on delivery" ? "RESTAURANT_ACCEPTED" : "PAYMENT_CONFIRMED",
    restaurantName: orderedRestaurant.name,
    estimatedMinutes,
    distanceKm,
    total: pricing.total,
    source: "next-demo-fallback",
  };
  saveLocalOrder(
    {
      orderId: order.orderId,
      restaurantName: orderedRestaurant.name,
      locationArea,
      distanceKm,
      estimatedMinutes,
      total: pricing.total,
      status: order.status,
      source: order.source,
      createdAt: new Date().toISOString(),
    },
    idempotencyKey,
  );
  return NextResponse.json(order, { status: 201 });
}
