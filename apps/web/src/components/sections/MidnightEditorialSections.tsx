"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { type Dish, type LocatedRestaurant } from "../../lib/catalog";
import { PRESET_LOCATIONS, type UserLocation } from "../../lib/geo";
import { useTheme } from "../../providers/theme-provider";
import { MagneticButton } from "../animations/MagneticButton";
import { ScrollDepthSection, ScrollParallax } from "../animations/ScrollParallax";
import { ScrollReveal } from "../animations/ScrollReveal";
import { TiltCard } from "../animations/TiltCard";
import { money } from "../foodie/types";

const LOCALITY_META: Record<string, string> = {
  Patia: "284 kitchens",
  "Saheed Nagar": "216 kitchens",
  "Jaydev Vihar": "178 kitchens",
  Nayapalli: "164 kitchens",
  "Kharvel Nagar": "142 kitchens",
  Khandagiri: "138 kitchens",
};

const FAQ_ACCORDIONS = [
  {
    title: "Signature cuisines & favourites",
    items: ["Odia Dalma", "Chhena Poda", "Biryani", "Wood-fired Pizza", "Butter Paneer", "Momos", "Sushi Bowls", "Bakery"],
  },
  {
    title: "Top kitchens delivering right now",
    items: ["Mitti & Co.", "Luna Pizzeria", "Nori House", "Sundown Social", "Roast & Crumb", "Kalinga Spice Co."],
  },
  {
    title: "Neighbourhoods covered",
    items: ["Patia", "Saheed Nagar", "Jaydev Vihar", "Nayapalli", "Kharvel Nagar", "Khandagiri", "Infocity", "Old Town"],
  },
];

type MidnightEditorialSectionsProps = {
  restaurants: LocatedRestaurant[];
  city: string;
  stateName?: string;
  nearbyLocalities?: UserLocation[];
  onAddDish: (dish: Dish, restaurant: string) => void;
  onSelectLocality: (location: UserLocation) => void;
  onApplyCoupon: (code: string) => void;
  onSearch: (query: string) => void;
  onJumpToMenu: () => void;
};

export function MidnightEditorialSections({
  restaurants,
  city,
  stateName,
  nearbyLocalities = [],
  onAddDish,
  onSelectLocality,
  onApplyCoupon,
  onSearch,
  onJumpToMenu,
}: MidnightEditorialSectionsProps) {
  const { atmosphere } = useTheme();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const featuredKitchen = restaurants[0];
  const secondaryKitchens = restaurants.slice(1, 5);
  const allSignatureDishes = restaurants.flatMap((r) =>
    r.dishes.slice(0, 2).map((dish) => ({ dish, restaurant: r })),
  );

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Pin your doorstep",
    copy: "Use live GPS or pick a Bhubaneswar area so every ETA and delivery fee is accurate.",
    cta: "Browse menu ↓",
    action: "menu" as const,
  },
  {
    step: "02",
    title: "Build your bag in one tap",
    copy: "Mix favourites, apply FOODIE20 or NOORI150, and check out right inside the slide-over bag.",
    cta: "Claim FOODIE20 →",
    action: "coupon" as const,
  },
  {
    step: "03",
    title: "Track every minute live",
    copy: "Follow preparation, pickup, and doorstep arrival right on the same page without switching tabs.",
    cta: "See live tracker ↓",
    action: "tracking" as const,
  },
];

const GUEST_REVIEWS = [
  {
    quote: "Odia Dalma and roasted Chhena Poda tart both arrived piping hot in 22 minutes. Easily my favourite dinner app.",
    author: "Subham P.",
    area: "Patia",
    rating: "5.0",
  },
  {
    quote: "Everything is on one clean page — no endless jumping around. Applied FOODIE20 inside the bag and checked out in seconds.",
    author: "Ananya M.",
    area: "Saheed Nagar",
    rating: "4.9",
  },
  {
    quote: "The truffle mushroom pizza and chilli crisp momos hit every time. Dark mode feels like a luxury magazine.",
    author: "Rohan S.",
    area: "Jaydev Vihar",
    rating: "4.8",
  },
];

