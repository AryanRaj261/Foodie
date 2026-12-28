"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Crown,
  MapPin,
  Plus,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Label, Textarea } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { cn, formatINR } from "@/lib/utils";
import type { Address, Order } from "@/types";

type ServiceabilityItem = {
  restaurantId: string;
  restaurantName: string;
  availability: { available: boolean; reason?: string };
  serviceability: { serviceable: boolean; distanceKm?: number; estimatedMinutes: number; reason?: string };
};

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, refreshCart, refreshUser, notify } = useApp();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "STRIPE" | "COD">("COD");
  const [deliveryMode, setDeliveryMode] = useState<"NOW" | "SCHEDULED">("NOW");
  const [scheduledLocal, setScheduledLocal] = useState("");
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [serviceability, setServiceability] = useState<{
    allServiceable: boolean;
    results: ServiceabilityItem[];
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [gatewayNote, setGatewayNote] = useState("");
  const idemKeyRef = useRef<string | null>(null);

  const [newAddr, setNewAddr] = useState({
    label: "Home",
    recipientName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "",
  });

  useEffect(() => {
    if (!user) return;
    apiFetch<Address[]>("/addresses")
      .then(({ data }) => {
        setAddresses(data);
        const def = data.find((a) => a.isDefault) || data[0];
        if (def) setSelectedAddressId(def._id);
        else setShowNewAddress(true);
      })
      .catch(() => undefined);
  }, [user]);

  // Live serviceability & operating hours check whenever address or schedule changes
  useEffect(() => {
    if (!user || !selectedAddressId || cart.items.length === 0) return;
    const restaurantIds = Array.from(
      new Set(
        (cart.restaurantGroups ?? []).map((g) => g.restaurantId).filter(Boolean),
      ),
    );
    if (restaurantIds.length === 0 && cart.restaurant?._id) {
      restaurantIds.push(cart.restaurant._id);
    }
    if (restaurantIds.length === 0) return;

    const scheduledIso =
      deliveryMode === "SCHEDULED" && scheduledLocal ? new Date(scheduledLocal).toISOString() : undefined;

    apiFetch<{ allServiceable: boolean; results: ServiceabilityItem[] }>("/delivery/serviceability", {
      method: "POST",
      json: { addressId: selectedAddressId, restaurantIds, scheduledFor: scheduledIso },
    })
      .then(({ data }) => setServiceability(data))
      .catch(() => setServiceability(null));
  }, [user, selectedAddressId, cart.items.length, cart.restaurantGroups, cart.restaurant?._id, deliveryMode, scheduledLocal]);

  useEffect(() => {
    idemKeyRef.current = null;
  }, [cart.items, paymentMethod, selectedAddressId, deliveryMode, scheduledLocal, pointsToRedeem]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={ShieldCheck}
          eyebrow="Secure Checkout"
          title="Sign in to complete checkout"
          description="Sign in to pick saved addresses, check live delivery serviceability, redeem loyalty points, and pay securely."
          action={{ label: "Sign in", href: "/login" }}
          secondaryAction={{ label: "Browse Menu", href: "/restaurants" }}
        />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={Store}
          eyebrow="Nothing in Bag"
          title="Your cart is empty"
          description="Add a few delicious dishes from our partner kitchens before heading to checkout."
          action={{ label: "Browse Restaurants", href: "/restaurants" }}
          secondaryAction={{ label: "Back to Home", href: "/" }}
        />
      </div>
    );
  }

  const availablePoints = user.loyalty?.points ?? 0;
  const maxRedeemable = Math.min(availablePoints, Math.floor(cart.pricing.subtotal * 0.25));
  const appliedPoints = Math.min(pointsToRedeem, maxRedeemable);
  const estimatedPayable = Math.max(0, cart.pricing.total - appliedPoints);

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await apiFetch<Address>("/addresses", {
        method: "POST",
        json: { ...newAddr, isDefault: addresses.length === 0 },
      });
      setAddresses((prev) => [data, ...prev]);
      setSelectedAddressId(data._id);
      setShowNewAddress(false);
      notify("Address saved!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save address", "error");
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      notify("Please select or add a delivery address", "error");
      return;
    }
    if (deliveryMode === "SCHEDULED" && !scheduledLocal) {
      notify("Please pick a future delivery date and time", "error");
      return;
    }
    setSubmitting(true);
    setGatewayNote("");
    const key = idemKeyRef.current ?? crypto.randomUUID();
    idemKeyRef.current = key;

    try {
      const { data } = await apiFetch<{ order: Order; orders?: Order[] }>("/orders", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        json: {
          addressId: selectedAddressId,
          paymentMethod,
          deliveryInstructions: instructions.trim() || undefined,
          couponCode: cart.couponCode || undefined,
          scheduledFor:
            deliveryMode === "SCHEDULED" && scheduledLocal
              ? new Date(scheduledLocal).toISOString()
              : undefined,
          loyaltyPointsToRedeem: appliedPoints > 0 ? appliedPoints : undefined,
        },
      });

      const order = data.order;
      const count = data.orders?.length ?? 1;
      idemKeyRef.current = null;
      await Promise.all([refreshCart(), refreshUser()]);

      if (paymentMethod === "COD") {
        notify(
          count > 1
            ? `Placed ${count} grouped kitchen orders! Tracking primary order ${order.orderNumber}.`
            : `Order ${order.orderNumber} confirmed!`,
        );
        router.push(`/orders/${order._id}`);
        return;
      }

      try {
        const payRes = await apiFetch<{ gatewayOrderId?: string }>("/payments/create-order", {
          method: "POST",
          json: { orderId: order._id },
        });
        notify(`Gateway order ${payRes.data.gatewayOrderId} created. Complete payment on the order screen.`);
        router.push(`/orders/${order._id}`);
      } catch (payErr) {
        const msg = payErr instanceof Error ? payErr.message : "Payment gateway unavailable";
        setGatewayNote(msg);
        notify(`Order ${order.orderNumber} placed. ${msg}`, "info");
        router.push(`/orders/${order._id}`);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not place order", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Secure Checkout</p>
          <h1 className="font-display text-4xl font-bold text-charcoal">Finish Your Order</h1>
        </div>
        {cart.isMultiRestaurant && (
          <Badge variant="orange" className="px-3 py-1">
            <Store className="h-3.5 w-3.5" /> Multi-Restaurant Order ({cart.restaurantGroups?.length} kitchens)
          </Badge>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Saved Addresses + Live Delivery Serviceability */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-xl">
                <MapPin className="h-5 w-5 text-orange-primary" /> 1. Delivery Address &amp; Serviceability
              </CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowNewAddress((v) => !v)}>
                <Plus className="h-3.5 w-3.5" /> {showNewAddress ? "Cancel" : "Add New"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {addresses.map((addr) => (
                <label
                  key={addr._id}
                  className={cn(
                    "fh-glow-tile flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5",
                    selectedAddressId === addr._id
                      ? "border-orange-primary bg-orange-50/75 shadow-[0_8px_22px_-10px_rgba(234,88,12,0.35)]"
                      : "border-white/80 bg-white/60 backdrop-blur-sm",
                  )}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === addr._id}
                    onChange={() => setSelectedAddressId(addr._id)}
                    className="mt-1 accent-orange-primary"
                  />
                  <div className="text-sm">
                    <p className="font-bold text-charcoal">
                      {addr.label} · {addr.recipientName}
                    </p>
                    <p className="text-charcoal-muted">
                      {addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                    <p className="text-xs text-[#78716C]">{addr.phone}</p>
                  </div>
                </label>
              ))}

              {serviceability && (
                <div className="space-y-2 rounded-xl border border-border-warm bg-cream p-3 text-xs">
                  {serviceability.results.map((item) => {
                    const ok = item.availability.available && item.serviceability.serviceable;
                    return (
                      <div key={item.restaurantId} className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-charcoal">{item.restaurantName}</span>
                        {ok ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-veg">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Serviceable · ~{item.serviceability.estimatedMinutes} min
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {!item.availability.available
                              ? item.availability.reason
                              : item.serviceability.reason}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {showNewAddress && (
                <form onSubmit={handleAddAddress} className="space-y-3 rounded-2xl border border-border-warm bg-cream p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>Label</Label>
                      <Input required value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} placeholder="Home / Office" />
                    </div>
                    <div>
                      <Label>Recipient Name</Label>
                      <Input required value={newAddr.recipientName} onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })} placeholder="Full name" />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input required value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} placeholder="+91 98765 43210" />
                    </div>
                    <div>
                      <Label>Postal Code</Label>
                      <Input required value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} placeholder="560038" />
                    </div>
                  </div>
                  <div>
                    <Label>Street Address</Label>
                    <Input required value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} placeholder="House/Flat, Building, Street" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label>City</Label>
                      <Input required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                    </div>
                    <div>
                      <Label>State</Label>
                      <Input required value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} />
                    </div>
                  </div>
                  <Button type="submit" size="sm">Save Address</Button>
                </form>
              )}

              <div className="pt-2">
                <Label htmlFor="delivery-notes">Delivery Instructions (Optional)</Label>
                <Textarea
                  id="delivery-notes"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Call at gate, avoid ringing doorbell..."
                  className="mt-1.5"
                />
              </div>
            </CardContent>
          </Card>

          {/* 2. Delivery Timing (Instant vs Scheduled) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <CalendarClock className="h-5 w-5 text-orange-primary" /> 2. Delivery Time
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setDeliveryMode("NOW")}
                  className={cn(
                    "rounded-xl border p-3.5 text-left text-sm transition-colors",
                    deliveryMode === "NOW" ? "border-orange-primary bg-orange-50/60" : "border-border-warm",
                  )}
                >
                  <p className="font-bold text-charcoal">Deliver Now</p>
                  <p className="text-xs text-charcoal-muted">Fastest kitchen dispatch (~25–35 min)</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryMode("SCHEDULED")}
                  className={cn(
                    "rounded-xl border p-3.5 text-left text-sm transition-colors",
                    deliveryMode === "SCHEDULED" ? "border-orange-primary bg-orange-50/60" : "border-border-warm",
                  )}
                >
                  <p className="font-bold text-charcoal">Schedule for Later</p>
                  <p className="text-xs text-charcoal-muted">Pre-order 45 min to 7 days ahead</p>
                </button>
              </div>
              {deliveryMode === "SCHEDULED" && (
                <div>
                  <Label htmlFor="scheduled-slot">Choose delivery date &amp; time</Label>
                  <Input
                    id="scheduled-slot"
                    type="datetime-local"
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Loyalty Points Redemption */}
          {availablePoints > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Crown className="h-5 w-5 text-orange-primary" /> 3. Redeem Loyalty Points
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-charcoal-muted">
                    Available: <strong>{availablePoints} pts</strong> ({user.loyalty?.tier} Tier)
                  </span>
                  <span className="font-bold text-veg">
                    Redeeming {appliedPoints} pts (-{formatINR(appliedPoints)})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={maxRedeemable}
                  value={appliedPoints}
                  onChange={(e) => setPointsToRedeem(Number(e.target.value))}
                  aria-label="Loyalty points to redeem"
                  className="w-full accent-orange-primary"
                />
                <p className="text-xs text-[#78716C]">
                  1 point = ₹1 · Redeem up to 25% of your subtotal (max {maxRedeemable} pts on this order).
                </p>
              </CardContent>
            </Card>
          )}

          {/* 4. Payment Method */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <CreditCard className="h-5 w-5 text-orange-primary" /> {availablePoints > 0 ? "4." : "3."} Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { id: "COD", title: "Cash on Delivery", sub: "Pay in cash or UPI directly to your delivery partner", icon: Wallet },
                { id: "RAZORPAY", title: "Razorpay (UPI / Cards / NetBanking)", sub: "Server-verified HMAC signature checkout for India", icon: ShieldCheck },
                { id: "STRIPE", title: "Stripe (International Cards)", sub: "Optional Stripe PaymentIntent gateway", icon: CreditCard },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={cn(
                    "fh-glow-tile flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5",
                    paymentMethod === opt.id
                      ? "border-orange-primary bg-orange-50/75 shadow-[0_8px_22px_-10px_rgba(234,88,12,0.35)]"
                      : "border-white/80 bg-white/60 backdrop-blur-sm",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === opt.id}
                      onChange={() => setPaymentMethod(opt.id as "RAZORPAY" | "STRIPE" | "COD")}
                      className="accent-orange-primary"
                    />
                    <opt.icon className="h-5 w-5 text-orange-primary" />
                    <div>
                      <p className="text-sm font-bold text-charcoal">{opt.title}</p>
                      <p className="text-xs text-charcoal-muted">{opt.sub}</p>
                    </div>
                  </div>
                  {paymentMethod === opt.id && <CheckCircle2 className="h-5 w-5 text-orange-primary" />}
                </label>
              ))}
              {gatewayNote && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                  {gatewayNote}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {cart.restaurantGroups && cart.restaurantGroups.length > 1 ? (
                <div className="space-y-3">
                  {cart.restaurantGroups.map((group) => (
                    <div key={group.restaurantId} className="rounded-xl border border-border-warm bg-cream/70 p-3">
                      <div className="mb-2 flex items-center justify-between text-xs font-bold text-charcoal">
                        <span>{group.restaurant?.name || "Kitchen"}</span>
                        <span>{formatINR(group.subtotal)}</span>
                      </div>
                      {group.items.map((item) => (
                        <div key={item._id} className="flex justify-between text-xs text-charcoal-muted">
                          <span>{item.quantity}× {item.name}</span>
                          <span>{formatINR((item.unitPrice + item.selectedAddons.reduce((s, a) => s + a.price, 0)) * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.items.map((item) => {
                    const addons = item.selectedAddons.reduce((s, a) => s + a.price, 0);
                    return (
                      <div key={item._id} className="flex justify-between text-sm">
                        <span className="text-charcoal-muted">
                          {item.quantity}× {item.name}
                        </span>
                        <span className="font-semibold text-charcoal">
                          {formatINR((item.unitPrice + addons) * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-1.5 border-t border-border-warm pt-3 text-sm">
                <div className="flex justify-between text-charcoal-muted">
                  <span>Subtotal</span><span>{formatINR(cart.pricing.subtotal)}</span>
                </div>
                {cart.pricing.discount > 0 && (
                  <div className="flex justify-between font-semibold text-veg">
                    <span>Coupon ({cart.couponCode})</span><span>-{formatINR(cart.pricing.discount)}</span>
                  </div>
                )}
                {appliedPoints > 0 && (
                  <div className="flex justify-between font-semibold text-veg">
                    <span>Loyalty Points ({appliedPoints} pts)</span><span>-{formatINR(appliedPoints)}</span>
                  </div>
                )}
                <div className="flex justify-between text-charcoal-muted">
                  <span>Delivery</span>
                  <span>{cart.pricing.deliveryFee === 0 ? "FREE" : formatINR(cart.pricing.deliveryFee)}</span>
                </div>
                <div className="flex justify-between text-charcoal-muted">
                  <span>CGST (2.5%) + SGST (2.5%) + Platform</span>
                  <span>{formatINR(cart.pricing.tax + cart.pricing.platformFee)}</span>
                </div>
                <div className="flex justify-between border-t border-border-warm pt-3 text-lg font-bold">
                  <span>Estimated Total</span><span>{formatINR(estimatedPayable)}</span>
                </div>
              </div>

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={submitting || (serviceability !== null && !serviceability.allServiceable)}
                onClick={() => void handlePlaceOrder()}
              >
                {submitting
                  ? "Placing Order..."
                  : paymentMethod === "COD"
                    ? `Place COD Order · ${formatINR(estimatedPayable)}`
                    : `Continue to Payment · ${formatINR(estimatedPayable)}`}
              </Button>
              <p className="text-center text-xs text-[#78716C]">
                Atomic stock reservation · Server-verified GST invoice · 5-minute free cancellation window.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
