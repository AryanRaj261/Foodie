"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  ChefHat,
  CreditCard,
  LayoutDashboard,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Upload,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import {
  CustomerReviewsStrip,
  KpiMetricTile,
  OrdersOverviewBars,
  OrderTypesBreakdown,
  RecentActivityRail,
  RevenueDualAreaChart,
  SaasDashboardLayout,
  TopCategoriesDonut,
  TrendingMenusRail,
} from "@/components/dashboard/SaasDashboardWidgets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Label, Textarea, VegIndicator } from "@/components/ui/primitives";
import { DashboardSkeleton, EmptyState } from "@/components/ui/states";
import { cn, formatDateTime, formatINR, ORDER_STATUS_META } from "@/lib/utils";
import type { FoodCategory, FoodItem, Order, Restaurant, ReviewItem } from "@/types";

type OwnerData = {
  restaurants: Restaurant[];
  foods: FoodItem[];
  orders: Order[];
  categories: FoodCategory[];
  analytics: {
    totalRevenue: number;
    totalOrders: number;
    activeOrdersCount: number;
    avgOrderValue: number;
    revenueSeries: { date: string; revenue: number; orders: number }[];
  };
};

type OwnerTab = "dashboard" | "orders" | "menu" | "restaurant";

function twoHoursFromNowIso() {
  return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
}

