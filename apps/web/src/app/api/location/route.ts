import { NextRequest, NextResponse } from "next/server";
import {
  findNearestPreset,
  haversineDistanceKm,
  isValidCoordinates,
  PRESET_LOCATIONS,
  type UserLocation,
} from "../../../lib/geo";
import { checkRateLimit, getClientKey } from "../../../lib/rate-limit";

type NominatimAddress = {
  suburb?: string;
  neighbourhood?: string;
  quarter?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  state_district?: string;
  state?: string;
  road?: string;
  house_number?: string;
};

type NominatimResult = {
  lat: string;
  lon: string;
  display_name?: string;
  address?: NominatimAddress;
};

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    osm_value?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
};

const FETCH_HEADERS = {
  Accept: "application/json",
  "User-Agent": "FoodieMarketplace/1.0 (+https://localhost:3000; location-lookup)",
};

const CACHE_TTL_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 250;
const cache = new Map<string, { expiresAt: number; payload: unknown }>();

function readCache<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.payload as T;
}

function writeCache(key: string, payload: unknown) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

const MAJOR_CITY_FALLBACKS: UserLocation[] = [
  { label: "Cuttack", area: "Badambadi", city: "Cuttack", state: "Odisha", formattedAddress: "Badambadi, Cuttack, Odisha, India", lat: 20.4625, lng: 85.883, source: "search" },
  { label: "Puri", area: "Grand Road", city: "Puri", state: "Odisha", formattedAddress: "Grand Road, Puri, Odisha, India", lat: 19.8135, lng: 85.8312, source: "search" },
  { label: "Kolkata", area: "Park Street", city: "Kolkata", state: "West Bengal", formattedAddress: "Park Street, Kolkata, West Bengal, India", lat: 22.5519, lng: 88.352, source: "search" },
  { label: "Bengaluru", area: "Indiranagar", city: "Bengaluru", state: "Karnataka", formattedAddress: "Indiranagar, Bengaluru, Karnataka, India", lat: 12.9716, lng: 77.6412, source: "search" },
  { label: "Mumbai", area: "Bandra West", city: "Mumbai", state: "Maharashtra", formattedAddress: "Bandra West, Mumbai, Maharashtra, India", lat: 19.0596, lng: 72.8295, source: "search" },
  { label: "New Delhi", area: "Connaught Place", city: "New Delhi", state: "Delhi", formattedAddress: "Connaught Place, New Delhi, Delhi, India", lat: 28.6315, lng: 77.2167, source: "search" },
  { label: "Hyderabad", area: "Jubilee Hills", city: "Hyderabad", state: "Telangana", formattedAddress: "Jubilee Hills, Hyderabad, Telangana, India", lat: 17.4326, lng: 78.4071, source: "search" },
  { label: "Pune", area: "Koregaon Park", city: "Pune", state: "Maharashtra", formattedAddress: "Koregaon Park, Pune, Maharashtra, India", lat: 18.5362, lng: 73.894, source: "search" },
  { label: "Chennai", area: "Adyar", city: "Chennai", state: "Tamil Nadu", formattedAddress: "Adyar, Chennai, Tamil Nadu, India", lat: 13.0012, lng: 80.2565, source: "search" },
];

const roundCoord = (n: number) => Math.round(n * 1_000_000) / 1_000_000;

const CLEAN_PLACE_VALUES = new Set([
  "suburb",
  "neighbourhood",
  "quarter",
  "borough",
  "district",
  "locality",
  "town",
  "village",
  "city_district",
  "hamlet",
  "residential",
  "city",
]);

