"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Copy, Crown, Heart, LifeBuoy, MapPin, Package, RotateCcw, Star, Trash2, User as UserIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { RestaurantCard } from "@/components/home/RestaurantCard";
import { FoodCard } from "@/components/home/FoodCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Label, Textarea } from "@/components/ui/primitives";
import { DashboardSkeleton, EmptyState } from "@/components/ui/states";
import { cn, formatDateTime, formatINR, ORDER_STATUS_META } from "@/lib/utils";
import type { Address, FoodItem, Order, Restaurant, ReviewItem, SupportTicket } from "@/types";

type Tab = "orders" | "loyalty" | "support" | "addresses" | "saved" | "reviews" | "profile";

type LoyaltyData = {
  points: number;
  lifetimePoints: number;
  tier: string;
  referralCode: string;
  isPlusMember: boolean;
  membershipExpiresAt: string | null;
  transactions: { _id: string; type: string; points: number; description: string; createdAt: string }[];
};

export default function CustomerDashboardPage() {
  const { user, authLoading, refreshUser, reorderOrder, notify } = useApp();
  const [tab, setTab] = useState<Tab>("orders");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [savedRestaurants, setSavedRestaurants] = useState<Restaurant[]>([]);
  const [wishlistFoods, setWishlistFoods] = useState<FoodItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loyalty, setLoyalty] = useState<LoyaltyData | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketForm, setTicketForm] = useState({ orderId: "", category: "ORDER_ISSUE", subject: "", description: "" });
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [notifPrefs, setNotifPrefs] = useState({
    orderUpdates: true,
    promotions: true,
    emailNotifications: true,
    pushNotifications: true,
  });
  const [newAddr, setNewAddr] = useState({
    label: "Work",
    recipientName: "",
    phone: "",
    line1: "",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "",
  });

  const loadDashboard = async () => {
    try {
      const [ord, addrs, saved, revs, loy, tkts] = await Promise.all([
        apiFetch<Order[]>("/orders"),
        apiFetch<Address[]>("/addresses"),
        apiFetch<{ favoriteRestaurants: Restaurant[]; wishlistFoods: FoodItem[] }>("/auth/saved"),
        apiFetch<ReviewItem[]>("/reviews/me"),
        apiFetch<LoyaltyData>("/loyalty"),
        apiFetch<SupportTicket[]>("/support/tickets"),
      ]);
      setOrders(ord.data);
      setAddresses(addrs.data);
      setSavedRestaurants(saved.data.favoriteRestaurants);
      setWishlistFoods(saved.data.wishlistFoods);
      setReviews(revs.data);
      setLoyalty(loy.data);
      setTickets(tkts.data);
    } catch {
      // Handled by auth guard.
    }
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setProfileName(user.name);
      setProfilePhone(user.phone || "");
      if (user.notificationPreferences) setNotifPrefs(user.notificationPreferences);
      void loadDashboard();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [user]);

  if (authLoading) return <DashboardSkeleton />;
  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={UserIcon}
          eyebrow="Customer Portal"
          title="Sign in to access your dashboard"
          description="Track live Socket.IO orders, download GST invoices, manage saved addresses, and redeem your FoodieHub loyalty points."
          action={{ label: "Sign in", href: "/login" }}
          secondaryAction={{ label: "Explore Menu", href: "/restaurants" }}
        />
      </div>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/auth/profile", {
        method: "PATCH",
        json: { name: profileName, phone: profilePhone, notificationPreferences: notifPrefs },
      });
      await refreshUser();
      notify("Profile updated!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update profile", "error");
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/addresses", { method: "POST", json: newAddr });
      notify("Address saved!");
      setNewAddr({ label: "Work", recipientName: "", phone: "", line1: "", city: "Bengaluru", state: "Karnataka", postalCode: "" });
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add address", "error");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiFetch(`/addresses/${id}`, { method: "DELETE" });
    setAddresses((prev) => prev.filter((a) => a._id !== id));
    notify("Address removed", "info");
  };

  const handleActivatePlus = async () => {
    try {
      await apiFetch("/loyalty/membership", { method: "POST", json: { months: 3 } });
      await Promise.all([loadDashboard(), refreshUser()]);
      notify("FoodieHub Plus activated! Free delivery + 2× points + 150 bonus pts unlocked.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not activate Plus", "error");
    }
  };

  const handleCreateTicket = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/support/tickets", {
        method: "POST",
        json: {
          orderId: ticketForm.orderId || undefined,
          category: ticketForm.category,
          subject: ticketForm.subject,
          description: ticketForm.description,
        },
      });
      setTicketForm({ orderId: "", category: "ORDER_ISSUE", subject: "", description: "" });
      notify("Support ticket submitted! Our team will reply shortly.");
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not submit ticket", "error");
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "orders", label: `Orders (${orders.length})`, icon: Package },
    { id: "loyalty", label: `Loyalty (${loyalty?.points ?? 0} pts)`, icon: Crown },
    { id: "support", label: `Support (${tickets.length})`, icon: LifeBuoy },
    { id: "addresses", label: `Addresses (${addresses.length})`, icon: MapPin },
    { id: "saved", label: `Favorites & Wishlist`, icon: Heart },
    { id: "reviews", label: `Reviews (${reviews.length})`, icon: Star },
    { id: "profile", label: "Profile & Settings", icon: UserIcon },
  ];

  const displayedOrders = onlyFavorites ? orders.filter((o) => o.isFavoriteOrder) : orders;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Customer Dashboard</p>
          <h1 className="font-display text-4xl font-bold text-charcoal">Welcome, {user.name}</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {user.email} · {user.isEmailVerified ? "Verified email" : "Email unverified"}
          </p>
        </div>
        <Button asChild><Link href="/restaurants">Order Food →</Link></Button>
      </div>

      {/* Tabs — smooth horizontal swipe rail on mobile, wrap cleanly on tablet/desktop */}
      <div className="no-scrollbar mb-8 flex snap-x flex-nowrap gap-2 overflow-x-auto border-b border-border-warm pb-4 sm:flex-wrap sm:overflow-visible">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex shrink-0 snap-start cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
              tab === t.id
                ? "bg-charcoal text-cream"
                : "border border-border-warm bg-cream-soft text-charcoal-muted hover:border-orange-primary",
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-charcoal-muted">Track live deliveries, view GST invoices, or reorder in 1 click.</p>
            <Button
              type="button"
              size="sm"
              variant={onlyFavorites ? "default" : "outline"}
              onClick={() => setOnlyFavorites((v) => !v)}
            >
              <Heart className="h-3.5 w-3.5" /> {onlyFavorites ? "Showing Favorites" : "Favorite Orders"}
            </Button>
          </div>
          {displayedOrders.length === 0 ? (
            <EmptyState
              compact
              icon={Package}
              eyebrow={onlyFavorites ? "Favorite Orders" : "Order History"}
              title={onlyFavorites ? "No favorite orders yet" : "No orders placed yet"}
              description={
                onlyFavorites
                  ? "Tap the heart on any past order to pin it here for 1-click reordering."
                  : "Place your first order from our verified kitchens and follow every step live."
              }
              action={{ label: "Explore Restaurants", href: "/restaurants" }}
            />
          ) : (
            displayedOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] ?? { label: order.status, color: "bg-stone-100", step: 0 };
              const rest = typeof order.restaurantId === "object" ? order.restaurantId : null;
              return (
                <Card key={order._id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-bold">{order.orderNumber}</h3>
                        <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-bold", meta.color)}>
                          {meta.label}
                        </span>
                        {order.isFavoriteOrder && <Badge variant="orange">Favorite</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-charcoal-muted">
                        {rest?.name} · {order.items.length} item(s) · {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mr-2 text-lg font-bold text-charcoal">{formatINR(order.total)}</span>
                      <Button type="button" size="sm" variant="secondary" onClick={() => void reorderOrder(order._id)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Reorder
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/orders/${order._id}`}>Track &amp; Invoice →</Link>
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === "loyalty" && loyalty && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <p className="text-xs font-bold uppercase text-charcoal-muted">Available Points</p>
              <p className="mt-2 font-display text-3xl font-bold text-orange-primary">{loyalty.points} pts</p>
              <p className="mt-1 text-xs text-charcoal-muted">Worth {formatINR(loyalty.points)} · {loyalty.tier} Tier</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-bold uppercase text-charcoal-muted">Your Referral Code</p>
              <div className="mt-2 flex items-center gap-2">
                <code className="rounded-lg bg-cream px-3 py-1.5 text-lg font-bold text-charcoal border border-border-warm">
                  {loyalty.referralCode}
                </code>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Copy referral code"
                  onClick={() => {
                    void navigator.clipboard?.writeText(loyalty.referralCode);
                    notify("Referral code copied! Share for +100 pts.");
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-1 text-xs text-charcoal-muted">Earn 100 pts when friends sign up with your code.</p>
            </Card>
            <Card className="bg-linear-to-br from-charcoal to-[#292524] p-5 text-cream">
              <p className="text-xs font-bold uppercase text-orange-bright">FoodieHub Plus</p>
              <p className="mt-2 font-display text-xl font-bold">
                {loyalty.isPlusMember ? "Active Member" : "Free Delivery & 2× Points"}
              </p>
              <p className="mt-1 text-xs text-[#D6D3D1]">
                {loyalty.isPlusMember && loyalty.membershipExpiresAt
                  ? `Valid until ${formatDateTime(loyalty.membershipExpiresAt)}`
                  : "Unlock ₹0 delivery fee, PLUS50 coupons, and double loyalty points."}
              </p>
              {!loyalty.isPlusMember && (
                <Button type="button" size="sm" className="mt-3" onClick={() => void handleActivatePlus()}>
                  Activate FoodieHub Plus
                </Button>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Points Ledger</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {loyalty.transactions.length === 0 ? (
                <p className="text-sm text-charcoal-muted">Complete an order to start earning reward points.</p>
              ) : (
                loyalty.transactions.map((tx) => (
                  <div key={tx._id} className="flex items-center justify-between border-b border-border-warm/60 py-2 text-sm last:border-0">
                    <div>
                      <p className="font-semibold text-charcoal">{tx.description}</p>
                      <p className="text-xs text-[#78716C]">{formatDateTime(tx.createdAt)}</p>
                    </div>
                    <span className={cn("font-bold", tx.points >= 0 ? "text-veg" : "text-orange-primary")}>
                      {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "support" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {tickets.length === 0 ? (
              <Card className="p-8 text-center text-sm text-charcoal-muted">No support tickets yet.</Card>
            ) : (
              tickets.map((tkt) => (
                <Card key={tkt._id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-orange-primary">{tkt.ticketNumber} · {tkt.category.replace(/_/g, " ")}</p>
                      <h3 className="font-display text-lg font-bold">{tkt.subject}</h3>
                    </div>
                    <Badge variant={tkt.status === "RESOLVED" ? "veg" : "orange"}>{tkt.status}</Badge>
                  </div>
                  <div className="space-y-2 border-t border-border-warm pt-3">
                    {tkt.messages.map((m, idx) => (
                      <div key={idx} className="rounded-xl bg-cream p-3 text-xs">
                        <p className="font-bold text-charcoal">{m.senderName} ({m.senderRole})</p>
                        <p className="mt-1 text-charcoal-muted">{m.body}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              ))
            )}
          </div>

          <Card className="lg:col-span-5 h-fit">
            <CardHeader><CardTitle>Raise a Support Ticket</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTicket} className="space-y-3">
                <div>
                  <Label>Category</Label>
                  <select
                    value={ticketForm.category}
                    onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-border-warm bg-cream-soft px-3 text-sm"
                  >
                    <option value="ORDER_ISSUE">Order Issue</option>
                    <option value="MISSING_ITEM">Missing Item</option>
                    <option value="LATE_DELIVERY">Late Delivery</option>
                    <option value="PAYMENT_REFUND">Payment / Refund</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <Label>Related Order (Optional)</Label>
                  <select
                    value={ticketForm.orderId}
                    onChange={(e) => setTicketForm({ ...ticketForm, orderId: e.target.value })}
                    className="mt-1 h-10 w-full rounded-xl border border-border-warm bg-cream-soft px-3 text-sm"
                  >
                    <option value="">General Inquiry</option>
                    {orders.map((o) => (
                      <option key={o._id} value={o._id}>{o.orderNumber} · {formatINR(o.total)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Subject</Label>
                  <Input required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Brief summary of the issue" />
                </div>
                <div>
                  <Label>Details</Label>
                  <Textarea required value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} placeholder="Tell us how we can help..." />
                </div>
                <Button type="submit" className="w-full">Submit Ticket</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {addresses.map((addr) => (
              <Card key={addr._id} className="flex items-start justify-between gap-4 p-4">
                <div className="text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-charcoal">{addr.label}</span>
                    {addr.isDefault && <Badge variant="orange">Default</Badge>}
                  </div>
                  <p className="mt-1 text-charcoal-muted">
                    {addr.recipientName} · {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}
                  </p>
                  <p className="text-xs text-[#78716C]">{addr.phone}</p>
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => void handleDeleteAddress(addr._id)} aria-label="Delete address">
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-5">
            <CardHeader><CardTitle>Add Saved Address</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleAddAddress} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div><Label>Label</Label><Input required value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} /></div>
                  <div><Label>Name</Label><Input required value={newAddr.recipientName} onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })} /></div>
                </div>
                <div><Label>Phone</Label><Input required value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} /></div>
                <div><Label>Address Line</Label><Input required value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} /></div>
                <div className="grid grid-cols-3 gap-2">
                  <div><Label>City</Label><Input required value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} /></div>
                  <div><Label>State</Label><Input required value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} /></div>
                  <div><Label>PIN</Label><Input required value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} /></div>
                </div>
                <Button type="submit" className="w-full">Save Address</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "saved" && (
        <div className="space-y-10">
          <div>
            <h2 className="mb-4 font-display text-2xl font-bold">Favorite Restaurants ({savedRestaurants.length})</h2>
            {savedRestaurants.length === 0 ? (
              <p className="text-sm text-charcoal-muted">Tap the heart icon on any restaurant to save it here.</p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {savedRestaurants.map((r) => <RestaurantCard key={r._id} restaurant={r} />)}
              </div>
            )}
          </div>
          <div>
            <h2 className="mb-4 font-display text-2xl font-bold">Dish Wishlist ({wishlistFoods.length})</h2>
            {wishlistFoods.length === 0 ? (
              <p className="text-sm text-charcoal-muted">Save dishes to your wishlist to reorder anytime.</p>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {wishlistFoods.map((f) => <FoodCard key={f._id} food={f} />)}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-charcoal-muted">You haven&apos;t submitted any reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <Card key={r._id} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-charcoal">{r.restaurantId?.name}</span>
                  <Badge variant="veg">★ {r.rating}</Badge>
                </div>
                <p className="mt-2 text-sm text-charcoal-muted">{r.comment}</p>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "profile" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Account Settings</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div><Label>Full Name</Label><Input value={profileName} onChange={(e) => setProfileName(e.target.value)} required className="mt-1" /></div>
                <div><Label>Phone</Label><Input value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} className="mt-1" /></div>
                <div><Label>Role</Label><Input value={user.role} disabled className="mt-1" /></div>
                <div className="space-y-2 rounded-xl border border-border-warm bg-cream p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-charcoal">Appearance Theme</p>
                      <p className="text-[11px] text-charcoal-muted">Switch between Warm Cream Light, Dark Charcoal, or System</p>
                    </div>
                    <ThemeToggle variant="segmented" />
                  </div>
                </div>
                <div className="space-y-2 rounded-xl border border-border-warm bg-cream p-3 text-xs">
                  <p className="font-bold text-charcoal">Notification Preferences</p>
                  {[
                    { key: "orderUpdates", label: "Real-time order & delivery status updates" },
                    { key: "promotions", label: "Promotional offers, vouchers & loyalty drops" },
                    { key: "emailNotifications", label: "Email receipts & GST invoices" },
                    { key: "pushNotifications", label: "Browser push alerts" },
                  ].map((opt) => (
                    <label key={opt.key} className="flex items-center gap-2 text-charcoal-muted">
                      <input
                        type="checkbox"
                        checked={notifPrefs[opt.key as keyof typeof notifPrefs]}
                        onChange={(e) =>
                          setNotifPrefs((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                        }
                        className="accent-orange-primary"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
                <Button type="submit">Save Profile &amp; Preferences</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Data Privacy &amp; Retention</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm text-charcoal-muted">
              <p>
                Download a portable JSON copy of your profile, saved addresses, orders, loyalty ledger, and support
                tickets under our DPDP/GDPR data privacy controls.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  try {
                    const { data } = await apiFetch<Record<string, unknown>>("/auth/export-data");
                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `foodiehub-data-${user.id}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    notify("Personal data export downloaded!");
                  } catch (err) {
                    notify(err instanceof Error ? err.message : "Export failed", "error");
                  }
                }}
              >
                Download My Data (JSON)
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
