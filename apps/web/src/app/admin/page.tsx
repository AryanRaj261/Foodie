"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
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
import { Badge, Input, Label } from "@/components/ui/primitives";
import { DashboardSkeleton, EmptyState } from "@/components/ui/states";
import { cn, formatDateTime, formatINR, ORDER_STATUS_META } from "@/lib/utils";
import type { Coupon, FoodCategory, FoodItem, Order, PromoBanner, Restaurant, ReviewItem, SupportTicket, UserRole } from "@/types";

type AdminData = {
  kpis: {
    totalUsers: number;
    totalRestaurants: number;
    pendingApprovals: number;
    totalOrders: number;
    totalRevenue: number;
    refundedCount: number;
    openTickets?: number;
  };
  queueHealth?: { engine?: string; pending: number; failed: number; deadLetter: number; completed: number };
  revenueSeries: { date: string; revenue: number; orders: number }[];
  users: { _id: string; name: string; email: string; role: UserRole; isActive: boolean }[];
  restaurants: Restaurant[];
  orders: Order[];
  payments: {
    _id: string;
    gateway: string;
    amount: number;
    status: string;
    refundId?: string;
    orderId?: { orderNumber: string };
    userId?: { name: string; email: string };
    createdAt: string;
  }[];
  coupons: Coupon[];
  categories: FoodCategory[];
  banners: PromoBanner[];
  tickets?: SupportTicket[];
  auditLogs?: { _id: string; actorEmail: string; actorRole: string; action: string; resourceType: string; resourceId?: string; createdAt: string }[];
  featureFlags?: { _id: string; key: string; name: string; description: string; enabled: boolean; rolloutPercentage: number }[];
};

type AdminTab = "overview" | "orders" | "restaurants" | "users" | "payments" | "tickets" | "security" | "marketing";