function isCleanLocalityName(raw: string): boolean {
  const name = raw.trim();
  if (name.length < 3 || name.length > 48) return false;
  // Filter obvious noisy personal OSM labels like "friend's house" / "meow's hose".
  if (/['’]s\s|house|home|flat|pg\b|hostel|power plant|depot|station\b|hospital|school|college|temple/i.test(name)) {
    return false;
  }
  if (/^[a-z]/.test(name) && !/\s/.test(name)) return false;
  return true;
}

function toUserLocation(
  result: NominatimResult,
  source: "gps" | "search",
  fallbackLat?: number,
  fallbackLng?: number,
): UserLocation | null {
  const lat = Number(result.lat ?? fallbackLat);
  const lng = Number(result.lon ?? fallbackLng);
  if (!isValidCoordinates(lat, lng)) return null;
  const addr = result.address ?? {};
  const displayName = typeof result.display_name === "string" ? result.display_name : "";
  const area =
    addr.neighbourhood ??
    addr.suburb ??
    addr.quarter ??
    addr.city_district ??
    addr.town ??
    addr.village ??
    addr.city ??
    (displayName.split(",")[0]?.trim() || "Selected area");
  const city = addr.city ?? addr.town ?? addr.state_district ?? addr.village ?? addr.state ?? "";
  return {
    label: area,
    area,
    city,
    state: addr.state,
    formattedAddress: displayName || [area, city, addr.state].filter(Boolean).join(", "),
    lat: roundCoord(lat),
    lng: roundCoord(lng),
    source,
  };
}

function photonFeatureToLocation(feature: PhotonFeature, source: "gps" | "search"): UserLocation | null {
  const coords = feature.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (!isValidCoordinates(lat, lng)) return null;
  const p = feature.properties ?? {};
  const area = p.district || p.locality || p.name || p.street || p.city || p.county || "Selected area";
  const city = p.city || p.county || p.state || "";
  const formattedAddress = [p.name, p.street, p.district || p.locality, p.city, p.state, p.country]
    .filter((part, idx, arr): part is string => Boolean(part) && arr.indexOf(part) === idx)
    .join(", ");
  return {
    label: p.name || area,
    area,
    city,
    state: p.state,
    formattedAddress: formattedAddress || [area, city, p.state].filter(Boolean).join(", "),
    lat: roundCoord(lat),
    lng: roundCoord(lng),
    source,
  };
}

async function getNearbyLocalities(
  lat: number,
  lng: number,
  currentArea: string,
  city: string,
  state?: string,
): Promise<UserLocation[]> {
  const cacheKey = `nearby:${lat.toFixed(2)},${lng.toFixed(2)}:${city.toLowerCase()}`;
  const cached = readCache<UserLocation[]>(cacheKey);
  if (cached) return cached;

  const seen = new Set<string>([currentArea.trim().toLowerCase()]);
  const collected: UserLocation[] = [];

  const pushCandidate = (candidate: UserLocation | null) => {
    if (!candidate) return;
    const key = candidate.label.trim().toLowerCase();
    if (!key || seen.has(key) || !isCleanLocalityName(candidate.label)) return;
    seen.add(key);
    const distanceKm = haversineDistanceKm({ lat, lng }, { lat: candidate.lat, lng: candidate.lng });
    if (distanceKm > 45) return;
    collected.push({ ...candidate, distanceKm });
  };

  // Query Photon reverse place layers + bbox search for the city/state in parallel.
  const bboxDelta = 0.16; // ~16 km radius
  const bbox = `${(lng - bboxDelta).toFixed(4)},${(lat - bboxDelta).toFixed(4)},${(lng + bboxDelta).toFixed(4)},${(lat + bboxDelta).toFixed(4)}`;
  const seedQuery = city || state || "";

  const tasks: Promise<void>[] = [
    (async () => {
      try {
        const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&limit=25&radius=14&layer=district&layer=locality&layer=city`;
        const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
        if (!response.ok) return;
        const raw = (await response.json()) as { features?: PhotonFeature[] };
        for (const feature of raw.features ?? []) {
          const val = feature.properties?.osm_value ?? "";
          if (val && !CLEAN_PLACE_VALUES.has(val)) continue;
          const loc = photonFeatureToLocation(feature, "search");
          if (loc) {
            pushCandidate({
              ...loc,
              area: feature.properties?.name || loc.area,
              city: loc.city || city,
              state: loc.state || state,
            });
          }
        }
      } catch {
        // Ignore timeout/network failure for secondary nearby lookup.
      }
    })(),
  ];

  if (seedQuery) {
    tasks.push(
      (async () => {
        try {
          const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(seedQuery)}&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&bbox=${encodeURIComponent(bbox)}&limit=14`;
          const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
          if (!response.ok) return;
          const raw = (await response.json()) as { features?: PhotonFeature[] };
          for (const feature of raw.features ?? []) {
            const p = feature.properties ?? {};
            const districtName = p.district || p.locality;
            const coords = feature.geometry?.coordinates;
            if (districtName && coords && coords.length >= 2) {
              pushCandidate({
                label: districtName,
                area: districtName,
                city: p.city || city,
                state: p.state || state,
                formattedAddress: [districtName, p.city || city, p.state || state, p.country]
                  .filter((part, idx, arr): part is string => Boolean(part) && arr.indexOf(part) === idx)
                  .join(", "),
                lat: roundCoord(coords[1]),
                lng: roundCoord(coords[0]),
                source: "search",
              });
            }
            const loc = photonFeatureToLocation(feature, "search");
            pushCandidate(loc);
          }
        } catch {
          // Ignore timeout/network failure for secondary nearby lookup.
        }
      })(),
    );
  }

  await Promise.all(tasks);

  // If the user is close to Bhubaneswar and external providers returned few items, supplement with Bhubaneswar presets.
  if (collected.length < 4 && haversineDistanceKm({ lat, lng }, PRESET_LOCATIONS[0]) <= 25) {
    for (const preset of PRESET_LOCATIONS) {
      pushCandidate({ ...preset, source: "preset" });
    }
  }

  // Sort closest meaningful localities first and keep top 6.
  const final = collected
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
    .slice(0, 6);

  if (final.length > 0) writeCache(cacheKey, final);
  return final;
}

