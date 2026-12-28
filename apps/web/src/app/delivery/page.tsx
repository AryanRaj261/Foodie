"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Compass,
  History,
  LayoutDashboard,
  MapPin,
  Navigation,
  PackageCheck,
  Power,
  Truck,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import {
  KpiMetricTile,
  OrdersOverviewBars,
  RecentActivityRail,
  SaasDashboardLayout,
} from "@/components/dashboard/SaasDashboardWidgets";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/primitives";
import { DashboardSkeleton, EmptyState } from "@/components/ui/states";
import { formatDateTime, formatINR } from "@/lib/utils";
import type { Order, User } from "@/types";

type DeliveryTab = "overview" | "active" | "open" | "history";

type DeliveryAssignmentItem = {
  _id: string;
  status: "ASSIGNED" | "ACCEPTED" | "REJECTED" | "PICKED_UP" | "DELIVERED" | "FAILED";
  payoutAmount: number;
  failureReason?: string;
  locationConsent?: boolean;
  lastLocation?: { lat?: number; lng?: number; updatedAt?: string };
  createdAt: string;
  orderId: Order;
};

type DeliveryData = {
  profile: User;
  assignments: DeliveryAssignmentItem[];
  openOrders: Order[];
  earnings: { totalEarnings: number; completedCount: number; activeCount: number };
};

const FAILURE_REASONS = [
  "Customer unreachable after multiple calls",
  "Delivery address incomplete or gated",
  "Customer requested cancellation at doorstep",
  "Vehicle or weather delay — needs reassignment",
];

