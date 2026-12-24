import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "../../../../../lib/order-store";
import { checkRateLimit, getClientKey } from "../../../../../lib/rate-limit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const limit = checkRateLimit(getClientKey(request, "tracking"), 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many tracking requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const { id } = await params;
  const orderId = id.trim().slice(0, 64);
  if (!orderId || !/^[A-Za-z0-9._:-]+$/.test(orderId)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 422 });
  }

  const order = getOrderById(orderId);
  const restaurantName = order?.restaurantName ?? "Mitti & Co.";
  const baseEta = order?.estimatedMinutes ?? 24;

  const lifecycle = [
    { status: "PAYMENT_CONFIRMED", label: "Order confirmed", detail: "Your order and payment are confirmed." },
    { status: "RESTAURANT_ACCEPTED", label: "Kitchen accepted", detail: `${restaurantName} is preparing your order.` },
    { status: "PREPARING", label: "Kitchen is cooking", detail: "Your meal is being freshly prepared." },
    { status: "OUT_FOR_DELIVERY", label: "On its way", detail: "Rohan has collected your order and is heading over." },
    { status: "DELIVERED", label: "Delivered", detail: "Your order has arrived. Enjoy every bite." },
  ];

  const rawStep = request.nextUrl.searchParams.get("step");
  const parsedStep = rawStep !== null && rawStep.trim() !== "" ? Number(rawStep) : 1;
  const safeStep = Number.isInteger(parsedStep) ? parsedStep : 1;
  const step = Math.max(0, Math.min(safeStep, lifecycle.length - 1));
  const remainingEta = Math.max(0, Math.round(baseEta * ((lifecycle.length - 1 - step) / (lifecycle.length - 1))));

  return NextResponse.json({
    data: {
      orderId,
      restaurantName,
      distanceKm: order?.distanceKm,
      current: lifecycle[step],
      timeline: lifecycle.map((event, index) => ({ ...event, complete: index <= step })),
      estimatedMinutes: remainingEta,
      courier: step >= 3 ? { name: "Rohan Singh", rating: 4.9, vehicle: "Bicycle" } : null,
    },
    simulated: true,
  });
}
