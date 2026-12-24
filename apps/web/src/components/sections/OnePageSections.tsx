"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RESTAURANTS } from "../../lib/catalog";
import type { UserLocation } from "../../lib/geo";
import { AdvancedCustomerHub } from "../../features/customer-tools/components/AdvancedCustomerHub";
import { useFavouritesStore } from "../../stores/favourites.store";
import { ScrollReveal } from "../animations/ScrollReveal";
import { TiltCard } from "../animations/TiltCard";

export function InlineFavouritesSection({
  onFilterRestaurant,
  onJumpToMenu,
}: {
  onFilterRestaurant: (name: string) => void;
  onJumpToMenu: () => void;
}) {
  const { ids, hydrated, hydrate, toggle } = useFavouritesStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const saved = RESTAURANTS.filter((restaurant) => ids.includes(restaurant.id));

  return (
    <section className="mc-section mc-onepage-section" id="favourites" aria-labelledby="mc-fav-title">
      <div className="mc-section-head">
        <div>
          <p className="mc-eyebrow">Saved shortlist</p>
          <h2 id="mc-fav-title">
            Your <em>favourites</em>
          </h2>
        </div>
        <button type="button" className="mc-text-link" onClick={onJumpToMenu}>
          Browse menu ↑
        </button>
      </div>

      {!hydrated ? (
        <p className="mc-muted-note">Loading favourites…</p>
      ) : saved.length === 0 ? (
        <div className="mc-empty-inline">
          <span aria-hidden="true">♡</span>
          <div>
            <b>No saved spots yet</b>
            <p>Tap the heart icon on any card in the menu above to pin it right here for quick reorders.</p>
          </div>
          <button type="button" className="mc-cta-btn" onClick={onJumpToMenu}>
            Explore menu ↑
          </button>
        </div>
      ) : (
        <div className="mc-fav-grid">
          {saved.map((restaurant, idx) => (
            <motion.div
              key={restaurant.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
            >
              <TiltCard className="tilt-radius-lg mc-tilt-fill" maxTilt={4}>
                <article className="mc-fav-card">
                  <img src={restaurant.image} alt={restaurant.name} loading="lazy" />
                  <div className="mc-fav-body">
                    <div className="mc-fav-top">
                      <h3>{restaurant.name}</h3>
                      <span className="rating">★ {restaurant.rating}</span>
                    </div>
                    <p>{restaurant.cuisine}</p>
                    <div className="mc-fav-actions">
                      <button
                        type="button"
                        className="mc-fav-open"
                        onClick={() => onFilterRestaurant(restaurant.name)}
                      >
                        Show dishes ↑
                      </button>
                      <button
                        type="button"
                        className="mc-fav-remove"
                        aria-label={`Remove ${restaurant.name} from favourites`}
                        onClick={() => toggle(restaurant.id)}
                      >
                        ♥ Saved
                      </button>
                    </div>
                  </div>
                </article>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}

type TrackingState = {
  orderId: string;
  restaurantName?: string;
  distanceKm?: number;
  current: { status: string; label: string; detail: string };
  timeline: { status: string; label: string; detail: string; complete: boolean }[];
  estimatedMinutes: number;
  courier: { name: string; rating: number; vehicle: string } | null;
};

// Quadratic Bezier curve points for the live rider SVG route (M 70 190 Q 250 40 430 120)
const ROUTE_PROGRESS = [0, 0.2, 0.45, 0.75, 1] as const;
function pointOnRoute(t: number): { x: number; y: number } {
  const x = (1 - t) * (1 - t) * 70 + 2 * (1 - t) * t * 250 + t * t * 430;
  const y = (1 - t) * (1 - t) * 190 + 2 * (1 - t) * t * 40 + t * t * 120;
  return { x, y };
}

export function InlineTrackingSection({
  orderId,
  initialEta,
  locationArea,
  location,
  onOpenLocation,
  onJumpToMenu,
}: {
  orderId: string;
  initialEta: number | null;
  locationArea: string;
  location?: UserLocation;
  onOpenLocation?: () => void;
  onJumpToMenu: () => void;
}) {
  const [trackedId, setTrackedId] = useState(orderId);
  const [prevOrderId, setPrevOrderId] = useState(orderId);
  const [lookupInput, setLookupInput] = useState("");
  const [step, setStep] = useState(1);
  const [autoPlay, setAutoPlay] = useState(true);
  const [copied, setCopied] = useState(false);
  const [tracking, setTracking] = useState<TrackingState | null>(null);

  if (orderId !== prevOrderId) {
    setPrevOrderId(orderId);
    setTrackedId(orderId);
    setStep(1);
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/orders/${encodeURIComponent(trackedId)}/tracking?step=${step}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (active && payload?.data) setTracking(payload.data as TrackingState);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [trackedId, step]);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => setStep((current) => (current >= 4 ? 4 : current + 1)), 8000);
    return () => window.clearInterval(timer);
  }, [trackedId, autoPlay]);

  const events = tracking?.timeline ?? [];
  const activeCourier = tracking?.courier;
  const displayedEta = step >= 4 ? 0 : tracking ? tracking.estimatedMinutes || 1 : initialEta ?? 24;
  const progress = ROUTE_PROGRESS[step] ?? 0.2;
  const rider = pointOnRoute(progress);
  const dropLabel = location
    ? [location.area, location.city && location.city !== location.area ? location.city : ""].filter(Boolean).join(", ")
    : locationArea;

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(trackedId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some sandboxes.
    }
  };

  const handleLookup = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned || !/^[A-Z0-9._:-]+$/.test(cleaned)) return;
    setTrackedId(cleaned);
    setStep(1);
    setLookupInput("");
  };

  return (
    <section className="mc-section mc-onepage-tracking" id="tracking" aria-labelledby="mc-track-title">
      <div className="mc-section-head">
        <div>
          <p className="mc-eyebrow">
            Order {trackedId} · <span className="live-pulse">{autoPlay ? "Live tracking" : "Paused"}</span>
          </p>
          <h2 id="mc-track-title">
            {tracking?.current.label ?? "Track your order"} <em>live</em>
          </h2>
        </div>

        <div className="mc-tracker-head-actions">
          <button type="button" className="mc-chip-btn" onClick={copyId}>
            {copied ? "✓ Copied ID" : "Copy ID"}
          </button>
          <form className="mc-tracker-lookup" onSubmit={handleLookup}>
            <input
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Track order ID…"
              aria-label="Track order by ID"
            />
            <button type="submit">Track</button>
          </form>
        </div>
      </div>

      {/* Live Progress Bar & Playback Controls */}
      <div className="mc-tracker-toolbar">
        <div className="mc-tracker-stats">
          <span>
            <small>ETA</small>
            <b>{step >= 4 ? "Arrived" : `~${displayedEta} min`}</b>
          </span>
          <span>
            <small>Kitchen</small>
            <b>{tracking?.restaurantName ?? "Mitti & Co."}</b>
          </span>
          <span>
            <small>Distance</small>
            <b>{tracking?.distanceKm !== undefined ? `${tracking.distanceKm} km` : "Local"}</b>
          </span>
          <span>
            <small>Drop pin</small>
            <b>{dropLabel}</b>
          </span>
        </div>

        <div className="mc-tracker-controls">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step <= 0} aria-label="Previous step">
            ← Prev
          </button>
          <button type="button" onClick={() => setAutoPlay((p) => !p)}>
            {autoPlay ? "Pause" : "Resume"}
          </button>
          <button type="button" onClick={() => setStep((s) => (s >= 4 ? 0 : s + 1))}>
            {step >= 4 ? "Replay ↺" : `Next (${step + 1}/5) →`}
          </button>
        </div>
      </div>

      <div className="mc-tracker-progress" aria-label={`Delivery progress ${Math.round(progress * 100)}%`}>
        <motion.div
          className="mc-tracker-progress-fill"
          animate={{ width: `${Math.max(6, progress * 100)}%` }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <div className="tracking mc-tracking-inline">
        <div className="tracking-intro">
          <p>
            {tracking?.current.detail ?? "We’re connecting to the kitchen."} Delivering to <b>{dropLabel}</b>
            {location ? ` (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)})` : ""}.
          </p>

          {/* Animated SVG Route Tracker */}
          <div className="mc-live-map" role="img" aria-label={`Live route from kitchen to ${dropLabel}, step ${step + 1} of 5`}>
            <svg viewBox="0 0 500 240" className="mc-route-svg" aria-hidden="true">
              <defs>
                <linearGradient id="mcRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#ff6a2b" />
                  <stop offset="100%" stopColor="#f8c553" />
                </linearGradient>
              </defs>
              {/* Decorative city-block roads */}
              <path d="M 0 60 L 500 80 M 0 165 L 500 140 M 140 0 L 120 240 M 320 0 L 350 240" className="mc-map-grid-line" />
              {/* Full planned route */}
              <path d="M 70 190 Q 250 40 430 120" className="mc-route-track" fill="none" />
              {/* Animated covered route */}
              <motion.path
                d="M 70 190 Q 250 40 430 120"
                stroke="url(#mcRouteGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                initial={{ pathLength: 0.2 }}
                animate={{ pathLength: Math.max(0.02, progress) }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Kitchen Origin Pin */}
              <g transform="translate(70, 190)">
                <circle r="16" fill="rgba(255, 106, 43, 0.22)" />
                <circle r="9" fill="#ff6a2b" stroke="#0b2017" strokeWidth="2.5" />
              </g>
              {/* Customer Drop Pin */}
              <g transform="translate(430, 120)">
                <circle r="18" fill="rgba(44, 165, 109, 0.24)" />
                <circle r="10" fill="#2ca56d" stroke="#faf5ea" strokeWidth="2.5" />
              </g>
              {/* Live Moving Rider Beacon */}
              <motion.g
                initial={{ x: rider.x, y: rider.y }}
                animate={{ x: rider.x, y: rider.y }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              >
                <circle r="22" className="mc-rider-pulse" />
                <circle r="11" fill="#f8c553" stroke="#0b2017" strokeWidth="2.5" />
              </motion.g>
            </svg>

            <div className="mc-map-label-pin origin">
              <small>Kitchen</small>
              <b>{tracking?.restaurantName ?? "Mitti & Co."}</b>
            </div>
            <div className="mc-map-label-pin dest">
              <small>Drop pin</small>
              <b>{locationArea}</b>
            </div>

            <div className="mc-map-bottom-bar">
              <span>{step >= 4 ? "Delivered to doorstep" : `Step ${step + 1}/5 · ${Math.round(progress * 100)}% route covered`}</span>
              {onOpenLocation && (
                <button type="button" onClick={onOpenLocation}>
                  ⌖ Change drop pin
                </button>
              )}
            </div>
          </div>
        </div>

        <aside className="timeline">
          {activeCourier ? (
            <div className="rider-card">
              <span>RS</span>
              <div>
                <small>Your delivery partner</small>
                <b>{activeCourier.name}</b>
                <em>
                  ★ {activeCourier.rating} · on a {activeCourier.vehicle.toLowerCase()}
                </em>
              </div>
              <button type="button" aria-label={`Call ${activeCourier.name}`}>☎</button>
            </div>
          ) : (
            <div className="rider-card waiting-rider">
              <span>⌛</span>
              <div>
                <small>Delivery assignment</small>
                <b>Finding the best nearby partner</b>
                <em>We’ll notify you when they’re on the way.</em>
              </div>
            </div>
          )}
          <div className="timeline-list">
            {events.map((event, index) => (
              <div className={event.complete ? "timeline-step done" : "timeline-step"} key={event.status}>
                <i>{event.complete ? "✓" : ""}</i>
                <div>
                  <b>{event.label}</b>
                  <p>{event.detail}</p>
                  {event.complete && <small>{index === step ? "Active now" : "Completed"}</small>}
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="outline-button" onClick={onJumpToMenu}>
            Order something else ↑
          </button>
        </aside>
      </div>
    </section>
  );
}

export function InlineToolsSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="mc-section mc-onepage-tools" id="tools" aria-labelledby="mc-tools-title">
      <ScrollReveal>
        <TiltCard className="tilt-radius-xl" maxTilt={2}>
          <div className="mc-tools-banner">
            <div>
              <p className="mc-eyebrow">Foodie Labs · All on one page</p>
              <h2 id="mc-tools-title">
                Plan, split, gift &amp; <em>reserve.</em>
              </h2>
              <p>
                Group orders, budget meal planner, table reservations, gift cards, office lunches, price alerts, and
                voice search — all right here without leaving the page.
              </p>
            </div>
            <button
              type="button"
              className="mc-cta-btn pro-shimmer-btn"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? "Hide Foodie Labs ↑" : "Open Foodie Labs ↓"}
            </button>
          </div>
        </TiltCard>
      </ScrollReveal>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            className="mc-tools-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <AdvancedCustomerHub />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
