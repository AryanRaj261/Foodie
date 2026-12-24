export type Coordinates = {
  lat: number;
  lng: number;
};

export type UserLocation = {
  label: string;
  area: string;
  city: string;
  state?: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  distanceKm?: number;
  source: "gps" | "ip" | "search" | "preset";
};

export const PRESET_LOCATIONS: UserLocation[] = [
  {
    label: "Patia",
    area: "Patia",
    city: "Bhubaneswar",
    formattedAddress: "KIIT Road, Patia, Bhubaneswar, Odisha",
    lat: 20.3533,
    lng: 85.8266,
    source: "preset",
  },
  {
    label: "Saheed Nagar",
    area: "Saheed Nagar",
    city: "Bhubaneswar",
    formattedAddress: "Janpath Road, Saheed Nagar, Bhubaneswar, Odisha",
    lat: 20.2906,
    lng: 85.8436,
    source: "preset",
  },
  {
    label: "Jaydev Vihar",
    area: "Jaydev Vihar",
    city: "Bhubaneswar",
    formattedAddress: "Nandankanan Road, Jaydev Vihar, Bhubaneswar, Odisha",
    lat: 20.2996,
    lng: 85.8245,
    source: "preset",
  },
  {
    label: "Nayapalli",
    area: "Nayapalli",
    city: "Bhubaneswar",
    formattedAddress: "IRC Village, Nayapalli, Bhubaneswar, Odisha",
    lat: 20.2913,
    lng: 85.8058,
    source: "preset",
  },
  {
    label: "Kharvel Nagar",
    area: "Kharvel Nagar",
    city: "Bhubaneswar",
    formattedAddress: "Unit 3, Kharvel Nagar, Bhubaneswar, Odisha",
    lat: 20.2738,
    lng: 85.8396,
    source: "preset",
  },
  {
    label: "Khandagiri",
    area: "Khandagiri",
    city: "Bhubaneswar",
    formattedAddress: "NH-16, Khandagiri Square, Bhubaneswar, Odisha",
    lat: 20.2569,
    lng: 85.7792,
    source: "preset",
  },
];

export const DEFAULT_LOCATION: UserLocation = PRESET_LOCATIONS[0];

export function isValidCoordinates(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** Great-circle distance in kilometers rounded to 1 decimal place. */
export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

/** Distance-adjusted ETA in minutes. */
export function estimateDeliveryMinutes(distanceKm: number, baseMinutes = 18): number {
  const safeDistance = Math.max(0, distanceKm);
  return Math.round(baseMinutes + safeDistance * 3.5);
}

export function formatEtaRange(minutes: number): string {
  const low = Math.max(12, minutes - 3);
  return `${low}–${low + 6} min`;
}

export function findNearestPreset(coords: Coordinates): UserLocation {
  let closest = PRESET_LOCATIONS[0];
  let best = haversineDistanceKm(coords, closest);
  for (const preset of PRESET_LOCATIONS.slice(1)) {
    const distance = haversineDistanceKm(coords, preset);
    if (distance < best) {
      best = distance;
      closest = preset;
    }
  }
  // Never mislabel coordinates far outside Bhubaneswar as Patia/Bhubaneswar.
  if (best > 25) {
    const lat = Math.round(coords.lat * 10000) / 10000;
    const lng = Math.round(coords.lng * 10000) / 10000;
    return {
      label: "Current location",
      area: `PIN ${lat.toFixed(2)}, ${lng.toFixed(2)}`,
      city: "",
      formattedAddress: `Coordinates (${lat}, ${lng})`,
      lat: coords.lat,
      lng: coords.lng,
      source: "gps",
    };
  }
  return {
    ...closest,
    lat: coords.lat,
    lng: coords.lng,
    formattedAddress:
      best <= 2
        ? closest.formattedAddress
        : `Near ${closest.area}, ${closest.city} (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
    source: "gps",
  };
}
