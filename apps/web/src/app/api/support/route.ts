import { NextResponse } from "next/server";
import { z } from "zod";
import { answerAssistantQuery } from "../../../lib/assistant";
import { checkRateLimit, getClientKey } from "../../../lib/rate-limit";

const requestSchema = z.object({
  question: z.string().trim().min(1).max(600),
  context: z
    .object({
      locationArea: z.string().trim().max(120).optional(),
      lat: z.number().finite().min(-90).max(90).optional(),
      lng: z.number().finite().min(-180).max(180).optional(),
      cartCount: z.number().int().min(0).max(999).optional(),
      cartRestaurant: z.string().trim().max(120).optional(),
      activeOrderId: z.string().trim().max(60).optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "support"), 35, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many messages right now. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Assistant requests must contain valid JSON." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Ask a question of up to 600 characters." }, { status: 422 });
  }

  const reply = answerAssistantQuery(parsed.data.question, parsed.data.context);
  return NextResponse.json({
    data: {
      ...reply,
      retrieval: "foodie-ai-concierge",
    },
    simulated: true,
  });
}
