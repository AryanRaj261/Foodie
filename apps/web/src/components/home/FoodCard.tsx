"use client";

import { memo } from "react";
import Link from "next/link";
import { Heart, Plus, Star } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { TiltGlowCard } from "@/components/motion/Motion3D";
import { Button } from "@/components/ui/button";
import { Badge, VegIndicator } from "@/components/ui/primitives";
import type { FoodItem, Restaurant } from "@/types";
import { cn, formatINR } from "@/lib/utils";

export const FoodCard = memo(function FoodCard({ food }: { food: FoodItem }) {
  const { user, addToCart, toggleWishlist } = useApp();
  const restaurant = typeof food.restaurantId === "object" ? (food.restaurantId as Restaurant) : null;
  const wishlisted = user?.wishlistFoods.includes(food._id) ?? false;

  return (
    <TiltGlowCard glowTone={food.isVeg ? "emerald" : "orange"} maxTilt={8} lift={-7} prism>
      <article className="group fh-shine-sweep relative z-10 flex h-full flex-col overflow-hidden rounded-2xl">
        <div className="relative h-44 overflow-hidden bg-cream-warm">
          <Link href={`/food/${food._id}`}>
            <img
              src={food.images[0]}
              alt={food.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          </Link>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-charcoal/30 via-transparent to-transparent" />

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {food.isBestSeller && <Badge variant="orange">Bestseller</Badge>}
            {food.trackInventory && typeof food.stockCount === "number" && food.stockCount > 0 && food.stockCount <= 5 && (
              <Badge variant="dark">Only {food.stockCount} left</Badge>
            )}
          </div>
          <button
            type="button"
            onClick={() => void toggleWishlist(food._id)}
            aria-label={wishlisted ? `Remove ${food.name} from wishlist` : `Save ${food.name} to wishlist`}
            className={cn(
              "absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/60 bg-white/80 shadow-md backdrop-blur-md transition-all duration-200 hover:scale-110",
              wishlisted ? "text-orange-primary" : "text-charcoal-muted",
            )}
          >
            <Heart className={cn("h-4 w-4", wishlisted && "fill-current")} />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <VegIndicator isVeg={food.isVeg} />
            <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-1.5 py-0.5 text-xs font-bold text-charcoal">
              <Star className="h-3.5 w-3.5 fill-orange-bright text-orange-bright" />
              {food.rating.toFixed(1)}
            </span>
          </div>

          <Link href={`/food/${food._id}`} className="mt-1.5">
            <h3 className="line-clamp-1 font-display text-base font-bold text-charcoal transition-colors group-hover:text-orange-primary">
              {food.name}
            </h3>
          </Link>

          {restaurant && (
            <Link href={`/restaurants/${restaurant.slug}`} className="text-xs font-medium text-[#78716C] hover:text-orange-primary">
              {restaurant.name}
            </Link>
          )}

          <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-charcoal-muted">{food.description}</p>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-warm/70 pt-3">
            <div>
              <span className="text-base font-bold text-charcoal">{formatINR(food.price)}</span>
              {food.compareAtPrice && food.compareAtPrice > food.price && (
                <span className="ml-1.5 text-xs text-[#78716C] line-through">{formatINR(food.compareAtPrice)}</span>
              )}
            </div>
            <Button
              type="button"
              size="sm"
              disabled={!food.isAvailable}
              onClick={() => void addToCart(food._id, 1)}
            >
              <Plus className="h-3.5 w-3.5" />
              {food.isAvailable ? "Add" : "Sold out"}
            </Button>
          </div>
        </div>
      </article>
    </TiltGlowCard>
  );
});
