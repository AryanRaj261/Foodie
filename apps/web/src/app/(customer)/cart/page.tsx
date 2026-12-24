"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AppHeader } from "../../../components/AppHeader";
import { Bill } from "../../../components/foodie/Bill";
import { money } from "../../../components/foodie/types";
import { calculateOrderPricing } from "../../../lib/pricing";
import { useCartStore } from "../../../stores/cart.store";

export default function CartPage() {
  const { items, coupon, hydrated, hydrate, changeQty, setCoupon, clear } = useCartStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const pricing = calculateOrderPricing(items, coupon, 0);

  return (
    <div className="subpage-shell">
      <AppHeader />
      <main className="checkout section">
        <div className="checkout-header">
          <p className="eyebrow">Your little feast</p>
          <h1>Your bag</h1>
          <span>Synced automatically across all Foodie pages.</span>
        </div>
        {!hydrated ? (
          <p>Loading your bag…</p>
        ) : items.length ? (
          <div className="checkout-grid">
            <div className="cart-items">
              {items.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img src={item.image} alt={item.name} />
                  <div>
                    <small>{item.restaurant}</small>
                    <b>{item.name}</b>
                    <span>{money(item.price)}</span>
                  </div>
                  <div className="quantity">
                    <button onClick={() => changeQty(item.id, -1)} aria-label={`Decrease ${item.name}`}>−</button>
                    <b>{item.qty}</b>
                    <button onClick={() => changeQty(item.id, 1)} aria-label={`Increase ${item.name}`}>+</button>
                  </div>
                </div>
              ))}
              <button type="button" className="outline-button" onClick={clear} style={{ marginTop: 16 }}>
                Clear bag
              </button>
            </div>
            <aside className="order-summary">
              <h2>Summary</h2>
              <div className="coupon" style={{ marginBottom: 8 }}>
                <span>✦</span>
                <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Add promo code (FOODIE20)" />
              </div>
              <Bill
                subtotal={pricing.subtotal}
                discount={pricing.discount}
                delivery={pricing.delivery}
                tip={0}
                total={pricing.total}
              />
              <Link className="checkout-button" href="/checkout" style={{ display: "block", textAlign: "center", textDecoration: "none" }}>
                Continue to checkout →
              </Link>
            </aside>
          </div>
        ) : (
          <div className="empty">
            <span>⌂</span>
            <h2>Your bag is empty</h2>
            <p>Explore nearby kitchens to add your favourite dishes.</p>
            <Link className="ink-button" href="/#menu" style={{ display: "inline-block", textDecoration: "none" }}>
              Browse menu →
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
