"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, VegIndicator } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { formatINR } from "@/lib/utils";
import type { Coupon } from "@/types";

export default function CartPage() {
  const { user, cart, updateCartQty, removeCartItem, applyCoupon, clearCart, notify } = useApp();
  const [couponInput, setCouponInput] = useState(cart.couponCode || "");
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch<Coupon[]>("/coupons")
      .then(({ data }) => setCoupons(data))
      .catch(() => undefined);
  }, []);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          eyebrow="Synced Cloud Bag"
          title="Sign in to view your cart"
          description="Your cart syncs securely with MongoDB across mobile, tablet, and desktop — complete with multi-restaurant support and coupons."
          action={{ label: "Sign in", href: "/login" }}
          secondaryAction={{ label: "Browse Restaurants", href: "/restaurants" }}
        />
      </div>
    );
  }

  const handleApply = async (code: string) => {
    setBusy(true);
    try {
      await applyCoupon(code);
      setCouponInput(code);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not apply coupon", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Shopping Cart</p>
          <h1 className="font-display text-4xl font-bold text-charcoal">
            Your Bag {cart.restaurant ? `· ${cart.restaurant.name}` : ""}
          </h1>
        </div>
        {cart.items.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={() => void clearCart()}>
            Clear Cart
          </Button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          eyebrow="Ready to Feast?"
          title="Your shopping bag is empty"
          description="Explore curated neighborhood kitchens, wood-fired classics, and pure veg favorites to unlock coupons and fast delivery."
          action={{ label: "Explore Restaurants", href: "/restaurants" }}
          secondaryAction={{ label: "Go to Home", href: "/" }}
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {cart.items.map((item) => {
              const addonsTotal = item.selectedAddons.reduce((s, a) => s + a.price, 0);
              return (
                <Card key={item._id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-24 w-24 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <VegIndicator isVeg={item.isVeg} />
                      <h3 className="font-display text-lg font-bold text-charcoal">{item.name}</h3>
                    </div>
                    {item.selectedAddons.length > 0 && (
                      <p className="mt-1 text-xs text-charcoal-muted">
                        Add-ons: {item.selectedAddons.map((a) => `${a.name} (+${formatINR(a.price)})`).join(", ")}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-bold text-charcoal">
                      {formatINR((item.unitPrice + addonsTotal) * item.quantity)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-border-warm bg-cream px-2 py-1">
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item._id, item.quantity - 1)}
                        aria-label="Decrease"
                        className="p-1 hover:text-orange-primary"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-5 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => void updateCartQty(item._id, item.quantity + 1)}
                        aria-label="Increase"
                        className="p-1 hover:text-orange-primary"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void removeCartItem(item._id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleApply(couponInput.trim());
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-primary" />
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter coupon code"
                      className="pl-9 uppercase"
                    />
                  </div>
                  <Button type="submit" variant="dark" disabled={busy}>Apply</Button>
                </form>

                {coupons.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">Available Offers</p>
                    <div className="flex flex-wrap gap-2">
                      {coupons.map((c) => (
                        <button
                          key={c._id}
                          type="button"
                          onClick={() => void handleApply(c.code)}
                          className="rounded-lg border border-dashed border-orange-primary bg-orange-50/70 px-2.5 py-1 text-xs font-bold text-[#C2410C] hover:bg-orange-100"
                        >
                          {c.code} · {c.discountType === "PERCENT" ? `${c.value}% OFF` : `₹${c.value} OFF`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t border-border-warm pt-4 text-sm">
                  <div className="flex justify-between text-charcoal-muted">
                    <span>Item Subtotal</span>
                    <span>{formatINR(cart.pricing.subtotal)}</span>
                  </div>
                  {cart.pricing.discount > 0 && (
                    <div className="flex justify-between font-semibold text-veg">
                      <span>Coupon Discount ({cart.couponCode})</span>
                      <span>-{formatINR(cart.pricing.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-charcoal-muted">
                    <span>Delivery Fee</span>
                    <span>{cart.pricing.deliveryFee === 0 ? "FREE" : formatINR(cart.pricing.deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between text-charcoal-muted">
                    <span>GST (5%)</span>
                    <span>{formatINR(cart.pricing.tax)}</span>
                  </div>
                  <div className="flex justify-between text-charcoal-muted">
                    <span>Platform Fee</span>
                    <span>{formatINR(cart.pricing.platformFee)}</span>
                  </div>
                  <div className="flex justify-between border-t border-border-warm pt-3 text-lg font-bold text-charcoal">
                    <span>Total Payable</span>
                    <span>{formatINR(cart.pricing.total)}</span>
                  </div>
                </div>

                <Button asChild size="lg" className="w-full">
                  <Link href="/checkout">
                    Proceed to Checkout <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
