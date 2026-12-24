import { NextRequest, NextResponse } from "next/server";
import { findDishById } from "../../../lib/catalog";
import { checkRateLimit, getClientKey } from "../../../lib/rate-limit";

const RECOMMENDATION_SPECS = [
  { key: "paneer", dishId: 11, tags: ["indian", "comfort", "vegetarian"], reason: "A warm, highly rated comfort-food pick" },
  { key: "tofu", dishId: 32, tags: ["healthy", "vegetarian", "quick"], reason: "Matches your lighter, plant-forward choices" },
  { key: "pizza", dishId: 21, tags: ["pizza", "vegetarian", "weekend"], reason: "Popular with people who love rich vegetarian mains" },
  { key: "momos", dishId: 41, tags: ["asian", "spicy", "vegetarian", "dumplings"], reason: "A punchy small plate for a spicy craving" },
] as const;

const catalogue = RECOMMENDATION_SPECS.flatMap((spec) => {
  const match = findDishById(spec.dishId);
  if (!match) return [];
  return [
    {
      id: spec.key,
      name: match.dish.name,
      restaurant: match.restaurant.name,
      price: match.dish.price,
      tags: spec.tags,
      reason: spec.reason,
    },
  ];
});

export function GET(request: NextRequest) {
  const limit = checkRateLimit(getClientKey(request, "recommendations"), 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many recommendation requests. Please slow down slightly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const query = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const rawBudget = request.nextUrl.searchParams.get("budget");
  let budget: number | null = null;
  if (rawBudget !== null && rawBudget !== "") {
    const parsed = Number(rawBudget);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return NextResponse.json({ error: "Budget must be a non-negative number." }, { status: 422 });
    }
    budget = parsed;
  }
  const scored = catalogue
    .filter(item => budget === null || item.price <= budget)
    .map(item => ({ ...item, score: item.tags.reduce((total, tag) => total + (query.includes(tag) ? 3 : 1), 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return NextResponse.json({
    data: scored,
    explanation: query ? `Ranked against “${query}” and your recent vegetarian-friendly browsing.` : "A cold-start blend of nearby popularity, rating, and time of day.",
    model: "hybrid-rule-based-demo",
    simulated: true,
  });
}
