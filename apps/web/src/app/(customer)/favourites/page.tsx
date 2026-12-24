"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AppHeader } from "../../../components/AppHeader";
import { RESTAURANTS } from "../../../lib/catalog";
import { useFavouritesStore } from "../../../stores/favourites.store";

export default function FavouritesPage() {
  const { ids, hydrated, hydrate, toggle } = useFavouritesStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const saved = RESTAURANTS.filter((r) => ids.includes(r.id));

  return (
    <div className="subpage-shell">
      <AppHeader />
      <main className="subpage-wrap">
        <header className="subpage-head">
          <div>
            <p className="eyebrow">Your shortlist</p>
            <h1>Favourites</h1>
            <p>Kitchens you saved for quick repeat ordering.</p>
          </div>
          <Link href="/#menu" className="outline-button" style={{ textDecoration: "none" }}>
            Browse menu →
          </Link>
        </header>

        {!hydrated ? (
          <p>Loading favourites…</p>
        ) : saved.length === 0 ? (
          <div className="empty">
            <span>♡</span>
            <h2>No saved kitchens yet</h2>
            <p>Tap the heart icon on any restaurant card to keep it right here.</p>
            <Link href="/#menu" className="ink-button" style={{ textDecoration: "none", display: "inline-block" }}>
              Browse menu →
            </Link>
          </div>
        ) : (
          <div className="subpage-grid">
            {saved.map((restaurant) => (
              <Link
                key={restaurant.id}
                href="/#menu"
                className="subpage-card"
              >
                <div className="subpage-card-img">
                  <img src={restaurant.image} alt={restaurant.name} />
                  <button
                    type="button"
                    aria-label={`Remove ${restaurant.name} from favourites`}
                    className="fav-active"
                    style={{
                      position: "absolute",
                      right: 12,
                      top: 12,
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      fontSize: 17,
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggle(restaurant.id);
                    }}
                  >
                    ♥
                  </button>
                </div>
                <div className="subpage-card-body">
                  <div className="subpage-card-top">
                    <h2>{restaurant.name}</h2>
                    <span className="rating">★ {restaurant.rating}</span>
                  </div>
                  <p>{restaurant.cuisine}</p>
                  <div className="subpage-card-meta">
                    <span>{restaurant.area}</span>
                    <span>·</span>
                    <span>{restaurant.time}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
