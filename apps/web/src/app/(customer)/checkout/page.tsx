"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, startTransition, useEffect, useRef, useState } from "react";
import { AppHeader } from "../../../components/AppHeader";
import { LocationModal } from "../../../components/LocationModal";
import { Bill } from "../../../components/foodie/Bill";
import { money } from "../../../components/foodie/types";
import { DEFAULT_LOCATION, type UserLocation } from "../../../lib/geo";
import { calculateOrderPricing } from "../../../lib/pricing";
import { useCartStore } from "../../../stores/cart.store";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, coupon, hydrated, hydrate, setCoupon, clear } = useCartStore();
  const [location, setLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [radiusKm, setRadiusKm] = useState(12);
  const [locationOpen, setLocationOpen] = useState(false);
  const [address, setAddress] = useState(DEFAULT_LOCATION.formattedAddress);
  const [payment, setPayment] = useState("UPI · Foodie test mode");
  const [tip, setTip] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const idemKey = useRef<string | null>(null);

  useEffect(() => {
    hydrate();
    try {
      const raw = window.localStorage.getItem("foodie-location");
      if (raw) {
        const parsed = JSON.parse(raw) as UserLocation;
        if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lng)) {
          startTransition(() => {
            setLocation(parsed);
            setAddress(parsed.formattedAddress || `${parsed.area}, ${parsed.city}`);
          });
        }
      }
    } catch {
      // Ignore storage errors.
    }
  }, [hydrate]);

  useEffect(() => {
    idemKey.current = null;
  }, [items, coupon, tip]);

  const pricing = calculateOrderPricing(items, coupon, tip);

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    if (!items.length || submitting) return;
    setSubmitting(true);
    setError("");
    const key = idemKey.current ?? crypto.randomUUID();
    idemKey.current = key;

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({
          items: items.map((item) => ({ id: item.id, qty: item.qty })),
          address,
          paymentMethod: payment,
          coupon,
          tip,
          location: { lat: location.lat, lng: location.lng, label: location.area },
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error ?? "Unable to place order. Please review your details.");
        return;
      }
      idemKey.current = null;
      clear();
      router.push(`/tracking/${encodeURIComponent(payload.orderId)}`);
    } catch {
      setError("Could not reach checkout right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="subpage-shell">
      <AppHeader />
      <main className="checkout section">
        <div className="checkout-header">
          <p className="eyebrow">A few more steps</p>
          <h1>Finish your order</h1>
          <span>Demo checkout — server-verified pricing & delivery radius, no real payment charged.</span>
        </div>

        {!hydrated ? (
          <p>Loading your bag…</p>
        ) : !items.length ? (
          <div className="empty">
            <span>⌂</span>
            <h2>Your bag is empty</h2>
            <p>Add dishes from a nearby kitchen before checking out.</p>
            <Link href="/#menu" className="ink-button" style={{ textDecoration: "none", display: "inline-block" }}>
              Browse menu →
            </Link>
          </div>
        ) : (
          <form onSubmit={submitOrder} className="checkout-grid">
            <div className="checkout-form">
              <fieldset>
                <legend>1. Delivery details</legend>
                <div className="checkout-location-bar">
                  <span>
                    ⌖ <b>{location.area}</b> ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})
                  </span>
                  <button type="button" onClick={() => setLocationOpen(true)}>
                    Change live location
                  </button>
                </div>
                <label>
                  Deliver to
                  <input value={address} onChange={(e) => setAddress(e.target.value)} required />
                </label>
              </fieldset>
              <fieldset>
                <legend>2. Payment method</legend>
                {["UPI · Foodie test mode", "Credit / debit card · test mode", "Cash on delivery"].map((option) => (
                  <label className={payment === option ? "payment selected" : "payment"} key={option}>
                    <input
                      type="radio"
                      value={option}
                      checked={payment === option}
                      onChange={(e) => setPayment(e.target.value)}
                    />
                    <span>{option}</span>
                    <b>{payment === option ? "✓" : ""}</b>
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>3. Tip for your delivery partner</legend>
                <div className="tip-row">
                  {[0, 20, 40, 60].map((amount) => (
                    <button
                      type="button"
                      key={amount}
                      className={tip === amount ? "tip selected" : "tip"}
                      onClick={() => setTip(amount)}
                    >
                      {amount ? money(amount) : "No tip"}
                    </button>
                  ))}
                </div>
              </fieldset>
              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
            </div>
            <aside className="order-summary">
              <h2>Your order</h2>
              {items.map((item) => (
                <div className="summary-item" key={item.id}>
                  <span>
                    {item.qty}× {item.name}
                  </span>
                  <b>{money(item.qty * item.price)}</b>
                </div>
              ))}
              <div className="coupon" style={{ margin: "12px 0" }}>
                <span>✦</span>
                <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Promo code (FOODIE20)" />
              </div>
              <Bill
                subtotal={pricing.subtotal}
                discount={pricing.discount}
                delivery={pricing.delivery}
                tip={pricing.tip}
                total={pricing.total}
              />
              <button className="place-order" disabled={submitting}>
                {submitting ? "Placing order…" : `Place order · ${money(pricing.total)}`} →
              </button>
            </aside>
          </form>
        )}
      </main>

      {locationOpen && (
        <LocationModal
          current={location}
          radiusKm={radiusKm}
          onSelect={(next) => {
            setLocation(next);
            setAddress(next.formattedAddress || `${next.area}, ${next.city}`);
            try {
              window.localStorage.setItem("foodie-location", JSON.stringify(next));
            } catch {
              // Ignore storage failures.
            }
          }}
          onRadiusChange={setRadiusKm}
          onClose={() => setLocationOpen(false)}
        />
      )}
    </div>
  );
}
