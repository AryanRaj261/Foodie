"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppHeader } from "../../../../components/AppHeader";

type TrackingData = {
  orderId: string;
  restaurantName: string;
  distanceKm?: number;
  current: { status: string; label: string; detail: string };
  timeline: { status: string; label: string; detail: string; complete: boolean }[];
  estimatedMinutes: number;
  courier: { name: string; rating: number; vehicle: string } | null;
};

export default function TrackingPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id ?? "FD-401028";
  const [step, setStep] = useState(1);
  const [tracking, setTracking] = useState<TrackingData | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${encodeURIComponent(orderId)}/tracking?step=${step}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => payload?.data && setTracking(payload.data as TrackingData))
      .catch(() => undefined);
  }, [orderId, step]);

  useEffect(() => {
    const timer = window.setInterval(() => setStep((current) => Math.min(current + 1, 4)), 8000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="subpage-shell">
      <AppHeader />
      <section className="tracking section">
        <div className="tracking-intro">
          <p className="eyebrow">
            Order {orderId} · <span className="live-pulse">Live tracking</span>
          </p>
          <h1>
            {tracking?.current.label ?? "Connecting to kitchen"}
            <br />
            with care.
          </h1>
          <p>
            {tracking?.current.detail ?? "We are fetching the latest status."}{" "}
            {tracking?.restaurantName && (
              <>
                From <b>{tracking.restaurantName}</b>.{" "}
              </>
            )}
            Estimated arrival: <b>{tracking ? `${tracking.estimatedMinutes || 1} min` : "24 min"}</b>
            {typeof tracking?.distanceKm === "number" ? ` (${tracking.distanceKm} km away).` : "."}
          </p>
          <div className="map">
            <div className="route" />
            <div className="pin kitchen">
              ♨<small>{tracking?.restaurantName ?? "Kitchen"}</small>
            </div>
            <div className="pin home">
              ⌂<small>You</small>
            </div>
            <div className={step >= 3 ? "rider enroute" : "rider"}>🛵</div>
            <span className="map-label">Live tracking simulated in demo mode · updates every 8s</span>
          </div>
        </div>
        <aside className="timeline">
          {tracking?.courier ? (
            <div className="rider-card">
              <span>RS</span>
              <div>
                <small>Your delivery partner</small>
                <b>{tracking.courier.name}</b>
                <em>
                  ★ {tracking.courier.rating} · on a {tracking.courier.vehicle.toLowerCase()}
                </em>
              </div>
            </div>
          ) : (
            <div className="rider-card waiting-rider">
              <span>⌛</span>
              <div>
                <small>Delivery assignment</small>
                <b>Finding the best nearby partner</b>
                <em>We&apos;ll notify you when they&apos;re on the way.</em>
              </div>
            </div>
          )}
          <div className="timeline-list">
            {(tracking?.timeline ?? []).map((event, index) => (
              <div className={event.complete ? "timeline-step done" : "timeline-step"} key={event.status}>
                <i>{event.complete ? "✓" : ""}</i>
                <div>
                  <b>{event.label}</b>
                  <p>{event.detail}</p>
                  {event.complete && <small>{index === 0 ? "Just now" : "Live status event"}</small>}
                </div>
              </div>
            ))}
          </div>
          <Link href="/#menu" className="outline-button" style={{ display: "inline-block", textDecoration: "none" }}>
            Order something else
          </Link>
        </aside>
      </section>
    </div>
  );
}