type GoogleGeocodeResult = {
  formatted_address?: string;
  geometry?: { location?: { lat?: number; lng?: number } };
  address_components?: Array<{ long_name?: string; types?: string[] }>;
};

type GeoapifyFeature = {
  properties?: {
    formatted?: string;
    name?: string;
    suburb?: string;
    neighbourhood?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    lat?: number;
    lon?: number;
  };
};

function googleResultToLocation(entry: GoogleGeocodeResult, source: "gps" | "search"): UserLocation | null {
  const lat = Number(entry.geometry?.location?.lat);
  const lng = Number(entry.geometry?.location?.lng);
  if (!isValidCoordinates(lat, lng)) return null;
  const pick = (type: string) => entry.address_components?.find((c) => c.types?.includes(type))?.long_name?.trim();
  const area =
    pick("neighborhood") ||
    pick("sublocality_level_1") ||
    pick("sublocality") ||
    pick("locality") ||
    pick("administrative_area_level_2") ||
    (entry.formatted_address?.split(",")[0]?.trim() || "Selected area");
  const city = pick("locality") || pick("administrative_area_level_2") || pick("administrative_area_level_1") || "";
  const state = pick("administrative_area_level_1");
  return {
    label: area,
    area,
    city,
    state,
    formattedAddress: entry.formatted_address?.trim() || [area, city, state].filter(Boolean).join(", "),
    lat: roundCoord(lat),
    lng: roundCoord(lng),
    source,
  };
}

function geoapifyFeatureToLocation(entry: GeoapifyFeature, source: "gps" | "search"): UserLocation | null {
  const p = entry.properties ?? {};
  const lat = Number(p.lat);
  const lng = Number(p.lon);
  if (!isValidCoordinates(lat, lng)) return null;
  const area = p.neighbourhood || p.suburb || p.district || p.name || p.city || p.county || "Selected area";
  const city = p.city || p.county || p.state || "";
  return {
    label: p.name || area,
    area,
    city,
    state: p.state,
    formattedAddress: p.formatted || [area, city, p.state].filter(Boolean).join(", "),
    lat: roundCoord(lat),
    lng: roundCoord(lng),
    source,
  };
}

