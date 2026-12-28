"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Flame,
  History,
  Mail,
  MapPin,
  PhoneCall,
  RotateCcw,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { RestaurantCard } from "@/components/home/RestaurantCard";
import { FoodCard } from "@/components/home/FoodCard";
import {
  Hero3DShowcase,
  KineticMarquee,
  MagneticButton,
  ScrollReveal,
  StaggerGrid3D,
  StaggerTile3D,
  TiltGlowCard,
} from "@/components/motion/Motion3D";
import { Button } from "@/components/ui/button";
import { Badge, Input, Skeleton } from "@/components/ui/primitives";
import type { FoodCategory, FoodItem, PromoBanner, Restaurant, ReviewItem } from "@/types";

export default function HomePage() {
  const router = useRouter();
  const { user, city, t, recentlyViewed, notify } = useApp();
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [featured, setFeatured] = useState<Restaurant[]>([]);
  const [bestSellers, setBestSellers] = useState<FoodItem[]>([]);
  const [smartRecs, setSmartRecs] = useState<{ food: FoodItem; reason: string }[]>([]);
  const [recentlyOrdered, setRecentlyOrdered] = useState<FoodItem[]>([]);
  const [recSubtitle, setRecSubtitle] = useState("Chef's Picks");
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [testimonials, setTestimonials] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<FoodCategory[]>("/categories"),
      apiFetch<Restaurant[]>("/restaurants?featured=true&limit=6"),
      apiFetch<FoodItem[]>("/foods?bestSeller=true&limit=8"),
      apiFetch<{
        personalized: boolean;
        reason: string;
        recommendations: { food: FoodItem; reason: string }[];
        recentlyOrdered: FoodItem[];
      }>("/recommendations"),
      apiFetch<PromoBanner[]>("/banners"),
      apiFetch<ReviewItem[]>("/testimonials"),
    ])
      .then(([cats, rests, best, rec, bans, revs]) => {
        if (!active) return;
        setCategories(cats.data);
        setFeatured(rests.data);
        setBestSellers(best.data);
        setSmartRecs(rec.data.recommendations ?? []);
        setRecentlyOrdered(rec.data.recentlyOrdered ?? []);
        setRecSubtitle(rec.data.reason || "Chef's Picks");
        setBanners(bans.data);
        setTestimonials(revs.data);
      })
      .catch(() => {
        if (active) notify("Could not reach FoodieHub API. Make sure the backend server is running on port 4000.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify, user?.id]);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    router.push(search.trim() ? `/restaurants?search=${encodeURIComponent(search.trim())}` : "/restaurants");
  };

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const { data } = await apiFetch<{ message: string }>("/newsletter", {
        method: "POST",
        json: { email: newsletterEmail.trim() },
      });
      notify(data.message);
      setNewsletterEmail("");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Subscription failed", "error");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="pb-12">
      {/* 1. Reference-Inspired Airy 3D Hero with Sweeping Organic Orange Wave & Floating Gourmet Bowl */}
      <section className="relative overflow-hidden bg-linear-to-b from-white via-cream-soft to-cream">
        {/* Sweeping Organic Vibrant Orange Backdrop on the Right (exact signature of reference) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-20 hidden h-160 w-[54%] rounded-bl-[240px] rounded-tl-[190px] bg-linear-to-br from-[#FFAE19] via-[#FA9500] to-orange-primary shadow-[-28px_28px_80px_-20px_rgba(249,115,22,0.42)] lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 top-24 h-80 w-80 rounded-full bg-linear-to-br from-[#FFAE19]/35 to-orange-primary/25 blur-3xl lg:hidden"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Airy Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6 lg:col-span-6"
            >
              <Badge variant="orange" className="fh-glass px-3.5 py-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                {user ? `Welcome back, ${user.name.split(" ")[0]} · ${city}` : `${t("hero.badge")} · ${city}`}
              </Badge>

              <h1 className="font-display text-3xl font-bold leading-[1.1] tracking-tight text-[#2D2A26] sm:text-5xl lg:text-[3.65rem]">
                {t("hero.title")}
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-[#6B655E] sm:text-[17px]">
                {t("hero.subtitle")}
              </p>

              {/* Signature Vibrant Pill CTA + Secondary Action */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                <MagneticButton className="w-full sm:w-auto">
                  <Button
                    asChild
                    size="lg"
                    className="h-12 w-full rounded-full bg-linear-to-r from-[#FFA726] via-orange-bright to-orange-primary px-8 text-base font-bold shadow-[0_14px_32px_-8px_rgba(249,115,22,0.78)] sm:h-13 sm:w-auto"
                  >
                    <Link href="/restaurants">
                      Order Now
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </MagneticButton>
                <MagneticButton strength={7} className="w-full sm:w-auto">
                  <Button asChild variant="outline" size="lg" className="h-12 w-full rounded-full px-6 sm:h-13 sm:w-auto">
                    <Link href="/restaurants?vegOnly=true">Pure Veg Picks</Link>
                  </Button>
                </MagneticButton>
              </div>

              {/* Compact Frosted Glass Quick Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="fh-glass mt-2 flex max-w-md items-center gap-2 rounded-full p-1.5 pl-4"
              >
                <Search className="h-4 w-4 shrink-0 text-[#78716C]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search biryani, sourdough pizza, bowls..."
                  aria-label="Search dishes or restaurants"
                  className="h-9 flex-1 bg-transparent text-sm text-charcoal placeholder:text-[#78716C] focus:outline-none"
                />
                <Button type="submit" size="sm" className="h-9 rounded-full px-4">
                  Search
                </Button>
              </form>
            </motion.div>

            {/* Right Column: Interactive 3D Floating Circular Gourmet Bowl */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <Hero3DShowcase />
            </motion.div>
          </div>

          {/* Signature 3-Column Floating 3D Info Strip (Working Hours · Location · Call Online) */}
          <StaggerGrid3D className="mt-14 grid gap-5 sm:grid-cols-3 lg:mt-16">
            {[
              {
                icon: Clock,
                title: "Today 9:00 am – 11:30 pm",
                subtitle: "Live Kitchen Hours",
                href: "/restaurants",
              },
              {
                icon: MapPin,
                title: `Indiranagar · ${city}`,
                subtitle: "Explore Nearby Kitchens",
                href: "/restaurants",
              },
              {
                icon: PhoneCall,
                title: "+91 80 4123 1100",
                subtitle: "24×7 Order Support",
                href: "/dashboard",
              },
            ].map((card) => (
              <StaggerTile3D key={card.subtitle}>
                <TiltGlowCard glowTone="amber" maxTilt={8} lift={-7} prism className="rounded-3xl">
                  <Link
                    href={card.href}
                    className="group fh-shine-sweep relative z-10 flex flex-col items-center justify-center rounded-3xl px-6 py-7 text-center"
                  >
                    <span className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-b from-[#FFA726] to-orange-primary text-white shadow-[0_12px_26px_-6px_rgba(249,115,22,0.78)] transition-transform duration-300 group-hover:scale-110">
                      <card.icon className="h-5 w-5" />
                    </span>
                    <p className="text-base font-bold text-charcoal">{card.title}</p>
                    <p className="mt-1 text-xs font-medium text-[#78716C]">{card.subtitle}</p>
                  </Link>
                </TiltGlowCard>
              </StaggerTile3D>
            ))}
          </StaggerGrid3D>
        </div>
      </section>

      {/* 1b. Infinite Kinetic 3D Glass Perks Ribbon */}
      <KineticMarquee />

      {/* 2. 3D Tilting & Glowing Category Tiles */}
      <ScrollReveal className="mx-auto max-w-7xl px-4 pt-18 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Browse by Craving</p>
            <h2 className="font-display text-3xl font-bold text-charcoal">{t("section.categories")}</h2>
          </div>
          <Link href="/restaurants" className="text-sm font-semibold text-orange-primary hover:underline">
            View all →
          </Link>
        </div>

        <StaggerGrid3D className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-2xl" />)
            : categories.map((cat) => (
                <StaggerTile3D key={cat._id}>
                  <TiltGlowCard glowTone="amber" maxTilt={10} lift={-7} prism>
                    <Link
                      href={`/restaurants?search=${encodeURIComponent(cat.name.split(" ")[0])}`}
                      className="group fh-shine-sweep relative z-10 flex h-full flex-col items-center rounded-2xl p-4 text-center"
                    >
                      <div className="relative">
                        <div className="absolute -inset-1.5 rounded-full bg-linear-to-tr from-orange-primary/55 to-[#F59E0B]/40 opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-100" />
                        <img
                          src={cat.image}
                          alt={cat.name}
                          loading="lazy"
                          className="relative h-20 w-20 rounded-full object-cover ring-2 ring-white/85 shadow-md transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"
                        />
                      </div>
                      <span className="mt-3 text-sm font-bold text-charcoal transition-colors group-hover:text-orange-primary">
                        {cat.name}
                      </span>
                    </Link>
                  </TiltGlowCard>
                </StaggerTile3D>
              ))}
        </StaggerGrid3D>
      </ScrollReveal>

      {/* 3. Featured Restaurants */}
      <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Editor&apos;s Shortlist</p>
            <h2 className="font-display text-3xl font-bold text-charcoal">{t("section.featured")}</h2>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/restaurants">Explore all kitchens →</Link>
          </Button>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-2xl" />)
            : featured.map((restaurant) => <RestaurantCard key={restaurant._id} restaurant={restaurant} />)}
        </div>
      </ScrollReveal>

      {/* 4. 3D Glassmorphic Promotional Offer Tiles */}
      {banners.length > 0 && (
        <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-2">
            {banners.map((banner) => (
              <TiltGlowCard
                key={banner._id}
                glowTone="orange"
                maxTilt={6}
                lift={-6}
                conicGlow
                className="overflow-hidden rounded-3xl border-white/15 bg-charcoal p-7 text-cream shadow-xl"
              >
                <img
                  src={banner.image}
                  alt={banner.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-30 transition-transform duration-700 hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-linear-to-tr from-charcoal/90 via-charcoal/65 to-transparent" />
                <div className="relative z-10 flex h-full flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <Badge variant="orange" className="border-0 bg-orange-primary text-white shadow-[0_0_20px_rgba(234,88,12,0.55)]">
                      {banner.badge}
                    </Badge>
                    <h3 className="font-display text-2xl font-bold">{banner.title}</h3>
                    <p className="max-w-md text-sm text-[#E7E5E4]">{banner.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {banner.couponCode && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(banner.couponCode!);
                          notify(`Copied code ${banner.couponCode}`);
                        }}
                        className="rounded-xl border border-dashed border-orange-bright bg-white/10 px-3.5 py-2 text-xs font-bold tracking-wider text-[#FDBA74] backdrop-blur-md transition-colors hover:bg-white/20"
                      >
                        CODE: {banner.couponCode} (Copy)
                      </button>
                    )}
                    <Button asChild size="sm">
                      <Link href={banner.ctaHref}>{banner.ctaLabel} →</Link>
                    </Button>
                  </div>
                </div>
              </TiltGlowCard>
            ))}
          </div>
        </ScrollReveal>
      )}

      {/* 5. Best-Selling Dishes */}
      <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-primary">
              <Flame className="h-3.5 w-3.5" /> Most Reordered
            </p>
            <h2 className="font-display text-3xl font-bold text-charcoal">{t("section.bestsellers")}</h2>
          </div>
          <Link href="/restaurants" className="text-sm font-semibold text-orange-primary hover:underline">
            Browse menus →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-80 w-full rounded-2xl" />)
            : bestSellers.map((food) => <FoodCard key={food._id} food={food} />)}
        </div>
      </ScrollReveal>

      {/* 5b. Recently Ordered Dishes */}
      {recentlyOrdered.length > 0 && (
        <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-primary">
                <RotateCcw className="h-3.5 w-3.5" /> Your Recent Favorites
              </p>
              <h2 className="font-display text-3xl font-bold text-charcoal">{t("section.orderAgain")}</h2>
            </div>
            <Link href="/dashboard" className="text-sm font-semibold text-orange-primary hover:underline">
              Past orders →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyOrdered.slice(0, 4).map((food) => (
              <FoodCard key={food._id} food={food} />
            ))}
          </div>
        </ScrollReveal>
      )}

      {/* 5c. Recently Viewed Restaurants */}
      {recentlyViewed.length > 0 && (
        <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-charcoal-muted">
              <History className="h-3.5 w-3.5 text-orange-primary" /> Jump Back In
            </p>
            <h2 className="font-display text-3xl font-bold text-charcoal">{t("section.recentlyViewed")}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentlyViewed.map((rest) => (
              <TiltGlowCard key={rest._id} maxTilt={6} lift={-4}>
                <Link
                  href={`/restaurants/${rest.slug}`}
                  className="relative z-10 flex items-center gap-4 p-3.5"
                >
                  <img src={rest.bannerImage} alt={rest.name} className="h-16 w-16 rounded-xl object-cover shadow-sm" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-charcoal">{rest.name}</p>
                    <p className="truncate text-xs text-charcoal-muted">{rest.cuisines.join(" · ")}</p>
                    <p className="mt-1 text-xs font-semibold text-veg">
                      ★ {rest.rating.toFixed(1)} · {rest.estimatedDeliveryTime}
                    </p>
                  </div>
                </Link>
              </TiltGlowCard>
            ))}
          </div>
        </ScrollReveal>
      )}

      {/* 6. Smart Personalized Recommendations */}
      {smartRecs.length > 0 && (
        <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-veg">{recSubtitle}</p>
            <h2 className="font-display text-3xl font-bold text-charcoal">{t("section.recommended")}</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {smartRecs.slice(0, 4).map(({ food, reason }) => (
              <div key={food._id} className="flex flex-col gap-1.5">
                <span className="w-fit rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-veg ring-1 ring-emerald-500/20">
                  {reason}
                </span>
                <div className="flex-1">
                  <FoodCard food={food} />
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      )}

      {/* 7. 3D Glowing Testimonials */}
      {testimonials.length > 0 && (
        <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-primary">Verified Diners</p>
            <h2 className="font-display text-3xl font-bold text-charcoal">What Our Guests Say</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.slice(0, 3).map((review) => (
              <TiltGlowCard key={review._id} glowTone="amber" maxTilt={5} lift={-4}>
                <article className="relative z-10 flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="mb-3 flex items-center gap-1 text-orange-bright">
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="font-display text-base italic leading-relaxed text-charcoal">
                      “{review.comment}”
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-border-warm/80 pt-3 text-xs">
                    <span className="font-bold text-charcoal">{review.userId?.name || "FoodieHub Guest"}</span>
                    <span className="text-charcoal-muted">{review.restaurantId?.name}</span>
                  </div>
                </article>
              </TiltGlowCard>
            ))}
          </div>
        </ScrollReveal>
      )}

      {/* 8. Conic-Glow Prismatic Frosted Glass Newsletter Card */}
      <ScrollReveal className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="fh-glass-prism fh-glow-tile fh-conic-glow rounded-3xl p-8 shadow-[0_28px_64px_-22px_rgba(234,88,12,0.28)] sm:p-12">
          <div className="relative z-10 mx-auto max-w-2xl text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-orange-primary to-orange-bright text-white shadow-[0_10px_24px_-8px_rgba(234,88,12,0.75)]">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="font-display text-3xl font-bold text-charcoal">Fresh menus &amp; secret vouchers</h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Join the FoodieHub table for weekly chef launches, weekend free-delivery drops, and member-only coupons.
            </p>
            <form onSubmit={handleSubscribe} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email for newsletter"
                className="h-12 flex-1 bg-white/80 backdrop-blur-sm"
              />
              <Button type="submit" size="lg" disabled={subscribing}>
                {subscribing ? "Subscribing..." : "Subscribe"}
              </Button>
            </form>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
