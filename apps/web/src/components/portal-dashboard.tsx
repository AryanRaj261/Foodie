"use client";

import { useState } from "react";
import Link from "next/link";

type Portal = "restaurant" | "delivery" | "admin";
const config = {
  restaurant: {
    kicker: "Mitti & Co. · Partner workspace",
    title: "A calm kitchen runs on clarity.",
    accent: "Kitchen operations",
    initialStatus: "New order",
    terminalStatus: "Ready for pickup",
    metrics: [["Today’s sales", "₹18,420", "↑ 12.4%"], ["Open orders", "04", "2 need action"], ["Avg. prep", "17 min", "↓ 2 min"], ["Guest rating", "4.8", "★ 214 reviews"]],
    tabs: ["◫ Overview", "▤ Live orders", "▧ Menu & inventory", "◎ Analytics", "♧ Support"],
  },
  delivery: {
    kicker: "Foodie rider app · Demo partner",
    title: "Your next great delivery starts here.",
    accent: "Delivery control",
    initialStatus: "Offline",
    terminalStatus: "Delivered",
    metrics: [["Today’s earnings", "₹1,240", "↑ ₹180 bonus"], ["Completed", "08", "4.9 rider rating"], ["Online time", "3h 24m", "Keep the momentum"], ["Acceptance", "96%", "This week"]],
    tabs: ["◫ Overview", "▤ Live orders", "⌖ Navigation", "◎ Analytics", "♧ Support"],
  },
  admin: {
    kicker: "Foodie command centre · Restricted demo",
    title: "A healthier pulse on the platform.",
    accent: "System control",
    initialStatus: "3 verifications pending",
    terminalStatus: "Settlement review queued",
    metrics: [["Gross volume", "₹4.82L", "↑ 16.2%"], ["Live orders", "128", "12 need attention"], ["Active kitchens", "84", "3 pending review"], ["Success rate", "99.3%", "Payments today"]],
    tabs: ["◫ Overview", "▤ Live orders", "◈ Approvals", "◌ Finance", "♧ Support"],
  },
} as const;

export function PortalDashboard({ portal }: { portal: Portal }) {
  const data = config[portal];
  const [status, setStatus] = useState<string>(data.initialStatus);
  const [activeTab, setActiveTab] = useState<string>(data.tabs[0]);
  const [notice, setNotice] = useState("");
  const isComplete = status === data.terminalStatus;

  const action = () => {
    const next = isComplete
      ? data.initialStatus
      : portal === "restaurant"
        ? status === "New order" ? "Preparing" : "Ready for pickup"
        : portal === "delivery"
          ? status === "Offline" ? "Online · nearby orders enabled" : status.includes("nearby") ? "Pickup verified" : "Delivered"
          : status === "3 verifications pending" ? "Restaurant approved" : "Settlement review queued";
    setStatus(next);
    setNotice(isComplete ? "Demo workflow reset." : `${next} · recorded in this local demo session.`);
  };

  const buttonLabel = isComplete
    ? "Reset demo"
    : portal === "restaurant"
      ? status === "New order" ? "Accept & start prep" : "Mark ready"
      : portal === "delivery"
        ? status === "Offline" ? "Go online" : status.includes("nearby") ? "Confirm pickup" : "Confirm delivery"
        : status === "3 verifications pending" ? "Approve restaurant" : "Queue settlement review";

  const rows = portal === "admin"
    ? [["Restaurant documents", "Mitti & Co. · submitted 8 min ago", "Review"], ["Refund request", "FD-400976 · ₹425 · evidence attached", "Review"], ["Webhook alert", "Mock Razorpay retry resolved", "Logged"]]
    : portal === "delivery"
      ? [["Mitti & Co.", "0.8 km · pickup is ready", "Navigate"], ["Lake View Road", "2.1 km · customer delivery", "ETA 11 min"], ["Incentive", "Complete 2 more orders for ₹120", "Details"]]
      : [["Truffle naan", "Low stock · 3 portions left", "Update"], ["Smoked paneer", "In stock · 28 portions", "Manage"], ["Today’s promotion", "20% off up to ₹120", "Edit"]];

  return (
    <main className="portal-shell">
      <header className="portal-nav">
        <Link href="/admin" className="portal-logo"><span className="brand-mark">f</span> foodie <small>{data.accent}</small></Link>
        <nav aria-label="Operations workspaces">
          <Link href="/admin">Admin</Link>
          <Link href="/restaurant">Kitchen</Link>
          <Link href="/delivery">Rider</Link>
        </nav>
        <Link href="/" className="portal-exit-btn">← Customer View</Link>
      </header>
      <div className="portal-layout">
        <aside className="portal-side">
          <p>{data.accent}</p>
          {data.tabs.map(tab => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? "active" : undefined}
              aria-current={activeTab === tab ? "page" : undefined}
              onClick={() => { setActiveTab(tab); setNotice(`${tab.slice(2)} view selected in the local demo.`); }}
            >
              {tab}
            </button>
          ))}
          <hr />
          <small>Role-scoped demo. Provider actions and customer PII are not exposed.</small>
        </aside>
        <section className="portal-content">
          <p className="eyebrow">{data.kicker}</p>
          <h1>{data.title}</h1>
          <div className="portal-metrics">{data.metrics.map(metric => <article key={metric[0]}><small>{metric[0]}</small><b>{metric[1]}</b><em>{metric[2]}</em></article>)}</div>
          <div className="portal-grid">
            <article className="portal-action">
              <div>
                <p className="eyebrow">Live workflow</p>
                <h2>{portal === "restaurant" ? "#FD-401028 needs your kitchen" : portal === "delivery" ? "#FD-401028 is ready to move" : "A restaurant verification is ready"}</h2>
                <p>{portal === "restaurant" ? "Smoked butter paneer × 1 · Tandoori broccoli × 1 · special note: less spicy" : portal === "delivery" ? "Collect from Mitti & Co. and deliver to Lake View Road. Address is shown only for an assigned active order." : "Mitti & Co. submitted food licence and bank-verification metadata for a human review."}</p>
              </div>
              <div className="portal-workflow">
                <span className="portal-status">{status}</span>
                <button type="button" onClick={action}>{buttonLabel} <b>→</b></button>
              </div>
            </article>
            <article className="portal-list">
              <div className="portal-list-head">
                <h2>{portal === "admin" ? "Attention queue" : portal === "delivery" ? "Today’s route" : "Kitchen notes"}</h2>
                <button type="button" onClick={() => setNotice(`Showing all ${rows.length} demo items.`)}>View all</button>
              </div>
              {rows.map(row => (
                <div className="portal-list-row" key={row[0]}>
                  <span><b>{row[0]}</b><small>{row[1]}</small></span>
                  <button type="button" onClick={() => setNotice(`${row[2]} opened in the local demo.`)}>{row[2]}</button>
                </div>
              ))}
            </article>
          </div>
          {notice && <div className="portal-notice" role="status">✓ {notice}</div>}
        </section>
      </div>
    </main>
  );
}
