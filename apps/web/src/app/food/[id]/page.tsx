"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Clock, Flame, Heart, Minus, Plus, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/providers/AppProvider";
import { FoodCard } from "@/components/home/FoodCard";
import { TiltGlowCard } from "@/components/motion/Motion3D";
import { Button } from "@/components/ui/button";
import { Badge, Skeleton, VegIndicator } from "@/components/ui/primitives";
import { cn, formatINR } from "@/lib/utils";
import type { FoodAddon, FoodItem, Restaurant } from "@/types";

export default function FoodDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, addToCart, toggleWishlist } = useApp();
  const [food, setFood] = useState<FoodItem | null>(null);
  const [related, setRelated] = useState<FoodItem[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedAddons, setSelectedAddons] = useState<FoodAddon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<{ food: FoodItem; related: FoodItem[] }>(`/foods/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setFood(data.food);
        setRelated(data.related);
        setActiveImage(0);
        setSelectedAddons([]);
        setQuantity(1);
      })
      .catch(() => {
        if (active) setFood(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-2">
          <Skeleton className="h-96 w-full rounded-3xl" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!food) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Dish not found</h1>
        <Button asChild className="mt-5">
          <Link href="/restaurants">Explore Restaurants</Link>
        </Button>
      </div>
    );
  }

  const restaurant = typeof food.restaurantId === "object" ? (food.restaurantId as Restaurant) : null;
  const wishlisted = user?.wishlistFoods.includes(food._id) ?? false;
  const addonsTotal = selectedAddons.reduce((s, a) => s + a.price, 0);
  const lineTotal = (food.price + addonsTotal) * quantity;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href={restaurant ? `/restaurants/${restaurant.slug}` : "/restaurants"}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal-muted hover:text-orange-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        {restaurant ? `Back to ${restaurant.name}` : "Back to restaurants"}
      </Link>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* 3D Interactive Dish Gallery */}
        <div className="space-y-4 lg:col-span-6">
          <TiltGlowCard glowTone={food.isVeg ? "emerald" : "orange"} maxTilt={8} lift={-4} className="overflow-hidden rounded-3xl p-2">
            <div className="relative z-10 overflow-hidden rounded-[1.25rem]">
              <img
                src={food.images[activeImage] || food.images[0]}
                alt={food.name}
                className="h-80 w-full object-cover transition-transform duration-700 hover:scale-105 sm:h-105"
              />
            </div>
          </TiltGlowCard>
          {food.images.length > 1 && (
            <div className="flex gap-3">
              {food.images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={cn(
                    "overflow-hidden rounded-xl border-2 transition-all",
                    idx === activeImage ? "border-orange-primary" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <img src={src} alt="" className="h-16 w-20 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Customizer */}
        <div className="space-y-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <VegIndicator isVeg={food.isVeg} showLabel />
              {food.isBestSeller && <Badge variant="orange">Bestseller</Badge>}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => void toggleWishlist(food._id)}>
              <Heart className={cn("h-4 w-4", wishlisted && "fill-orange-primary text-orange-primary")} />
              {wishlisted ? "Saved" : "Wishlist"}
            </Button>
          </div>

          <div>
            <h1 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">{food.name}</h1>
            {restaurant && (
              <Link href={`/restaurants/${restaurant.slug}`} className="mt-1 inline-block text-sm font-semibold text-orange-primary hover:underline">
                Prepared by {restaurant.name} · {restaurant.city}
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1 font-bold text-veg">
              <Star className="h-4 w-4 fill-current" /> {food.rating.toFixed(1)} ({food.reviewCount})
            </span>
            <span className="inline-flex items-center gap-1 text-charcoal-muted">
              <Clock className="h-4 w-4 text-orange-primary" /> {food.preparationTime} min prep
            </span>
            <span className="inline-flex items-center gap-1 text-charcoal-muted">
              <Flame className="h-4 w-4 text-orange-primary" /> {food.spiceLevel}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-charcoal-muted">{food.description}</p>

          {food.ingredients.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-muted">Key Ingredients</h2>
              <div className="flex flex-wrap gap-2">
                {food.ingredients.map((ing) => (
                  <Badge key={ing} variant="default">{ing}</Badge>
                ))}
              </div>
            </div>
          )}

          {food.addons.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">Add-ons &amp; Customizations</h2>
              {food.addons.map((addon) => {
                const checked = selectedAddons.some((a) => a.name === addon.name);
                return (
                  <label
                    key={addon.name}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm",
                      checked ? "border-orange-primary bg-orange-50/50" : "border-border-warm bg-cream-soft",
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
                    <span className="font-bold">+{formatINR(addon.price)}</span>
                  </label>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 border-t border-border-warm pt-5">
            <div className="inline-flex items-center gap-3 rounded-xl border border-border-warm bg-cream-soft px-3 py-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-1 hover:text-orange-primary"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="p-1 hover:text-orange-primary"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={!food.isAvailable}
              onClick={() => void addToCart(food._id, quantity, selectedAddons)}
            >
              {food.isAvailable ? `Add to Cart · ${formatINR(lineTotal)}` : "Currently Sold Out"}
            </Button>
          </div>
        </div>
      </div>

      {/* Related Dishes */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-border-warm pt-10">
          <h2 className="mb-6 font-display text-2xl font-bold text-charcoal">Pairs Well With</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <FoodCard key={item._id} food={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
