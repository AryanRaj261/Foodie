import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VegIndicator } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/states";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { FoodCard } from "@/components/home/FoodCard";
import { RestaurantCard } from "@/components/home/RestaurantCard";
import type { FoodItem, Restaurant } from "@/types";

const addToCartMock = vi.fn().mockResolvedValue(undefined);
const toggleWishlistMock = vi.fn().mockResolvedValue(undefined);
const toggleFavoriteMock = vi.fn().mockResolvedValue(undefined);
const toggleThemeMock = vi.fn();
const setThemeMock = vi.fn();

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/providers/AppProvider", () => ({
  useApp: () => ({
    user: {
      id: "u1",
      name: "Aryan Raj",
      email: "customer@foodiehub.dev",
      role: "CUSTOMER",
      isEmailVerified: true,
      favoriteRestaurants: ["r1"],
      wishlistFoods: [],
    },
    addToCart: addToCartMock,
    toggleWishlist: toggleWishlistMock,
    toggleFavorite: toggleFavoriteMock,
    theme: "light",
    resolvedTheme: "light",
    toggleTheme: toggleThemeMock,
    setTheme: setThemeMock,
  }),
}));

const sampleRestaurant: Restaurant = {
  _id: "r1",
  ownerId: "o1",
  name: "Saffron & Ember",
  slug: "saffron-and-ember",
  description: "Modern charcoal-smoked North Indian kitchen",
  cuisines: ["Indian", "Biryani"],
  bannerImage: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800",
  address: "100 Feet Road, Indiranagar",
  city: "Bengaluru",
  phone: "+91 80 4123 1100",
  rating: 4.8,
  reviewCount: 248,
  estimatedDeliveryTime: "22-30 min",
  minOrderAmount: 199,
  deliveryFee: 39,
  priceTier: 2,
  isVegOnly: false,
  isOpen: true,
  isFeatured: true,
  approvalStatus: "APPROVED",
};

const sampleFood: FoodItem = {
  _id: "f1",
  restaurantId: sampleRestaurant,
  categoryId: "c1",
  name: "Charcoal Smoked Butter Paneer",
  slug: "charcoal-smoked-butter-paneer",
  description: "Tandoor-charred cottage cheese simmered in heirloom tomato makhani.",
  ingredients: ["Paneer", "Tomatoes"],
  price: 349,
  compareAtPrice: 399,
  images: ["https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800"],
  isVeg: true,
  isAvailable: true,
  isBestSeller: true,
  isRecommended: true,
  spiceLevel: "MEDIUM",
  preparationTime: 22,
  rating: 4.9,
  reviewCount: 112,
  addons: [{ name: "Garlic Naan", price: 95 }],
};

describe("FoodieHub UI Components", () => {
  it("renders Button and triggers click handler", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Order Now</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Order Now" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders Veg and Non-Veg indicators accessibly", () => {
    const { rerender } = render(<VegIndicator isVeg={true} showLabel />);
    expect(screen.getByLabelText("Vegetarian")).toBeInTheDocument();
    expect(screen.getByText("Pure Veg")).toBeInTheDocument();
    rerender(<VegIndicator isVeg={false} showLabel />);
    expect(screen.getByLabelText("Non-vegetarian")).toBeInTheDocument();
    expect(screen.getByText("Non-Veg")).toBeInTheDocument();
  });

  it("renders FoodCard details and invokes addToCart & wishlist callbacks", () => {
    render(<FoodCard food={sampleFood} />);
    expect(screen.getByText("Charcoal Smoked Butter Paneer")).toBeInTheDocument();
    expect(screen.getByText("Saffron & Ember")).toBeInTheDocument();
    expect(screen.getByText("Bestseller")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /add/i }));
    expect(addToCartMock).toHaveBeenCalledWith("f1", 1);

    fireEvent.click(screen.getByRole("button", { name: /save charcoal smoked butter paneer to wishlist/i }));
    expect(toggleWishlistMock).toHaveBeenCalledWith("f1");
  });

  it("renders RestaurantCard rating, delivery ETA, and favorite toggle", () => {
    render(<RestaurantCard restaurant={sampleRestaurant} />);
    expect(screen.getByText("Saffron & Ember")).toBeInTheDocument();
    expect(screen.getByText("4.8")).toBeInTheDocument();
    expect(screen.getByText("22-30 min")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /remove saffron & ember from favorites/i }));
    expect(toggleFavoriteMock).toHaveBeenCalledWith("r1");
  });

  it("renders polished EmptyState with action callback", () => {
    const onReset = vi.fn();
    render(
      <EmptyState
        icon={ShoppingBag}
        eyebrow="Menu Explorer"
        title="No dishes match your filters"
        description="Try clearing a filter."
        action={{ label: "Clear Filters", onClick: onReset }}
      />,
    );
    expect(screen.getByText("No dishes match your filters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("renders ThemeToggle pill & segmented Light/Dark/System controls", () => {
    const { rerender } = render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("switch", { name: /switch to dark mode/i }));
    expect(toggleThemeMock).toHaveBeenCalledTimes(1);

    rerender(<ThemeToggle variant="segmented" />);
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(setThemeMock).toHaveBeenCalledWith("dark");
    fireEvent.click(screen.getByRole("radio", { name: "System" }));
    expect(setThemeMock).toHaveBeenCalledWith("system");
  });
});
