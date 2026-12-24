"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useCartStore } from "../stores/cart.store";
import { FoodieLogo } from "./FoodieLogo";
import { ThemeToggle } from "./common/ThemeToggle";

const NAV_LINKS = [
  { href: "/favourites", label: "Favourites" },
  { href: "/foodie-tools", label: "Tools" },
  { href: "/tracking/FD-401028", label: "Tracking", matchPrefix: "/tracking" },
];

export function AppHeader() {
  const pathname = usePathname();
  const items = useCartStore((state) => state.items);
  const hydrate = useCartStore((state) => state.hydrate);
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <header className="topbar app-mini-header">
      <Link href="/" className="brand" aria-label="Foodie home">
        <FoodieLogo size="sm" />
      </Link>
      <nav aria-label="Secondary navigation">
        {NAV_LINKS.map((item) => {
          const isActive = item.matchPrefix
            ? pathname.startsWith(item.matchPrefix)
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={isActive ? "active" : undefined}
              aria-current={isActive ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="nav-actions">
        <ThemeToggle />
        <Link href="/cart" className="basket-button" aria-label={`Open bag with ${count} items`}>
          Bag <span>{count}</span>
        </Link>
      </div>
    </header>
  );
}
