"use client";

import Link from "next/link";
import { FormEvent, startTransition, useEffect, useRef, useState } from "react";
import { LocationModal } from "../../components/LocationModal";
import { MenuAndRestaurants } from "../../components/sections/MenuAndRestaurants";
import { MidnightCitrusHero } from "../../components/sections/MidnightCitrusHero";
import { MidnightEditorialSections } from "../../components/sections/MidnightEditorialSections";
import {
  InlineFavouritesSection,
  InlineToolsSection,
  InlineTrackingSection,
} from "../../components/sections/OnePageSections";
import { AuthModal } from "../../components/foodie/AuthModal";
import { CartDrawer } from "../../components/foodie/CartDrawer";
import { FoodieLogo } from "../../components/FoodieLogo";
import { MobileDrawer } from "../../components/foodie/MobileDrawer";
import { SupportChat } from "../../components/foodie/SupportChat";
import { ThemeToggle } from "../../components/common/ThemeToggle";
import { CursorAura } from "../../components/animations/CursorAura";
import { ScrollProgress } from "../../components/animations/ScrollProgress";
import { locateRestaurantsForCity, type Dish, type LocatedRestaurant } from "../../lib/catalog";
import { DEFAULT_LOCATION, type UserLocation } from "../../lib/geo";
import { calculateOrderPricing } from "../../lib/pricing";
import { useCartStore } from "../../stores/cart.store";

