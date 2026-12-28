"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Heart,
  MapPin,
  Package,
  Printer,
  Radio,
  RotateCcw,
  Truck,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/primitives";
import { cn, formatDateTime, formatINR, ORDER_STATUS_META } from "@/lib/utils";
import type { GstInvoice, Order } from "@/types";

const LIFECYCLE_STEPS = [
  { key: "ORDER_PLACED", label: "Order Placed" },
  { key: "PAYMENT_VERIFIED", label: "Payment Verified" },
  { key: "RESTAURANT_ACCEPTED", label: "Accepted" },
  { key: "FOOD_PREPARING", label: "Preparing" },
  { key: "READY_FOR_PICKUP", label: "Ready" },
  { key: "OUT_FOR_DELIVERY", label: "On the Way" },
  { key: "DELIVERED", label: "Delivered" },
];

export default function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const { socket, t, reorderOrder, notify } = useApp();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<GstInvoice | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const loadOrder = async () => {
    try {
      const { data } = await apiFetch<Order>(`/orders/${id}`);
      setOrder(data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadOrder();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit("order:join", id);
    const handler = (payload: {
      orderId?: string;
      status?: string;
      paymentStatus?: string;
      statusHistory?: Order["statusHistory"];
    }) => {
      if (payload.orderId !== id) return;
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: payload.status ?? prev.status,
              paymentStatus: (payload.paymentStatus as Order["paymentStatus"]) ?? prev.paymentStatus,
              statusHistory: payload.statusHistory ?? prev.statusHistory,
            }
          : prev,
      );
      if (payload.status) {
        notify(`Live update: ${t(`status.${payload.status}`, payload.status.replace(/_/g, " "))}`, "info");
      }
    };
    socket.on("order:status", handler);
    return () => {
      socket.off("order:status", handler);
    };
  }, [socket, id, notify, t]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton className="h-96 w-full rounded-3xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Order not found</h1>
        <Button asChild className="mt-5"><Link href="/dashboard">Go to Dashboard</Link></Button>
      </div>
    );
  }

  const meta = ORDER_STATUS_META[order.status] ?? { label: order.status, color: "bg-stone-100", step: 0 };
  const restaurant = typeof order.restaurantId === "object" ? order.restaurantId : null;
  const partner = typeof order.deliveryPartnerId === "object" ? order.deliveryPartnerId : null;
  const isCancellable = ["ORDER_PLACED", "PAYMENT_VERIFIED", "RESTAURANT_ACCEPTED"].includes(order.status);

  const handleCancelOrder = async () => {
    const reason = window.prompt("Reason for cancellation:", "Changed my mind");
    if (!reason) return;
    try {
      const { data } = await apiFetch<{ order: Order }>(`/orders/${order._id}/cancel`, {
        method: "POST",
        json: { reason },
      });
      setOrder(data.order);
      notify("Order cancelled successfully", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Unable to cancel order", "error");
    }
  };

  const handleToggleFavoriteOrder = async () => {
    try {
      const { data } = await apiFetch<{ isFavoriteOrder: boolean }>(`/orders/${order._id}/favorite`, {
        method: "POST",
      });
      setOrder((prev) => (prev ? { ...prev, isFavoriteOrder: data.isFavoriteOrder } : prev));
      notify(data.isFavoriteOrder ? "Saved to favorite orders!" : "Removed from favorite orders", "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update favorite", "error");
    }
  };

  const handleOpenInvoice = async () => {
    try {
      const { data } = await apiFetch<GstInvoice>(`/orders/${order._id}/invoice`);
      setInvoice(data);
      setInvoiceOpen(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not load GST invoice", "error");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-primary">
            <Radio className="h-3.5 w-3.5 animate-pulse" /> Live Order Tracking
          </p>
          <h1 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
            Order {order.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {restaurant?.name} · Placed {formatDateTime(order.createdAt)}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {order.estimatedDeliveryAt && order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
              <Badge variant="orange">
                <Clock className="h-3 w-3" /> ETA: {formatDateTime(order.estimatedDeliveryAt)}
              </Badge>
            )}
            {order.isScheduled && order.scheduledFor && (
              <Badge variant="dark">
                <CalendarClock className="h-3 w-3" /> Scheduled: {formatDateTime(order.scheduledFor)}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("rounded-full border px-3 py-1 text-xs font-bold", meta.color)}>
            {t(`status.${order.status}`, meta.label)}
          </span>
          <Badge variant={order.paymentStatus === "PAID" ? "veg" : "outline"}>
            {order.paymentMethod} · {order.paymentStatus}
          </Badge>
        </div>
      </div>

      {/* 3D Illuminated 7-Step Lifecycle Orbs */}
      {meta.step > 0 && (
        <Card className="mb-6 p-6">
          <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {LIFECYCLE_STEPS.map((s, idx) => {
              const active = meta.step >= idx + 1;
              const isCurrent = meta.step === idx + 1;
              return (
                <div key={s.key} className="flex flex-col items-center text-center">
                  <div
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-300",
                      active
                        ? "border-orange-300 bg-linear-to-b from-orange-bright to-orange-primary text-white shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45),0_4px_0_#B43C09,0_10px_24px_-4px_rgba(234,88,12,0.65)]"
                        : "border-white/80 bg-cream/80 text-[#78716C] shadow-inner",
                      isCurrent && "scale-110 ring-4 ring-orange-bright/30",
                    )}
                  >
                    {active ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span className={cn("mt-2.5 text-[11px] font-semibold", active ? "text-charcoal" : "text-[#78716C]")}>
                    {t(`status.${s.key}`, s.label)}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-orange-primary" /> Items Ordered
              </CardTitle>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => void handleToggleFavoriteOrder()}>
                  <Heart className={cn("h-3.5 w-3.5", order.isFavoriteOrder && "fill-orange-primary text-orange-primary")} />
                  {order.isFavoriteOrder ? "Favorited" : "Save Order"}
                </Button>
                <Button type="button" size="sm" onClick={() => void reorderOrder(order._id)}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reorder
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 border-b border-border-warm/60 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <img src={item.image} alt={item.name} className="h-12 w-12 rounded-lg object-cover" />
                    <div>
                      <p className="text-sm font-bold text-charcoal">{item.quantity}× {item.name}</p>
                      {item.selectedAddons.length > 0 && (
                        <p className="text-xs text-charcoal-muted">{item.selectedAddons.map((a) => a.name).join(", ")}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-bold">{formatINR(item.lineTotal)}</span>
                </div>
              ))}

              <div className="space-y-1 border-t border-border-warm pt-3 text-sm">
                <div className="flex justify-between text-charcoal-muted"><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
                {order.discount > 0 && (
                  <div className="flex justify-between font-semibold text-veg"><span>Coupon ({order.couponCode})</span><span>-{formatINR(order.discount)}</span></div>
                )}
                {(order.loyaltyDiscount ?? 0) > 0 && (
                  <div className="flex justify-between font-semibold text-veg"><span>Loyalty Redemption</span><span>-{formatINR(order.loyaltyDiscount!)}</span></div>
                )}
                <div className="flex justify-between text-charcoal-muted">
                  <span>CGST (2.5%) + SGST (2.5%) + Delivery + Platform</span>
                  <span>{formatINR(order.deliveryFee + order.tax + order.platformFee)}</span>
                </div>
                <div className="flex justify-between pt-2 text-base font-bold"><span>Total</span><span>{formatINR(order.total)}</span></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-orange-primary" /> Status Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.statusHistory.map((h, i) => (
                <div key={i} className="flex items-start justify-between gap-4 border-l-2 border-orange-primary pl-3">
                  <div>
                    <p className="text-sm font-bold text-charcoal">{t(`status.${h.status}`, h.status.replace(/_/g, " "))}</p>
                    {h.note && <p className="text-xs text-charcoal-muted">{h.note}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-[#78716C]">{formatDateTime(h.timestamp)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-orange-primary" /> Delivery Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-charcoal-muted">
              <p className="font-bold text-charcoal">{order.addressSnapshot.label} · {order.addressSnapshot.recipientName}</p>
              <p>
                {order.addressSnapshot.line1}
                {order.addressSnapshot.line2 ? `, ${order.addressSnapshot.line2}` : ""}
              </p>
              <p>{order.addressSnapshot.city}, {order.addressSnapshot.state} {order.addressSnapshot.postalCode}</p>
              <p>{order.addressSnapshot.phone}</p>
              {order.deliveryInstructions && (
                <p className="rounded-lg bg-cream p-2.5 text-xs">Note: {order.deliveryInstructions}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Truck className="h-5 w-5 text-orange-primary" /> Delivery Partner</CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              {partner ? (
                <div className="space-y-1">
                  <p className="font-bold text-charcoal">{partner.name}</p>
                  <p className="text-charcoal-muted">{partner.phone}</p>
                  {partner.deliveryProfile && (
                    <p className="text-xs text-[#78716C]">
                      {partner.deliveryProfile.vehicleType} · {partner.deliveryProfile.vehicleNumber}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-charcoal-muted">A nearby partner will be assigned automatically once the kitchen packs your order.</p>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2">
            <Button type="button" variant="secondary" onClick={() => void handleOpenInvoice()}>
              <FileText className="h-4 w-4 text-orange-primary" /> View / Print GST Tax Invoice
            </Button>
            {isCancellable && (
              <Button type="button" variant="destructive" onClick={() => void handleCancelOrder()}>
                Cancel Order (5-min free window)
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href="/dashboard">Back to Dashboard</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Frosted 3D GST Tax Invoice Modal */}
      {invoiceOpen && invoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-md">
          <div className="fh-glass max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 text-charcoal shadow-[0_32px_80px_-20px_rgba(12,10,9,0.55)]">
            <div className="mb-4 flex items-start justify-between border-b border-border-warm pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Tax Invoice (GST)</p>
                <h2 className="font-display text-2xl font-bold">{invoice.invoiceNumber}</h2>
                <p className="text-xs text-charcoal-muted">
                  Order {invoice.orderNumber} · Issued {formatDateTime(invoice.issuedAt)} · SAC {invoice.sacCode}
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" /> Print / PDF
                </Button>
                <Button type="button" size="icon" variant="ghost" onClick={() => setInvoiceOpen(false)} aria-label="Close invoice">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mb-5 grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-cream p-3">
                <p className="font-bold text-charcoal">Supplier (Restaurant)</p>
                <p>{invoice.supplier.name}</p>
                <p className="text-charcoal-muted">{invoice.supplier.address}, {invoice.supplier.city}</p>
                <p className="mt-1 font-semibold">GSTIN: {invoice.supplier.gstin}</p>
              </div>
              <div className="rounded-xl bg-cream p-3">
                <p className="font-bold text-charcoal">Billed To (Place of Supply: {invoice.placeOfSupply})</p>
                <p>{invoice.customer.name} ({invoice.customer.phone})</p>
                <p className="text-charcoal-muted">{invoice.customer.address}</p>
                <p className="mt-1 text-[11px] text-[#78716C]">Platform: {invoice.platform.legalName} ({invoice.platform.gstin})</p>
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-warm text-charcoal-muted">
                <tr>
                  <th className="py-2">Description</th>
                  <th className="py-2">SAC</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((line, i) => (
                  <tr key={i} className="border-b border-border-warm/50">
                    <td className="py-2 font-medium">{line.description}</td>
                    <td className="py-2">{line.sacCode}</td>
                    <td className="py-2 text-right">{line.quantity}</td>
                    <td className="py-2 text-right font-semibold">{formatINR(line.taxableAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1 border-t border-border-warm pt-3 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(invoice.summary.subtotal)}</span></div>
              {invoice.summary.couponDiscount > 0 && (
                <div className="flex justify-between text-veg"><span>Coupon Discount</span><span>-{formatINR(invoice.summary.couponDiscount)}</span></div>
              )}
              {invoice.summary.loyaltyDiscount > 0 && (
                <div className="flex justify-between text-veg"><span>Loyalty Discount</span><span>-{formatINR(invoice.summary.loyaltyDiscount)}</span></div>
              )}
              <div className="flex justify-between"><span>Taxable Value</span><span>{formatINR(invoice.summary.taxableValue)}</span></div>
              <div className="flex justify-between"><span>CGST @ {invoice.summary.cgstRate}%</span><span>₹{invoice.summary.cgstAmount.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>SGST @ {invoice.summary.sgstRate}%</span><span>₹{invoice.summary.sgstAmount.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Delivery + Platform Fee</span><span>{formatINR(invoice.summary.deliveryFee + invoice.summary.platformFee)}</span></div>
              <div className="flex justify-between border-t border-border-warm pt-2 text-base font-bold">
                <span>Grand Total ({invoice.summary.paymentMethod} · {invoice.summary.paymentStatus})</span>
                <span>{formatINR(invoice.summary.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
