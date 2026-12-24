"use client";

import { startTransition, useEffect, useState } from "react";
import { isValidCoordinates, PRESET_LOCATIONS, type UserLocation } from "../lib/geo";

type LocationModalProps = {
  current: UserLocation;
  nearbyLocalities?: UserLocation[];
  radiusKm: number;
  onSelect: (location: UserLocation, nearby?: UserLocation[]) => void;
  onRadiusChange: (radiusKm: number) => void;
  onClose: () => void;
};

const RADIUS_OPTIONS = [3, 5, 10, 25] as const;
const RECENT_KEY = "foodie-recent-locations";

type LocateStage = "idle" | "gps" | "wifi" | "ip" | "resolve";

function parseCoordinatePair(raw: string): { lat: number; lng: number } | null {
  const match = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return isValidCoordinates(lat, lng) ? { lat, lng } : null;
}

function saveRecentLocation(loc: UserLocation): UserLocation[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const existing = raw ? (JSON.parse(raw) as UserLocation[]) : [];
    const safeList = Array.isArray(existing) ? existing : [];
    const deduped = [loc, ...safeList.filter((item) => item.area !== loc.area || item.city !== loc.city)].slice(0, 5);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(deduped));
    return deduped;
  } catch {
    return [loc];
  }
}

export function LocationModal({
  current,
  nearbyLocalities = [],
  radiusKm,
  onSelect,
  onRadiusChange,
  onClose,
}: LocationModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserLocation[]>([]);
  const [recent, setRecent] = useState<UserLocation[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [sourceNote, setSourceNote] = useState("");
  const [providerLabel, setProviderLabel] = useState("");
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [stage, setStage] = useState<LocateStage>("idle");
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [locatingLabel, setLocatingLabel] = useState("Set my current location");
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as UserLocation[];
        if (Array.isArray(parsed)) {
          startTransition(() => setRecent(parsed.slice(0, 5)));
        }
      }
    } catch {
      // Ignore storage errors.
    }
    fetch("/api/location?provider=status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.google) setProviderLabel("Google Maps active");
        else if (data.geoapify) setProviderLabel("Geoapify active");
        else setProviderLabel("Live OSM + BigDataCloud");
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const parsedCoords = parseCoordinatePair(query);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || parseCoordinatePair(trimmed)) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const response = await fetch(`/api/location?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const payload = await response.json();
        if (!response.ok) {
          setError(payload?.error ?? "Unable to search locations right now.");
          setResults([]);
          setHasSearched(true);
          return;
        }
        setResults(Array.isArray(payload.data) ? payload.data : []);
        setHasSearched(true);
        setSourceNote(
          payload.source === "google"
            ? "Live results via Google Maps"
            : payload.source === "geoapify"
              ? "Live results via Geoapify"
              : payload.source === "photon"
                ? "Live results via Photon (OSM)"
                : payload.source === "nominatim"
                  ? "Live results via OpenStreetMap"
                  : "Offline city & neighbourhood matches",
        );
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Could not search locations. Choose a neighbourhood below.");
          setHasSearched(true);
        }
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const commitLocation = (loc: UserLocation, nearby?: UserLocation[]) => {
    setRecent(saveRecentLocation(loc));
    onSelect(loc, nearby);
    onClose();
  };

  async function tryIpFallback() {
    setStage("ip");
    setLocatingLabel("Detecting city via network…");
    try {
      const response = await fetch("/api/location?ip=1", { signal: AbortSignal.timeout(7000) });
      const payload = await response.json();
      if (response.ok && payload?.data) {
        commitLocation(payload.data as UserLocation, Array.isArray(payload.nearby) ? payload.nearby : undefined);
        return true;
      }
    } catch {
      // Fall through to direct browser lookup.
    }

    try {
      const response = await fetch(
        "https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en",
        { signal: AbortSignal.timeout(5000) },
      );
      if (response.ok) {
        const raw = (await response.json()) as {
          latitude?: number;
          longitude?: number;
          locality?: string;
          city?: string;
          principalSubdivision?: string;
          countryName?: string;
        };
        const lat = Number(raw.latitude);
        const lng = Number(raw.longitude);
        const area = raw.locality?.trim() || raw.city?.trim() || raw.principalSubdivision?.trim() || "";
        if (area && Number.isFinite(lat) && Number.isFinite(lng)) {
          commitLocation({
            label: area,
            area,
            city: raw.city?.trim() || raw.principalSubdivision?.trim() || "",
            state: raw.principalSubdivision?.trim() || undefined,
            formattedAddress: [area, raw.city !== area ? raw.city : "", raw.principalSubdivision, raw.countryName]
              .filter(Boolean)
              .join(", "),
            lat: Math.round(lat * 1_000_000) / 1_000_000,
            lng: Math.round(lng * 1_000_000) / 1_000_000,
            source: "ip",
          });
          return true;
        }
      }
    } catch {
      // Return false to display manual search message.
    }
    return false;
  }

  async function resolveCoordinates(latitude: number, longitude: number, accuracy?: number) {
    setStage("resolve");
    if (typeof accuracy === "number" && Number.isFinite(accuracy)) {
      setAccuracyMeters(Math.round(accuracy));
      setLocatingLabel(`Pinpoint fix (±${Math.round(accuracy)} m) — resolving address…`);
    } else {
      setLocatingLabel("Resolving exact address & nearby areas…");
    }
    try {
      const response = await fetch(
        `/api/location?lat=${encodeURIComponent(String(latitude))}&lng=${encodeURIComponent(String(longitude))}`,
        { signal: AbortSignal.timeout(8000) },
      );
      const payload = await response.json();
      if (!response.ok || !payload?.data) {
        setError(payload?.error ?? "Could not resolve your address.");
        return;
      }
      commitLocation(payload.data as UserLocation, Array.isArray(payload.nearby) ? payload.nearby : undefined);
    } catch {
      setError("Could not look up your address. Try again or search manually below.");
    }
  }

  function useLiveGps() {
    setLocating(true);
    setError("");
    setAccuracyMeters(null);
    setStage("gps");
    setLocatingLabel("Acquiring high-accuracy GPS fix…");

    const finishWithFallback = async (fallbackMessage: string) => {
      const ok = await tryIpFallback();
      setLocating(false);
      setStage("idle");
      setLocatingLabel("Set my current location");
      if (!ok) setError(fallbackMessage);
    };

    if (!("geolocation" in navigator)) {
      void finishWithFallback("Live GPS is not supported in this browser. Search for your city or paste coordinates.");
      return;
    }

    const handleSuccess = async (position: GeolocationPosition) => {
      await resolveCoordinates(position.coords.latitude, position.coords.longitude, position.coords.accuracy);
      setLocating(false);
      setStage("idle");
      setLocatingLabel("Set my current location");
    };

    const handleFailure = (geoError: GeolocationPositionError) => {
      if (geoError.code === geoError.PERMISSION_DENIED) {
        setLocating(false);
        setStage("idle");
        setLocatingLabel("Set my current location");
        setError("Location permission denied. Enable it in browser settings, search any city, or paste lat, lng.");
        return;
      }
      void finishWithFallback("Couldn't detect your location automatically. Please search manually or paste coordinates.");
    };

    // Pass 1: exact high-accuracy GPS/device fix.
    navigator.geolocation.getCurrentPosition(
      handleSuccess,
      (firstError) => {
        if (firstError.code === firstError.PERMISSION_DENIED) {
          handleFailure(firstError);
          return;
        }
        // Pass 2: fast Wi-Fi/cached fix.
        setStage("wifi");
        setLocatingLabel("Refining location with Wi-Fi…");
        navigator.geolocation.getCurrentPosition(handleSuccess, handleFailure, {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 300000,
        });
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 },
    );
  }

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(`${current.lat.toFixed(6)}, ${current.lng.toFixed(6)}`);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      // Ignore clipboard restrictions.
    }
  };

  const sourceBadge =
    current.source === "gps"
      ? `Live GPS${accuracyMeters ? ` (±${accuracyMeters} m)` : ""}`
      : current.source === "ip"
        ? "Approx. network location"
        : current.source === "search"
          ? "Searched address"
          : "Preset area";

  const stageItems: Array<{ key: LocateStage; label: string }> = [
    { key: "gps", label: "GPS" },
    { key: "wifi", label: "Wi-Fi" },
    { key: "ip", label: "Network" },
    { key: "resolve", label: "Address" },
  ];
  const activeStageIndex = stageItems.findIndex((s) => s.key === stage);

  return (
    <div
      className="auth-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onMouseDown={onClose}
    >
      <section className="location-modal" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="auth-close" onClick={onClose} aria-label="Close location selector">
          ×
        </button>
        <p className="eyebrow">
          Live delivery location {providerLabel ? `· ${providerLabel}` : ""}
        </p>
        <h2 id="location-modal-title">Where should we deliver?</h2>
        <p className="auth-copy">
          Get your exact GPS pin, search any street or city, or paste <code>lat, lng</code> coordinates directly.
        </p>

        <button
          type="button"
          className="gps-button"
          onClick={useLiveGps}
          disabled={locating}
        >
          <span>⌖</span>
          <div>
            <b>{locating ? locatingLabel : "Set my current location"}</b>
            <small>High-accuracy GPS → Wi-Fi → multi-provider network fallback</small>
          </div>
          <i>{locating ? "…" : "→"}</i>
        </button>

        {locating && (
          <div className="loc-stage-bar" role="status" aria-live="polite">
            {stageItems.map((item, idx) => (
              <span
                key={item.key}
                className={
                  idx < activeStageIndex
                    ? "done"
                    : idx === activeStageIndex
                      ? "active"
                      : undefined
                }
              >
                {idx < activeStageIndex ? "✓ " : ""}{item.label}
              </span>
            ))}
          </div>
        )}

        <div className="location-search-box">
          <span>⌕</span>
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              const trimmed = next.trim();
              if (trimmed.length < 2 || parseCoordinatePair(trimmed)) {
                setResults([]);
                setHasSearched(false);
                setSourceNote("");
                setSearching(false);
              }
            }}
            placeholder="Search address, city, or paste 25.59, 85.13…"
            aria-label="Search delivery location or paste coordinates"
          />
          {searching ? (
            <small>Searching…</small>
          ) : (
            query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                style={{ fontSize: 16, paddingInline: 4 }}
              >
                ×
              </button>
            )
          )}
        </div>

        {parsedCoords && (
          <button
            type="button"
            className="loc-coord-action"
            onClick={async () => {
              setLocating(true);
              setError("");
              await resolveCoordinates(parsedCoords.lat, parsedCoords.lng);
              setLocating(false);
              setStage("idle");
            }}
          >
            ⌖ Use coordinates <b>{parsedCoords.lat.toFixed(4)}, {parsedCoords.lng.toFixed(4)}</b> →
          </button>
        )}

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <div className="radius-selector" role="group" aria-label="Delivery search radius">
          <span>Search radius</span>
          <div>
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                className={radiusKm === km ? "active" : undefined}
                aria-pressed={radiusKm === km}
                onClick={() => onRadiusChange(km)}
              >
                {km} km
              </button>
            ))}
          </div>
        </div>

        {hasSearched && !searching && results.length === 0 ? (
          <div className="location-list">
            <small className="location-list-label">No places matched “{query.trim()}”</small>
            <p style={{ margin: "6px 0 10px", fontSize: 12.5, color: "var(--muted)" }}>
              Try a broader city name (e.g. Cuttack, Patna, Bengaluru, Kolkata) or paste coordinates.
            </p>
          </div>
        ) : results.length > 0 ? (
          <div className="location-list">
            <small className="location-list-label">{sourceNote || "Search results"}</small>
            {results.map((item, index) => (
              <button
                key={`${item.lat}-${item.lng}-${index}`}
                type="button"
                onClick={() => commitLocation(item)}
              >
                <span>⌖</span>
                <div>
                  <b>{item.label}</b>
                  <small>{item.formattedAddress}</small>
                </div>
              </button>
            ))}
          </div>
        ) : nearbyLocalities.length > 0 ? (
          <div className="location-list">
            <small className="location-list-label">
              Nearby localities in {current.city || current.state || current.area}
            </small>
            {nearbyLocalities.map((item, index) => (
              <button
                key={`${item.lat}-${item.lng}-${index}`}
                type="button"
                onClick={() => commitLocation(item)}
              >
                <span>⌖</span>
                <div>
                  <b>{item.label}</b>
                  <small>
                    {item.distanceKm !== undefined ? `${item.distanceKm} km away · ` : ""}
                    {item.formattedAddress}
                  </small>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="location-list">
            <small className="location-list-label">Popular demo neighbourhoods</small>
            {PRESET_LOCATIONS.map((preset) => {
              const active = current.area === preset.area && current.source === "preset";
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={active ? "selected" : undefined}
                  onClick={() => commitLocation(preset)}
                >
                  <span>{active ? "✓" : "⌖"}</span>
                  <div>
                    <b>{preset.label}</b>
                    <small>{preset.formattedAddress}</small>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {recent.length > 0 && results.length === 0 && (
          <div className="loc-recent-strip" aria-label="Recent locations">
            <small>Recent:</small>
            {recent.map((item, idx) => (
              <button
                key={`recent-${item.lat}-${item.lng}-${idx}`}
                type="button"
                onClick={() => commitLocation(item)}
              >
                {item.area}
              </button>
            ))}
          </div>
        )}

        <div className="loc-footer-row">
          <small className="location-current-note">
            Current: <b>{current.area}</b>
            {current.city && current.city !== current.area ? `, ${current.city}` : ""} ({current.lat.toFixed(4)},{" "}
            {current.lng.toFixed(4)}) · {sourceBadge}
          </small>
          <div className="loc-footer-actions">
            <button type="button" onClick={copyCoords}>
              {copiedCoords ? "✓ Copied" : "Copy coords"}
            </button>
            {(current.source === "ip" || current.source === "preset") && !locating && (
              <button type="button" onClick={useLiveGps}>
                Retry exact GPS
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
