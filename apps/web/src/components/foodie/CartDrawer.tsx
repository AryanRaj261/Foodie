"use client";

import { FormEvent, useEffect, useState } from "react";
import type { UserLocation } from "../../lib/geo";
import { calculateDiscount } from "../../lib/pricing";
import { Bill } from "./Bill";
import { money, type CartLine } from "./types";

export function CartDrawer({
  cart,
  subtotal,
  discount,
  delivery,
  coupon,
  setCoupon,
  tip,
  setTip,
  total,
  location,
  address,
  setAddress,
  payment,
  setPayment,
  submitting,
  initialStep = "bag",
  onLocation,
  onClose,
  onQty,
  onSubmitOrder,
}: {
  cart: CartLine[];
  subtotal: number;
  discount: number;
  delivery: number;
  coupon: string;
  setCoupon: (s: string) => void;
  tip: number;
  setTip: (n: number) => void;
  total: number;
  location: UserLocation;
  address: string;
  setAddress: (s: string) => void;
  payment: string;
  setPayment: (s: string) => void;
  submitting: boolean;
  initialStep?: "bag" | "checkout";
  onLocation: () => void;
  onClose: () => void;
  onQty: (id: number, d: number) => void;
  onSubmitOrder: (event: FormEvent) => void;
}) {
  const [step, setStep] = useState<"bag" | "checkout">(cart.length ? initialStep : "bag");
  const [prevStepInputs, setPrevStepInputs] = useState({ initialStep, hasItems: cart.length > 0 });
  const [draftCoupon, setDraftCoupon] = useState(coupon);
  const [prevCoupon, setPrevCoupon] = useState(coupon);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (coupon !== prevCoupon) {
    setPrevCoupon(coupon);
    setDraftCoupon(coupon);
  }

  const hasItems = cart.length > 0;
  if (prevStepInputs.initialStep !== initialStep || prevStepInputs.hasItems !== hasItems) {
    setPrevStepInputs({ initialStep, hasItems });
    setStep(hasItems ? initialStep : "bag");
  }

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const applyCoupon = (event: FormEvent) => {
    event.preventDefault();
    const code = draftCoupon.trim().toUpperCase();
    if (!code) {
      setCoupon("");
      setCouponFeedback(null);
      return;
    }
    const saving = calculateDiscount(subtotal, code);
    if (saving > 0) {
      setCoupon(code);
      setCouponFeedback({ ok: true, text: `${code} applied — you save ${money(saving)}!` });
    } else if (code === "NOORI150" && subtotal < 500) {
      setCoupon("");
      setCouponFeedback({ ok: false, text: `Add ${money(500 - subtotal)} more to unlock NOORI150.` });
    } else {
      setCoupon("");
      setCouponFeedback({ ok: false, text: `Code "${code}" is invalid. Try FOODIE20 or NOORI150.` });
    }
  };

  return (
    <div className="cart-layer" onMouseDown={onClose}>
      <aside
        className="cart"
        role="dialog"
        aria-modal="true"
        aria-label={step === "checkout" ? "Checkout" : "Shopping bag"}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="cart-head">
          <div>
            <p className="eyebrow">{step === "checkout" ? "Step 2 of 2 · Demo checkout" : "Your little feast"}</p>
            <h2>{step === "checkout" ? "Checkout" : "Bag"}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close bag">×</button>
        </div>

        {!cart.length ? (
          <div className="empty bag-empty">
            <span>⌂</span>
            <h2>Your bag is empty</h2>
            <p>Find a plate that makes your day.</p>
            <button type="button" className="ink-button" onClick={onClose}>
              Keep exploring
            </button>
          </div>
        ) : step === "bag" ? (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img src={item.image} alt={item.name} loading="lazy" />
                  <div>
                    <small>{item.restaurant}</small>
                    <b>{item.name}</b>
                    <span>{money(item.price)}</span>
                  </div>
                  <div className="quantity">
                    <button type="button" onClick={() => onQty(item.id, -1)} aria-label={`Decrease quantity of ${item.name}`}>−</button>
                    <b>{item.qty}</b>
                    <button type="button" onClick={() => onQty(item.id, 1)} aria-label={`Increase quantity of ${item.name}`}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <form className="coupon" onSubmit={applyCoupon}>
              <span>✦</span>
              <input
                value={draftCoupon}
                onChange={(e) => {
                  setDraftCoupon(e.target.value);
                  setCouponFeedback(null);
                }}
                placeholder="Add a promo code"
                aria-label="Promo code"
              />
              <button type="submit">Apply</button>
            </form>
            <small className="coupon-hint" role={couponFeedback ? "status" : undefined}>
              {couponFeedback ? (
                <span style={{ color: couponFeedback.ok ? "var(--olive)" : "#c93b2b", fontWeight: 600 }}>
                  {couponFeedback.ok ? "✓ " : ""}{couponFeedback.text}
                </span>
              ) : (
                <>Try <b>FOODIE20</b> for 20% off, up to ₹120.</>
              )}
            </small>
            <Bill subtotal={subtotal} discount={discount} delivery={delivery} tip={0} total={total - tip} />
            <button type="button" className="checkout-button" onClick={() => setStep("checkout")}>
              Checkout · {money(total - tip)} <span>→</span>
            </button>
          </>
        ) : (
          <form className="drawer-checkout-form" onSubmit={onSubmitOrder}>
            <button type="button" className="drawer-back-link" onClick={() => setStep("bag")}>
              ← Back to bag
            </button>

            <div className="drawer-checkout-block">
              <div className="drawer-checkout-row">
                <span>⌖ <b>{location.area}</b></span>
                <button type="button" onClick={onLocation}>Change</button>
              </div>
              <label>
                Delivery address
                <input value={address} onChange={(e) => setAddress(e.target.value)} required minLength={5} />
              </label>
            </div>

            <div className="drawer-checkout-block">
              <small className="drawer-label">Payment method (demo)</small>
              <div className="drawer-payment-list">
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
              </div>
            </div>

            <div className="drawer-checkout-block">
              <small className="drawer-label">Tip for your delivery partner</small>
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
            </div>

            <Bill subtotal={subtotal} discount={discount} delivery={delivery} tip={tip} total={total} />
            <button type="submit" className="checkout-button" disabled={submitting}>
              {submitting ? "Placing order…" : `Place order · ${money(total)}`} <span>→</span>
            </button>
            <p className="secure-note">🔒 Demo checkout — server-verified pricing, no real payment charged.</p>
          </form>
        )}
      </aside>
    </div>
  );
}
