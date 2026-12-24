import { locateRestaurants, type Dish } from "./catalog.ts";
import { DEFAULT_LOCATION } from "./geo.ts";
import { getOrderById } from "./order-store.ts";

export type AssistantContext = {
  locationArea?: string;
  lat?: number;
  lng?: number;
  cartCount?: number;
  cartRestaurant?: string;
  activeOrderId?: string;
};

export type AssistantDishCard = {
  dish: Dish;
  restaurant: string;
  distanceKm: number;
  time: string;
  deliverable: boolean;
};

export type AssistantCouponCard = {
  code: string;
  label: string;
  detail: string;
};

export type AssistantCitation = {
  id: string;
  title: string;
  href: string;
};

export type AssistantAction =
  | { type: "open_bag"; label: string }
  | { type: "checkout"; label: string }
  | { type: "track"; label: string }
  | { type: "location"; label: string }
  | { type: "discover"; label: string };

export type AssistantReply = {
  intent: "dishes" | "nearby" | "coupons" | "tracking" | "cart" | "policy" | "greeting";
  answer: string;
  dishSuggestions?: AssistantDishCard[];
  coupons?: AssistantCouponCard[];
  citations?: AssistantCitation[];
  actions?: AssistantAction[];
  followUps: string[];
};

const POLICIES: Array<AssistantCitation & { keywords: string[]; text: string }> = [
  {
    id: "delivery",
    title: "Delivery & live tracking",
    href: "/#contact",
    keywords: ["deliver", "delivery", "eta", "late", "arrive", "map", "rider", "tracking"],
    text: "You can follow every accepted order from kitchen prep through delivery. ETAs adjust dynamically based on the distance from the kitchen to your selected area.",
  },
  {
    id: "refunds",
    title: "Refund & cancellation policy",
    href: "/#contact",
    keywords: ["cancel", "cancellation", "refund", "money", "back", "wrong", "missing", "charge"],
    text: "Orders can usually be cancelled before the kitchen accepts preparation. Verified payment or missing-item issues are reviewed before issuing a refund.",
  },
  {
    id: "membership",
    title: "Foodie Plus benefits",
    href: "/#shop",
    keywords: ["plus", "membership", "member", "subscription", "free", "benefit", "perk"],
    text: "Foodie Plus members enjoy reduced or free delivery fees on eligible orders, curated member offers, and priority support.",
  },
  {
    id: "allergens",
    title: "Dietary & allergen info",
    href: "/#menu",
    keywords: ["allergen", "allergy", "gluten", "nut", "dairy", "vegan", "halal", "jain", "ingredient"],
    text: "Dietary and allergen tags are supplied directly by each kitchen. If you have a severe allergy, always confirm ingredients with the restaurant before ordering.",
  },
  {
    id: "payments",
    title: "Payments & security",
    href: "/#contact",
    keywords: ["pay", "payment", "upi", "card", "cash", "cod", "razorpay", "secure", "wallet"],
    text: "Local demo mode supports simulated UPI, card, and cash on delivery. No real card or bank payment is ever charged in this workspace.",
  },
  {
    id: "privacy",
    title: "Privacy & location data",
    href: "/#about",
    keywords: ["privacy", "data", "location", "gps", "address", "security", "share"],
    text: "Your selected location is only used to sort nearby kitchens, calculate ETAs, and verify delivery radius. Demo coordinates stay in your browser.",
  },
];

const COUPONS: AssistantCouponCard[] = [
  { code: "FOODIE20", label: "20% off", detail: "Up to ₹120 off on any order" },
  { code: "NOORI150", label: "₹150 off", detail: "Valid on orders ₹500 and above" },
];

function parseBudget(text: string): number | null {
  const match = text.match(/(?:under|below|less than|max|budget|within)\s*₹?\s*(\d{2,4})/i);
  if (match) return Number(match[1]);
  return null;
}

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

