export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "FoodieHub API",
    version: "1.0.0",
    description:
      "Production-grade REST & Socket.IO API for FoodieHub — full-stack food ordering, restaurant management, delivery partner operations, and admin analytics.",
  },
  servers: [{ url: "/api/v1", description: "API v1" }],
  components: {
    securitySchemes: {
      cookieAuth: { type: "apiKey", in: "cookie", name: "fh_access_token" },
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/health": { get: { summary: "Health check (DB + cache status)", tags: ["System"], responses: { "200": { description: "Healthy" } } } },
    "/auth/register": { post: { summary: "Register user (customer, restaurant owner, delivery partner)", tags: ["Auth"], responses: { "201": { description: "Created" } } } },
    "/auth/login": { post: { summary: "Login with HttpOnly JWT cookies", tags: ["Auth"], responses: { "200": { description: "Authenticated" } } } },
    "/auth/logout": { post: { summary: "Clear auth cookies and revoke session", tags: ["Auth"], responses: { "200": { description: "Logged out" } } } },
    "/auth/me": { get: { summary: "Get current authenticated profile", tags: ["Auth"], responses: { "200": { description: "Profile" } } } },
    "/auth/verify-email": { post: { summary: "Verify email token", tags: ["Auth"], responses: { "200": { description: "Verified" } } } },
    "/auth/forgot-password": { post: { summary: "Generate password reset token", tags: ["Auth"], responses: { "200": { description: "Token issued" } } } },
    "/auth/reset-password": { post: { summary: "Reset password with token", tags: ["Auth"], responses: { "200": { description: "Password updated" } } } },
    "/restaurants": {
      get: { summary: "List approved restaurants with search, filters, sorting, and pagination", tags: ["Restaurants"], responses: { "200": { description: "Paginated restaurants" } } },
      post: { summary: "Register a restaurant (RESTAURANT_OWNER / ADMIN)", tags: ["Restaurants"], responses: { "201": { description: "Restaurant created" } } },
    },
    "/restaurants/{slug}": { get: { summary: "Get restaurant details, categories, menu, and reviews", tags: ["Restaurants"], responses: { "200": { description: "Restaurant detail" } } } },
    "/foods": {
      get: { summary: "List foods (best-sellers, recommended, filtered)", tags: ["Foods"], responses: { "200": { description: "Paginated foods" } } },
      post: { summary: "Create food item (RESTAURANT_OWNER / ADMIN)", tags: ["Foods"], responses: { "201": { description: "Created" } } },
    },
    "/foods/{id}": {
      get: { summary: "Get food details and related items", tags: ["Foods"], responses: { "200": { description: "Food detail" } } },
      patch: { summary: "Update food item", tags: ["Foods"], responses: { "200": { description: "Updated" } } },
      delete: { summary: "Delete food item", tags: ["Foods"], responses: { "200": { description: "Deleted" } } },
    },
    "/categories": { get: { summary: "List active food categories", tags: ["Categories"], responses: { "200": { description: "Categories" } } } },
    "/cart": {
      get: { summary: "Get authenticated customer cart with live totals", tags: ["Cart"], responses: { "200": { description: "Cart" } } },
      delete: { summary: "Clear cart", tags: ["Cart"], responses: { "200": { description: "Cleared" } } },
    },
    "/cart/items": { post: { summary: "Add item to cart", tags: ["Cart"], responses: { "200": { description: "Updated cart" } } } },
    "/addresses": {
      get: { summary: "List saved addresses", tags: ["Addresses"], responses: { "200": { description: "Addresses" } } },
      post: { summary: "Add new address", tags: ["Addresses"], responses: { "201": { description: "Created" } } },
    },
    "/orders": {
      get: { summary: "Get current user's orders", tags: ["Orders"], responses: { "200": { description: "Orders" } } },
      post: { summary: "Create idempotent order with server-authoritative pricing", tags: ["Orders"], responses: { "201": { description: "Order created" } } },
    },
    "/orders/{id}": { get: { summary: "Get order details & live timeline", tags: ["Orders"], responses: { "200": { description: "Order detail" } } } },
    "/payments/create-order": { post: { summary: "Create Razorpay/Stripe gateway order for a pending order", tags: ["Payments"], responses: { "200": { description: "Payment order" } } } },
    "/payments/verify": { post: { summary: "Verify Razorpay payment signature server-side", tags: ["Payments"], responses: { "200": { description: "Verified" } } } },
    "/payments/webhook/razorpay": { post: { summary: "Razorpay signed webhook handler", tags: ["Payments"], responses: { "200": { description: "Processed" } } } },
    "/delivery/assignments": { get: { summary: "List delivery partner assignments & earnings", tags: ["Delivery"], responses: { "200": { description: "Assignments" } } } },
    "/admin/overview": { get: { summary: "Admin KPI overview and revenue analytics", tags: ["Admin"], responses: { "200": { description: "Analytics" } } } },
  },
};
