import { expect, test } from "@playwright/test";

test.describe("FoodieHub End-to-End Journeys", () => {
  test("homepage loads hero, categories, restaurants, and best-selling dishes", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("FoodieHub")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Your Favourite Food/i })).toBeVisible();
    await expect(page.getByText("Popular food categories")).toBeVisible();
    await expect(page.getByText("Featured restaurants")).toBeVisible();
  });

  test("customer can browse restaurants, sign in, add to cart, and place a COD order", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/Email address/i).fill("customer@foodiehub.dev");
    await page.getByLabel(/Password/i).fill("Password@123");
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/restaurants");
    await expect(page.getByText("Saffron & Ember")).toBeVisible();
    await page.getByText("Saffron & Ember").first().click();
    await expect(page).toHaveURL(/\/restaurants\/saffron-and-ember/);

    await page.getByRole("button", { name: /^Add$/i }).first().click();
    await page.goto("/cart");
    await expect(page.getByText(/Order Summary/i)).toBeVisible();

    await page.goto("/checkout");
    await page.getByRole("button", { name: /Place COD Order/i }).click();
    await expect(page).toHaveURL(/\/orders\//);
    await expect(page.getByText(/Live Order Tracking/i)).toBeVisible();
  });

  test("restaurant owner can access kitchen dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/Email address/i).fill("owner@foodiehub.dev");
    await page.getByLabel(/Password/i).fill("Password@123");
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/restaurant-dashboard/);
    await expect(page.getByText(/Kitchen & Revenue Dashboard/i)).toBeVisible();
  });

  test("delivery partner can access delivery dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/Email address/i).fill("rider@foodiehub.dev");
    await page.getByLabel(/Password/i).fill("Password@123");
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/delivery/);
    await expect(page.getByText(/Delivery Partner Portal/i)).toBeVisible();
  });

  test("admin can access administration console", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/Email address/i).fill("admin@foodiehub.dev");
    await page.getByLabel(/Password/i).fill("Password@123");
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText(/Admin Control Center/i)).toBeVisible();
  });
});
