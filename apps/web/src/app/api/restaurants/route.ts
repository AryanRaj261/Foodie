import { NextRequest, NextResponse } from "next/server";
import { isOutsideHomeHub, locateRestaurantsForCity } from "../../../lib/catalog";
import { DEFAULT_LOCATION, isValidCoordinates } from "../../../lib/geo";
import { checkRateLimit, getClientKey } from "../../../lib/rate-limit";

export function GET(request: NextRequest) {
  const limit = checkRateLimit(getClientKey(request, "restaurants"), 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many search requests. Please slow down slightly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const params = request.nextUrl.searchParams;
  const latParam = params.get("lat");
  const lngParam = params.get("lng");
  const lat = latParam !== null && latParam !== "" ? Number(latParam) : DEFAULT_LOCATION.lat;
  const lng = lngParam !== null && lngParam !== "" ? Number(lngParam) : DEFAULT_LOCATION.lng;

  if (!isValidCoordinates(lat, lng)) {
    return NextResponse.json({ error: "Provide valid latitude and longitude coordinates." }, { status: 422 });
  }

  const rawRadius = params.get("radiusKm");
  const radiusKm = rawRadius !== null && rawRadius !== "" ? Number(rawRadius) : 15;
  if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
    return NextResponse.json({ error: "radiusKm must be between 0 and 100." }, { status: 422 });
  }

  const areasParam = params.get("areas")?.trim() ?? "";
  const nearbyAreas = areasParam
    ? areasParam.split(",").map((a) => a.trim().slice(0, 60)).filter(Boolean).slice(0, 12)
    : [];

  const query = params.get("q")?.trim().toLowerCase() ?? "";
  const category = params.get("category")?.trim() ?? "All";
  const vegOnly = params.get("veg") === "true";

  const located = locateRestaurantsForCity({ lat, lng }, radiusKm, nearbyAreas);
  const filtered = located.filter((restaurant) => {
    const matchesQuery =
      !query ||
      `${restaurant.name} ${restaurant.cuisine} ${restaurant.area} ${restaurant.dishes.map((d) => d.name).join(" ")}`
        .toLowerCase()
        .includes(query);
    const matchesVeg = !vegOnly || restaurant.dishes.some((dish) => dish.veg);
    const matchesCategory =
      category === "All" ||
      restaurant.cuisine.toLowerCase().includes(category.toLowerCase()) ||
      (category === "Healthy" && restaurant.id === 3) ||
      (category === "Dessert" && restaurant.id === 5);
    return matchesQuery && matchesVeg && matchesCategory;
  });

  return NextResponse.json({
    data: filtered,
    origin: { lat, lng },
    radiusKm,
    localizedForCity: isOutsideHomeHub({ lat, lng }),
    deliverableCount: filtered.filter((r) => r.deliverable).length,
    totalCount: filtered.length,
  });
}
