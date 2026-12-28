"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Clock, Heart, MapPin, Phone, Plus, Star, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { TiltGlowCard } from "@/components/motion/Motion3D";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton, Textarea, VegIndicator } from "@/components/ui/primitives";
import { cn, formatDateTime, formatINR } from "@/lib/utils";
import type { FoodAddon, FoodItem, Restaurant, ReviewItem } from "@/types";

export default function RestaurantDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, addToCart, toggleFavorite, trackRestaurantView, notify } = useApp();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<FoodItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [customizing, setCustomizing] = useState<FoodItem | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<FoodAddon[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = async () => {
    try {
      const { data } = await apiFetch<{
        restaurant: Restaurant;
        menu: FoodItem[];
        reviews: ReviewItem[];
      }>(`/restaurants/${slug}`);
      setRestaurant(data.restaurant);
      setMenu(data.menu);
      setReviews(data.reviews);
      trackRestaurantView({
        _id: data.restaurant._id,
        name: data.restaurant.name,
        slug: data.restaurant.slug,
        bannerImage: data.restaurant.bannerImage,
        city: data.restaurant.city,
        rating: data.restaurant.rating,
        estimatedDeliveryTime: data.restaurant.estimatedDeliveryTime,
        cuisines: data.restaurant.cuisines,
      });
    } catch {
      setRestaurant(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) void loadData();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10">
        <Skeleton className="h-72 w-full rounded-3xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Restaurant not found</h1>
        <Button asChild className="mt-5">
          <Link href="/restaurants">Back to Restaurants</Link>
        </Button>
      </div>
    );
  }

  const categoryNames = [
    "All",
    ...Array.from(
      new Set(
        menu.map((item) => (typeof item.categoryId === "object" ? item.categoryId.name : "Menu")),
      ),
    ),
  ];

  const filteredMenu = menu.filter((item) => {
    if (vegOnly && !item.isVeg) return false;
    if (activeCategory !== "All") {
      const name = typeof item.categoryId === "object" ? item.categoryId.name : "Menu";
      if (name !== activeCategory) return false;
    }
    return true;
  });

  const isFav = user?.favoriteRestaurants.includes(restaurant._id) ?? false;

  const submitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify("Sign in to write a review", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch("/reviews", {
        method: "POST",
        json: { restaurantId: restaurant._id, rating: reviewRating, comment: reviewComment },
      });
      setReviewComment("");
      notify("Thank you! Review published.");
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* 3D Sculpted Restaurant Banner */}
      <div className="fh-glass-dark relative overflow-hidden rounded-3xl text-cream shadow-[0_28px_64px_-20px_rgba(28,25,23,0.48)]">
        <img
          src={restaurant.bannerImage}
          alt={restaurant.name}
          className="h-64 w-full object-cover opacity-55 sm:h-80"
        />
        <div className="absolute inset-0 bg-linear-to-t from-charcoal via-charcoal/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Badge variant="veg" className="bg-veg text-white border-0">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {restaurant.rating.toFixed(1)} ({restaurant.reviewCount} reviews)
                </Badge>
                {restaurant.isVegOnly && <Badge variant="veg">Pure Veg</Badge>}
                <Badge variant="dark">{restaurant.isOpen ? "Open Now" : "Closed"}</Badge>
              </div>
              <h1 className="font-display text-3xl font-bold sm:text-5xl">{restaurant.name}</h1>
              <p className="max-w-2xl text-sm text-[#E7E5E4]">{restaurant.description}</p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#D6D3D1]">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-orange-bright" />{restaurant.address}, {restaurant.city}</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-orange-bright" />{restaurant.estimatedDeliveryTime}</span>
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-orange-bright" />{restaurant.phone}</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => void toggleFavorite(restaurant._id)}
              className="bg-white/95"
            >
              <Heart className={cn("h-4 w-4", isFav && "fill-orange-primary text-orange-primary")} />
              {isFav ? "Saved" : "Save"}
            </Button>
          </div>
        </div>
      </div>

      {/* Category & Diet Filters */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-4">
        <div className="flex flex-wrap gap-2">
          {categoryNames.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={
                activeCategory === cat
                  ? "rounded-full bg-charcoal px-4 py-1.5 text-xs font-bold text-cream"
                  : "rounded-full border border-border-warm bg-cream-soft px-4 py-1.5 text-xs font-semibold text-charcoal-muted"
              }
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-warm bg-cream-soft px-3.5 py-1.5 text-xs font-semibold text-veg">
          <input
            type="checkbox"
            checked={vegOnly}
            onChange={(e) => setVegOnly(e.target.checked)}
            className="accent-veg"
          />
          Veg Only
        </label>
      </div>

      {/* Interactive 3D Glowing Menu Grid */}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {filteredMenu.map((item) => (
          <TiltGlowCard key={item._id} glowTone={item.isVeg ? "emerald" : "orange"} maxTilt={5} lift={-4}>
            <div className="relative z-10 flex h-full gap-4 p-4">
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <VegIndicator isVeg={item.isVeg} />
                    {item.isBestSeller && <Badge variant="orange">Bestseller</Badge>}
                  </div>
                  <Link href={`/food/${item._id}`}>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-charcoal hover:text-orange-primary">
                      {item.name}
                    </h3>
                  </Link>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">{item.description}</p>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-base font-bold text-charcoal">{formatINR(item.price)}</span>
                    {item.addons.length > 0 && (
                      <span className="ml-2 text-[11px] font-medium text-orange-primary">Customizable</span>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!item.isAvailable || !restaurant.isOpen}
                    onClick={() => {
                      if (item.addons.length > 0) {
                        setCustomizing(item);
                        setSelectedAddons([]);
                      } else {
                        void addToCart(item._id, 1);
                      }
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {item.isAvailable ? "Add" : "Sold Out"}
                  </Button>
                </div>
              </div>

              <Link href={`/food/${item._id}`} className="shrink-0 overflow-hidden rounded-xl">
                <img
                  src={item.images[0]}
                  alt={item.name}
                  loading="lazy"
                  className="h-28 w-28 rounded-xl object-cover shadow-md transition-transform duration-500 hover:scale-110 sm:h-32 sm:w-32"
                />
              </Link>
            </div>
          </TiltGlowCard>
        ))}
      </div>

      {/* Ratings & Reviews Section */}
      <section className="mt-14 grid gap-8 border-t border-border-warm pt-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold">Guest Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-charcoal-muted">No reviews yet — be the first to share your experience!</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl border border-border-warm bg-cream-soft p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-charcoal">{rev.userId?.name || "Guest"}</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-veg">
                    <Star className="h-3 w-3 fill-current" /> {rev.rating}
                  </span>
                </div>
                <p className="mt-2 text-sm text-charcoal-muted">{rev.comment}</p>
                <p className="mt-2 text-[11px] text-[#78716C]">{formatDateTime(rev.createdAt)}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={submitReview} className="space-y-4 rounded-2xl border border-border-warm bg-cream-soft p-6 lg:col-span-5 h-fit">
          <h3 className="font-display text-xl font-bold">Write a Review</h3>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setReviewRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1"
              >
                <Star className={cn("h-6 w-6", star <= reviewRating ? "fill-orange-bright text-orange-bright" : "text-[#D6D3D1]")} />
              </button>
            ))}
          </div>
          <Textarea
            required
            minLength={3}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="How were the flavors, portion size, and packaging?"
          />
          <Button type="submit" disabled={submittingReview} className="w-full">
            {submittingReview ? "Publishing..." : "Submit Review"}
          </Button>
        </form>
      </section>

      {/* Add-on Customization Modal */}
      {customizing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-xs"
          onMouseDown={() => setCustomizing(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-border-warm bg-cream-soft p-6 shadow-2xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-orange-primary">Customize Dish</p>
                <h3 className="font-display text-xl font-bold text-charcoal">{customizing.name}</h3>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={() => setCustomizing(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {customizing.addons.map((addon) => {
                const checked = selectedAddons.some((a) => a.name === addon.name);
                return (
                  <label
                    key={addon.name}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm",
                      checked ? "border-orange-primary bg-orange-50/50" : "border-border-warm bg-cream",
                    )}
                  >
                    <span className="flex items-center gap-2 font-medium text-charcoal">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedAddons((prev) =>
                            checked ? prev.filter((a) => a.name !== addon.name) : [...prev, addon],
                          )
                        }
                        className="accent-orange-primary"
                      />
                      {addon.name}
                    </span>
                    <span className="font-bold text-charcoal">+{formatINR(addon.price)}</span>
                  </label>
                );
              })}
            </div>

            <Button
              type="button"
              className="mt-5 w-full"
              size="lg"
              onClick={async () => {
                await addToCart(customizing._id, 1, selectedAddons);
                setCustomizing(null);
              }}
            >
              Add to Cart ·{" "}
              {formatINR(customizing.price + selectedAddons.reduce((s, a) => s + a.price, 0))}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
