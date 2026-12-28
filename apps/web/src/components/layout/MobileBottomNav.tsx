"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, LayoutDashboard, Moon, ShoppingBag, Sun, User as UserIcon, UtensilsCrossed } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { cn } from "@/lib/utils";

/**
 * Floating glassmorphic mobile bottom navigation bar (shown below `md`).
 * Provides thumb-friendly access to Home, Explore, Cart (live count badge),
 * Role Dashboard / Account, and Light/Dark theme toggle.
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, cartCount, setCartOpen, resolvedTheme, toggleTheme } = useApp();

  const accountHref = !user
    ? "/login"
    : user.role === "ADMIN"
      ? "/admin"
      : user.role === "RESTAURANT_OWNER"
        ? "/restaurant-dashboard"
        : user.role === "DELIVERY_PARTNER"
          ? "/delivery"
          : "/dashboard";

  const accountLabel = user ? (user.role === "CUSTOMER" ? "Orders" : "Studio") : "Sign in";

  const isHome = pathname === "/";
  const isExplore = pathname.startsWith("/restaurants") || pathname.startsWith("/food");
  const isAccount =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/restaurant-dashboard") ||
    pathname.startsWith("/delivery") ||
    pathname.startsWith("/login");

  const navItemClass = (active: boolean) =>
    cn(
      "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors",
      active ? "text-orange-primary" : "text-charcoal-muted hover:text-charcoal",
    );

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-1 md:hidden pointer-events-none"
    >
      <div className="fh-glass pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-3xl px-2 py-1.5 shadow-[0_18px_40px_-10px_rgba(28,25,23,0.28)]">
        <Link href="/" className={navItemClass(isHome)} aria-current={isHome ? "page" : undefined}>
          {isHome && (
            <motion.span
              layoutId="fh-mobile-nav-pill"
              className="absolute inset-0 -z-10 rounded-2xl bg-[#FFF3E6]"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
          <Home className="h-4.5 w-4.5" />
          <span>Home</span>
        </Link>

        <Link href="/restaurants" className={navItemClass(isExplore)} aria-current={isExplore ? "page" : undefined}>
          {isExplore && (
            <motion.span
              layoutId="fh-mobile-nav-pill"
              className="absolute inset-0 -z-10 rounded-2xl bg-[#FFF3E6]"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
          <UtensilsCrossed className="h-4.5 w-4.5" />
          <span>Explore</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          aria-label={`Open cart with ${cartCount} items`}
          className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold text-charcoal-muted transition-colors hover:text-orange-primary cursor-pointer"
        >
          <span className="relative flex items-center justify-center">
            <ShoppingBag className="h-4.5 w-4.5 text-orange-primary" />
            {cartCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-linear-to-b from-orange-bright to-orange-primary px-1 text-[10px] font-bold text-white shadow-sm">
                {cartCount}
              </span>
            )}
          </span>
          <span>Cart</span>
        </button>

        <Link href={accountHref} className={navItemClass(isAccount)} aria-current={isAccount ? "page" : undefined}>
          {isAccount && (
            <motion.span
              layoutId="fh-mobile-nav-pill"
              className="absolute inset-0 -z-10 rounded-2xl bg-[#FFF3E6]"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
          {user ? <LayoutDashboard className="h-4.5 w-4.5" /> : <UserIcon className="h-4.5 w-4.5" />}
          <span>{accountLabel}</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold text-charcoal-muted transition-colors hover:text-orange-primary cursor-pointer"
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-4.5 w-4.5 text-[#F59E0B]" />
          ) : (
            <Moon className="h-4.5 w-4.5" />
          )}
          <span>{resolvedTheme === "dark" ? "Light" : "Dark"}</span>
        </button>
      </div>
    </nav>
  );
}