export default function FoodieOnePage() {
  const [location, setLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [nearbyLocalities, setNearbyLocalities] = useState<UserLocation[]>([]);
  const [radiusKm, setRadiusKm] = useState(12);
  const [locationOpen, setLocationOpen] = useState(false);
  const [locatedRestaurants, setLocatedRestaurants] = useState<LocatedRestaurant[]>(() =>
    locateRestaurantsForCity(DEFAULT_LOCATION, 12),
  );
  const [menuSearch, setMenuSearch] = useState("");
  const [menuSearchKey, setMenuSearchKey] = useState(0);

  const cart = useCartStore((state) => state.items);
  const coupon = useCartStore((state) => state.coupon);
  const hydrateCart = useCartStore((state) => state.hydrate);
  const addCartItem = useCartStore((state) => state.addItem);
  const changeQty = useCartStore((state) => state.changeQty);
  const setCoupon = useCartStore((state) => state.setCoupon);
  const clearCart = useCartStore((state) => state.clear);

  const [cartOpen, setCartOpen] = useState(false);
  const [cartStep, setCartStep] = useState<"bag" | "checkout">("bag");
  const [tip, setTip] = useState(0);
  const [toast, setToast] = useState("");
  const [orderId, setOrderId] = useState("");
  const [orderEta, setOrderEta] = useState<number | null>(null);
  const [address, setAddress] = useState(DEFAULT_LOCATION.formattedAddress);
  const [payment, setPayment] = useState("UPI · Foodie test mode");
  const [supportOpen, setSupportOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const checkoutRequestKey = useRef<string | null>(null);

  // Hydrate saved cart, coupon, and live location safely on client mount.
  useEffect(() => {
    hydrateCart();
    try {
      const raw = window.localStorage.getItem("foodie-location");
      const rawNearby = window.localStorage.getItem("foodie-nearby-localities");
      if (rawNearby) {
        const parsedNearby = JSON.parse(rawNearby) as UserLocation[];
        if (Array.isArray(parsedNearby)) startTransition(() => setNearbyLocalities(parsedNearby));
      }
      if (!raw) return;
      const saved = JSON.parse(raw) as UserLocation;
      if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng) && saved.area) {
        startTransition(() => {
          setLocation(saved);
          setAddress(saved.formattedAddress || `${saved.area}, ${saved.city}`);
        });
      }
    } catch {
      // Ignore invalid or blocked localStorage.
    }
  }, [hydrateCart]);

  // Refresh distance-sorted catalog whenever live location, nearby areas, or radius changes.
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      radiusKm: String(radiusKm),
    });
    const areaNames = nearbyLocalities.map((item) => item.label).filter(Boolean);
    if (areaNames.length > 0) params.set("areas", areaNames.join(","));

    fetch(`/api/restaurants?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (Array.isArray(payload?.data)) {
          startTransition(() => setLocatedRestaurants(payload.data as LocatedRestaurant[]));
        }
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          startTransition(() => setLocatedRestaurants(locateRestaurantsForCity(location, radiusKm, areaNames)));
        }
      });
    return () => controller.abort();
  }, [location, nearbyLocalities, radiusKm]);

  useEffect(() => {
    checkoutRequestKey.current = null;
  }, [cart, coupon, tip]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const scrollToSection = (id: string) => {
    if (id === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    window.setTimeout(
      () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      40,
    );
  };

  const filterMenuInPlace = (value: string) => {
    setMenuSearch(value);
    setMenuSearchKey((prev) => prev + 1);
    scrollToSection("menu");
  };

  const handleSelectLocation = (next: UserLocation, bundledNearby?: UserLocation[]) => {
    setLocation(next);
    setAddress(next.formattedAddress || `${next.area}, ${next.city}`);
    try {
      window.localStorage.setItem("foodie-location", JSON.stringify(next));
    } catch {
      // Ignore storage failures.
    }

    if (bundledNearby && bundledNearby.length > 0) {
      setNearbyLocalities(bundledNearby);
      try {
        window.localStorage.setItem("foodie-nearby-localities", JSON.stringify(bundledNearby));
      } catch {
        // Ignore storage failures.
      }
    } else if (next.source === "preset") {
      setNearbyLocalities([]);
      try {
        window.localStorage.removeItem("foodie-nearby-localities");
      } catch {
        // Ignore storage failures.
      }
    } else {
      const params = new URLSearchParams({
        nearby: "1",
        lat: String(next.lat),
        lng: String(next.lng),
        area: next.area,
        city: next.city,
        state: next.state ?? "",
      });
      fetch(`/api/location?${params.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((payload) => {
          if (Array.isArray(payload?.data) && payload.data.length > 0) {
            setNearbyLocalities(payload.data as UserLocation[]);
            try {
              window.localStorage.setItem("foodie-nearby-localities", JSON.stringify(payload.data));
            } catch {
              // Ignore storage failures.
            }
          }
        })
        .catch(() => undefined);
    }

    setToast(`Location updated to ${next.area}${next.state ? `, ${next.state}` : ""}.`);
  };

  const addDish = (dish: Dish, restaurant = locatedRestaurants[0]?.name ?? "Mitti & Co.") => {
    if (cart.length > 0 && cart[0].restaurant !== restaurant) {
      setToast(`Your bag already has items from ${cart[0].restaurant}. Checkout or clear it first.`);
      return;
    }
    addCartItem(dish, restaurant);
    setToast(`${dish.name} added to your bag`);
  };

  const { subtotal, discount, delivery, total } = calculateOrderPricing(cart, coupon, tip);
  const count = cart.reduce((sum, item) => sum + item.qty, 0);

  const openBag = (step: "bag" | "checkout" = "bag") => {
    setCartStep(step);
    setCartOpen(true);
  };

  async function placeOrder(event: FormEvent) {
    event.preventDefault();
    if (!cart.length || submitting) {
      if (!cart.length) setToast("Your bag is empty — pick something delicious first.");
      return;
    }
    const idempotencyKey = checkoutRequestKey.current ?? crypto.randomUUID();
    checkoutRequestKey.current = idempotencyKey;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({
          items: cart.map((item) => ({ id: item.id, qty: item.qty })),
          address,
          paymentMethod: payment,
          coupon,
          tip,
          location: { lat: location.lat, lng: location.lng, label: location.area },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data?.error ?? "We couldn't place that order. Please try again.");
        return;
      }
      checkoutRequestKey.current = null;
      setOrderId(data.orderId);
      setOrderEta(typeof data.estimatedMinutes === "number" ? data.estimatedMinutes : null);
      clearCart();
      setTip(0);
      setCartOpen(false);
      setCartStep("bag");
      setToast(`Order ${data.orderId} placed — arriving in ~${data.estimatedMinutes ?? 24} min.`);
      scrollToSection("tracking");
    } catch {
      setToast("We couldn't reach checkout right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="home-shell" id="home">
      <ScrollProgress />
      <CursorAura />

      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => scrollToSection("home")}
          aria-label="Foodie home"
        >
          <FoodieLogo size="md" />
        </button>

        <button
          type="button"
          className="location"
          onClick={() => setLocationOpen(true)}
          aria-label={`Change delivery location (${location.area})`}
        >
          <span aria-hidden="true">⌖</span>
          <span>
            <small>Delivering to</small>
            {location.area} <b aria-hidden="true">⌄</b>
          </span>
        </button>

        <nav aria-label="Main navigation">
          <button type="button" onClick={() => scrollToSection("home")}>Home</button>
          <button type="button" onClick={() => scrollToSection("menu")}>Menu</button>
          <button type="button" onClick={() => scrollToSection("offers")}>Offers</button>
          <button type="button" onClick={() => scrollToSection("favourites")}>Favourites</button>
          <button type="button" onClick={() => scrollToSection("tracking")}>Track</button>
          <button type="button" onClick={() => scrollToSection("tools")}>Tools</button>
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          <button type="button" className="login-button" onClick={() => setAuthOpen(true)}>
            Sign in
          </button>
          <button
            type="button"
            className="basket-button"
            onClick={() => openBag("bag")}
            aria-label={`Open bag with ${count} items`}
          >
            Bag <span>{count}</span>
          </button>
          <button
            type="button"
            className="menu-toggle"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <i />
            <i />
            <i />
          </button>
        </div>
      </header>

      <MidnightCitrusHero
        location={location}
        onLocation={() => setLocationOpen(true)}
        onSearch={filterMenuInPlace}
        onExplore={() => filterMenuInPlace("")}
      />

      <MidnightEditorialSections
        restaurants={locatedRestaurants}
        city={location.city || location.area}
        stateName={location.state}
        nearbyLocalities={nearbyLocalities}
        onAddDish={addDish}
        onSelectLocality={handleSelectLocation}
        onApplyCoupon={(code) => {
          setCoupon(code);
          setToast(`Coupon ${code} applied to your bag!`);
        }}
        onSearch={filterMenuInPlace}
        onJumpToMenu={() => scrollToSection("menu")}
      />

      <MenuAndRestaurants
        restaurants={locatedRestaurants}
        locationArea={location.area}
        onAddDish={addDish}
        onOpenLocation={() => setLocationOpen(true)}
        onOpenBag={() => openBag("bag")}
        externalSearch={menuSearch}
        externalSearchKey={menuSearchKey}
      />

      <InlineFavouritesSection
        onFilterRestaurant={filterMenuInPlace}
        onJumpToMenu={() => scrollToSection("menu")}
      />

      <InlineTrackingSection
        orderId={orderId || "FD-401028"}
        initialEta={orderEta}
        locationArea={location.area}
        location={location}
        onOpenLocation={() => setLocationOpen(true)}
        onJumpToMenu={() => scrollToSection("menu")}
      />

      <InlineToolsSection />

      <footer className="zm-footer">
        <div className="zm-container">
          <div className="zm-footer-top">
            <FoodieLogo size="lg" tone="light" />
            <Link href="/admin" className="footer-admin-link">Admin console ↗</Link>
          </div>
          <div className="zm-footer-cols">
            <div>
              <h4>Explore</h4>
              <ul>
                <li><button type="button" onClick={() => scrollToSection("home")}>Home</button></li>
                <li><button type="button" onClick={() => scrollToSection("menu")}>Menu</button></li>
                <li><button type="button" onClick={() => scrollToSection("offers")}>Offers</button></li>
                <li><button type="button" onClick={() => scrollToSection("favourites")}>Favourites</button></li>
              </ul>
            </div>
            <div>
              <h4>Orders &amp; Tools</h4>
              <ul>
                <li><button type="button" onClick={() => openBag("bag")}>Your bag ({count})</button></li>
                <li><button type="button" onClick={() => openBag("checkout")}>Checkout</button></li>
                <li><button type="button" onClick={() => scrollToSection("tracking")}>Live order tracker</button></li>
                <li><button type="button" onClick={() => scrollToSection("tools")}>Foodie Labs</button></li>
              </ul>
            </div>
            <div>
              <h4>Support</h4>
              <ul>
                <li><button type="button" onClick={() => setSupportOpen(true)}>Ask Foodie AI</button></li>
                <li><button type="button" onClick={() => setLocationOpen(true)}>Change location</button></li>
                <li><button type="button" onClick={() => setAuthOpen(true)}>Sign in</button></li>
              </ul>
            </div>
            <div>
              <h4>Separate Console</h4>
              <ul>
                <li><Link href="/admin">Admin control centre ↗</Link></li>
                <li><Link href="/restaurant">Kitchen console ↗</Link></li>
                <li><Link href="/delivery">Rider workspace ↗</Link></li>
              </ul>
            </div>
          </div>
          <div className="zm-footer-bottom">
            <span>© 2026 Foodie · Midnight Citrus single-page food marketplace demo.</span>
            <span>Customer View</span>
          </div>
        </div>
      </footer>

      {cartOpen && (
        <CartDrawer
          cart={cart}
          subtotal={subtotal}
          discount={discount}
          delivery={delivery}
          coupon={coupon}
          setCoupon={setCoupon}
          tip={tip}
          setTip={setTip}
          total={total}
          location={location}
          address={address}
          setAddress={setAddress}
          payment={payment}
          setPayment={setPayment}
          submitting={submitting}
          initialStep={cartStep}
          onLocation={() => setLocationOpen(true)}
          onClose={() => {
            setCartOpen(false);
            setCartStep("bag");
          }}
          onQty={changeQty}
          onSubmitOrder={placeOrder}
        />
      )}

      {locationOpen && (
        <LocationModal
          current={location}
          nearbyLocalities={nearbyLocalities}
          radiusKm={radiusKm}
          onSelect={handleSelectLocation}
          onRadiusChange={(next) => {
            setRadiusKm(next);
            setToast(`Search radius set to ${next} km.`);
          }}
          onClose={() => setLocationOpen(false)}
        />
      )}

      <button
        type="button"
        className="support-fab"
        onClick={() => setSupportOpen(true)}
        aria-label="Open Foodie AI assistant"
      >
        <span>✦</span> Ask AI
      </button>

      <nav className="mobile-tabbar" aria-label="Quick navigation">
        <button type="button" className="active" onClick={() => scrollToSection("home")}>
          <span>⌂</span>
          <small>Home</small>
        </button>
        <button type="button" onClick={() => scrollToSection("menu")}>
          <span>♨</span>
          <small>Menu</small>
        </button>
        <button type="button" onClick={() => setLocationOpen(true)}>
          <span>⌖</span>
          <small>{location.area.slice(0, 10)}</small>
        </button>
        <button
          type="button"
          className="tab-bag"
          onClick={() => openBag("bag")}
          aria-label={`Open bag with ${count} items`}
        >
          <span>◫</span>
          {count > 0 && <em>{count}</em>}
          <small>Bag</small>
        </button>
        <button type="button" onClick={() => scrollToSection("tracking")}>
          <span>◎</span>
          <small>Track</small>
        </button>
      </nav>

      {mobileMenuOpen && (
        <MobileDrawer
          location={location}
          onClose={() => setMobileMenuOpen(false)}
          onNavigate={(target) => {
            setMobileMenuOpen(false);
            scrollToSection(target);
          }}
          onLocation={() => {
            setMobileMenuOpen(false);
            setLocationOpen(true);
          }}
          onAuth={() => {
            setMobileMenuOpen(false);
            setAuthOpen(true);
          }}
          onSupport={() => {
            setMobileMenuOpen(false);
            setSupportOpen(true);
          }}
        />
      )}

      {supportOpen && (
        <SupportChat
          onClose={() => setSupportOpen(false)}
          context={{
            locationArea: location.area,
            lat: location.lat,
            lng: location.lng,
            cartCount: count,
            cartRestaurant: cart[0]?.restaurant,
            activeOrderId: orderId || undefined,
          }}
          onAddDish={(dish, restaurant) => addDish(dish, restaurant)}
          onApplyCoupon={(code) => {
            setCoupon(code);
            setToast(`Coupon ${code} applied to your bag!`);
          }}
          onAction={(type) => {
            setSupportOpen(false);
            if (type === "open_bag") openBag("bag");
            else if (type === "checkout") openBag("checkout");
            else if (type === "track") scrollToSection("tracking");
            else if (type === "location") setLocationOpen(true);
            else if (type === "discover") scrollToSection("menu");
          }}
        />
      )}

      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onComplete={() => {
            setAuthOpen(false);
            setToast("Demo session started — welcome to Foodie.");
          }}
        />
      )}

      {toast && (
        <div role="status" className="toast">
          ✓ {toast}
        </div>
      )}
    </main>
  );
}
