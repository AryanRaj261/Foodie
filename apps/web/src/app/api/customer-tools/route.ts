import { NextResponse } from "next/server";
import { findDishById } from "../../../lib/catalog";
import { checkRateLimit, getClientKey } from "../../../lib/rate-limit";

type RecordEntry = { id: string; createdAt: string; [key: string]: unknown };
const MAX_ENTRIES = 200;
const records: Record<string, RecordEntry[]> = {
  reservations: [],
  giftCards: [],
  corporateOrders: [],
  priceAlerts: [],
  schedules: [],
  supportTickets: [],
};
const groups = new Map<string, { code: string; host: string; members: string[]; items: { name: string; quantity: number; contributor: string }[] }>();
const id = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const asText = (value: unknown, maxLength = 200) => (typeof value === "string" ? value.trim().slice(0, maxLength) : "");
const save = (bucket: keyof typeof records, entry: Omit<RecordEntry, "id" | "createdAt">) => {
  const next = { ...entry, id: id(bucket), createdAt: new Date().toISOString() };
  records[bucket].unshift(next);
  if (records[bucket].length > MAX_ENTRIES) records[bucket].length = MAX_ENTRIES;
  return next;
};
const rememberGroup = (code: string, group: { code: string; host: string; members: string[]; items: { name: string; quantity: number; contributor: string }[] }) => {
  if (groups.size >= MAX_ENTRIES) {
    const oldest = groups.keys().next().value;
    if (oldest !== undefined) groups.delete(oldest);
  }
  groups.set(code, group);
};

export async function GET(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "customer-tools-read"), 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  return NextResponse.json({ data: { groups: [...groups.values()], ...records }, mode: "local-demo" });
}

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "customer-tools"), 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }

  const action = body.action;
  if (action === "create-group") {
    const host = asText(body.host, 80) || "You";
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const group = { code, host, members: [host], items: [] };
    rememberGroup(code, group);
    return NextResponse.json({ data: group, message: "Group order created. Share the code with your friends." });
  }
  if (action === "contribute") {
    const code = asText(body.code, 20).toUpperCase();
    const group = groups.get(code);
    const member = asText(body.member, 80) || "Guest";
    const name = asText(body.item, 120);
    if (!group || !name) return NextResponse.json({ error: "Use a valid group code and item." }, { status: 422 });
    if (!group.members.includes(member)) group.members.push(member);
    group.items.push({ name, quantity: 1, contributor: member });
    return NextResponse.json({ data: group, message: `${name} added to group ${code}.` });
  }
  if (action === "plan") {
    const rawBudget = body.budget === undefined || body.budget === "" ? 500 : Number(body.budget);
    if (!Number.isFinite(rawBudget) || rawBudget < 0) {
      return NextResponse.json({ error: "Enter a valid non-negative budget." }, { status: 422 });
    }
    const budget = Math.round(rawBudget);
    const dietary = asText(body.dietary, 40) || "Any";
    const mealIds: Array<{ id: number; dietary: string }> = [
      { id: 32, dietary: "Vegetarian" },
      { id: 11, dietary: "Vegetarian" },
      { id: 41, dietary: "Any" },
    ];
    const meals = mealIds
      .flatMap((entry) => {
        const match = findDishById(entry.id);
        return match ? [{ name: match.dish.name, price: match.dish.price, dietary: entry.dietary }] : [];
      })
      .filter(meal => meal.price <= budget && (dietary === "Any" || meal.dietary === dietary));
    return NextResponse.json({
      data: meals,
      message: meals.length ? `A ${dietary.toLowerCase()} plan within ₹${budget}.` : "No meal fits that budget yet.",
    });
  }
  if (action === "reserve") {
    const restaurant = asText(body.restaurant, 120);
    const date = asText(body.date, 60);
    const guests = Number(body.guests);
    if (!restaurant || !date || !Number.isInteger(guests) || guests < 1 || guests > 50) {
      return NextResponse.json({ error: "Choose a restaurant, date, and guest count (1–50)." }, { status: 422 });
    }
    return NextResponse.json({ data: save("reservations", { restaurant, date, guests, status: "requested" }), message: "Reservation request saved." });
  }
  if (action === "gift-card") {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 100 || amount > 50000) {
      return NextResponse.json({ error: "Gift cards must be between ₹100 and ₹50,000." }, { status: 422 });
    }
    const rounded = Math.round(amount);
    const recipient = asText(body.recipient, 100) || "Foodie guest";
    const code = `FOODIE-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    return NextResponse.json({ data: save("giftCards", { code, amount: rounded, balance: rounded, recipient }), message: "Gift card created in local demo mode." });
  }
  if (action === "redeem-gift-card") {
    const code = asText(body.code, 40).toUpperCase();
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Enter a positive redemption amount." }, { status: 422 });
    }
    const card = records.giftCards.find(entry => entry.code === code);
    if (!card || Number(card.balance) <= 0) return NextResponse.json({ error: "That gift card is unavailable." }, { status: 422 });
    const roundedAmount = Math.round(amount);
    const used = Math.min(Number(card.balance), roundedAmount);
    card.balance = Math.max(0, Math.round(Number(card.balance) - used));
    return NextResponse.json({ data: card, message: `₹${used} applied from gift card.` });
  }
  if (action === "corporate-order") {
    const company = asText(body.company, 120);
    const headcount = Number(body.headcount);
    const mealWindow = asText(body.mealWindow, 40) || "Lunch";
    if (!company || !Number.isInteger(headcount) || headcount < 2 || headcount > 1000) {
      return NextResponse.json({ error: "Enter a company and between 2 and 1,000 diners." }, { status: 422 });
    }
    return NextResponse.json({ data: save("corporateOrders", { company, headcount, mealWindow, status: "draft" }), message: "Corporate meal brief created." });
  }
  if (action === "price-alert") {
    const item = asText(body.item, 120);
    const target = Number(body.target);
    if (!item || !Number.isFinite(target) || target < 1) {
      return NextResponse.json({ error: "Enter an item and target price." }, { status: 422 });
    }
    return NextResponse.json({ data: save("priceAlerts", { item, target: Math.round(target), status: "watching" }), message: "Price-drop alert saved." });
  }
  if (action === "schedule-order") {
    const item = asText(body.item, 120);
    const rawCadence = asText(body.cadence, 20).toLowerCase() || "weekly";
    if (!item) return NextResponse.json({ error: "Choose an item to schedule." }, { status: 422 });
    if (rawCadence !== "weekly" && rawCadence !== "monthly") {
      return NextResponse.json({ error: "Cadence must be weekly or monthly." }, { status: 422 });
    }
    return NextResponse.json({ data: save("schedules", { item, cadence: rawCadence, confirmationRequired: true, status: "scheduled" }), message: "Schedule saved. Each repeat needs your confirmation." });
  }
  if (action === "support-ticket") {
    const message = asText(body.message, 1000);
    if (!message) return NextResponse.json({ error: "Describe what you need help with." }, { status: 422 });
    return NextResponse.json({ data: save("supportTickets", { message, status: "queued" }), message: "Support request queued. Live agents require the Socket.IO support service." });
  }
  return NextResponse.json({ error: "Unsupported customer tool action." }, { status: 400 });
}