export async function GET(request: NextRequest) {
  const limit = checkRateLimit(getClientKey(request, "location"), 45, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many location requests. Please slow down slightly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const googleApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim() || "";
  const geoapifyApiKey = process.env.GEOAPIFY_API_KEY?.trim() || "";

  if (request.nextUrl.searchParams.get("provider") === "status") {
    return NextResponse.json({
      google: Boolean(googleApiKey),
      geoapify: Boolean(geoapifyApiKey),
      fallback: "bigdatacloud+photon+nominatim+geojs",
    });
  }

  const latParam = request.nextUrl.searchParams.get("lat");
  const lngParam = request.nextUrl.searchParams.get("lng");
  const useIp = request.nextUrl.searchParams.get("ip") === "1";
  const nearbyOnly = request.nextUrl.searchParams.get("nearby") === "1";
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  // 0. Nearby localities lookup for an existing selected coordinate.
  if (nearbyOnly && latParam !== null && lngParam !== null) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (!isValidCoordinates(lat, lng)) {
      return NextResponse.json({ error: "Provide valid latitude and longitude." }, { status: 422 });
    }
    const city = request.nextUrl.searchParams.get("city")?.trim() ?? "";
    const state = request.nextUrl.searchParams.get("state")?.trim() ?? "";
    const area = request.nextUrl.searchParams.get("area")?.trim() ?? "";
    const nearby = await getNearbyLocalities(lat, lng, area, city, state || undefined);
    return NextResponse.json({ data: nearby, source: "photon-nearby" });
  }

  // 1. Approximate network/IP geolocation fallback (3 HTTPS providers) + nearby localities.
  if (useIp) {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const isPrivateIp =
      !forwarded ||
      forwarded === "::1" ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(forwarded) ||
      /^(fc|fd)/i.test(forwarded);
    const targetIp = isPrivateIp ? "" : encodeURIComponent(forwarded);

    const cacheKey = `ip:${targetIp || "self"}`;
    const cached = readCache<{ data: UserLocation; nearby: UserLocation[]; source: string }>(cacheKey);
    if (cached) return NextResponse.json(cached);

    let resolved: UserLocation | null = null;
    let sourceName = "geojs";

    // Provider A: GeoJS
    try {
      const url = targetIp ? `https://get.geojs.io/v1/ip/geo/${targetIp}.json` : "https://get.geojs.io/v1/ip/geo.json";
      const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
      if (response.ok) {
        const raw = (await response.json()) as {
          latitude?: string | number;
          longitude?: string | number;
          city?: string;
          region?: string;
          country?: string;
        };
        const lat = Number(raw.latitude);
        const lng = Number(raw.longitude);
        if (isValidCoordinates(lat, lng)) {
          const area = raw.city?.trim() || raw.region?.trim() || "Current area";
          resolved = {
            label: area,
            area,
            city: raw.city?.trim() || raw.region?.trim() || "",
            state: raw.region?.trim() || undefined,
            formattedAddress: [area, raw.region, raw.country].filter(Boolean).join(", "),
            lat: roundCoord(lat),
            lng: roundCoord(lng),
            source: "ip",
          };
          sourceName = "geojs";
        }
      }
    } catch {
      // Try next provider.
    }

    // Provider B & C: ipwho.is & ipapi.co
    if (!resolved) {
      const ipProviders: Array<{ url: string; source: string }> = [
        { url: targetIp ? `https://ipwho.is/${targetIp}` : "https://ipwho.is/", source: "ipwho" },
        { url: targetIp ? `https://ipapi.co/${targetIp}/json/` : "https://ipapi.co/json/", source: "ipapi" },
      ];
      for (const provider of ipProviders) {
        try {
          const response = await fetch(provider.url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
          if (!response.ok) continue;
          const raw = (await response.json()) as {
            success?: boolean;
            latitude?: number | string;
            longitude?: number | string;
            city?: string;
            region?: string;
            country?: string;
            country_name?: string;
          };
          if (raw.success === false) continue;
          const lat = Number(raw.latitude);
          const lng = Number(raw.longitude);
          if (!isValidCoordinates(lat, lng)) continue;
          const area = raw.city?.trim() || raw.region?.trim() || "Current area";
          const country = raw.country_name?.trim() || raw.country?.trim() || "";
          resolved = {
            label: area,
            area,
            city: raw.city?.trim() || raw.region?.trim() || "",
            state: raw.region?.trim() || undefined,
            formattedAddress: [area, raw.region, country].filter(Boolean).join(", "),
            lat: roundCoord(lat),
            lng: roundCoord(lng),
            source: "ip",
          };
          sourceName = provider.source;
          break;
        } catch {
          // Try next provider.
        }
      }
    }

    if (resolved) {
      const nearby = await getNearbyLocalities(resolved.lat, resolved.lng, resolved.area, resolved.city, resolved.state);
      const payload = { data: resolved, nearby, source: sourceName };
      writeCache(cacheKey, payload);
      return NextResponse.json(payload);
    }

    return NextResponse.json(
      { error: "Automatic location lookup is unavailable right now. Please search or pick an area below." },
      { status: 503 },
    );
  }

  // 2. Exact reverse geocoding: ?lat=...&lng=... + nearby localities.
  if (latParam !== null || lngParam !== null) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (!isValidCoordinates(lat, lng)) {
      return NextResponse.json(
        { error: "Provide valid latitude (-90..90) and longitude (-180..180)." },
        { status: 422 },
      );
    }

    const cacheKey = `rev:${lat.toFixed(3)},${lng.toFixed(3)}`;
    const cached = readCache<{ data: UserLocation; nearby: UserLocation[]; source: string }>(cacheKey);
    if (cached) return NextResponse.json(cached);

    let resolved: UserLocation | null = null;
    let sourceName = "bigdatacloud";

    // Keyed Provider 1: Google Maps Geocoding API (when GOOGLE_MAPS_API_KEY is configured)
    if (googleApiKey) {
      try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(`${lat},${lng}`)}&key=${encodeURIComponent(googleApiKey)}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (response.ok) {
          const raw = (await response.json()) as { status?: string; results?: GoogleGeocodeResult[] };
          const first = raw.status === "OK" && Array.isArray(raw.results) ? raw.results[0] : undefined;
          const loc = first ? googleResultToLocation(first, "gps") : null;
          if (loc) {
            resolved = { ...loc, lat: roundCoord(lat), lng: roundCoord(lng) };
            sourceName = "google";
          }
        }
      } catch {
        // Fall through to next configured provider.
      }
    }

    // Keyed Provider 2: Geoapify Geocoding API (when GEOAPIFY_API_KEY is configured)
    if (!resolved && geoapifyApiKey) {
      try {
        const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&apiKey=${encodeURIComponent(geoapifyApiKey)}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (response.ok) {
          const raw = (await response.json()) as { features?: GeoapifyFeature[] };
          const first = Array.isArray(raw.features) ? raw.features[0] : undefined;
          const loc = first ? geoapifyFeatureToLocation(first, "gps") : null;
          if (loc) {
            resolved = { ...loc, lat: roundCoord(lat), lng: roundCoord(lng) };
            sourceName = "geoapify";
          }
        }
      } catch {
        // Fall through to zero-key providers.
      }
    }

    // Provider A: BigDataCloud
    if (!resolved) {
      try {
        const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&localityLanguage=en`;
        const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
        if (response.ok) {
          const raw = (await response.json()) as {
            locality?: string;
            city?: string;
            principalSubdivision?: string;
            countryName?: string;
          };
          const area = raw.locality?.trim() || raw.city?.trim() || raw.principalSubdivision?.trim() || "";
          const city = raw.city?.trim() || raw.principalSubdivision?.trim() || "";
          if (area) {
            resolved = {
              label: area,
              area,
              city,
              state: raw.principalSubdivision?.trim() || undefined,
              formattedAddress: [area, city !== area ? city : "", raw.principalSubdivision, raw.countryName]
                .filter((part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx)
                .join(", "),
              lat: roundCoord(lat),
              lng: roundCoord(lng),
              source: "gps",
            };
            sourceName = "bigdatacloud";
          }
        }
      } catch {
        // Try next provider.
      }
    }

    // Provider B: Photon reverse geocoder
    if (!resolved) {
      try {
        const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;
        const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
        if (response.ok) {
          const raw = (await response.json()) as { features?: PhotonFeature[] };
          const first = Array.isArray(raw.features) ? photonFeatureToLocation(raw.features[0], "gps") : null;
          if (first) {
            resolved = first;
            sourceName = "photon";
          }
        }
      } catch {
        // Try next provider.
      }
    }

    // Provider C: Nominatim reverse geocoder
    if (!resolved) {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&addressdetails=1`;
        const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(4000) });
        if (response.ok) {
          const raw = (await response.json()) as NominatimResult;
          const location = toUserLocation(raw, "gps", lat, lng);
          if (location) {
            resolved = location;
            sourceName = "nominatim";
          }
        }
      } catch {
        // Fall through to honest coordinate fallback.
      }
    }

    if (resolved) {
      const nearby = await getNearbyLocalities(resolved.lat, resolved.lng, resolved.area, resolved.city, resolved.state);
      const payload = { data: resolved, nearby, source: sourceName };
      writeCache(cacheKey, payload);
      return NextResponse.json(payload);
    }

    const fallbackLoc = findNearestPreset({ lat, lng });
    const nearby = await getNearbyLocalities(lat, lng, fallbackLoc.area, fallbackLoc.city, fallbackLoc.state);
    return NextResponse.json({
      data: fallbackLoc,
      nearby,
      source: "fallback",
      simulated: true,
    });
  }

  // 3. Forward search: ?q=... (Photon -> Nominatim -> offline preset + major cities fallback).
  if (query) {
    if (query.length > 120) {
      return NextResponse.json({ error: "Search query must be 120 characters or fewer." }, { status: 422 });
    }

    const cacheKey = `q:${query.toLowerCase()}`;
    const cached = readCache<{ data: UserLocation[]; source: string }>(cacheKey);
    if (cached) return NextResponse.json(cached);

    // Keyed Provider 1: Google Maps Geocoding API (when GOOGLE_MAPS_API_KEY is configured)
    if (googleApiKey) {
      try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${encodeURIComponent(googleApiKey)}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (response.ok) {
          const raw = (await response.json()) as { status?: string; results?: GoogleGeocodeResult[] };
          const results =
            raw.status === "OK" && Array.isArray(raw.results)
              ? raw.results
                  .map((entry) => googleResultToLocation(entry, "search"))
                  .filter((entry): entry is UserLocation => entry !== null)
                  .slice(0, 6)
              : [];
          if (results.length > 0) {
            const payload = { data: results, source: "google" };
            writeCache(cacheKey, payload);
            return NextResponse.json(payload);
          }
        }
      } catch {
        // Fall through to next configured provider.
      }
    }

    // Keyed Provider 2: Geoapify Autocomplete API (when GEOAPIFY_API_KEY is configured)
    if (geoapifyApiKey) {
      try {
        const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(query)}&limit=6&apiKey=${encodeURIComponent(geoapifyApiKey)}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (response.ok) {
          const raw = (await response.json()) as { features?: GeoapifyFeature[] };
          const results = Array.isArray(raw.features)
            ? raw.features
                .map((entry) => geoapifyFeatureToLocation(entry, "search"))
                .filter((entry): entry is UserLocation => entry !== null)
            : [];
          if (results.length > 0) {
            const payload = { data: results, source: "geoapify" };
            writeCache(cacheKey, payload);
            return NextResponse.json(payload);
          }
        }
      } catch {
        // Fall through to zero-key providers.
      }
    }

    // Provider A: Photon autocomplete
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6`;
      const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(3500) });
      if (response.ok) {
        const raw = (await response.json()) as { features?: PhotonFeature[] };
        const results = Array.isArray(raw.features)
          ? raw.features
              .map((feature) => photonFeatureToLocation(feature, "search"))
              .filter((entry): entry is UserLocation => entry !== null)
          : [];
        if (results.length > 0) {
          const payload = { data: results, source: "photon" };
          writeCache(cacheKey, payload);
          return NextResponse.json(payload);
        }
      }
    } catch {
      // Try next provider.
    }

    // Provider B: Nominatim search
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(query)}`;
      const response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(4000) });
      if (response.ok) {
        const raw = (await response.json()) as NominatimResult[];
        const results = Array.isArray(raw)
          ? raw
              .map((entry) => toUserLocation(entry, "search"))
              .filter((entry): entry is UserLocation => entry !== null)
          : [];
        if (results.length > 0) {
          const payload = { data: results, source: "nominatim" };
          writeCache(cacheKey, payload);
          return NextResponse.json(payload);
        }
      }
    } catch {
      // Fall back cleanly to local presets + major Indian cities.
    }

    const lower = query.toLowerCase();
    const fallbackMatches = [...PRESET_LOCATIONS, ...MAJOR_CITY_FALLBACKS]
      .filter((loc) => `${loc.label} ${loc.area} ${loc.city} ${loc.state ?? ""} ${loc.formattedAddress}`.toLowerCase().includes(lower))
      .map((loc) => ({ ...loc, source: "search" as const }));

    return NextResponse.json({
      data: fallbackMatches,
      source: "fallback",
      simulated: true,
    });
  }

  return NextResponse.json({ data: PRESET_LOCATIONS, source: "presets" });
}
