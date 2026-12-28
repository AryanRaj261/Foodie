"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Input, VegIndicator } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { formatINR } from "@/lib/utils";

export function CartSheet() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeCartItem, applyCoupon, notify } = useApp();
  const [couponInput, setCouponInput] = useState(cart.couponCode || "");
  const [applying, setApplying] = useState(false);

  if (!cartOpen) return null;

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
    } catch (err) {
      notify(err instanceof Error ? err.message : "Invalid coupon", "error");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-charcoal/45 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onMouseDown={() => setCartOpen(false)}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/75 bg-cream/92 shadow-[-24px_0_64px_-16px_rgba(28,25,23,0.45)] backdrop-blur-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/70 bg-white/65 px-6 py-4 backdrop-blur-lg">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-orange-primary">Your Feast</p>
            <h2 className="font-display text-xl font-bold text-charcoal">
              Shopping Cart {cart.restaurant ? `· ${cart.restaurant.name}` : ""}
            </h2>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={() => setCartOpen(false)} aria-label="Close cart">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {cart.items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState
              compact
              icon={ShoppingBag}
              eyebrow="Empty Bag"
              title="Your cart is empty"
              description="Explore curated restaurants and add your favorite dishes to get started."
              action={{ label: "Browse Restaurants", href: "/restaurants", onClick: () => setCartOpen(false) }}
              className="w-full shadow-none"
            />
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {cart.items.map((item) => {
                const addonsPrice = item.selectedAddons.reduce((s, a) => s + a.price, 0);
                return (
                  <div
                    key={item._id}
                    className="fh-glass fh-glow-tile flex gap-3 rounded-2xl p-3"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <VegIndicator isVeg={item.isVeg} />
                          <h4 className="truncate text-sm font-bold text-charcoal">{item.name}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeCartItem(item._id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#78716C] hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {item.selectedAddons.length > 0 && (
                        <p className="mt-0.5 text-xs text-charcoal-muted">
                          + {item.selectedAddons.map((a) => a.name).join(", ")}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-charcoal">
                          {formatINR((item.unitPrice + addonsPrice) * item.quantity)}
                        </span>
                        <div className="inline-flex items-center gap-2 rounded-lg border border-border-warm bg-cream px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => void updateCartQty(item._id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-1 text-charcoal hover:text-orange-primary"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-4 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => void updateCartQty(item._id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-1 text-charcoal hover:text-orange-primary"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              <form onSubmit={handleCoupon} className="flex gap-2 pt-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-primary" />
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon (FOODIE20 / WELCOME100)"
                    className="h-10 pl-9 text-xs uppercase"
                  />
                </div>
                <Button type="submit" variant="dark" size="sm" className="h-10" disabled={applying}>
                  Apply
                </Button>
              </form>
            </div>

            <div className="border-t border-white/75 bg-white/72 p-5 space-y-3 backdrop-blur-xl shadow-[0_-12px_32px_-16px_rgba(28,25,23,0.16)]">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-charcoal-muted">
                  <span>Item subtotal</span>
                  <span>{formatINR(cart.pricing.subtotal)}</span>
                </div>
                {cart.pricing.discount > 0 && (
                  <div className="flex justify-between font-semibold text-veg">
                    <span>Coupon savings ({cart.couponCode})</span>
                    <span>-{formatINR(cart.pricing.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-charcoal-muted">
                  <span>Delivery fee</span>
                  <span>{cart.pricing.deliveryFee === 0 ? "FREE" : formatINR(cart.pricing.deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-charcoal-muted">
                  <span>GST (5%) + Platform fee</span>
                  <span>{formatINR(cart.pricing.tax + cart.pricing.platformFee)}</span>
                </div>
                <div className="flex justify-between border-t border-border-warm pt-2 text-base font-bold text-charcoal">
                  <span>To pay</span>
                  <span>{formatINR(cart.pricing.total)}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="outline" onClick={() => setCartOpen(false)}>
                  <Link href="/cart">Full Cart</Link>
                </Button>
                <Button asChild onClick={() => setCartOpen(false)}>
                  <Link href="/checkout">Checkout →</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
