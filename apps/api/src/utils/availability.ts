export type DayHours = {
  day: number; // 0 = Sun ... 6 = Sat
  open: string; // "09:00"
  close: string; // "23:00"
  closed?: boolean;
};

export type HolidayEntry = {
  date: string; // "YYYY-MM-DD"
  reason: string;
};

export type TemporaryClosure = {
  isClosed: boolean;
  reason?: string;
  reopenAt?: Date | string;
};

export type AvailabilityCheckInput = {
  isOpen: boolean;
  operatingHours?: DayHours[];
  holidays?: HolidayEntry[];
  temporaryClosure?: TemporaryClosure;
};

export type AvailabilityResult = {
  available: boolean;
  reason?: string;
  nextOpenMessage?: string;
};

export const DEFAULT_OPERATING_HOURS: DayHours[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  day,
  open: "00:00",
  close: "23:59",
  closed: false,
}));

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function checkRestaurantAvailability(
  restaurant: AvailabilityCheckInput,
  at: Date = new Date(),
): AvailabilityResult {
  if (!restaurant.isOpen) {
    return { available: false, reason: "Kitchen is currently closed" };
  }

  if (restaurant.temporaryClosure?.isClosed) {
    const reopen = restaurant.temporaryClosure.reopenAt
      ? new Date(restaurant.temporaryClosure.reopenAt)
      : null;
    if (!reopen || at < reopen) {
      return {
        available: false,
        reason: restaurant.temporaryClosure.reason || "Temporarily closed for kitchen maintenance",
        nextOpenMessage: reopen ? `Reopens ${reopen.toLocaleString("en-IN")}` : undefined,
      };
    }
  }

  const isoDate = at.toISOString().slice(0, 10);
  const holiday = restaurant.holidays?.find((h) => h.date === isoDate);
  if (holiday) {
    return {
      available: false,
      reason: `Closed for holiday (${holiday.reason})`,
    };
  }

  if (restaurant.operatingHours && restaurant.operatingHours.length > 0) {
    const day = at.getDay();
    const slot = restaurant.operatingHours.find((h) => h.day === day);
    if (slot) {
      if (slot.closed) {
        return { available: false, reason: "Closed today per weekly schedule" };
      }
      const nowMins = at.getHours() * 60 + at.getMinutes();
      const openMins = toMinutes(slot.open);
      const closeMins = toMinutes(slot.close);
      if (nowMins < openMins || nowMins > closeMins) {
        return {
          available: false,
          reason: `Kitchen hours are ${slot.open} – ${slot.close}`,
          nextOpenMessage: `Opens at ${slot.open}`,
        };
      }
    }
  }

  return { available: true };
}

export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))) * 10) / 10;
}

export type ServiceabilityResult = {
  serviceable: boolean;
  distanceKm?: number;
  estimatedMinutes: number;
  reason?: string;
};

export function checkDeliveryServiceability(
  restaurant: {
    city: string;
    deliveryRadiusKm?: number;
    serviceablePostalCodes?: string[];
    location?: { lat: number; lng: number };
  },
  address: {
    city: string;
    postalCode: string;
    coordinates?: { lat: number; lng: number };
  },
): ServiceabilityResult {
  const maxRadius = restaurant.deliveryRadiusKm ?? 15;

  // 1. Check GPS distance if both coordinates have finite lat/lng values
  if (
    restaurant.location &&
    address.coordinates &&
    Number.isFinite(restaurant.location.lat) &&
    Number.isFinite(restaurant.location.lng) &&
    Number.isFinite(address.coordinates.lat) &&
    Number.isFinite(address.coordinates.lng)
  ) {
    const distanceKm = haversineDistanceKm(restaurant.location, address.coordinates);
    if (distanceKm > maxRadius) {
      return {
        serviceable: false,
        distanceKm,
        estimatedMinutes: 0,
        reason: `Address is ${distanceKm} km away (outside ${maxRadius} km delivery zone)`,
      };
    }
    return {
      serviceable: true,
      distanceKm,
      estimatedMinutes: Math.max(18, Math.round(15 + distanceKm * 3.2)),
    };
  }

  // 2. Check explicit postal code allowlist if configured
  if (restaurant.serviceablePostalCodes && restaurant.serviceablePostalCodes.length > 0) {
    const normalizedPin = address.postalCode.trim();
    const pinPrefix = normalizedPin.slice(0, 3);
    const matchesPin =
      restaurant.serviceablePostalCodes.includes(normalizedPin) ||
      restaurant.serviceablePostalCodes.includes(`${pinPrefix}*`);
    if (matchesPin) {
      return { serviceable: true, estimatedMinutes: 28 };
    }
  }

  // 3. Fallback to city match
  if (restaurant.city.trim().toLowerCase() !== address.city.trim().toLowerCase()) {
    return {
      serviceable: false,
      estimatedMinutes: 0,
      reason: `This kitchen delivers in ${restaurant.city} only (selected address is in ${address.city})`,
    };
  }

  return { serviceable: true, estimatedMinutes: 28 };
}