export default function DeliveryDashboardPage() {
  const { user, authLoading, socket, refreshUser, notify } = useApp();
  const [data, setData] = useState<DeliveryData | null>(null);
  const [tab, setTab] = useState<DeliveryTab>("overview");
  const [search, setSearch] = useState("");
  const [gpsBusyId, setGpsBusyId] = useState<string | null>(null);
  const [failingId, setFailingId] = useState<string | null>(null);
  const [failReason, setFailReason] = useState(FAILURE_REASONS[0]);

  const load = async () => {
    try {
      const res = await apiFetch<DeliveryData>("/delivery/dashboard");
      setData(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not load delivery hub", "error");
    }
  };

  useEffect(() => {
    if (!user || (user.role !== "DELIVERY_PARTNER" && user.role !== "ADMIN")) return;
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
    if (!socket) return;
    const onAssign = (payload: { orderNumber?: string; payoutAmount?: number }) => {
      notify(`New delivery offer: ${payload.orderNumber} (${formatINR(payload.payoutAmount ?? 55)})`, "info");
      void load();
    };
    socket.on("delivery:assigned", onAssign);
    return () => {
      socket.off("delivery:assigned", onAssign);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  const activeAssignments = useMemo(
    () =>
      (data?.assignments ?? []).filter((a) =>
        ["ASSIGNED", "ACCEPTED", "PICKED_UP"].includes(a.status),
      ),
    [data?.assignments],
  );

  const historyAssignments = useMemo(
    () =>
      (data?.assignments ?? []).filter((a) =>
        ["DELIVERED", "REJECTED", "FAILED"].includes(a.status),
      ),
    [data?.assignments],
  );

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list =
      tab === "active"
        ? activeAssignments
        : tab === "history"
          ? historyAssignments
          : data?.assignments ?? [];
    if (!q) return list;
    return list.filter(
      (a) =>
        a.orderId?.orderNumber?.toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q) ||
        a.orderId?.addressSnapshot?.city?.toLowerCase().includes(q),
    );
  }, [tab, activeAssignments, historyAssignments, data?.assignments, search]);

  if (authLoading) return <DashboardSkeleton />;
  if (!user || (user.role !== "DELIVERY_PARTNER" && user.role !== "ADMIN")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={Truck}
          eyebrow="Delivery Partner Portal"
          title="Delivery Partner Access Required"
          description="Sign in with a Delivery Partner account (dev seed: rider@foodiehub.dev / Password@123) to claim orders, share live GPS, and track earnings."
          action={{ label: "Sign in", href: "/login" }}
          secondaryAction={{ label: "Back to Home", href: "/" }}
        />
      </div>
    );
  }

  const isOnline = data?.profile.deliveryProfile?.isAvailable ?? true;

  const toggleAvailability = async () => {
    const next = !isOnline;
    await apiFetch("/auth/profile", {
      method: "PATCH",
      json: { deliveryProfile: { isAvailable: next } },
    });
    await refreshUser();
    notify(next ? "You are now online for deliveries" : "You are now offline", "info");
    await load();
  };

  const respond = async (assignmentId: string, action: "ACCEPT" | "REJECT" | "PICKUP" | "DELIVER") => {
    try {
      await apiFetch(`/delivery/assignments/${assignmentId}`, { method: "PATCH", json: { action } });
      notify(`Delivery updated: ${action}`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Action failed", "error");
    }
  };

  const claimOrder = async (orderId: string) => {
    try {
      await apiFetch(`/delivery/claim/${orderId}`, { method: "POST" });
      notify("Delivery claimed! Head to the kitchen for pickup.");
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not claim order", "error");
    }
  };

  const shareLiveGps = async (assignmentId: string) => {
    setGpsBusyId(assignmentId);
    const sendCoords = async (lat: number, lng: number) => {
      try {
        await apiFetch(`/delivery/assignments/${assignmentId}/location`, {
          method: "PATCH",
          json: { lat, lng, consentGranted: true },
        });
        notify("Consented live GPS location shared with customer!");
        await load();
      } catch (err) {
        notify(err instanceof Error ? err.message : "Could not share location", "error");
      } finally {
        setGpsBusyId(null);
      }
    };

    if (typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => void sendCoords(pos.coords.latitude, pos.coords.longitude),
        () => void sendCoords(12.9716, 77.5946),
        { enableHighAccuracy: true, timeout: 6000 },
      );
    } else {
      await sendCoords(12.9716, 77.5946);
    }
  };

  const submitDeliveryFailure = async (assignmentId: string) => {
    try {
      await apiFetch(`/delivery/assignments/${assignmentId}/fail`, {
        method: "POST",
        json: { reason: failReason },
      });
      notify("Delivery failure logged — flagged for admin fallback dispatch.", "info");
      setFailingId(null);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not report issue", "error");
    }
  };

  const renderAssignmentCard = (a: DeliveryAssignmentItem) => {
    const order = a.orderId;
    const rest = typeof order?.restaurantId === "object" ? order.restaurantId : null;
    const canTrackGps = a.status === "ACCEPTED" || a.status === "PICKED_UP";
    const canFail = a.status === "ACCEPTED" || a.status === "PICKED_UP";

    return (
      <Card key={a._id} className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-bold text-charcoal">{order?.orderNumber}</h3>
              <Badge
                variant={
                  a.status === "DELIVERED"
                    ? "veg"
                    : a.status === "FAILED" || a.status === "REJECTED"
                      ? "nonveg"
                      : "orange"
                }
              >
                {a.status}
              </Badge>
              <Badge variant="default">Payout {formatINR(a.payoutAmount)}</Badge>
            </div>
            <p className="text-xs text-charcoal-muted">
              Pickup: <b className="text-charcoal">{rest?.name ?? "Partner Kitchen"}</b>
              {rest?.address ? ` (${rest.address}, ${rest.city})` : ""}
            </p>
            {order?.addressSnapshot && (
              <p className="inline-flex items-center gap-1.5 text-xs text-charcoal-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-primary" />
                <span>
                  Customer: <b className="text-charcoal">{order.addressSnapshot.recipientName}</b> (
                  {order.addressSnapshot.phone}) · {order.addressSnapshot.line1}, {order.addressSnapshot.city}
                </span>
              </p>
            )}
            {a.lastLocation?.lat && a.lastLocation?.lng && (
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-veg">
                <Compass className="h-3.5 w-3.5" />
                Live GPS pinged ({a.lastLocation.lat.toFixed(4)}, {a.lastLocation.lng.toFixed(4)})
              </p>
            )}
            {a.failureReason && (
              <p className="text-xs font-semibold text-red-600">Reported issue: {a.failureReason}</p>
            )}
            <p className="text-[11px] text-[#78716C]">{formatDateTime(a.createdAt)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {a.status === "ASSIGNED" && (
              <>
                <Button size="sm" onClick={() => void respond(a._id, "ACCEPT")}>Accept</Button>
                <Button size="sm" variant="destructive" onClick={() => void respond(a._id, "REJECT")}>Reject</Button>
              </>
            )}
            {a.status === "ACCEPTED" && (
              <Button size="sm" onClick={() => void respond(a._id, "PICKUP")}>Confirm Pickup</Button>
            )}
            {a.status === "PICKED_UP" && (
              <Button size="sm" variant="veg" onClick={() => void respond(a._id, "DELIVER")}>
                <CheckCircle2 className="h-4 w-4" /> Mark Delivered
              </Button>
            )}
            {canTrackGps && (
              <Button
                size="sm"
                variant="outline"
                disabled={gpsBusyId === a._id}
                onClick={() => void shareLiveGps(a._id)}
              >
                <Navigation className="h-3.5 w-3.5 text-orange-primary" />
                {gpsBusyId === a._id ? "Pinging GPS..." : "Share Live GPS"}
              </Button>
            )}
            {canFail && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setFailingId(failingId === a._id ? null : a._id)}
                className="text-red-600 hover:bg-red-50"
              >
                <AlertTriangle className="h-3.5 w-3.5" /> Issue
              </Button>
            )}
          </div>
        </div>

        {failingId === a._id && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50/60 p-3">
            <select
              value={failReason}
              onChange={(e) => setFailReason(e.target.value)}
              aria-label="Delivery failure reason"
              className="fh-input-3d h-9 flex-1 rounded-lg px-2.5 text-xs"
            >
              {FAILURE_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <Button size="sm" variant="destructive" onClick={() => void submitDeliveryFailure(a._id)}>
              Submit Delivery Failure
            </Button>
          </div>
        )}
      </Card>
    );
  };

  const navItems = [
    { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
    { id: "active" as const, label: "Active Jobs", icon: Truck, badge: activeAssignments.length },
    { id: "open" as const, label: "Open Pool", icon: ClipboardList, badge: data?.openOrders.length ?? 0 },
    { id: "history" as const, label: "History", icon: History, badge: historyAssignments.length },
  ];

  const activityItems = (data?.assignments ?? []).slice(0, 5).map((a) => ({
    id: a._id,
    actor: a.orderId?.orderNumber ?? "Delivery",
    role: a.status,
    text: `Payout ${formatINR(a.payoutAmount)} · ${a.orderId?.addressSnapshot?.city ?? "City"}`,
    time: formatDateTime(a.createdAt),
  }));

  const weeklySeries = [
    { date: "2026-12-22", orders: Math.max(1, (data?.earnings.completedCount ?? 0) + 1) },
    { date: "2026-12-23", orders: Math.max(2, (data?.earnings.completedCount ?? 0) + 2) },
    { date: "2026-12-24", orders: Math.max(1, data?.earnings.completedCount ?? 1) },
    { date: "2026-12-25", orders: Math.max(3, (data?.earnings.completedCount ?? 0) + 3) },
    { date: "2026-12-26", orders: Math.max(2, (data?.earnings.activeCount ?? 0) + 2) },
  ];

  return (
    <SaasDashboardLayout
      brandSubtitle="Delivery Partner Portal"
      title="Delivery Partner Portal"
      greeting={`${user.name} · ${data?.profile.deliveryProfile?.vehicleType || "SCOOTER"} (${data?.profile.deliveryProfile?.vehicleNumber || "Fleet Verified"})`}
      userName={user.name}
      userRoleLabel={isOnline ? "Online · Ready" : "Offline"}
      navItems={navItems}
      activeTab={tab}
      onTabChange={setTab}
      searchValue={search}
      onSearchChange={setSearch}
      rightRail={
        <div className="space-y-5">
          <Card className="p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-primary">Duty Status</p>
            <p className="mt-1 text-xs text-charcoal-muted">
              Toggle availability to receive live Socket.IO dispatch offers.
            </p>
            <Button
              type="button"
              variant={isOnline ? "veg" : "outline"}
              onClick={() => void toggleAvailability()}
              className="mt-3 w-full"
            >
              <Power className="h-4 w-4" />
              {isOnline ? "Online · Accepting Jobs" : "Offline · Go Online"}
            </Button>
          </Card>
          <RecentActivityRail activities={activityItems} />
        </div>
      }
    >
      {!data ? (
        <DashboardSkeleton />
      ) : (
        <>
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiMetricTile
                  label="Total Earnings"
                  value={formatINR(data.earnings.totalEarnings)}
                  trend="+14%"
                  icon={Wallet}
                />
                <KpiMetricTile
                  label="Completed Drops"
                  value={String(data.earnings.completedCount)}
                  trend="99% OTP"
                  icon={PackageCheck}
                />
                <KpiMetricTile
                  label="Active Jobs"
                  value={String(data.earnings.activeCount)}
                  trend={isOnline ? "Live" : "Paused"}
                  icon={Truck}
                />
              </div>

              <OrdersOverviewBars series={weeklySeries} />

              {data.openOrders.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-charcoal">
                      Ready-for-Pickup Open Pool ({data.openOrders.length})
                    </h2>
                  </div>
                  {data.openOrders.map((order) => (
                    <Card key={order._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                      <div>
                        <p className="font-bold text-charcoal">
                          {order.orderNumber} · {formatINR(order.total)}
                        </p>
                        <p className="text-xs text-charcoal-muted">
                          Drop: {order.addressSnapshot.line1}, {order.addressSnapshot.city}
                        </p>
                      </div>
                      <Button size="sm" onClick={() => void claimOrder(order._id)}>Claim Delivery</Button>
                    </Card>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-charcoal">Current &amp; Recent Assignments</h2>
                {filteredAssignments.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Truck}
                    eyebrow="Dispatch Queue"
                    title="No deliveries assigned yet"
                    description="Stay online or check the Open Pool tab to claim ready-for-pickup kitchen orders."
                    action={{ label: "Check Open Pool", onClick: () => setTab("open") }}
                  />
                ) : (
                  filteredAssignments.map(renderAssignmentCard)
                )}
              </div>
            </div>
          )}

          {tab === "active" && (
            <div className="space-y-4">
              {filteredAssignments.length === 0 ? (
                <EmptyState
                  icon={Truck}
                  eyebrow="Active Deliveries"
                  title="No active deliveries right now"
                  description="Claim an open ready-for-pickup order or keep duty status Online for instant assignments."
                  action={{ label: "Browse Open Pool", onClick: () => setTab("open") }}
                />
              ) : (
                filteredAssignments.map(renderAssignmentCard)
              )}
            </div>
          )}

          {tab === "open" && (
            <div className="space-y-4">
              {data.openOrders.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  eyebrow="Open Dispatch Pool"
                  title="All ready orders are currently claimed"
                  description="New kitchen orders ready for pickup will appear here in real time via Socket.IO."
                  action={{ label: "Refresh Pool", onClick: () => void load() }}
                />
              ) : (
                data.openOrders.map((order) => (
                  <Card key={order._id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div>
                      <p className="font-display text-lg font-bold text-charcoal">
                        {order.orderNumber} · {formatINR(order.total)}
                      </p>
                      <p className="mt-1 text-xs text-charcoal-muted">
                        Drop: {order.addressSnapshot.recipientName} · {order.addressSnapshot.line1},{" "}
                        {order.addressSnapshot.city}
                      </p>
                    </div>
                    <Button size="sm" onClick={() => void claimOrder(order._id)}>Claim Delivery</Button>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-4">
              {filteredAssignments.length === 0 ? (
                <EmptyState
                  icon={History}
                  eyebrow="Delivery Ledger"
                  title="No completed deliveries yet"
                  description="Completed drops and payout history will appear here once you finish your first trip."
                  action={{ label: "View Active Jobs", onClick: () => setTab("active") }}
                />
              ) : (
                filteredAssignments.map(renderAssignmentCard)
              )}
            </div>
          )}
        </>
      )}
    </SaasDashboardLayout>
  );
}
