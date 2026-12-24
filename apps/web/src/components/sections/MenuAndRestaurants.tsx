"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type Dish,
  type LocatedRestaurant,
} from "../../lib/catalog";
import { useCartStore } from "../../stores/cart.store";
import { useFavouritesStore } from "../../stores/favourites.store";
import { money } from "../foodie/types";

type MenuAndRestaurantsProps = {
  restaurants: LocatedRestaurant[];
  locationArea: string;
  onAddDish: (dish: Dish, restaurant: string) => void;
  onOpenLocation: () => void;
  onOpenBag: () => void;
  externalSearch?: string;
  externalSearchKey?: number;
};

type DietFilter = "all" | "veg" | "nonveg";

const QUICK_TAGS = ["All", "Bestseller", "Spicy", "Indian", "Pizza", "Bowls", "Desserts"] as const;

export function MenuAndRestaurants({
  restaurants,
  locationArea,
  onAddDish,
  onOpenLocation,
  onOpenBag,
  externalSearch,
  externalSearchKey,
}: MenuAndRestaurantsProps) {
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [diet, setDiet] = useState<DietFilter>("all");
  const [tag, setTag] = useState<(typeof QUICK_TAGS)[number]>("All");
  const [prevExternalKey, setPrevExternalKey] = useState(externalSearchKey ?? 0);

  if (externalSearchKey !== undefined && externalSearchKey !== 0 && externalSearchKey !== prevExternalKey) {
    setPrevExternalKey(externalSearchKey);
    setSearch(externalSearch ?? "");
    setSelectedRestaurantId("all");
    setDiet("all");
    setTag("All");
  }

  const cartItems = useCartStore((s) => s.items);
  const changeQty = useCartStore((s) => s.changeQty);
  const favIds = useFavouritesStore((s) => s.ids);
  const hydrateFavs = useFavouritesStore((s) => s.hydrate);
  const toggleFav = useFavouritesStore((s) => s.toggle);

  useEffect(() => {
    hydrateFavs();
  }, [hydrateFavs]);

  const qtyByDishId = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cartItems) map.set(item.id, item.qty);
    return map;
  }, [cartItems]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurants
      .filter((r) => selectedRestaurantId === "all" || r.id === selectedRestaurantId)
      .map((restaurant) => {
        const dishes = restaurant.dishes.filter((dish) => {
          if (diet === "veg" && !dish.veg) return false;
          if (diet === "nonveg" && dish.veg) return false;
          if (q) {
            const hay = `${dish.name} ${dish.description} ${dish.tag} ${restaurant.name} ${restaurant.cuisine} ${restaurant.area}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          if (tag !== "All") {
            const hay = `${dish.name} ${dish.tag} ${dish.description} ${restaurant.cuisine}`.toLowerCase();
            if (tag === "Bowls") {
              if (!hay.includes("bowl") && !hay.includes("biryani")) return false;
            } else if (tag === "Desserts") {
              if (restaurant.id !== 5 && !hay.includes("tart") && !hay.includes("croissant") && !hay.includes("dessert")) return false;
            } else if (!hay.includes(tag.toLowerCase())) {
              return false;
            }
          }
          return true;
        });
        return { restaurant, dishes };
      })
      .filter((group) => group.dishes.length > 0);
  }, [restaurants, selectedRestaurantId, search, diet, tag]);

  const totalDishes = filteredGroups.reduce((sum, g) => sum + g.dishes.length, 0);
  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const deliverableCount = restaurants.filter((r) => r.deliverable).length;
  const nearestRestaurant = restaurants.reduce<LocatedRestaurant | undefined>(
    (best, current) => (!best || current.distanceKm < best.distanceKm ? current : best),
    undefined,
  );

  return (
    <section className="unified-menu-section" id="menu" aria-labelledby="unified-menu-title">
      <div className="unified-menu-head">
        <div>
          <p className="eyebrow">
            Full menu · {locationArea}
            {nearestRestaurant ? ` · ${deliverableCount}/${restaurants.length} delivering · nearest ${nearestRestaurant.distanceKm} km` : ""}
          </p>
          <h2 id="unified-menu-title">
            Browse every dish.<br />
            <em>Order in one tap.</em>
          </h2>
        </div>
        <div className="unified-head-actions">
          <button type="button" className="outline-button" onClick={onOpenLocation}>
            ⌖ {locationArea}
          </button>
          {cartCount > 0 && (
            <button type="button" className="ink-button" onClick={onOpenBag}>
              View bag ({cartCount}) →
            </button>
          )}
        </div>
      </div>

      {deliverableCount === 0 && nearestRestaurant && (
        <div className="tools-notice" role="status" style={{ maxWidth: "100%", marginBottom: 20, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span>
            No dishes found within the current search radius around <b>{locationArea}</b> (nearest is <b>{nearestRestaurant.distanceKm} km</b> away).
          </span>
          <button type="button" className="outline-button" onClick={onOpenLocation}>
            Adjust search radius →
          </button>
        </div>
      )}

      {/* Sticky Easy-Navigation Control Bar */}
      <div className="menu-nav-sticky">
        <div className="menu-search-row">
          <div className="menu-search-input">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && search) setSearch("");
              }}
              placeholder="Search dishes (paneer, pizza, biryani, tofu…) or kitchen…"
              aria-label="Search dishes and restaurants"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                ×
              </button>
            )}
          </div>
          <div className="diet-segmented" role="group" aria-label="Dietary filter">
            <button
              type="button"
              className={diet === "all" ? "active" : undefined}
              aria-pressed={diet === "all"}
              onClick={() => setDiet("all")}
            >
              All
            </button>
            <button
              type="button"
              className={diet === "veg" ? "active veg" : "veg"}
              aria-pressed={diet === "veg"}
              onClick={() => setDiet("veg")}
            >
              ● Veg
            </button>
            <button
              type="button"
              className={diet === "nonveg" ? "active nonveg" : "nonveg"}
              aria-pressed={diet === "nonveg"}
              onClick={() => setDiet("nonveg")}
            >
              ● Non-veg
            </button>
          </div>
        </div>

        {/* Restaurant Quick-Jump Tabs */}
        <div className="kitchen-jump-rail" role="tablist" aria-label="Filter by restaurant">
          <button
            type="button"
            role="tab"
            aria-selected={selectedRestaurantId === "all"}
            className={selectedRestaurantId === "all" ? "active" : undefined}
            onClick={() => setSelectedRestaurantId("all")}
          >
            <b>All kitchens</b>
            <small>{restaurants.length} nearby</small>
          </button>
          {restaurants.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={selectedRestaurantId === r.id}
              className={selectedRestaurantId === r.id ? "active" : undefined}
              onClick={() => setSelectedRestaurantId(r.id)}
            >
              <b>{r.name}</b>
              <small>
                ★ {r.rating} · {r.distanceKm} km
              </small>
            </button>
          ))}
        </div>

        {/* Quick Craving Chips */}
        <div className="quick-tag-row">
          <div className="quick-tag-chips">
            {QUICK_TAGS.map((item) => (
              <button
                key={item}
                type="button"
                className={tag === item ? "active" : undefined}
                aria-pressed={tag === item}
                onClick={() => setTag(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <span className="menu-count-badge">
            {totalDishes} dish{totalDishes === 1 ? "" : "es"} · {filteredGroups.length} kitchen{filteredGroups.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Grouped Restaurant + Full Menu Cards */}
      {filteredGroups.length > 0 ? (
        <div className="restaurant-menu-groups">
          {filteredGroups.map(({ restaurant, dishes }) => {
            const isFav = favIds.includes(restaurant.id);
            return (
              <article className="restaurant-menu-block" key={restaurant.id} id={`kitchen-${restaurant.id}`}>
                <header className="rmb-header">
                  <img src={restaurant.image} alt={restaurant.name} className="rmb-thumb" loading="lazy" />
                  <div className="rmb-info">
                    <div className="rmb-title-row">
                      <h3>{restaurant.name}</h3>
                      <span className="rating">★ {restaurant.rating}</span>
                      <span className="rmb-offer">{restaurant.offer}</span>
                    </div>
                    <p>
                      {restaurant.cuisine} · {restaurant.area} · {restaurant.distanceKm} km ·{" "}
                      {restaurant.deliverable ? restaurant.time : "Outside delivery radius"}
                    </p>
                  </div>
                  <div className="rmb-actions">
                    <button
                      type="button"
                      className={isFav ? "rmb-fav active" : "rmb-fav"}
                      aria-pressed={isFav}
                      aria-label={isFav ? `Remove ${restaurant.name} from favourites` : `Save ${restaurant.name}`}
                      onClick={() => toggleFav(restaurant.id)}
                    >
                      {isFav ? "♥" : "♡"}
                    </button>
                  </div>
                </header>

                <div className="rmb-dish-grid">
                  {dishes.map((dish) => {
                    const qty = qtyByDishId.get(dish.id) ?? 0;
                    return (
                      <div className={restaurant.deliverable ? "rmb-dish-card" : "rmb-dish-card out"} key={dish.id}>
                        <div className="rmb-dish-copy">
                          <div className="rmb-dish-badges">
                            <span className={dish.veg ? "diet-pill veg" : "diet-pill nonveg"}>
                              {dish.veg ? "● VEG" : "● NON-VEG"}
                            </span>
                            <small>{dish.tag}</small>
                          </div>
                          <h4>{dish.name}</h4>
                          <p>{dish.description}</p>
                          <div className="rmb-dish-bottom">
                            <b>{money(dish.price)}</b>
                            {!restaurant.deliverable ? (
                              <button type="button" className="rmb-add-btn" disabled>
                                Too far
                              </button>
                            ) : qty > 0 ? (
                              <div className="rmb-stepper" aria-label={`Quantity for ${dish.name}`}>
                                <button type="button" onClick={() => changeQty(dish.id, -1)} aria-label="Decrease">
                                  −
                                </button>
                                <span>{qty}</span>
                                <button type="button" onClick={() => onAddDish(dish, restaurant.name)} aria-label="Increase">
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="rmb-add-btn"
                                onClick={() => onAddDish(dish, restaurant.name)}
                              >
                                Add +
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="rmb-dish-photo">
                          <img src={dish.image} alt={dish.name} loading="lazy" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <span>⌕</span>
          <h2>No dishes match your filters</h2>
          <p>Try clearing the search, switching dietary preference, or selecting All kitchens.</p>
          <button
            type="button"
            className="ink-button"
            onClick={() => {
              setSelectedRestaurantId("all");
              setSearch("");
              setDiet("all");
              setTag("All");
            }}
          >
            Show all restaurants & dishes
          </button>
        </div>
      )}
    </section>
  );
}
