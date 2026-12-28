"use client";

import { memo } from "react";
import Link from "next/link";
import { Clock, Heart, Star } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { TiltGlowCard } from "@/components/motion/Motion3D";
import { Badge } from "@/components/ui/primitives";
import type { Restaurant } from "@/types";
import { cn } from "@/lib/utils";

export const RestaurantCard = memo(function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const { user, toggleFavorite } = useApp();
  const isFav = user?.favoriteRestaurants.includes(restaurant._id) ?? false;
  const priceLabel = "₹".repeat(restaurant.priceTier || 2);

  return (
    <TiltGlowCard glowTone={restaurant.isVegOnly ? "emerald" : "orange"} maxTilt={8} lift={-7} prism>
      <article className="group fh-shine-sweep relative z-10 flex h-full flex-col overflow-hidden rounded-2xl">
        <div className="relative h-48 overflow-hidden bg-cream-warm">
          <Link href={`/restaurants/${restaurant.slug}`}>
            <img
              src={restaurant.bannerImage}
              alt={restaurant.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          </Link>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-charcoal/40 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-60" />

          <div className="absolute inset-x-3 top-3 flex items-center justify-between">
            <div className="flex gap-1.5">
              {restaurant.isVegOnly && <Badge variant="veg">Pure Veg</Badge>}
              {!restaurant.isOpen && <Badge variant="dark">Closed</Badge>}
            </div>
            <button
              type="button"
              onClick={() => void toggleFavorite(restaurant._id)}
              aria-label={isFav ? `Remove ${restaurant.name} from favorites` : `Save ${restaurant.name}`}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-white/80 shadow-md backdrop-blur-md transition-all duration-200 hover:scale-110",
                isFav ? "text-orange-primary" : "text-charcoal-muted",
              )}
            >
              <Heart className={cn("h-4 w-4", isFav && "fill-current")} />
            </button>
          </div>

          <div className="fh-glass-dark absolute bottom-3 left-3 rounded-xl px-2.5 py-1 text-xs font-semibold text-white">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-orange-bright" />
              {restaurant.estimatedDeliveryTime}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <Link href={`/restaurants/${restaurant.slug}`} className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold text-charcoal transition-colors group-hover:text-orange-primary">
                {restaurant.name}
              </h3>
            </Link>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/12 px-2 py-0.5 text-xs font-bold text-veg ring-1 ring-emerald-500/20">
              <Star className="h-3.5 w-3.5 fill-current" />
              {restaurant.rating.toFixed(1)}
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-charcoal-muted">{restaurant.cuisines.join(" · ")}</p>
          <div className="mt-auto flex items-center justify-between border-t border-border-warm/70 pt-3 text-xs text-charcoal-muted">
            <span>{restaurant.city} · {priceLabel}</span>
            <span>Min order ₹{restaurant.minOrderAmount}</span>
          </div>
        </div>
      </article>
    </TiltGlowCard>
  );
});