export function answerAssistantQuery(question: string, context: AssistantContext = {}): AssistantReply {
  const q = question.trim();
  const lower = q.toLowerCase();
  const tokens = tokenize(lower);
  const origin =
    typeof context.lat === "number" && typeof context.lng === "number"
      ? { lat: context.lat, lng: context.lng }
      : DEFAULT_LOCATION;
  const located = locateRestaurants(origin, 15);
  const areaLabel = context.locationArea || DEFAULT_LOCATION.area;

  // 1. Greeting
  if (/^(hi|hello|hey|good morning|good evening|namaste|help)\b/.test(lower) && tokens.length <= 4) {
    return {
      intent: "greeting",
      answer: `Hey! I'm Foodie AI. I know the live menu around ${areaLabel}, active promo codes, your bag, and order policies. What are you craving?`,
      followUps: ["Veg dinner under ₹400", "Nearest kitchens", "Best promo codes", "Track my order"],
    };
  }

  // 2. Coupons & deals
  if (/(coupon|promo|code|discount|offer|deal|save|saving)/.test(lower)) {
    return {
      intent: "coupons",
      answer: "Here are the active promo codes you can apply straight to your bag. Orders over ₹499 also unlock free delivery automatically.",
      coupons: COUPONS,
      actions: context.cartCount ? [{ type: "open_bag", label: "Open bag" }] : [{ type: "discover", label: "Explore kitchens" }],
      followUps: ["Veg dinner under ₹400", "Show desserts", "How does cancellation work?"],
    };
  }

  // 3. Order tracking
  if (/(where is my order|track|status|order fd-|my order|eta)/.test(lower)) {
    const idMatch = q.toUpperCase().match(/FD-[A-Z0-9]+/);
    const orderId = idMatch?.[0] || context.activeOrderId;
    if (orderId) {
      const stored = getOrderById(orderId);
      if (stored) {
        return {
          intent: "tracking",
          answer: `Order ${stored.orderId} from ${stored.restaurantName} is currently ${stored.status.replaceAll("_", " ").toLowerCase()}. Estimated arrival to ${stored.locationArea} is ~${stored.estimatedMinutes} min${typeof stored.distanceKm === "number" ? ` (${stored.distanceKm} km away)` : ""}.`,
          actions: [{ type: "track", label: "Open live tracker" }],
          citations: [{ id: "delivery", title: "Delivery & live tracking", href: "/#contact" }],
          followUps: ["Can I cancel an order?", "Show promo codes", "Recommend a dessert"],
        };
      }
      return {
        intent: "tracking",
        answer: `You can follow order ${orderId} live in the tracker. In local demo mode, courier movement and timestamps update every 8 seconds.`,
        actions: [{ type: "track", label: "Open live tracker" }],
        citations: [{ id: "delivery", title: "Delivery & live tracking", href: "/#contact" }],
        followUps: ["Can I cancel an order?", "Nearest kitchens"],
      };
    }
    return {
      intent: "tracking",
      answer: "I don't see an active order in this session yet. Once you place an order, I can report its live kitchen, distance, and ETA right here.",
      actions: [{ type: "track", label: "View demo tracker" }, { type: "discover", label: "Browse kitchens" }],
      followUps: ["Best promo codes", "Veg picks under ₹400"],
    };
  }

  // 4. Cart / bag status
  if (/(my bag|my cart|checkout|what.*in.*bag|how many items)/.test(lower)) {
    const count = context.cartCount ?? 0;
    if (count > 0) {
      return {
        intent: "cart",
        answer: `You have ${count} item${count === 1 ? "" : "s"} from ${context.cartRestaurant || "a kitchen"} in your bag. Remember to try FOODIE20 at checkout for 20% off (up to ₹120).`,
        coupons: [COUPONS[0]],
        actions: [
          { type: "open_bag", label: "Open bag" },
          { type: "checkout", label: "Go to checkout" },
        ],
        followUps: ["Apply promo code", "Show desserts", "Can I cancel an order?"],
      };
    }
    return {
      intent: "cart",
      answer: "Your bag is currently empty! Tell me a mood, cuisine, or budget and I'll suggest dishes you can add in one tap.",
      actions: [{ type: "discover", label: "Explore kitchens" }],
      followUps: ["Bestsellers near me", "Veg under ₹400", "Spicy small plates"],
    };
  }

  // 5. Nearest kitchens
  if (/(near|nearby|closest|distance|around me|open now|kitchens near)/.test(lower)) {
    const closest = located.filter((r) => r.deliverable).slice(0, 3);
    if (closest.length > 0) {
      const summary = closest.map((r) => `${r.name} (${r.distanceKm} km · ${r.time})`).join(", ");
      const picks: AssistantDishCard[] = closest.map((r) => ({
        dish: r.dishes[0],
        restaurant: r.name,
        distanceKm: r.distanceKm,
        time: r.time,
        deliverable: r.deliverable,
      }));
      return {
        intent: "nearby",
        answer: `Closest kitchens delivering to ${areaLabel}: ${summary}.`,
        dishSuggestions: picks,
        actions: [{ type: "location", label: "Change location" }],
        followUps: ["Veg dinner under ₹400", "Best promo codes", "Show wood-fired pizza"],
      };
    }
    return {
      intent: "nearby",
      answer: `No kitchens are inside your current delivery radius around ${areaLabel}. Try expanding your search radius or switching to a nearby neighbourhood.`,
      actions: [{ type: "location", label: "Update location" }],
      followUps: ["Show promo codes", "How does delivery work?"],
    };
  }

  // 6. Dish discovery & recommendations
  const budget = parseBudget(lower);
  const vegOnly = /\b(veg|vegetarian|plant|tofu|paneer|meatless)\b/.test(lower);
  const nonVegOnly = /\b(non-veg|nonveg|chicken|salmon|pepperoni|meat)\b/.test(lower);
  const wantsFood =
    budget !== null ||
    vegOnly ||
    nonVegOnly ||
    /(recommend|suggest|hungry|craving|dinner|lunch|eat|dish|food|menu|bestseller|popular|spicy|pizza|biryani|paneer|tofu|bowl|dumpling|dessert|sweet|chocolate|croissant|chicken|salmon|roast)/.test(
      lower,
    );

  if (wantsFood) {
    const allDishes: Array<{ score: number; card: AssistantDishCard }> = [];
    for (const r of located) {
      for (const dish of r.dishes) {
        if (vegOnly && !dish.veg) continue;
        if (nonVegOnly && dish.veg) continue;
        if (budget !== null && dish.price > budget) continue;

        const haystack = `${dish.name} ${dish.description} ${dish.tag} ${r.name} ${r.cuisine}`.toLowerCase();
        let score = r.deliverable ? 4 : 0;
        for (const token of tokens) {
          if (token.length >= 3 && haystack.includes(token)) score += 3;
        }
        if (dish.tag.toLowerCase().includes("bestseller") || dish.tag.toLowerCase().includes("popular")) {
          score += 2;
        }
        if (/(sweet|dessert|cake|chocolate)/.test(lower) && r.id === 5) score += 5;
        if (/(spicy|hot|chilli)/.test(lower) && (haystack.includes("spicy") || haystack.includes("chilli") || haystack.includes("pepper"))) {
          score += 5;
        }
        if (/(healthy|light|fresh)/.test(lower) && (r.id === 3 || haystack.includes("tofu") || haystack.includes("broccoli"))) {
          score += 4;
        }
        allDishes.push({
          score,
          card: {
            dish,
            restaurant: r.name,
            distanceKm: r.distanceKm,
            time: r.time,
            deliverable: r.deliverable,
          },
        });
      }
    }

    allDishes.sort((a, b) => b.score - a.score || a.card.dish.price - b.card.dish.price);
    const top = allDishes.slice(0, 3).map((entry) => entry.card);

    if (top.length > 0) {
      const qualifiers = [
        vegOnly ? "vegetarian" : nonVegOnly ? "non-veg" : "",
        budget !== null ? `under ₹${budget}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      return {
        intent: "dishes",
        answer: qualifiers
          ? `Here are my top ${qualifiers} picks delivering near ${areaLabel} — tap Add to drop any of them straight into your bag:`
          : `Picked for your craving near ${areaLabel} — tap Add to drop any dish straight into your bag:`,
        dishSuggestions: top,
        followUps: ["Show promo codes", "Nearest kitchens", "Something sweet"],
      };
    }

    return {
      intent: "dishes",
      answer: `I couldn't find a dish matching ${budget !== null ? `a budget of ₹${budget}` : "that exact filter"}. Try widening the budget slightly or browsing all nearby kitchens.`,
      actions: [{ type: "discover", label: "Explore full menu" }],
      followUps: ["Veg dinner under ₹500", "Bestsellers near me", "Show promo codes"],
    };
  }

  // 7. Policy RAG fallback
  const rankedPolicies = POLICIES.map((policy) => {
    const score = tokens.reduce((sum, token) => {
      const hitKeyword = policy.keywords.includes(token) ? 3 : 0;
      const hitText = policy.text.toLowerCase().includes(token) || policy.title.toLowerCase().includes(token) ? 1 : 0;
      return sum + hitKeyword + hitText;
    }, 0);
    return { policy, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const chosen = rankedPolicies.slice(0, 2).map((item) => item.policy);
  if (chosen.length > 0) {
    return {
      intent: "policy",
      answer: `${chosen[0].text} For private payment or account-specific requests, our assistant won't guess or expose sensitive details.`,
      citations: chosen.map(({ id, title, href }) => ({ id, title, href })),
      followUps: ["Best promo codes", "Nearest kitchens", "Track my order"],
    };
  }

  return {
    intent: "policy",
    answer: `I can help you discover dishes around ${areaLabel}, apply promo codes, track orders, or answer questions about cancellations, refunds, allergens, and Foodie Plus.`,
    followUps: ["Veg dinner under ₹400", "Best promo codes", "Nearest kitchens", "Can I cancel an order?"],
  };
}