export default function AdminDashboardPage() {
  const { user, authLoading, notify } = useApp();
  const [data, setData] = useState<AdminData | null>(null);
  const [trendingFoods, setTrendingFoods] = useState<FoodItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [couponForm, setCouponForm] = useState({ code: "", description: "", discountType: "PERCENT", value: "15", minOrderAmount: "299", maxDiscount: "120" });
  const [categoryForm, setCategoryForm] = useState({ name: "", image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=82" });
  const [bannerForm, setBannerForm] = useState({ title: "", subtitle: "", badge: "FEATURED", couponCode: "FOODIE20", image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1000&q=82" });

  const load = async () => {
    try {
      const [res, foodsRes, revsRes] = await Promise.all([
        apiFetch<AdminData>("/admin/overview"),
        apiFetch<FoodItem[]>("/foods?bestSeller=true&limit=3"),
        apiFetch<ReviewItem[]>("/testimonials"),
      ]);
      setData(res.data);
      setTrendingFoods(foodsRes.data);
      setReviews(revsRes.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not load admin panel", "error");
    }
  };

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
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

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data?.orders ?? [];
    if (!q) return list;
    return list.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q),
    );
  }, [data?.orders, search]);

  if (authLoading) return <DashboardSkeleton />;
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={ShieldCheck}
          eyebrow="Platform Administration"
          title="Administrator Access Required"
          description="Sign in with an Admin account (dev seed: admin@foodiehub.dev / Password@123) to monitor revenue, approve kitchens, and manage feature flags."
          action={{ label: "Sign in", href: "/login" }}
          secondaryAction={{ label: "Back to Home", href: "/" }}
        />
      </div>
    );
  }

  const setApproval = async (id: string, status: "APPROVED" | "REJECTED") => {
    await apiFetch(`/admin/restaurants/${id}/approval`, { method: "PATCH", json: { status } });
    notify(`Restaurant ${status.toLowerCase()}`);
    await load();
  };

  const changeRole = async (id: string, role: UserRole) => {
    await apiFetch(`/admin/users/${id}/role`, { method: "PATCH", json: { role } });
    notify("User role updated");
    await load();
  };

  const refundPayment = async (paymentId: string) => {
    try {
      await apiFetch(`/admin/payments/${paymentId}/refund`, {
        method: "POST",
        json: { reason: "Admin approved customer refund" },
      });
      notify("Refund processed!");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Refund failed", "error");
    }
  };

  const createCoupon = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/coupons", {
        method: "POST",
        json: {
          code: couponForm.code,
          description: couponForm.description,
          discountType: couponForm.discountType,
          value: Number(couponForm.value),
          minOrderAmount: Number(couponForm.minOrderAmount),
          maxDiscount: Number(couponForm.maxDiscount) || undefined,
        },
      });
      setCouponForm({ ...couponForm, code: "", description: "" });
      notify("Coupon created!");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create coupon", "error");
    }
  };

  const createCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/categories", { method: "POST", json: categoryForm });
      setCategoryForm({ ...categoryForm, name: "" });
      notify("Category created!");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create category", "error");
    }
  };

  const createBanner = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/banners", { method: "POST", json: bannerForm });
      setBannerForm({ ...bannerForm, title: "", subtitle: "" });
      notify("Banner published!");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not create banner", "error");
    }
  };

  const recentActivity = (data?.auditLogs ?? []).slice(0, 5).map((l) => ({
    id: l._id,
    actor: l.actorEmail.split("@")[0],
    role: l.actorRole,
    text: `${l.action.toLowerCase().replace(/_/g, " ")} on ${l.resourceType}`,
    time: l.createdAt,
  }));

  const ordersCount = data?.orders.length || 1;
  const scheduledCount = (data?.orders ?? []).filter((o) => o.isScheduled).length;
  const codCount = (data?.orders ?? []).filter((o) => o.paymentMethod === "COD").length;

  return (
    <SaasDashboardLayout<AdminTab>
      brandSubtitle="Platform Ops"
      title="Admin Control Center"
      greeting={`Hello ${user.name}, welcome back! Real-time marketplace oversight & security.`}
      userName={user.name}
      userRoleLabel="Super Admin"
      activeTab={tab}
      onTabChange={setTab}
      searchValue={search}
      onSearchChange={setSearch}
      navItems={[
        { id: "overview", label: "Dashboard", icon: LayoutDashboard },
        { id: "orders", label: "Orders", icon: ShoppingBag, badge: data?.kpis.totalOrders },
        { id: "restaurants", label: "Kitchens", icon: Store, badge: data?.kpis.pendingApprovals },
        { id: "users", label: "Users & Roles", icon: Users },
        { id: "payments", label: "Payments", icon: CreditCard },
        { id: "tickets", label: "Tickets", icon: LifeBuoy, badge: data?.kpis.openTickets },
        { id: "security", label: "Security & Flags", icon: ShieldCheck },
        { id: "marketing", label: "Marketing", icon: Megaphone },
      ]}
      sidebarFooterCta={{
        text: "Monitor OpenAPI docs, Prometheus APM metrics, and BullMQ queue health.",
        label: "Open Storefront",
        href: "/restaurants",
      }}
      rightRail={
        data ? (
          <>
            <TrendingMenusRail foods={trendingFoods} />
            <RecentActivityRail activities={recentActivity} />
          </>
        ) : undefined
      }
    >
      {data && tab === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <KpiMetricTile label="Total Orders" value={String(data.kpis.totalOrders)} trend="Live" icon={Package} />
            <KpiMetricTile label="Total Users" value={String(data.kpis.totalUsers)} trend={`${data.kpis.totalRestaurants} kitchens`} icon={Users} />
            <KpiMetricTile label="Total Revenue" value={formatINR(data.kpis.totalRevenue)} trend="Verified" icon={Wallet} />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <RevenueDualAreaChart totalRevenue={data.kpis.totalRevenue} series={data.revenueSeries} />
            </div>
            <div className="lg:col-span-4">
              <TopCategoriesDonut
                items={data.categories.slice(0, 4).map((c, idx) => ({ name: c.name, value: 40 - idx * 7 }))}
              />
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <OrdersOverviewBars series={data.revenueSeries} />
            </div>
            <div className="lg:col-span-5">
              <OrderTypesBreakdown
                rows={[
                  { label: "Instant Delivery", count: data.orders.length - scheduledCount, percent: Math.round(((data.orders.length - scheduledCount) / ordersCount) * 100), icon: Truck },
                  { label: "Scheduled Orders", count: scheduledCount, percent: Math.round((scheduledCount / ordersCount) * 100), icon: CalendarClock },
                  { label: "Cash on Delivery", count: codCount, percent: Math.round((codCount / ordersCount) * 100), icon: CreditCard },
                ]}
              />
            </div>
          </div>

          {data.queueHealth && (
            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-charcoal">Background Job &amp; Notification Queue Health</h3>
                <Badge variant="veg">{data.queueHealth.engine || "durable"}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div className="rounded-xl bg-cream p-3"><span className="text-xs text-charcoal-muted">Completed</span><p className="font-bold text-veg">{data.queueHealth.completed}</p></div>
                <div className="rounded-xl bg-cream p-3"><span className="text-xs text-charcoal-muted">Pending</span><p className="font-bold">{data.queueHealth.pending}</p></div>
                <div className="rounded-xl bg-cream p-3"><span className="text-xs text-charcoal-muted">Retrying</span><p className="font-bold text-amber-700">{data.queueHealth.failed}</p></div>
                <div className="rounded-xl bg-cream p-3"><span className="text-xs text-charcoal-muted">Dead Letter</span><p className="font-bold text-red-600">{data.queueHealth.deadLetter}</p></div>
              </div>
            </Card>
          )}

          {/* Recent Orders Summary Table */}
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-charcoal">Recent Marketplace Orders</h3>
              <Button type="button" size="sm" variant="outline" onClick={() => setTab("orders")}>See All Orders</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-warm text-[#78716C]">
                  <tr>
                    <th className="pb-2.5">Order ID</th>
                    <th className="pb-2.5">Items</th>
                    <th className="pb-2.5">Amount</th>
                    <th className="pb-2.5">Status</th>
                    <th className="pb-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm/60">
                  {filteredOrders.slice(0, 5).map((o) => {
                    const meta = ORDER_STATUS_META[o.status] ?? { label: o.status, color: "bg-stone-100", step: 0 };
                    const first = o.items[0];
                    return (
                      <tr key={o._id} className="hover:bg-cream/60">
                        <td className="py-3 font-bold text-charcoal">{o.orderNumber}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            {first?.image && <img src={first.image} alt="" className="h-8 w-8 rounded-lg object-cover" />}
                            <span className="font-semibold text-charcoal">{first?.name || "Order"}</span>
                          </div>
                        </td>
                        <td className="py-3 font-bold text-charcoal">{formatINR(o.total)}</td>
                        <td className="py-3">
                          <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-bold", meta.color)}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Button asChild size="sm" variant="outline"><Link href={`/orders/${o._id}`}>Inspect →</Link></Button>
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
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const partners = data.users.filter((u) => u.role === "DELIVERY_PARTNER" && u.isActive);
            return (
              <Card key={o._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-bold">{o.orderNumber} · {formatINR(o.total)}</p>
                  <p className="text-xs text-charcoal-muted">
                    {formatDateTime(o.createdAt)} · {o.status} · {o.paymentMethod} ({o.paymentStatus})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!["DELIVERED", "CANCELLED", "REFUNDED"].includes(o.status) && partners.length > 0 && (
                    <select
                      aria-label={`Manually assign delivery partner for ${o.orderNumber}`}
                      defaultValue=""
                      onChange={async (e) => {
                        const partnerId = e.target.value;
                        if (!partnerId) return;
                        try {
                          await apiFetch(`/admin/orders/${o._id}/assign-partner`, {
                            method: "POST",
                            json: { partnerId },
                          });
                          notify(`Assigned delivery partner to ${o.orderNumber}`);
                          await load();
                        } catch (err) {
                          notify(err instanceof Error ? err.message : "Assignment failed", "error");
                        }
                      }}
                      className="fh-input-3d h-9 rounded-xl px-2.5 text-xs font-semibold text-charcoal"
                    >
                      <option value="">Manual Assign Partner...</option>
                      {partners.map((p) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  )}
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/orders/${o._id}`}>Inspect →</Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {data && tab === "restaurants" && (
        <div className="space-y-3">
          {data.restaurants.map((r) => (
            <Card key={r._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-bold">{r.name}</h3>
                  <Badge variant={r.approvalStatus === "APPROVED" ? "veg" : r.approvalStatus === "PENDING" ? "orange" : "nonveg"}>
                    {r.approvalStatus}
                  </Badge>
                </div>
                <p className="text-xs text-charcoal-muted">{r.city} · {r.cuisines.join(", ")}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="veg" onClick={() => void setApproval(r._id, "APPROVED")}>
                  <Check className="h-3.5 w-3.5" /> Approve
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void setApproval(r._id, "REJECTED")}>
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {data && tab === "users" && (
        <div className="space-y-3">
          {data.users.map((u) => (
            <Card key={u._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="font-bold">{u.name}</p>
                <p className="text-xs text-charcoal-muted">{u.email}</p>
              </div>
              <select
                value={u.role}
                onChange={(e) => void changeRole(u._id, e.target.value as UserRole)}
                aria-label={`Change role for ${u.name}`}
                className="fh-input-3d h-9 rounded-xl px-3 text-xs font-bold"
              >
                <option value="CUSTOMER">CUSTOMER</option>
                <option value="RESTAURANT_OWNER">RESTAURANT_OWNER</option>
                <option value="DELIVERY_PARTNER">DELIVERY_PARTNER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </Card>
          ))}
        </div>
      )}

      {data && tab === "payments" && (
        <div className="space-y-3">
          {data.payments.map((p) => (
            <Card key={p._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="font-bold">
                  {p.orderId?.orderNumber || "Order"} · {formatINR(p.amount)} ({p.gateway})
                </p>
                <p className="text-xs text-charcoal-muted">
                  {p.userId?.email} · Status: <b>{p.status}</b> {p.refundId ? `· Ref ${p.refundId}` : ""}
                </p>
              </div>
              {p.status === "VERIFIED" && (
                <Button size="sm" variant="destructive" onClick={() => void refundPayment(p._id)}>
                  <RefreshCw className="h-3.5 w-3.5" /> Issue Refund
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      {data && tab === "tickets" && (
        <div className="space-y-3">
          {(data.tickets ?? []).length === 0 ? (
            <Card className="p-8 text-center text-sm text-charcoal-muted">No support tickets raised yet.</Card>
          ) : (
            (data.tickets ?? []).map((tkt) => (
              <Card key={tkt._id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-orange-primary">{tkt.ticketNumber} · {tkt.category} · {tkt.priority}</p>
                    <h3 className="font-display text-lg font-bold">{tkt.subject}</h3>
                    <p className="text-xs text-charcoal-muted">{tkt.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={tkt.status === "RESOLVED" ? "veg" : "orange"}>{tkt.status}</Badge>
                    {tkt.status !== "RESOLVED" && (
                      <Button
                        size="sm"
                        variant="veg"
                        onClick={async () => {
                          await apiFetch(`/support/tickets/${tkt._id}/reply`, {
                            method: "POST",
                            json: { body: "Resolved by FoodieHub Support Admin.", status: "RESOLVED" },
                          });
                          notify(`Ticket ${tkt.ticketNumber} resolved`);
                          await load();
                        }}
                      >
                        <Check className="h-3.5 w-3.5" /> Resolve
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {data && tab === "security" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-5">
            <CardTitle className="mb-3 text-lg">Feature Flags &amp; Safe Rollouts</CardTitle>
            <div className="space-y-3">
              {(data.featureFlags ?? []).map((flag) => (
                <div key={flag.key} className="flex items-center justify-between gap-3 rounded-xl border border-border-warm bg-cream/70 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-charcoal">{flag.name}</p>
                    <p className="text-xs text-charcoal-muted">{flag.description}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#78716C]">Rollout: {flag.rolloutPercentage}% · key: <code>{flag.key}</code></p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={flag.enabled ? "veg" : "outline"}
                    onClick={async () => {
                      await apiFetch(`/admin/feature-flags/${flag.key}`, {
                        method: "PATCH",
                        json: { enabled: !flag.enabled },
                      });
                      notify(`Flag ${flag.key} ${flag.enabled ? "disabled" : "enabled"}`);
                      await load();
                    }}
                  >
                    {flag.enabled ? "ON" : "OFF"}
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 lg:col-span-7">
            <CardTitle className="mb-3 text-lg">Audit Logs (Admin &amp; Restaurant Activity)</CardTitle>
            <div className="max-h-96 space-y-2 overflow-y-auto">
              {(data.auditLogs ?? []).length === 0 ? (
                <p className="text-sm text-charcoal-muted">No audit events recorded yet.</p>
              ) : (
                (data.auditLogs ?? []).map((log) => (
                  <div key={log._id} className="flex items-start justify-between gap-3 border-b border-border-warm/60 pb-2 text-xs last:border-0">
                    <div>
                      <span className="font-bold text-orange-primary">{log.action}</span>{" "}
                      <span className="text-charcoal">on {log.resourceType}</span>
                      <p className="text-charcoal-muted">{log.actorEmail} ({log.actorRole})</p>
                    </div>
                    <span className="shrink-0 text-[#78716C]">{formatDateTime(log.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {data && tab === "marketing" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Coupons ({data.coupons.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={createCoupon} className="space-y-2.5">
                <Input required placeholder="CODE (e.g. SAVE25)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} />
                <Input required placeholder="Description" value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} className="fh-input-3d h-11 rounded-xl px-2 text-xs">
                    <option value="PERCENT">Percent %</option>
                    <option value="FLAT">Flat ₹</option>
                  </select>
                  <Input type="number" required value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })} placeholder="Value" />
                </div>
                <Button type="submit" size="sm" className="w-full">Add Coupon</Button>
              </form>
              <div className="space-y-2 border-t border-border-warm pt-3">
                {data.coupons.map((c) => (
                  <div key={c._id} className="flex items-center justify-between text-xs">
                    <span><b>{c.code}</b> ({c.isActive ? "Active" : "Paused"})</span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => void apiFetch(`/admin/coupons/${c._id}/toggle`, { method: "PATCH" }).then(load)} className="font-bold text-orange-primary">Toggle</button>
                      <button type="button" onClick={() => void apiFetch(`/admin/coupons/${c._id}`, { method: "DELETE" }).then(load)} aria-label="Delete coupon"><Trash2 className="h-3.5 w-3.5 text-red-600" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Food Categories ({data.categories.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={createCategory} className="space-y-2.5">
                <div><Label>Category Name</Label><Input required value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} /></div>
                <div><Label>Image URL</Label><Input required value={categoryForm.image} onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.value })} /></div>
                <Button type="submit" size="sm" className="w-full">Add Category</Button>
              </form>
              <div className="space-y-2 border-t border-border-warm pt-3">
                {data.categories.map((c) => (
                  <div key={c._id} className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{c.name}</span>
                    <button type="button" onClick={() => void apiFetch(`/admin/categories/${c._id}`, { method: "DELETE" }).then(load)} aria-label="Delete category"><Trash2 className="h-3.5 w-3.5 text-red-600" /></button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Promo Banners ({data.banners.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={createBanner} className="space-y-2.5">
                <Input required placeholder="Banner title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} />
                <Input required placeholder="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} />
                <Input placeholder="Coupon code" value={bannerForm.couponCode} onChange={(e) => setBannerForm({ ...bannerForm, couponCode: e.target.value.toUpperCase() })} />
                <Button type="submit" size="sm" className="w-full">Publish Banner</Button>
              </form>
              <div className="space-y-2 border-t border-border-warm pt-3">
                {data.banners.map((b) => (
                  <div key={b._id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold">{b.title}</span>
                    <button type="button" onClick={() => void apiFetch(`/admin/banners/${b._id}`, { method: "DELETE" }).then(load)} aria-label="Delete banner"><Trash2 className="h-3.5 w-3.5 text-red-600" /></button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </SaasDashboardLayout>
  );
}