const TRUST_ITEMS = [
  "Live Bhubaneswar GPS ETAs",
  "Server-verified pricing",
  "Free delivery above ₹499",
  "Instant FOODIE20 savings",
  "Fresh Odia & global menus",
];

  return (
    <>
      {/* 0. High-Contrast Smooth Trust Marquee Ribbon */}
      <div className="mc-trust-ribbon" aria-label="Why diners choose Foodie">
        <div className="mc-trust-marquee">
          {[...TRUST_ITEMS, ...TRUST_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} aria-hidden={idx >= TRUST_ITEMS.length}>
              <i aria-hidden="true">✦</i> {item}
            </span>
          ))}
        </div>
      </div>

      {/* 0b. 3-Step High-Converting Landing Flow */}
      <section className="mc-section mc-steps-section" aria-labelledby="mc-steps-title">
        <ScrollReveal>
          <div className="mc-section-head">
            <div>
              <p className="mc-eyebrow">Simple from craving to doorstep</p>
              <h2 id="mc-steps-title">
                Dinner sorted in <em>three steps.</em>
              </h2>
            </div>
            <MagneticButton type="button" className="mc-cta-btn pro-shimmer-btn" onClick={onJumpToMenu}>
              Start ordering ↓
            </MagneticButton>
          </div>
        </ScrollReveal>

        <div className="mc-steps-grid">
          {HOW_IT_WORKS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <TiltCard className="tilt-radius-lg mc-tilt-fill" maxTilt={4}>
                <article className="mc-step-card">
                  <span className="mc-step-num">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                  <button
                    type="button"
                    className="mc-text-link"
                    onClick={() => {
                      if (item.action === "coupon") onApplyCoupon("FOODIE20");
                      else if (item.action === "tracking") {
                        document.getElementById("tracking")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      } else onJumpToMenu();
                    }}
                  >
                    {item.cta}
                  </button>
                </article>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 1. Asymmetrical Cinematic Story Split */}
      <section className="mc-section mc-story-split" aria-labelledby="mc-story-title">
        <ScrollParallax offset={28} tilt={4} className="mc-story-visual-wrap">
          <TiltCard className="mc-story-3d tilt-radius-xl" maxTilt={8}>
            <div className="mc-story-visual">
              <img src={atmosphere.image} alt={atmosphere.spotlightDish} loading="lazy" />
              <div className="mc-story-glass">
                <small>ATMOSPHERE · {atmosphere.label.toUpperCase()}</small>
                <b>{atmosphere.spotlightDish}</b>
                <span>{atmosphere.ingredientNote}</span>
              </div>
            </div>
          </TiltCard>
        </ScrollParallax>

        <ScrollDepthSection className="mc-story-copy">
          <p className="mc-eyebrow">The Midnight Citrus Table</p>
          <h2 id="mc-story-title">
            Crafted like cinema.
            <br />
            <em>Delivered with warmth.</em>
          </h2>
          <p>
            Every dish on Foodie is sourced from curated {city} kitchens — from heirloom Odia Dalma and roasted
            Chhena Poda tarts to blistered sourdough pies and flame-charred classics. Switch food atmospheres above
            and watch the entire experience respond.
          </p>
          <div className="mc-story-metrics">
            <div>
              <b>24 min</b>
              <span>Avg local ETA</span>
            </div>
            <div>
              <b>4.8 ★</b>
              <span>Guest rating</span>
            </div>
            <div>
              <b>6</b>
              <span>Curated kitchens</span>
            </div>
          </div>
          <MagneticButton className="mc-cta-btn pro-shimmer-btn" onClick={onJumpToMenu}>
            Jump to full menu ↓
          </MagneticButton>
        </ScrollDepthSection>
      </section>

      {/* 2. Interactive Signature Dishes Carousel */}
      <section className="mc-section mc-carousel-section" aria-labelledby="mc-carousel-title">
        <ScrollReveal>
          <div className="mc-section-head">
            <div>
              <p className="mc-eyebrow">Curated plates</p>
              <h2 id="mc-carousel-title">
                Signature bites <em>in motion</em>
              </h2>
            </div>
            <button type="button" className="mc-text-link" onClick={onJumpToMenu}>
              Full menu ↓
            </button>
          </div>
        </ScrollReveal>

        <div className="mc-dish-carousel">
          {allSignatureDishes.map(({ dish, restaurant }, index) => (
            <motion.div
              key={dish.id}
              className="mc-carousel-slot"
              initial={{ opacity: 0, y: 24, rotateX: 8 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", stiffness: 220, damping: 22, delay: index * 0.04 }}
              style={{ transformPerspective: 1000 }}
            >
              <TiltCard className="mc-carousel-tilt tilt-radius-lg" maxTilt={7}>
                <article className="mc-carousel-card">
                  <div className="mc-carousel-img">
                    <img src={dish.image} alt={dish.name} loading="lazy" />
                    <span className={dish.veg ? "mc-diet veg" : "mc-diet nonveg"}>
                      {dish.veg ? "VEG" : "NON-VEG"}
                    </span>
                  </div>
                  <div className="mc-carousel-body">
                    <small>{restaurant.name} · {restaurant.distanceKm} km</small>
                    <h3>{dish.name}</h3>
                    <p>{dish.description}</p>
                    <div className="mc-carousel-foot">
                      <b>{money(dish.price)}</b>
                      <button
                        type="button"
                        disabled={!restaurant.deliverable}
                        onClick={() => onAddDish(dish, restaurant.name)}
                      >
                        {restaurant.deliverable ? "Add +" : "Too far"}
                      </button>
                    </div>
                  </div>
                </article>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. Editorial Restaurant Bento Grid */}
      {featuredKitchen && (
        <section className="mc-section mc-bento-section" aria-labelledby="mc-bento-title">
          <ScrollReveal>
            <div className="mc-section-head">
              <div>
                <p className="mc-eyebrow">Editorial shortlist</p>
                <h2 id="mc-bento-title">
                  {city}&apos;s finest <em>kitchens</em>
                </h2>
              </div>
              <button type="button" className="mc-text-link" onClick={onJumpToMenu}>
                Browse inline menus ↓
              </button>
            </div>
          </ScrollReveal>

          <div className="mc-bento-grid">
            <TiltCard className="mc-bento-lead-wrap tilt-radius-md" maxTilt={5}>
              <button
                type="button"
                onClick={() => onSearch(featuredKitchen.name)}
                className="mc-bento-card lead"
                style={{ backgroundImage: `url(${featuredKitchen.image})`, textAlign: "left" }}
              >
                <div className="mc-bento-overlay">
                  <span className="mc-bento-offer">{featuredKitchen.offer}</span>
                  <h3>{featuredKitchen.name}</h3>
                  <p>{featuredKitchen.cuisine}</p>
                  <small>
                    ★ {featuredKitchen.rating} · {featuredKitchen.area} · {featuredKitchen.distanceKm} km · {featuredKitchen.deliverable ? featuredKitchen.time : "Out of range"}
                  </small>
                </div>
              </button>
            </TiltCard>

            <div className="mc-bento-side">
              {secondaryKitchens.map((kitchen) => (
                <TiltCard key={kitchen.id} className="tilt-radius-md" maxTilt={5}>
                  <button
                    type="button"
                    onClick={() => onSearch(kitchen.name)}
                    className="mc-bento-card compact"
                    style={{ backgroundImage: `url(${kitchen.image})`, textAlign: "left" }}
                  >
                    <div className="mc-bento-overlay">
                      <span className="mc-bento-offer">{kitchen.offer}</span>
                      <h3>{kitchen.name}</h3>
                      <small>★ {kitchen.rating} · {kitchen.area} · {kitchen.time}</small>
                    </div>
                  </button>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3b. Guest Proof & Reviews Strip */}
      <section className="mc-section mc-reviews-section" aria-labelledby="mc-reviews-title">
        <ScrollReveal>
          <div className="mc-section-head">
            <div>
              <p className="mc-eyebrow">Loved across {city}</p>
              <h2 id="mc-reviews-title">
                What diners <em>keep saying.</em>
              </h2>
            </div>
            <span className="mc-rating-pill">★ 4.8 average · Demo reviews</span>
          </div>
        </ScrollReveal>
        <div className="mc-reviews-grid">
          {GUEST_REVIEWS.map((review, idx) => (
            <motion.div
              key={review.author}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <TiltCard className="tilt-radius-lg mc-tilt-fill" maxTilt={3.5}>
                <article className="mc-review-card">
                  <div className="mc-review-stars" aria-label={`Rated ${review.rating} out of 5`}>
                    ★★★★★ <span>{review.rating}</span>
                  </div>
                  <p>“{review.quote}”</p>
                  <div className="mc-review-meta">
                    <b>{review.author}</b>
                    <small>{review.area}, {city}</small>
                  </div>
                </article>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. Premium Full-Width Promotional Banner */}
      <section className="mc-section mc-promo-wrap" id="offers" aria-label="Exclusive offers">
        <ScrollDepthSection>
          <TiltCard className="tilt-radius-xl" maxTilt={2.2}>
            <div className="mc-promo-banner">
            <div className="mc-promo-copy">
              <p className="mc-eyebrow">Evening Citrus Privileges</p>
              <h2>
                Instant savings on <em>every craving.</em>
              </h2>
              <p>
                Tap a code to apply it straight to your bag — plus automatic free delivery on orders above ₹499.
              </p>
            </div>
            <div className="mc-promo-cards">
              <div className="mc-promo-glass">
                <span>FOODIE20</span>
                <b>20% off up to ₹120</b>
                <button type="button" onClick={() => onApplyCoupon("FOODIE20")}>
                  Apply code →
                </button>
              </div>
              <div className="mc-promo-glass">
                <span>NOORI150</span>
                <b>Flat ₹150 off above ₹500</b>
                <button type="button" onClick={() => onApplyCoupon("NOORI150")}>
                  Apply code →
                </button>
              </div>
            </div>
            </div>
          </TiltCard>
        </ScrollDepthSection>
      </section>

      {/* 5. Dynamic Nearby Localities & Explore Accordions */}
      <section className="mc-section mc-localities-section" aria-labelledby="mc-loc-title">
        <ScrollReveal>
          <h2 id="mc-loc-title">
            {nearbyLocalities.length > 0 ? (
              <>
                Nearby localities in <em>{[city, stateName && stateName !== city ? stateName : ""].filter(Boolean).join(", ")}</em>
              </>
            ) : city.toLowerCase().includes("bhubaneswar") ? (
              <>
                Delivering across <em>{city}</em>
              </>
            ) : (
              <>
                Near <em>{city}</em> · demo hubs
              </>
            )}
          </h2>
        </ScrollReveal>
        <div className="mc-loc-pills">
          {(nearbyLocalities.length > 0 ? nearbyLocalities : PRESET_LOCATIONS).map((loc, idx) => (
            <motion.button
              key={`${loc.label}-${idx}`}
              type="button"
              onClick={() => {
                onSelectLocality(loc);
                onJumpToMenu();
              }}
              whileHover={{ y: -3, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
            >
              <b>{loc.label}</b>
              <small>
                {loc.distanceKm !== undefined
                  ? `${loc.distanceKm} km away${loc.city ? ` · ${loc.city}` : loc.state ? ` · ${loc.state}` : ""}`
                  : (LOCALITY_META[loc.label] ?? "Tap to switch")}
              </small>
            </motion.button>
          ))}
        </div>

        <div className="zm-accordion-list" style={{ marginTop: 32 }}>
          {FAQ_ACCORDIONS.map((acc, index) => {
            const isOpen = openIndex === index;
            return (
              <div className={isOpen ? "zm-accordion open" : "zm-accordion"} key={acc.title}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                >
                  <span>{acc.title}</span>
                  <motion.i animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.22 }}>
                    ⌄
                  </motion.i>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="zm-accordion-body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24 }}
                    >
                      {acc.items.map((item) => (
                        <button type="button" key={item} onClick={() => onSearch(item)}>
                          {item}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
