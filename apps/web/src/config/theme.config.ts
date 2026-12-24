import type { FoodCategory } from "../stores/experience.store";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = Exclude<ThemeMode, "system">;

export type CategoryAtmosphere = {
  id: FoodCategory;
  label: string;
  caption: string;
  headlineTop: string;
  headlineAccent: string;
  watermark: string;
  description: string;
  spotlightDish: string;
  spotlightKitchen: string;
  spotlightQuery: string;
  ingredientNote: string;
  accent: string;
  accentSecondary: string;
  glow: string;
  lightSurface: string;
  darkSurface: string;
  image: string;
};

export const MIDNIGHT_CITRUS_PALETTE = {
  deepForest: "#0b2017",
  forest: "#123224",
  emerald: "#1f6a47",
  emeraldBright: "#2ca56d",
  burntOrange: "#d9571e",
  burntOrangeBright: "#ff7235",
  saffronGold: "#e6a42b",
  saffronBright: "#f8c553",
  warmIvory: "#faf5ea",
  warmLinen: "#f0e7d6",
  obsidian: "#07110d",
} as const;

export const CATEGORY_ATMOSPHERES: Record<FoodCategory, CategoryAtmosphere> = {
  burgers: {
    id: "burgers",
    label: "Burgers",
    caption: "char + splash",
    headlineTop: "FIRE-SEARED.",
    headlineAccent: "Pure indulgence.",
    watermark: "CRAFT",
    description:
      "Flame-charred patties, molten saffron cheddar, crisp greens, and explosive house sauces — delivered piping hot across Bhubaneswar.",
    spotlightDish: "Charred Double Smash",
    spotlightKitchen: "Mitti & Co.",
    spotlightQuery: "paneer",
    ingredientNote: "Tomato burst · melted cheddar · toasted sesame brioche",
    accent: "#ff6a2b",
    accentSecondary: "#f8c553",
    glow: "rgba(255, 106, 43, 0.34)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(255, 114, 53, 0.2), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(230, 164, 43, 0.22), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(217, 87, 30, 0.3), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(31, 106, 71, 0.32), transparent 64%)",
    image: "/images/hero/midnight-citrus-burger.webp",
  },
  pizza: {
    id: "pizza",
    label: "Pizza",
    caption: "wood + fire",
    headlineTop: "WOOD-FIRED.",
    headlineAccent: "Blistered perfection.",
    watermark: "OVEN",
    description:
      "Slow-fermented sourdough crusts, fior di latte, wild truffle cream, and fresh sweet basil pulled straight from 450°C stone decks.",
    spotlightDish: "Truffle Mushroom Pizza",
    spotlightKitchen: "Luna Pizzeria",
    spotlightQuery: "pizza",
    ingredientNote: "Blistered crust · fior di latte · aromatic basil",
    accent: "#e34a2f",
    accentSecondary: "#f6b647",
    glow: "rgba(227, 74, 47, 0.32)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(227, 74, 47, 0.18), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(246, 182, 71, 0.2), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(227, 74, 47, 0.28), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(18, 50, 36, 0.38), transparent 64%)",
    image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1200&q=84",
  },
  biryani: {
    id: "biryani",
    label: "Biryani",
    caption: "saffron + steam",
    headlineTop: "SAFFRON DUM.",
    headlineAccent: "Fragrant heritage.",
    watermark: "SPICE",
    description:
      "Long-grain aged basmati layered with caramelised shallots, whole roasted spices, and saffron milk sealed inside warm terracotta.",
    spotlightDish: "Royal Chicken Dum Biryani",
    spotlightKitchen: "Mitti & Co.",
    spotlightQuery: "biryani",
    ingredientNote: "Saffron threads · mint leaves · slow-sealed steam",
    accent: "#e6a42b",
    accentSecondary: "#d9571e",
    glow: "rgba(230, 164, 43, 0.34)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(230, 164, 43, 0.24), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(217, 87, 30, 0.16), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(230, 164, 43, 0.26), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(21, 74, 50, 0.38), transparent 64%)",
    image: "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=1200&q=84",
  },
  beverages: {
    id: "beverages",
    label: "Beverages",
    caption: "citrus + mist",
    headlineTop: "MIDNIGHT CITRUS.",
    headlineAccent: "Bright & chilled.",
    watermark: "POUR",
    description:
      "Pressed tropical citrus, botanical infusions, sparkling passion-fruit coolers, and velvet cold brews made fresh every afternoon.",
    spotlightDish: "Sparkling Citrus Spritz",
    spotlightKitchen: "Roast & Crumb",
    spotlightQuery: "croissant",
    ingredientNote: "Zesty orange oil · chilled mist · golden passion pulp",
    accent: "#f2a93b",
    accentSecondary: "#2ca56d",
    glow: "rgba(44, 165, 109, 0.3)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(44, 165, 109, 0.18), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(242, 169, 59, 0.22), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(44, 165, 109, 0.28), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(217, 87, 30, 0.22), transparent 64%)",
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=1200&q=84",
  },
  desserts: {
    id: "desserts",
    label: "Desserts",
    caption: "cocoa + gold",
    headlineTop: "VELVET COCOA.",
    headlineAccent: "Sweet finale.",
    watermark: "CRÈME",
    description:
      "Caramelised Odia Chhena Poda tarts, flaky butter croissants, and glossy dark-chocolate ganache crafted by Bhubaneswar pastry chefs.",
    spotlightDish: "Roasted Chhena Poda Tart",
    spotlightKitchen: "Roast & Crumb",
    spotlightQuery: "chhena",
    ingredientNote: "Cardamom caramel · 70% dark cocoa · gold leaf accent",
    accent: "#d9571e",
    accentSecondary: "#f8c553",
    glow: "rgba(248, 197, 83, 0.28)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(217, 87, 30, 0.16), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(248, 197, 83, 0.2), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(168, 52, 74, 0.28), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(230, 164, 43, 0.22), transparent 64%)",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=84",
  },
  healthy: {
    id: "healthy",
    label: "Healthy",
    caption: "emerald + crisp",
    headlineTop: "GARDEN CRISP.",
    headlineAccent: "Clean energy.",
    watermark: "FRESH",
    description:
      "Crisp edamame, sesame-glazed tofu, charred seasonal greens, and bright yuzu citrus dressings packed with honest flavour.",
    spotlightDish: "Crispy Tofu Bowl",
    spotlightKitchen: "Nori House",
    spotlightQuery: "bowl",
    ingredientNote: "Toasted sesame · emerald greens · bright citrus yuzu",
    accent: "#2ca56d",
    accentSecondary: "#e6a42b",
    glow: "rgba(44, 165, 109, 0.34)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(44, 165, 109, 0.2), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(230, 164, 43, 0.16), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(44, 165, 109, 0.32), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(18, 50, 36, 0.44), transparent 64%)",
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=84",
  },
  indian: {
    id: "indian",
    label: "Indian",
    caption: "odia + heirloom",
    headlineTop: "HEIRLOOM SPICE.",
    headlineAccent: "Odia soul.",
    watermark: "TASTE",
    description:
      "Tempered Odia Dalma with roasted jeera ghee, charred butter paneer, and slow-braised mutton kassa from trusted local kitchens.",
    spotlightDish: "Odia Dalma & Steamed Rice",
    spotlightKitchen: "Mitti & Co.",
    spotlightQuery: "dalma",
    ingredientNote: "Roasted jeera · ghee tadka · heirloom aromatics",
    accent: "#df6226",
    accentSecondary: "#f1b53c",
    glow: "rgba(223, 98, 38, 0.32)",
    lightSurface: "radial-gradient(ellipse 56% 52% at 78% 36%, rgba(223, 98, 38, 0.2), transparent 62%), radial-gradient(ellipse 46% 42% at 15% 82%, rgba(241, 181, 60, 0.2), transparent 60%)",
    darkSurface: "radial-gradient(ellipse 58% 55% at 76% 40%, rgba(223, 98, 38, 0.28), transparent 62%), radial-gradient(ellipse 48% 48% at 14% 78%, rgba(31, 106, 71, 0.32), transparent 64%)",
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=1200&q=84",
  },
};

export const CATEGORY_LIST: CategoryAtmosphere[] = Object.values(CATEGORY_ATMOSPHERES);
