import { estimateDeliveryMinutes, formatEtaRange, haversineDistanceKm, type Coordinates } from "./geo.ts";

export type Dish = {
  id: number;
  name: string;
  description: string;
  price: number;
  tag: string;
  veg: boolean;
  image: string;
};

export type RestaurantRecord = {
  id: number;
  name: string;
  area: string;
  cuisine: string;
  rating: string;
  time: string;
  basePrepMinutes: number;
  deliveryRadiusKm: number;
  lat: number;
  lng: number;
  price: string;
  offer: string;
  image: string;
  color: string;
  dishes: Dish[];
};

export type LocatedRestaurant = RestaurantRecord & {
  distanceKm: number;
  estimatedMinutes: number;
  deliverable: boolean;
};

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=82`;

export const RESTAURANTS: RestaurantRecord[] = [
  {
    id: 1,
    name: "Mitti & Co.",
    area: "Patia",
    cuisine: "North Indian · Odia · Comfort food",
    rating: "4.8",
    time: "22–28 min",
    basePrepMinutes: 18,
    deliveryRadiusKm: 12,
    lat: 20.3512,
    lng: 85.8235,
    price: "₹₹",
    offer: "20% off up to ₹120",
    color: "terracotta",
    image: img("photo-1547592180-85f173990554"),
    dishes: [
      { id: 11, name: "Smoked butter paneer", description: "charred tomato makhani · kasuri methi", price: 345, tag: "Bestseller", veg: true, image: img("photo-1603894584373-5ac82b2ae398") },
      { id: 12, name: "Odia Dalma & steamed rice", description: "lentils · seasonal veggies · roasted jeera ghee", price: 245, tag: "Local favourite", veg: true, image: img("photo-1512621776951-a57141f2eefd") },
      { id: 13, name: "Royal chicken dum biryani", description: "fragrant basmati · raita · salan", price: 385, tag: "Popular", veg: false, image: img("photo-1563379926898-05f4575a45d8") },
    ],
  },
  {
    id: 2,
    name: "Luna Pizzeria",
    area: "Saheed Nagar",
    cuisine: "Wood-fired pizza · Italian",
    rating: "4.7",
    time: "26–32 min",
    basePrepMinutes: 20,
    deliveryRadiusKm: 12,
    lat: 20.2921,
    lng: 85.8419,
    price: "₹₹",
    offer: "50% off up to ₹100",
    color: "olive",
    image: img("photo-1565299624946-b28f40a0ae38"),
    dishes: [
      { id: 21, name: "Truffle mushroom pizza", description: "fior di latte · truffle cream · arugula", price: 465, tag: "Bestseller", veg: true, image: img("photo-1574071318508-1cdbab80d002") },
      { id: 22, name: "Hot honey pepperoni", description: "fermented dough · mozzarella · chilli honey", price: 525, tag: "New", veg: false, image: img("photo-1628840042765-356cda07504e") },
    ],
  },
  {
    id: 3,
    name: "Nori House",
    area: "Jaydev Vihar",
    cuisine: "Japanese · Sushi bowls · Healthy",
    rating: "4.9",
    time: "20–26 min",
    basePrepMinutes: 15,
    deliveryRadiusKm: 11,
    lat: 20.2981,
    lng: 85.8262,
    price: "₹₹₹",
    offer: "₹150 off with NOORI150",
    color: "charcoal",
    image: img("photo-1579871494447-9811cf80d66c"),
    dishes: [
      { id: 31, name: "Miso glazed salmon bowl", description: "sushi rice · avocado · furikake", price: 495, tag: "House favourite", veg: false, image: img("photo-1467003909585-2f8a72700288") },
      { id: 32, name: "Crispy tofu bowl", description: "edamame · sesame greens · yuzu", price: 365, tag: "Plant based", veg: true, image: img("photo-1547592180-85f173990554") },
    ],
  },
  {
    id: 4,
    name: "Sundown Social",
    area: "Nayapalli",
    cuisine: "Asian · Momos · Small plates",
    rating: "4.6",
    time: "28–34 min",
    basePrepMinutes: 19,
    deliveryRadiusKm: 14,
    lat: 20.2928,
    lng: 85.8075,
    price: "₹₹",
    offer: "Flat ₹100 off",
    color: "sun",
    image: img("photo-1525755662778-989d0524087e"),
    dishes: [
      { id: 41, name: "Chilli crisp momos", description: "ginger · scallion · black vinegar", price: 245, tag: "Spicy", veg: true, image: img("photo-1496116218417-1a781b1c416c") },
      { id: 42, name: "Korean fried chicken", description: "gochujang glaze · sesame · radish", price: 395, tag: "Bestseller", veg: false, image: img("photo-1626082927389-6cd097cdc6ec") },
    ],
  },
  {
    id: 5,
    name: "Roast & Crumb",
    area: "Kharvel Nagar",
    cuisine: "Bakery · Chhena Poda · Desserts",
    rating: "4.8",
    time: "22–28 min",
    basePrepMinutes: 14,
    deliveryRadiusKm: 12,
    lat: 20.2752,
    lng: 85.8384,
    price: "₹₹",
    offer: "Free brownie above ₹450",
    color: "terracotta",
    image: img("photo-1551024601-bec78aea704b"),
    dishes: [
      { id: 51, name: "Roasted Chhena Poda tart", description: "caramelised Odia cheesecake · cardamom", price: 265, tag: "Bhubaneswar special", veg: true, image: img("photo-1578985545062-69928b1d9587") },
      { id: 52, name: "Dark chocolate croissant", description: "flaky butter pastry · 70% ganache", price: 215, tag: "Fresh", veg: true, image: img("photo-1555507036-ab1f4038808a") },
    ],
  },
  {
    id: 6,
    name: "Kalinga Spice Co.",
    area: "Khandagiri",
    cuisine: "Biryani · Odia Thali · Rolls",
    rating: "4.7",
    time: "24–30 min",
    basePrepMinutes: 20,
    deliveryRadiusKm: 12,
    lat: 20.2584,
    lng: 85.7811,
    price: "₹₹",
    offer: "Flat ₹80 off",
    color: "olive",
    image: img("photo-1563379926898-05f4575a45d8"),
    dishes: [
      { id: 61, name: "Hyderabadi veg dum biryani", description: "saffron basmati · mirchi ka salan", price: 315, tag: "Bestseller", veg: true, image: img("photo-1563379926898-05f4575a45d8") },
      { id: 62, name: "Mutton kassa & parotta", description: "slow-braised Odia spices · flaky parotta", price: 425, tag: "Spicy", veg: false, image: img("photo-1603894584373-5ac82b2ae398") },
    ],
  },
];

const BHUBANESWAR_HUB: Coordinates = { lat: 20.2961, lng: 85.8245 };

// Realistic local offsets (~0.9 km to ~6.2 km) used when a customer explores outside Bhubaneswar.
const LOCAL_OFFSETS: ReadonlyArray<{ dLat: number; dLng: number }> = [
  { dLat: 0.008, dLng: 0.006 },
  { dLat: -0.011, dLng: 0.009 },
  { dLat: 0.014, dLng: -0.012 },
  { dLat: -0.018, dLng: -0.014 },
  { dLat: 0.024, dLng: 0.018 },
  { dLat: -0.032, dLng: 0.026 },
];

export function isOutsideHomeHub(origin: Coordinates): boolean {
  return haversineDistanceKm(origin, BHUBANESWAR_HUB) > 25;
}

export function locateRestaurants(origin: Coordinates, maxRadiusKm = 15): LocatedRestaurant[] {
  return RESTAURANTS.map((restaurant) => {
    const distanceKm = haversineDistanceKm(origin, { lat: restaurant.lat, lng: restaurant.lng });
    const estimatedMinutes = estimateDeliveryMinutes(distanceKm, restaurant.basePrepMinutes);
    const deliverable = distanceKm <= restaurant.deliveryRadiusKm && distanceKm <= maxRadiusKm;
    return {
      ...restaurant,
      distanceKm,
      estimatedMinutes,
      time: formatEtaRange(estimatedMinutes),
      deliverable,
    };
  }).sort((a, b) => Number(b.deliverable) - Number(a.deliverable) || a.distanceKm - b.distanceKm);
}

/**
 * Localizes demo kitchens around any selected city outside Bhubaneswar so customers
 * everywhere can browse, see real nearby neighbourhoods, and place demo orders.
 */
export function locateRestaurantsForCity(
  origin: Coordinates,
  maxRadiusKm = 15,
  nearbyAreas: string[] = [],
): LocatedRestaurant[] {
  if (!isOutsideHomeHub(origin)) {
    return locateRestaurants(origin, maxRadiusKm);
  }
  const cleanAreas = nearbyAreas.map((a) => a.trim()).filter(Boolean);
  return RESTAURANTS.map((restaurant, idx) => {
    const offset = LOCAL_OFFSETS[idx % LOCAL_OFFSETS.length];
    const lat = origin.lat + offset.dLat;
    const lng = origin.lng + offset.dLng;
    const distanceKm = haversineDistanceKm(origin, { lat, lng });
    const estimatedMinutes = estimateDeliveryMinutes(distanceKm, restaurant.basePrepMinutes);
    const deliverable = distanceKm <= restaurant.deliveryRadiusKm && distanceKm <= maxRadiusKm;
    const area = cleanAreas[idx % cleanAreas.length] ?? restaurant.area;
    return {
      ...restaurant,
      area: cleanAreas.length > 0 ? area : "City Centre",
      lat: Math.round(lat * 1_000_000) / 1_000_000,
      lng: Math.round(lng * 1_000_000) / 1_000_000,
      distanceKm,
      estimatedMinutes,
      time: formatEtaRange(estimatedMinutes),
      deliverable,
    };
  }).sort((a, b) => Number(b.deliverable) - Number(a.deliverable) || a.distanceKm - b.distanceKm);
}

export function findRestaurantByName(name: string): RestaurantRecord | undefined {
  return RESTAURANTS.find((restaurant) => restaurant.name.toLowerCase() === name.trim().toLowerCase());
}

export function findDishById(id: string | number): { dish: Dish; restaurant: RestaurantRecord } | undefined {
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) return undefined;
  for (const restaurant of RESTAURANTS) {
    const dish = restaurant.dishes.find((entry) => entry.id === numericId);
    if (dish) return { dish, restaurant };
  }
  return undefined;
}

export function slugifyRestaurant(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function findRestaurantBySlug(slug: string): RestaurantRecord | undefined {
  const normalized = slug.trim().toLowerCase();
  return RESTAURANTS.find(
    (restaurant) =>
      slugifyRestaurant(restaurant.name) === normalized || String(restaurant.id) === normalized,
  );
}
