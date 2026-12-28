"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Clock,
  Flame,
  Heart,
  LayoutGrid,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { RestaurantCard } from "@/components/home/RestaurantCard";
import { ScrollReveal, TiltGlowCard } from "@/components/motion/Motion3D";
import { Button } from "@/components/ui/button";
import { VegIndicator } from "@/components/ui/primitives";
import { DishCardSkeleton, EmptyState } from "@/components/ui/states";
import { cn, formatINR } from "@/lib/utils";
import type { FoodCategory, FoodItem, Restaurant } from "@/types";

const SPICE_LEVELS = [
  { id: "MILD", label: "Mild" },
  { id: "MEDIUM", label: "Medium" },
  { id: "SPICY", label: "Hot" },
] as const;

function RestaurantAndMenuInner() {
  const params = useSearchParams();
  const { user, addToCart, toggleWishlist } = useApp();

  const [viewMode, setViewMode] = useState<"dishes" | "restaurants">("dishes");
  const [searchInput, setSearchInput] = useState(params.get("search") || "");
  const [search, setSearch] = useState(params.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState("");
  const [maxPrice, setMaxPrice] = useState(1000);
  const [spiceLevel, setSpiceLevel] = useState<string>("");
  const [vegOnly, setVegOnly] = useState(params.get("vegOnly") === "true");
  const [bestSellersOnly, setBestSellersOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState(params.get("sort") || "popular");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [trendingFoods, setTrendingFoods] = useState<FoodItem[]>([]);
  const [allFoodsForCounts, setAllFoodsForCounts] = useState<FoodItem[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [foodsTotal, setFoodsTotal] = useState(0);
  const [foodsTotalPages, setFoodsTotalPages] = useState(1);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  // Load categories, full menu snapshot (for category counts + trending strip), and restaurants once
  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<FoodCategory[]>("/categories"),
      apiFetch<FoodItem[]>("/foods?limit=50"),
      apiFetch<Restaurant[]>("/restaurants?limit=24"),
    ])
      .then(([cats, allF, rests]) => {
        if (!active) return;
        setCategories(cats.data);
        setAllFoodsForCounts(allF.data);
        const best = allF.data.filter((item) => item.isBestSeller).slice(0, 5);
        setTrendingFoods(best.length > 0 ? best : allF.data.slice(0, 5));
        setRestaurants(rests.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Load filtered dishes dynamically from MongoDB with AbortController cancellation
  useEffect(() => {
    const controller = new AbortController();
    const qs = new URLSearchParams({
      page: String(page),
      limit: "9",
      sort,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(selectedCategory !== "All" ? { category: selectedCategory } : {}),
      ...(selectedRestaurantId ? { restaurantId: selectedRestaurantId } : {}),
      ...(maxPrice < 1000 ? { maxPrice: String(maxPrice) } : {}),
      ...(spiceLevel ? { spiceLevel } : {}),
      ...(vegOnly ? { vegOnly: "true" } : {}),
      ...(bestSellersOnly ? { bestSeller: "true" } : {}),
    });

    apiFetch<FoodItem[]>(`/foods?${qs.toString()}`, { signal: controller.signal })
      .then(({ data, meta }) => {
        if (controller.signal.aborted) return;
        setFoods(data);
        setFoodsTotal(Number(meta?.total ?? data.length));
        setFoodsTotalPages(Number(meta?.totalPages ?? 1));
      })
      .catch(() => {
        if (!controller.signal.aborted) setFoods([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [search, selectedCategory, selectedRestaurantId, maxPrice, spiceLevel, vegOnly, bestSellersOnly, sort, page]);

  // Compute live dish counts per category for the left filter sidebar
  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of allFoodsForCounts) {
      const slug = typeof item.categoryId === "object" ? item.categoryId.slug : "";
      if (slug) map.set(slug, (map.get(slug) ?? 0) + 1);
    }
    return map;
  }, [allFoodsForCounts]);

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((r) => {
      if (vegOnly && !r.isVegOnly) return false;
      if (openOnly && !r.isOpen) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          r.name.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q) ||
          r.cuisines.some((c) => c.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [restaurants, vegOnly, openOnly, search]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setSearch("");
    setSelectedCategory("All");
    setSelectedRestaurantId("");
    setMaxPrice(1000);
    setSpiceLevel("");
    setVegOnly(false);
    setBestSellersOnly(false);
    setOpenOnly(false);
    setSort("popular");
    setPage(1);
  };

  return (
    <div className="pb-16">
      {/* 1. Deep Forest Pine Editorial Hero Banner (matching Ember reference) */}
      <section className="relative overflow-hidden bg-linear-to-br from-[#143028] via-[#102821] to-[#0B1E18] text-cream shadow-[0_24px_60px_-24px_rgba(11,30,24,0.65)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-orange-primary/20 blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/3 h-48 w-96 rounded-full bg-emerald-400/10 blur-[80px]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F59E0B]">
            FULL MENU &amp; PARTNER KITCHENS
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-cream sm:text-5xl">
            Everything we cook,
            <br />
            in one place.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#C7D4CE] sm:text-base">
            Curated dishes across {restaurants.length || 6} verified partner kitchens — filter by category, diet,
            price, or spice level with live inventory and 1-tap ordering.
          </p>

          {/* Embedded Frosted White Pill Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-7 flex max-w-xl items-center gap-2 rounded-full border border-white/30 bg-cream-soft/95 p-1.5 pl-4 shadow-[0_20px_44px_-14px_rgba(0,0,0,0.45)] backdrop-blur-md"
          >
            <Search className="h-4 w-4 shrink-0 text-[#78716C]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search dishes, ingredients or kitchens..."
              aria-label="Search dishes, ingredients, or kitchens"
              className="h-10 flex-1 bg-transparent text-sm text-charcoal placeholder:text-[#78716C] focus:outline-none"
            />
            <Button
              type="submit"
              size="sm"
              className="h-10 rounded-full bg-linear-to-b from-orange-primary to-[#C84B1D] px-6 text-xs font-bold text-white"
            >
              Search
            </Button>
          </form>
        </div>
      </section>

      {/* 2. Sticky Category Pill Bar + Sort & Dishes/Kitchens View Toggle */}
      <div className="border-b border-border-warm/90 bg-cream/85 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible lg:pb-0">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setPage(1);
              }}
              className={cn(
                "fh-pill-3d shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-all hover:-translate-y-0.5",
                selectedCategory === "All"
                  ? "bg-[#143028] text-cream shadow-[0_8px_18px_-6px_rgba(20,48,40,0.65)]"
                  : "border border-white/80 bg-white/80 text-charcoal-muted hover:border-[#143028] hover:text-[#143028]",
              )}
            >
              All Dishes
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setViewMode("dishes");
                  setPage(1);
                }}
                className={cn(
                  "fh-pill-3d shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-all hover:-translate-y-0.5",
                  selectedCategory === cat.slug
                    ? "bg-[#143028] text-cream shadow-[0_8px_18px_-6px_rgba(20,48,40,0.65)]"
                    : "border border-white/80 bg-white/80 text-charcoal-muted hover:border-orange-primary hover:text-orange-primary",
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className="h-9 rounded-full lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-orange-primary" />
              <span>Filters</span>
              {(selectedCategory !== "All" ||
                maxPrice < 1000 ||
                Boolean(spiceLevel) ||
                vegOnly ||
                bestSellersOnly ||
                openOnly ||
                Boolean(selectedRestaurantId)) && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-primary px-1 text-[10px] font-bold text-white">
                  •
                </span>
              )}
            </Button>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort dishes"
              className="fh-input-3d h-9 rounded-full px-3.5 text-xs font-semibold text-charcoal"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="priceLow">Sort: Price Low to High</option>
              <option value="priceHigh">Sort: Price High to Low</option>
              <option value="fastest">Sort: Fastest Prep</option>
            </select>

            <div className="fh-glass inline-flex rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("dishes")}
                aria-label="Show dishes menu"
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                  viewMode === "dishes" ? "bg-[#143028] text-cream" : "text-charcoal-muted",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Dishes
              </button>
              <button
                type="button"
                onClick={() => setViewMode("restaurants")}
                aria-label="Show partner kitchens"
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                  viewMode === "restaurants" ? "bg-[#143028] text-cream" : "text-charcoal-muted",
                )}
              >
                <Store className="h-3.5 w-3.5" /> Kitchens ({filteredRestaurants.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 lg:px-8">
        {/* 3. TRENDING THIS WEEK — Popular Right Now 5-Card Strip */}
        {trendingFoods.length > 0 && (
          <ScrollReveal className="mb-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C85A32]">TRENDING THIS WEEK</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-charcoal">Popular right now</h2>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {trendingFoods.map((food) => (
                <TiltGlowCard key={food._id} glowTone={food.isVeg ? "emerald" : "amber"} maxTilt={7} lift={-5}>
                  <Link href={`/food/${food._id}`} className="group relative z-10 flex h-full flex-col p-2.5">
                    <div className="overflow-hidden rounded-xl bg-cream-warm">
                      <img
                        src={food.images[0]}
                        alt={food.name}
                        loading="lazy"
                        className="h-28 w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <h3 className="mt-2.5 line-clamp-1 text-xs font-bold text-charcoal group-hover:text-orange-primary">
                      {food.name}
                    </h3>
                    <div className="mt-auto flex items-center justify-between pt-1.5 text-xs">
                      <span className="font-bold text-charcoal-muted">{formatINR(food.price)}</span>
                      <span className="inline-flex items-center gap-0.5 font-bold text-charcoal">
                        <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
                        {food.rating.toFixed(1)}
                      </span>
                    </div>
                  </Link>
                </TiltGlowCard>
              ))}
            </div>
          </ScrollReveal>
        )}

        {/* 4. Left Sidebar Filter Rail (Drawer on Mobile/Tablet, Sticky on Desktop) + Right 3-Column 3D Catalog */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Sticky Frosted Filter Sidebar */}
          <aside className={cn("lg:col-span-3 lg:block", filtersOpen ? "block" : "hidden")}>
            <div className="fh-glass sticky top-24 space-y-6 rounded-3xl p-5">
              <div className="flex items-center justify-between lg:hidden">
                <span className="font-display text-base font-bold text-charcoal">Filter Menu</span>
                <Button type="button" variant="ghost" size="icon" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <X className="h-4 w-4" />
                </Button>
              </div>
              {/* CATEGORY */}
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-charcoal-muted">CATEGORY</h3>
                <div className="mt-3 space-y-2">
                  {categories.map((cat) => {
                    const checked = selectedCategory === cat.slug;
                    const count = categoryCounts.get(cat.slug) ?? 0;
                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(checked ? "All" : cat.slug);
                          setViewMode("dishes");
                          setPage(1);
                        }}
                        className="flex w-full cursor-pointer items-center justify-between text-left text-xs transition-colors hover:text-charcoal"
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-[5px] border transition-colors",
                              checked
                                ? "border-[#C85A32] bg-[#C85A32] text-white"
                                : "border-[#D6C9B4] bg-white/80",
                            )}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span className={checked ? "font-bold text-charcoal" : "font-medium text-charcoal-muted"}>
                            {cat.name}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#78716C]">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PRICE RANGE */}
              <div className="border-t border-border-warm/80 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-charcoal-muted">PRICE RANGE</h3>
                  <span className="text-xs font-bold text-[#C85A32]">Up to {formatINR(maxPrice)}</span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={1000}
                  step={25}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Maximum dish price"
                  className="mt-3 w-full accent-[#C85A32]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#78716C]">
                  <span>₹150</span>
                  <span>₹1,000</span>
                </div>
              </div>

              {/* SPICE LEVEL */}
              <div className="border-t border-border-warm/80 pt-5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-charcoal-muted">SPICE LEVEL</h3>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {SPICE_LEVELS.map((lvl) => {
                    const active = spiceLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => {
                          setSpiceLevel(active ? "" : lvl.id);
                          setViewMode("dishes");
                          setPage(1);
                        }}
                        className={cn(
                          "fh-pill-3d flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] font-bold transition-all hover:-translate-y-0.5",
                          active
                            ? "border-[#C85A32] bg-[#FFF1EB] text-[#C85A32]"
                            : "border-white/80 bg-white/70 text-charcoal-muted hover:border-[#C85A32]/50",
                        )}
                      >
                        <Flame className={cn("h-3.5 w-3.5", active ? "text-[#C85A32]" : "text-[#78716C]")} />
                        {lvl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DIETARY */}
              <div className="border-t border-border-warm/80 pt-5">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-charcoal-muted">DIETARY &amp; TAGS</h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  <label className="flex cursor-pointer items-center gap-2.5 font-medium text-charcoal-muted">
                    <input
                      type="checkbox"
                      checked={vegOnly}
                      onChange={(e) => {
                        setVegOnly(e.target.checked);
                        setPage(1);
                      }}
                      className="h-4 w-4 rounded accent-veg"
                    />
                    Pure Vegetarian
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 font-medium text-charcoal-muted">
                    <input
                      type="checkbox"
                      checked={bestSellersOnly}
                      onChange={(e) => {
                        setBestSellersOnly(e.target.checked);
                        setPage(1);
                      }}
                      className="h-4 w-4 rounded accent-[#C85A32]"
                    />
                    Chef&apos;s Picks &amp; Bestsellers
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 font-medium text-charcoal-muted">
                    <input
                      type="checkbox"
                      checked={openOnly}
                      onChange={(e) => setOpenOnly(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#143028]"
                    />
                    Open Kitchens Only
                  </label>
                </div>
              </div>

              {/* PARTNER KITCHENS FILTER */}
              {restaurants.length > 0 && (
                <div className="border-t border-border-warm/80 pt-5">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-charcoal-muted">KITCHENS</h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {restaurants.slice(0, 6).map((r) => {
                      const active = selectedRestaurantId === r._id;
                      return (
                        <button
                          key={r._id}
                          type="button"
                          onClick={() => {
                            setSelectedRestaurantId(active ? "" : r._id);
                            setViewMode("dishes");
                            setPage(1);
                          }}
                          className={cn(
                            "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all",
                            active
                              ? "bg-[#143028] text-white"
                              : "border border-border-warm bg-white/75 text-charcoal-muted hover:border-[#143028]",
                          )}
                        >
                          {r.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={clearAllFilters}
                className="w-full rounded-full border-[#143028]/30 text-xs font-bold text-[#143028]"
              >
                Clear Filters
              </Button>
            </div>
          </aside>

          {/* Right Main 3-Column Catalog */}
          <div className="lg:col-span-9">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-charcoal-muted">
                {viewMode === "dishes"
                  ? `Showing ${foods.length} of ${foodsTotal} dishes`
                  : `Showing ${filteredRestaurants.length} verified partner kitchens`}
              </p>
              {selectedRestaurantId && (
                <button
                  type="button"
                  onClick={() => setSelectedRestaurantId("")}
                  className="text-xs font-bold text-orange-primary hover:underline"
                >
                  Showing single kitchen · Show all ×
                </button>
              )}
            </div>

            {viewMode === "restaurants" ? (
              filteredRestaurants.length === 0 ? (
                <EmptyState
                  icon={Store}
                  eyebrow="Kitchen Directory"
                  title="No kitchens match your filters"
                  description="Try clearing a filter or switching city in the header to discover more verified neighborhood kitchens."
                  action={{ label: "Reset Filters", onClick: clearAllFilters }}
                />
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredRestaurants.map((restaurant) => (
                    <RestaurantCard key={restaurant._id} restaurant={restaurant} />
                  ))}
                </div>
              )
            ) : loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <DishCardSkeleton key={i} />
                ))}
              </div>
            ) : foods.length === 0 ? (
              <EmptyState
                icon={UtensilsCrossed}
                eyebrow="Menu Explorer"
                title="No dishes match your filters"
                description="Try widening the price range, removing a spice level filter, or clearing dietary tags."
                action={{ label: "Clear Filters", onClick: clearAllFilters }}
                secondaryAction={{ label: "View Kitchens", onClick: () => setViewMode("restaurants") }}
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {foods.map((food) => {
                    const rest = typeof food.restaurantId === "object" ? (food.restaurantId as Restaurant) : null;
                    const wishlisted = user?.wishlistFoods.includes(food._id) ?? false;
                    return (
                      <TiltGlowCard
                        key={food._id}
                        glowTone={food.isVeg ? "emerald" : "orange"}
                        maxTilt={8}
                        lift={-6}
                        prism
                      >
                        <article className="group fh-shine-sweep relative z-10 flex h-full flex-col overflow-hidden rounded-2xl p-2.5">
                          {/* Photo */}
                          <div className="relative h-44 overflow-hidden rounded-xl bg-cream-warm">
                            <Link href={`/food/${food._id}`}>
                              <img
                                src={food.images[0]}
                                alt={food.name}
                                loading="lazy"
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                              />
                            </Link>
                            <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                              {food.isBestSeller ? (
                                <span className="rounded-full bg-[#143028]/90 px-2.5 py-0.5 text-[10px] font-bold text-cream backdrop-blur-sm">
                                  Chef&apos;s Pick
                                </span>
                              ) : food.trackInventory && (food.stockCount ?? 25) <= 5 ? (
                                <span className="rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-bold text-charcoal">
                                  Limited
                                </span>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              onClick={() => void toggleWishlist(food._id)}
                              aria-label={wishlisted ? `Remove ${food.name} from wishlist` : `Save ${food.name} to wishlist`}
                              className={cn(
                                "absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow-md backdrop-blur-sm transition-transform hover:scale-110",
                                wishlisted ? "text-orange-primary" : "text-charcoal-muted",
                              )}
                            >
                              <Heart className={cn("h-4 w-4", wishlisted && "fill-current")} />
                            </button>
                          </div>

                          {/* Card Body matching Reference */}
                          <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
                            <div className="flex items-start justify-between gap-2">
                              <Link href={`/food/${food._id}`} className="min-w-0">
                                <h3 className="line-clamp-1 font-display text-[15px] font-bold text-charcoal transition-colors group-hover:text-orange-primary">
                                  {food.name}
                                </h3>
                              </Link>
                              <span className="shrink-0 text-sm font-bold text-[#C85A32]">
                                {formatINR(food.price)}
                              </span>
                            </div>

                            {rest && (
                              <Link
                                href={`/restaurants/${rest.slug}`}
                                className="mt-0.5 truncate text-[11px] font-medium text-[#78716C] hover:text-[#143028]"
                              >
                                {rest.name}
                              </Link>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#78716C]">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {food.preparationTime} min
                              </span>
                              <span className="inline-flex items-center gap-1 capitalize">
                                <Flame className="h-3 w-3 text-[#C85A32]" /> {food.spiceLevel.toLowerCase()}
                              </span>
                              <VegIndicator isVeg={food.isVeg} />
                            </div>

                            <div className="mt-auto flex items-center justify-between border-t border-border-warm/70 pt-3">
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-charcoal">
                                <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                                {food.rating.toFixed(1)}
                              </span>
                              <button
                                type="button"
                                disabled={!food.isAvailable}
                                onClick={() => void addToCart(food._id, 1)}
                                className="fh-btn-3d inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-[#143028] px-3.5 text-xs font-bold text-cream shadow-[0_6px_16px_-6px_rgba(20,48,40,0.75)] transition-all hover:-translate-y-0.5 hover:bg-[#1C4237] disabled:opacity-50"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                {food.isAvailable ? "Add" : "Sold out"}
                              </button>
                            </div>
                          </div>
                        </article>
                      </TiltGlowCard>
                    );
                  })}
                </div>

                {/* Reference-Style Pagination Controls */}
                <div className="mt-10 flex flex-col items-center gap-4">
                  {page < foodsTotalPages && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPage((p) => p + 1)}
                      className="rounded-full border-[#143028]/35 px-8 text-xs font-bold text-[#143028]"
                    >
                      Load More Dishes
                    </Button>
                  )}

                  {foodsTotalPages > 1 && (
                    <div className="flex items-center gap-2">
                      {Array.from({ length: foodsTotalPages }).map((_, idx) => {
                        const p = idx + 1;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPage(p)}
                            className={cn(
                              "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs font-bold transition-all",
                              p === page
                                ? "bg-[#143028] text-cream shadow-md"
                                : "text-charcoal-muted hover:bg-[#EDE3D2]",
                            )}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Partner Kitchens Strip below the Dish Grid so both Restaurants & Dishes stay immediately discoverable */}
            {viewMode === "dishes" && filteredRestaurants.length > 0 && (
              <ScrollReveal className="mt-14 border-t border-border-warm pt-10">
                <div className="mb-6 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C85A32]">VERIFIED KITCHENS</p>
                    <h2 className="font-display text-2xl font-bold text-charcoal">Explore Partner Restaurants</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewMode("restaurants")}
                    className="cursor-pointer text-xs font-bold text-[#143028] hover:underline"
                  >
                    View all kitchens →
                  </button>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredRestaurants.slice(0, 6).map((restaurant) => (
                    <RestaurantCard key={restaurant._id} restaurant={restaurant} />
                  ))}
                </div>
              </ScrollReveal>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RestaurantsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-charcoal-muted">Loading menu...</div>}>
      <RestaurantAndMenuInner />
    </Suspense>
  );
}
