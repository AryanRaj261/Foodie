"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { UserLocation } from "../../lib/geo";

type NavTarget = "home" | "menu" | "offers" | "favourites" | "tracking" | "tools";

export function MobileDrawer({
  location,
  onClose,
  onNavigate,
  onLocation,
  onAuth,
  onSupport,
}: {
  location: UserLocation;
  onClose: () => void;
  onNavigate: (target: NavTarget) => void;
  onLocation: () => void;
  onAuth: () => void;
  onSupport: () => void;
}) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="drawer-layer" role="dialog" aria-modal="true" aria-label="Navigation menu" onMouseDown={onClose}>
      <aside className="mobile-drawer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mobile-drawer-head">
          <span className="brand">
            <span className="brand-mark">f</span>
            <span>foodie</span>
          </span>
          <button type="button" onClick={onClose} aria-label="Close navigation menu">
            ×
          </button>
        </div>

        <button type="button" className="drawer-location" onClick={onLocation}>
          <span>⌖</span>
          <div>
            <small>Delivering to</small>
            <b>
              {location.area}
              {location.city ? `, ${location.city}` : ""}
            </b>
          </div>
          <i>Change</i>
        </button>

        <nav aria-label="Mobile navigation">
          <button type="button" onClick={() => onNavigate("home")}><span>⌂</span> Home</button>
          <button type="button" onClick={() => onNavigate("menu")}><span>♨</span> Menu</button>
          <button type="button" onClick={() => onNavigate("offers")}><span>%</span> Offers</button>
          <button type="button" onClick={() => onNavigate("favourites")}><span>♡</span> Favourites</button>
          <button type="button" onClick={() => onNavigate("tracking")}><span>⌖</span> Track order</button>
          <button type="button" onClick={() => onNavigate("tools")}><span>✶</span> Foodie Labs</button>
        </nav>

        <div className="drawer-portals">
          <small>Operations</small>
          <Link href="/admin" onClick={onClose} className="footer-admin-link" style={{ display: "inline-block" }}>
            Admin & partner console ↗
          </Link>
        </div>

        <div className="drawer-footer">
          <button type="button" className="ink-button" onClick={onAuth}>Sign in</button>
          <button type="button" className="outline-button" onClick={onSupport}>Help</button>
        </div>
      </aside>
    </div>
  );
}