export default function RestaurantDashboardPage() {
  const { user, authLoading, socket, notify } = useApp();
  const [data, setData] = useState<OwnerData | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [tab, setTab] = useState<OwnerTab>("dashboard");
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);

  const [foodForm, setFoodForm] = useState({
    restaurantId: "",
    categoryId: "",
    name: "",
    description: "",
    price: "299",
    stockCount: "25",
    ingredients: "Fresh spices, herbs",
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=82",
    isVeg: true,
    isBestSeller: false,
  });

  const [restForm, setRestForm] = useState({
    name: "",
    description: "",
    cuisines: "Indian, Grill",
    address: "",
    city: "Bengaluru",
    phone: "+91 80 4100 0000",
    bannerImage: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=82",
  });

  const load = async () => {
    try {
      const [res, revs] = await Promise.all([
        apiFetch<OwnerData>("/restaurants/owner/dashboard"),
        apiFetch<ReviewItem[]>("/testimonials"),
      ]);
      setData(res.data);
      setReviews(revs.data);
      setFoodForm((prev) => ({
        ...prev,
        restaurantId: prev.restaurantId || res.data.restaurants[0]?._id || "",
        categoryId: prev.categoryId || res.data.categories[0]?._id || "",
      }));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not load dashboard", "error");
    }
  };

  useEffect(() => {
    if (!user || (user.role !== "RESTAURANT_OWNER" && user.role !== "ADMIN")) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void load();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!socket || !data?.restaurants.length) return;
    for (const r of data.restaurants) socket.emit("restaurant:join", r._id);
    const onNewOrder = (payload: { orderNumber?: string; total?: number }) => {
      notify(`New incoming order ${payload.orderNumber} (${formatINR(payload.total ?? 0)})`, "info");
      void load();
    };
    socket.on("restaurant:new-order", onNewOrder);
    return () => {
      socket.off("restaurant:new-order", onNewOrder);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, data?.restaurants.length]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of data?.foods ?? []) {
      const name = typeof f.categoryId === "object" ? f.categoryId.name : "Menu";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, value]) => ({ name, value }));
  }, [data?.foods]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data?.orders ?? [];
    if (!q) return list;
    return list.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q)),
    );
  }, [data?.orders, search]);

  if (authLoading) return <DashboardSkeleton />;
  if (!user || (user.role !== "RESTAURANT_OWNER" && user.role !== "ADMIN")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={Store}
          eyebrow="Kitchen Partner Portal"
          title="Restaurant Owner Access Required"
          description="Sign in with a Restaurant Owner account (dev seed: owner@foodiehub.dev / Password@123) to manage live orders, stock, and revenue analytics."
          action={{ label: "Sign in", href: "/login" }}
          secondaryAction={{ label: "Partner Onboarding", href: "/partner-onboarding" }}
        />
      </div>
    );
  }

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch(`${API_BASE}/uploads/image`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) throw new Error(payload?.error?.message || "Upload failed");
      setFoodForm((prev) => ({ ...prev, image: payload.data.url }));
      notify("Food image uploaded!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateFood = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/foods", {
        method: "POST",
        json: {
          restaurantId: foodForm.restaurantId,
          categoryId: foodForm.categoryId,
          name: foodForm.name,
          description: foodForm.description,
          price: Number(foodForm.price),
          stockCount: Number(foodForm.stockCount) || 25,
          trackInventory: true,
          ingredients: foodForm.ingredients.split(",").map((s) => s.trim()).filter(Boolean),
          images: [foodForm.image],
          isVeg: foodForm.isVeg,
          isBestSeller: foodForm.isBestSeller,
        },
      });
      notify("Dish added to menu!");
      setFoodForm((prev) => ({ ...prev, name: "", description: "" }));
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not add dish", "error");
    }
  };

  const toggleAvailability = async (food: FoodItem) => {
    await apiFetch(`/foods/${food._id}`, { method: "PATCH", json: { isAvailable: !food.isAvailable } });
    notify(`${food.name} marked ${food.isAvailable ? "unavailable" : "available"}`);
    await load();
  };

  const restockFood = async (food: FoodItem, delta = 10) => {
    const next = Math.max(0, (food.stockCount ?? 0) + delta);
    await apiFetch(`/foods/${food._id}`, { method: "PATCH", json: { stockCount: next, isAvailable: next > 0 } });
    notify(`${food.name} stock updated to ${next}`);
    await load();
  };

  const toggleTempClosure = async (r: Restaurant) => {
    const currentlyClosed = Boolean(r.temporaryClosure?.isClosed);
    await apiFetch(`/restaurants/${r._id}`, {
      method: "PATCH",
      json: {
        temporaryClosure: currentlyClosed
          ? { isClosed: false, reason: "" }
          : { isClosed: true, reason: "Temporary kitchen rush pause", reopenAt: twoHoursFromNowIso() },
      },
    });
    notify(currentlyClosed ? `${r.name} reopened from temporary pause` : `${r.name} paused for 2 hours`);
    await load();
  };

  const deleteFood = async (id: string) => {
    await apiFetch(`/foods/${id}`, { method: "DELETE" });
    notify("Dish deleted", "info");
    await load();
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      await apiFetch(`/orders/${orderId}/status`, { method: "PATCH", json: { status } });
      notify(`Order updated to ${status.replace(/_/g, " ")}`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update order", "error");
    }
  };

  const handleRegisterRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/restaurants", {
        method: "POST",
        json: {
          ...restForm,
          cuisines: restForm.cuisines.split(",").map((c) => c.trim()).filter(Boolean),
        },
      });
      notify("Restaurant submitted for admin approval!");
      setRestForm({ ...restForm, name: "", description: "", address: "" });
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Registration failed", "error");
    }
  };

  const toggleRestaurantOpen = async (r: Restaurant) => {
    await apiFetch(`/restaurants/${r._id}`, { method: "PATCH", json: { isOpen: !r.isOpen } });
    notify(`${r.name} is now ${r.isOpen ? "closed" : "open"}`);
    await load();
  };

  const ordersCount = data?.orders.length || 1;
  const scheduledCount = (data?.orders ?? []).filter((o) => o.isScheduled).length;
  const codCount = (data?.orders ?? []).filter((o) => o.paymentMethod === "COD").length;
  const onlineCount = (data?.orders ?? []).length - codCount;

  const recentActivity = (data?.orders ?? []).slice(0, 5).map((o) => ({
    id: o._id,
    actor: typeof o.customerId === "object" ? o.customerId.name : "Guest",
    role: o.paymentMethod,
    text: `order ${o.orderNumber} is ${o.status.replace(/_/g, " ").toLowerCase()}`,
    time: o.createdAt,
  }));

  return (
    <SaasDashboardLayout<OwnerTab>
      brandSubtitle="Kitchen Studio"
      title="Kitchen & Revenue Dashboard"
      greeting={`Hello ${user.name}, welcome back! Manage live orders, stock & revenue.`}
      userName={user.name}
      userRoleLabel="Restaurant Partner"
      activeTab={tab}
      onTabChange={setTab}
      searchValue={search}
      onSearchChange={setSearch}
      navItems={[
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { id: "orders", label: "Orders", icon: ShoppingBag, badge: data?.analytics.activeOrdersCount },
        { id: "menu", label: "Menu & Stock", icon: UtensilsCrossed },
        { id: "restaurant", label: "Kitchens", icon: Store },
      ]}
      sidebarFooterCta={{
        text: "Streamline kitchen operations with live Socket.IO alerts & stock control.",
        label: "Explore Storefront",
        href: "/restaurants",
      }}
      rightRail={
        data ? (
          <>
            <TrendingMenusRail foods={data.foods} />
            <RecentActivityRail activities={recentActivity} />
          </>
        ) : undefined
      }
    >
      {data && tab === "dashboard" && (
        <>
          {/* 3 Signature KPI Tiles */}
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiMetricTile label="Total Orders" value={String(data.analytics.totalOrders)} trend="Live" icon={Package} />
            <KpiMetricTile label="Active Kitchen Orders" value={String(data.analytics.activeOrdersCount)} trend="Queue" icon={ChefHat} />
            <KpiMetricTile label="Total Revenue" value={formatINR(data.analytics.totalRevenue)} trend="Verified" icon={Wallet} />
          </div>

          {/* Dual Analytics Row 1 */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <RevenueDualAreaChart totalRevenue={data.analytics.totalRevenue} series={data.analytics.revenueSeries} />
            </div>
            <div className="lg:col-span-4">
              <TopCategoriesDonut items={categoryBreakdown} />
            </div>
          </div>

          {/* Dual Analytics Row 2 */}
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <OrdersOverviewBars series={data.analytics.revenueSeries} />
            </div>
            <div className="lg:col-span-5">
              <OrderTypesBreakdown
                rows={[
                  { label: "Instant Delivery", count: data.orders.length - scheduledCount, percent: Math.round(((data.orders.length - scheduledCount) / ordersCount) * 100), icon: Truck },
                  { label: "Scheduled Orders", count: scheduledCount, percent: Math.round((scheduledCount / ordersCount) * 100), icon: CalendarClock },
                  { label: "Online / COD Mix", count: onlineCount || codCount, percent: Math.round(((onlineCount || codCount) / ordersCount) * 100), icon: CreditCard },
                ]}
              />
            </div>
          </div>

          {/* Recent Orders Photo Table */}
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-charcoal">Recent Kitchen Orders</h3>
              <Button type="button" size="sm" variant="outline" onClick={() => setTab("orders")}>
                See All Orders
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-warm text-[#78716C]">
                  <tr>
                    <th className="pb-2.5">Order ID</th>
                    <th className="pb-2.5">Dish</th>
                    <th className="pb-2.5">Amount</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Kitchen Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm/60">
                  {filteredOrders.slice(0, 5).map((order) => {
                    const firstItem = order.items[0];
                    const meta = ORDER_STATUS_META[order.status] ?? { label: order.status, color: "bg-stone-100", step: 0 };
                    return (
                      <tr key={order._id} className="hover:bg-cream/60">
                        <td className="py-3 font-bold text-charcoal">{order.orderNumber}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2.5">
                            {firstItem?.image && (
                              <img src={firstItem.image} alt="" className="h-9 w-9 rounded-lg object-cover" />
                            )}
                            <div>
                              <p className="font-semibold text-charcoal">{firstItem?.name || "Order Items"}</p>
                              <p className="text-[11px] text-[#78716C]">{order.items.length} line(s)</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 font-bold text-charcoal">{formatINR(order.total)}</td>
                        <td className="py-3">
                          <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-bold", meta.color)}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {(order.status === "ORDER_PLACED" || order.status === "PAYMENT_VERIFIED") && (
                            <Button size="sm" onClick={() => void updateOrderStatus(order._id, "RESTAURANT_ACCEPTED")}>
                              Accept
                            </Button>
                          )}
                          {order.status === "RESTAURANT_ACCEPTED" && (
                            <Button size="sm" onClick={() => void updateOrderStatus(order._id, "FOOD_PREPARING")}>
                              Prepare
                            </Button>
                          )}
                          {order.status === "FOOD_PREPARING" && (
                            <Button size="sm" variant="veg" onClick={() => void updateOrderStatus(order._id, "READY_FOR_PICKUP")}>
                              Ready
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <CustomerReviewsStrip reviews={reviews} />
        </>
      )}

      {data && tab === "orders" && (
        <div className="space-y-4">
          {filteredOrders.length === 0 ? (
            <Card className="p-10 text-center text-sm text-charcoal-muted">No orders found.</Card>
          ) : (
            filteredOrders.map((order) => {
              const meta = ORDER_STATUS_META[order.status] ?? { label: order.status, color: "bg-stone-100", step: 0 };
              const rest = typeof order.restaurantId === "object" ? order.restaurantId : null;
              return (
                <Card key={order._id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-bold">{order.orderNumber}</h3>
                        <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-bold", meta.color)}>
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-charcoal-muted">
                        {rest?.name} · {formatDateTime(order.createdAt)} · {order.paymentMethod} ({order.paymentStatus})
                      </p>
                      <ul className="mt-2 space-y-0.5 text-sm text-charcoal">
                        {order.items.map((i, idx) => (
                          <li key={idx}>{i.quantity}× {i.name} — {formatINR(i.lineTotal)}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(order.status === "ORDER_PLACED" || order.status === "PAYMENT_VERIFIED") && (
                        <>
                          <Button size="sm" onClick={() => void updateOrderStatus(order._id, "RESTAURANT_ACCEPTED")}>
                            <Check className="h-3.5 w-3.5" /> Accept Order
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => void updateOrderStatus(order._id, "CANCELLED")}>
                            Reject
                          </Button>
                        </>
                      )}
                      {order.status === "RESTAURANT_ACCEPTED" && (
                        <Button size="sm" onClick={() => void updateOrderStatus(order._id, "FOOD_PREPARING")}>
                          Start Preparing
                        </Button>
                      )}
                      {order.status === "FOOD_PREPARING" && (
                        <Button size="sm" variant="veg" onClick={() => void updateOrderStatus(order._id, "READY_FOR_PICKUP")}>
                          Mark Ready for Pickup
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {data && tab === "menu" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="h-fit lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Plus className="h-5 w-5 text-orange-primary" /> Add New Dish</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateFood} className="space-y-3">
                <div>
                  <Label>Restaurant</Label>
                  <select
                    value={foodForm.restaurantId}
                    onChange={(e) => setFoodForm({ ...foodForm, restaurantId: e.target.value })}
                    className="fh-input-3d mt-1 h-11 w-full rounded-xl px-3 text-sm"
                  >
                    {data.restaurants.map((r) => (
                      <option key={r._id} value={r._id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Category</Label>
                  <select
                    value={foodForm.categoryId}
                    onChange={(e) => setFoodForm({ ...foodForm, categoryId: e.target.value })}
                    className="fh-input-3d mt-1 h-11 w-full rounded-xl px-3 text-sm"
                  >
                    {data.categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div><Label>Dish Name</Label><Input required value={foodForm.name} onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })} /></div>
                <div><Label>Description</Label><Textarea required value={foodForm.description} onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })} /></div>
                <div className="grid grid-cols-3 gap-2">
                  <div><Label>Price (₹)</Label><Input type="number" min={1} required value={foodForm.price} onChange={(e) => setFoodForm({ ...foodForm, price: e.target.value })} /></div>
                  <div><Label>Stock</Label><Input type="number" min={0} required value={foodForm.stockCount} onChange={(e) => setFoodForm({ ...foodForm, stockCount: e.target.value })} /></div>
                  <div><Label>Ingredients</Label><Input value={foodForm.ingredients} onChange={(e) => setFoodForm({ ...foodForm, ingredients: e.target.value })} /></div>
                </div>
                <div>
                  <Label>Dish Image URL or Upload</Label>
                  <Input required value={foodForm.image} onChange={(e) => setFoodForm({ ...foodForm, image: e.target.value })} className="mt-1" />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-orange-primary">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Uploading..." : "Upload image file (max 5 MB)"}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
                <div className="flex gap-4 text-xs font-semibold">
                  <label className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={foodForm.isVeg} onChange={(e) => setFoodForm({ ...foodForm, isVeg: e.target.checked })} className="accent-veg" />
                    Vegetarian
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={foodForm.isBestSeller} onChange={(e) => setFoodForm({ ...foodForm, isBestSeller: e.target.checked })} className="accent-orange-primary" />
                    Mark Bestseller
                  </label>
                </div>
                <Button type="submit" className="w-full">Save Dish</Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-xl font-bold">Menu &amp; Live Stock ({data.foods.length})</h2>
            {data.foods.map((food) => (
              <Card key={food._id} className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <img src={food.images[0]} alt={food.name} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={food.isVeg} />
                      <h3 className="truncate text-sm font-bold">{food.name}</h3>
                    </div>
                    <p className="text-xs text-charcoal-muted">
                      {formatINR(food.price)} · {food.isAvailable ? `In stock (${food.stockCount ?? 0})` : "Sold out / Paused"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button type="button" size="sm" variant="secondary" onClick={() => void restockFood(food, 10)}>+10 Stock</Button>
                  <Button type="button" size="sm" variant={food.isAvailable ? "outline" : "veg"} onClick={() => void toggleAvailability(food)}>
                    {food.isAvailable ? "Pause" : "Enable"}
                  </Button>
                  <Button type="button" size="icon" variant="ghost" onClick={() => void deleteFood(food._id)} aria-label="Delete dish">
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {data && tab === "restaurant" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-display text-xl font-bold">Your Kitchens ({data.restaurants.length})</h2>
            {data.restaurants.map((r) => (
              <Card key={r._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold">{r.name}</h3>
                    <Badge variant={r.approvalStatus === "APPROVED" ? "veg" : "orange"}>{r.approvalStatus}</Badge>
                  </div>
                  <p className="text-xs text-charcoal-muted">{r.address}, {r.city}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => void toggleTempClosure(r)}>
                    {r.temporaryClosure?.isClosed ? "End Rush Pause" : "2h Pause"}
                  </Button>
                  <Button type="button" size="sm" variant={r.isOpen ? "outline" : "veg"} onClick={() => void toggleRestaurantOpen(r)}>
                    {r.isOpen ? "Set Closed" : "Set Open"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-6">
            <CardHeader><CardTitle>Register New Restaurant</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleRegisterRestaurant} className="space-y-3">
                <div><Label>Restaurant Name</Label><Input required value={restForm.name} onChange={(e) => setRestForm({ ...restForm, name: e.target.value })} /></div>
                <div><Label>Description</Label><Textarea required value={restForm.description} onChange={(e) => setRestForm({ ...restForm, description: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Cuisines (comma)</Label><Input required value={restForm.cuisines} onChange={(e) => setRestForm({ ...restForm, cuisines: e.target.value })} /></div>
                  <div><Label>City</Label><Input required value={restForm.city} onChange={(e) => setRestForm({ ...restForm, city: e.target.value })} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Address</Label><Input required value={restForm.address} onChange={(e) => setRestForm({ ...restForm, address: e.target.value })} /></div>
                  <div><Label>Phone</Label><Input required value={restForm.phone} onChange={(e) => setRestForm({ ...restForm, phone: e.target.value })} /></div>
                </div>
                <div><Label>Banner Image URL</Label><Input required value={restForm.bannerImage} onChange={(e) => setRestForm({ ...restForm, bannerImage: e.target.value })} /></div>
                <Button type="submit" className="w-full">Submit for Admin Approval</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </SaasDashboardLayout>
  );
}
