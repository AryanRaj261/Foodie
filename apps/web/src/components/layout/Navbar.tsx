"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  Bell,
  BellRing,
  ChevronDown,
  Crown,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Store,
  Sun,
  Truck,
  ShieldCheck,
  User as UserIcon,
  Utensils,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { FoodieHubLogo } from "./FoodieHubLogo";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "@/components/ui/button";
import { ScrollProgressBar } from "@/components/motion/Motion3D";
import { apiFetch } from "@/lib/api";
import { LOCALES, type Locale } from "@/lib/i18n";
import { cn, formatINR } from "@/lib/utils";

const CITIES = ["Bengaluru", "Mumbai", "New Delhi", "Bhubaneswar", "Hyderabad", "Pune"];

type SuggestItem = {
  kind: "restaurant" | "food" | "category";
  id: string;
  label: string;
  sublabel: string;
  href: string;
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    city,
    setCity,
    resolvedTheme,
    toggleTheme,
    locale,
    setLocale,
    t,
    pushEnabled,
    enablePushNotifications,
    cartCount,
    setCartOpen,
    logout,
  } = useApp();

  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestItem[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      const clearTimer = window.setTimeout(() => {
        setSuggestions([]);
        setSuggestOpen(false);
      }, 0);
      return () => window.clearTimeout(clearTimer);
    }
    const timer = window.setTimeout(() => {
      apiFetch<{
        restaurants: { _id: string; name: string; slug: string; city: string; rating: number }[];
        foods: { _id: string; name: string; price: number; restaurantId?: { name: string } }[];
        categories: { _id: string; name: string; slug: string }[];
      }>(`/search/suggest?q=${encodeURIComponent(q)}`)
        .then(({ data }) => {
          const items: SuggestItem[] = [
            ...data.restaurants.map((r) => ({
              kind: "restaurant" as const,
              id: r._id,
              label: r.name,
              sublabel: `Restaurant · ${r.city} · ★ ${r.rating.toFixed(1)}`,
              href: `/restaurants/${r.slug}`,
            })),
            ...data.foods.map((f) => ({
              kind: "food" as const,
              id: f._id,
              label: f.name,
              sublabel: `Dish · ${formatINR(f.price)}${f.restaurantId?.name ? ` · ${f.restaurantId.name}` : ""}`,
              href: `/food/${f._id}`,
            })),
            ...data.categories.map((c) => ({
              kind: "category" as const,
              id: c._id,
              label: c.name,
              sublabel: "Food Category",
              href: `/restaurants?cuisine=${encodeURIComponent(c.name.split(" ")[0])}`,
            })),
          ];
          setSuggestions(items);
          setActiveIndex(-1);
          setSuggestOpen(items.length > 0);
        })
        .catch(() => {
          setSuggestions([]);
        });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      router.push(suggestions[activeIndex].href);
      setSuggestOpen(false);
      setMobileOpen(false);
      return;
    }
    const q = search.trim();
    router.push(q ? `/restaurants?search=${encodeURIComponent(q)}` : "/restaurants");
    setSuggestOpen(false);
    setMobileOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!suggestOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Escape") {
      setSuggestOpen(false);
    }
  };

  const roleDashboardLink =
    user?.role === "ADMIN"
      ? { href: "/admin", label: "Admin Panel", icon: ShieldCheck }
      : user?.role === "RESTAURANT_OWNER"
        ? { href: "/restaurant-dashboard", label: "Restaurant Studio", icon: Store }
        : user?.role === "DELIVERY_PARTNER"
          ? { href: "/delivery", label: "Delivery Hub", icon: Truck }
          : { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard };

  const navItems = [
    { href: "/", label: t("nav.home") },
    { href: "/restaurants", label: t("nav.restaurants") },
    { href: "/cart", label: t("nav.cart") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-cream/75 shadow-[0_6px_28px_-14px_rgba(28,25,23,0.14)] backdrop-blur-xl">
      <ScrollProgressBar />
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <FoodieHubLogo />

          {/* City Location Selector */}
          <div className="relative hidden lg:flex items-center rounded-xl border border-border-warm bg-cream-soft px-2.5 py-1.5 text-xs font-semibold text-charcoal">
            <MapPin className="mr-1 h-3.5 w-3.5 text-orange-primary" />
            <label htmlFor="nav-city" className="sr-only">Delivery city</label>
            <select
              id="nav-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="appearance-none bg-transparent pr-4 focus:outline-none cursor-pointer"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none -ml-3 h-3.5 w-3.5 text-charcoal-muted" />
          </div>
        </div>

        {/* Tablet & Desktop Global Autocomplete Search Bar */}
        <div ref={searchBoxRef} className="relative hidden md:flex flex-1 max-w-xs lg:max-w-md items-center">
          <form onSubmit={handleSearch} className="w-full" role="search">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
              <input
                role="combobox"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => suggestions.length > 0 && setSuggestOpen(true)}
                onKeyDown={handleKeyDown}
                placeholder={t("nav.searchPlaceholder")}
                aria-label="Global search restaurants, dishes, and categories"
                aria-autocomplete="list"
                aria-expanded={suggestOpen}
                aria-controls="global-search-listbox"
                className="h-10 w-full rounded-xl border border-border-warm bg-cream-soft pl-10 pr-4 text-sm text-charcoal placeholder:text-[#78716C] focus:border-orange-primary focus:outline-none focus:ring-2 focus:ring-orange-primary/25"
              />
            </div>
          </form>

          {suggestOpen && suggestions.length > 0 && (
            <ul
              id="global-search-listbox"
              role="listbox"
              className="absolute left-0 right-0 top-12 z-50 max-h-96 overflow-y-auto rounded-2xl border border-border-warm bg-cream-soft p-1.5 shadow-xl"
            >
              {suggestions.map((item, idx) => (
                <li key={`${item.kind}-${item.id}`} role="option" aria-selected={idx === activeIndex}>
                  <Link
                    href={item.href}
                    onClick={() => {
                      setSuggestOpen(false);
                      setSearch("");
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                      idx === activeIndex ? "bg-[#FFF3E6] text-orange-primary" : "hover:bg-cream",
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream-warm text-orange-primary">
                      {item.kind === "restaurant" ? (
                        <Store className="h-4 w-4" />
                      ) : item.kind === "food" ? (
                        <Utensils className="h-4 w-4" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-charcoal">{item.label}</span>
                      <span className="block truncate text-xs text-[#78716C]">{item.sublabel}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Desktop Navigation & Actions */}
        <div className="hidden md:flex items-center gap-1.5">
          <nav aria-label="Main navigation" className="mr-1 flex items-center gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex flex-col items-center rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-primary",
                    active
                      ? "text-charcoal"
                      : "text-charcoal-muted hover:bg-cream-warm/60 hover:text-charcoal",
                  )}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 h-1.5 w-1.5 rounded-full bg-orange-bright shadow-[0_0_8px_rgba(249,115,22,0.85)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Language Switcher */}
          <div className="relative hidden xl:flex items-center rounded-xl border border-border-warm bg-cream-soft px-2 py-1.5 text-xs font-semibold text-charcoal">
            <Globe className="mr-1 h-3.5 w-3.5 text-orange-primary" />
            <label htmlFor="nav-locale" className="sr-only">Language</label>
            <select
              id="nav-locale"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="appearance-none bg-transparent pr-1 focus:outline-none cursor-pointer"
            >
              {LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.native}
                </option>
              ))}
            </select>
          </div>

          {/* Light / Dark Theme Switcher */}
          <ThemeToggle />

          {/* Push notifications opt-in */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => void enablePushNotifications()}
            aria-label={pushEnabled ? "Push notifications enabled" : "Enable push notifications"}
            title={pushEnabled ? "Live push notifications active" : "Enable browser push notifications"}
          >
            {pushEnabled ? (
              <BellRing className="h-4 w-4 text-veg" />
            ) : (
              <Bell className="h-4 w-4 text-charcoal-muted" />
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="relative"
          >
            <ShoppingBag className="h-4 w-4 text-orange-primary" />
            <span>{t("nav.cart")}</span>
            <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-primary px-1.5 text-[11px] font-bold text-white">
              {cartCount}
            </span>
          </Button>

          {user ? (
            <div className="flex items-center gap-1.5">
              {user.loyalty && user.role === "CUSTOMER" && (
                <Link
                  href="/dashboard"
                  title="FoodieHub Loyalty Points"
                  className="hidden xl:inline-flex items-center gap-1 rounded-xl border border-border-warm bg-[#FFF7ED] px-2.5 py-1.5 text-xs font-bold text-orange-primary"
                >
                  <Crown className="h-3.5 w-3.5" />
                  {user.loyalty.points} pts
                </Link>
              )}
              <Button asChild variant="secondary" size="sm">
                <Link href={roleDashboardLink.href}>
                  <roleDashboardLink.icon className="h-4 w-4 text-orange-primary" />
                  <span>{roleDashboardLink.label}</span>
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="icon" onClick={() => void logout()} aria-label="Sign out">
                <LogOut className="h-4 w-4 text-charcoal-muted" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">{t("nav.signin")}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">{t("nav.getStarted")}</Link>
              </Button>
            </div>
          )}
        </div>

        {/* Mobile Triggers */}
        <div className="flex md:hidden items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-[#F59E0B]" />
            ) : (
              <Moon className="h-4 w-4 text-charcoal-muted" />
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setCartOpen(true)}
            aria-label="Open cart"
            className="relative"
          >
            <ShoppingBag className="h-4 w-4 text-orange-primary" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-primary px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-border-warm bg-cream-soft px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="mb-3 flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("nav.searchPlaceholder")}
              className="h-10 flex-1 rounded-xl border border-border-warm bg-cream px-3 text-sm"
            />
            <Button type="submit" size="sm">Go</Button>
          </form>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-charcoal-muted">
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4 text-orange-primary" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded-lg border border-border-warm bg-cream px-2.5 py-1.5 text-sm text-charcoal"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1">
              <Globe className="h-4 w-4 text-orange-primary" />
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                className="rounded-lg border border-border-warm bg-cream px-2.5 py-1.5 text-sm text-charcoal"
              >
                {LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>{loc.native}</option>
                ))}
              </select>
            </div>
            <ThemeToggle variant="segmented" />
          </div>
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-charcoal hover:bg-cream-warm"
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href={roleDashboardLink.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-orange-primary hover:bg-cream-warm"
                >
                  <UserIcon className="h-4 w-4" />
                  {roleDashboardLink.label} ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Button asChild variant="outline" className="flex-1">
                  <Link href="/login" onClick={() => setMobileOpen(false)}>{t("nav.signin")}</Link>
                </Button>
                <Button asChild className="flex-1">
                  <Link href="/register" onClick={() => setMobileOpen(false)}>{t("nav.getStarted")}</Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
