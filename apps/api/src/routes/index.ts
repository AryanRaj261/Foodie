import { Router } from "express";
import * as authCtrl from "../controllers/auth.controller";
import * as restaurantCtrl from "../controllers/restaurant.controller";
import * as foodCtrl from "../controllers/food.controller";
import * as cartCtrl from "../controllers/cart.controller";
import * as orderCtrl from "../controllers/order.controller";
import * as adminCtrl from "../controllers/admin.controller";
import * as featuresCtrl from "../controllers/features.controller";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { authRateLimiter, couponRateLimiter, orderRateLimiter } from "../middleware/security";
import { imageUpload, verifyUploadedImageSignature } from "../middleware/upload";
import {
  addressSchema,
  bannerSchema,
  cancelOrderSchema,
  cartAddItemSchema,
  cartCouponSchema,
  cartUpdateItemSchema,
  categorySchema,
  couponSchema,
  createOrderSchema,
  deliveryFailureSchema,
  deliveryLocationSchema,
  foodItemSchema,
  foodItemUpdateSchema,
  forgotPasswordSchema,
  loginSchema,
  manualAssignSchema,
  newsletterSchema,
  refundSchema,
  registerSchema,
  resetPasswordSchema,
  restaurantSchema,
  restaurantUpdateSchema,
  reviewSchema,
  serviceabilitySchema,
  supportTicketSchema,
  ticketReplySchema,
  updateOrderStatusSchema,
  updateProfileSchema,
  updateUserRoleSchema,
  verifyEmailSchema,
  verifyPaymentSchema,
} from "../validators/schemas";
import { asyncHandler } from "../utils/asyncHandler";
import { getDatabaseHealth } from "../config/db";
import { cache } from "../config/redis";
import { env } from "../config/env";
import { getQueueHealth } from "../services/jobQueue.service";
import { formatPrometheusMetrics, getApmMetricsSnapshot } from "../config/monitoring";
import { sendSuccess } from "../utils/response";

const router = Router();

// System health
router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    const db = getDatabaseHealth();
    const queue = db.connected ? await getQueueHealth() : { pending: 0, failed: 0, deadLetter: 0, completed: 0 };
    return sendSuccess(res, {
      status: "ok",
      service: "foodiehub-api",
      env: env.NODE_ENV,
      database: db,
      cache: cache.status(),
      queue,
      gateways: { razorpay: env.hasRazorpay, stripe: env.hasStripe, cod: true },
      timestamp: new Date().toISOString(),
    });
  }),
);

// APM & Prometheus Metrics (protected by METRICS_TOKEN or ADMIN role)
router.get(
  "/metrics",
  (req, res, next) => {
    const bearer = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7).trim() : "";
    if (env.METRICS_TOKEN && bearer && bearer === env.METRICS_TOKEN) {
      return next();
    }
    return requireAuth(req, res, (err) => {
      if (err) return next(err);
      return requireRole("ADMIN")(req, res, next);
    });
  },
  (req, res) => {
    if (req.headers.accept?.includes("text/plain") || req.query.format === "prometheus") {
      res.setHeader("Content-Type", "text/plain; version=0.0.4");
      return res.send(formatPrometheusMetrics());
    }
    return sendSuccess(res, getApmMetricsSnapshot());
  },
);

// Feature Flags
router.get("/feature-flags", optionalAuth, asyncHandler(adminCtrl.getFeatureFlags));

// Auth & account
router.post("/auth/register", authRateLimiter, validateBody(registerSchema), asyncHandler(authCtrl.register));
router.post("/auth/login", authRateLimiter, validateBody(loginSchema), asyncHandler(authCtrl.login));
router.post("/auth/logout", requireAuth, asyncHandler(authCtrl.logout));
router.post("/auth/refresh", asyncHandler(authCtrl.refresh));
router.get("/auth/me", requireAuth, asyncHandler(authCtrl.me));
router.patch("/auth/profile", requireAuth, validateBody(updateProfileSchema), asyncHandler(authCtrl.updateProfile));
router.post("/auth/verify-email", validateBody(verifyEmailSchema), asyncHandler(authCtrl.verifyEmail));
router.post("/auth/forgot-password", authRateLimiter, validateBody(forgotPasswordSchema), asyncHandler(authCtrl.forgotPassword));
router.post("/auth/reset-password", authRateLimiter, validateBody(resetPasswordSchema), asyncHandler(authCtrl.resetPassword));
router.post("/auth/favorites/:restaurantId", requireAuth, asyncHandler(authCtrl.toggleFavoriteRestaurant));
router.post("/auth/wishlist/:foodId", requireAuth, asyncHandler(authCtrl.toggleWishlistFood));
router.get("/auth/saved", requireAuth, asyncHandler(authCtrl.getSavedCollections));
router.get("/auth/export-data", requireAuth, asyncHandler(authCtrl.exportMyData));
router.delete("/auth/account", requireAuth, asyncHandler(authCtrl.deleteMyAccount));

// Public storefront content, search autocomplete & smart recommendations
router.get("/categories", asyncHandler(foodCtrl.listCategories));
router.get("/coupons", asyncHandler(adminCtrl.listActiveCoupons));
router.get("/banners", asyncHandler(adminCtrl.listBanners));
router.get("/testimonials", asyncHandler(adminCtrl.listRecentTestimonials));
router.get("/search/suggest", asyncHandler(featuresCtrl.searchSuggestions));
router.get("/recommendations", optionalAuth, asyncHandler(featuresCtrl.getSmartRecommendations));
router.post("/newsletter", validateBody(newsletterSchema), asyncHandler(adminCtrl.subscribeNewsletter));

// Restaurants (including 2dsphere geospatial nearby search)
router.get("/restaurants", asyncHandler(restaurantCtrl.listRestaurants));
router.get("/restaurants/nearby", asyncHandler(restaurantCtrl.listNearbyRestaurants));
router.get(
  "/restaurants/owner/dashboard",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  asyncHandler(restaurantCtrl.getOwnerDashboard),
);
router.get("/restaurants/:slug", asyncHandler(restaurantCtrl.getRestaurantBySlug));
router.post(
  "/restaurants",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  validateBody(restaurantSchema),
  asyncHandler(restaurantCtrl.createRestaurant),
);
router.patch(
  "/restaurants/:id",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  validateBody(restaurantUpdateSchema),
  asyncHandler(restaurantCtrl.updateRestaurant),
);

// Foods & image upload
router.get("/foods", asyncHandler(foodCtrl.listFoods));
router.get("/foods/:id", asyncHandler(foodCtrl.getFoodById));
router.post(
  "/foods",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  validateBody(foodItemSchema),
  asyncHandler(foodCtrl.createFood),
);
router.patch(
  "/foods/:id",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  validateBody(foodItemUpdateSchema),
  asyncHandler(foodCtrl.updateFood),
);
router.delete(
  "/foods/:id",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  asyncHandler(foodCtrl.deleteFood),
);
router.post(
  "/uploads/image",
  requireAuth,
  requireRole("RESTAURANT_OWNER", "ADMIN"),
  imageUpload.single("image"),
  verifyUploadedImageSignature,
  asyncHandler(foodCtrl.uploadFoodImage),
);

// Cart & Addresses
router.get("/cart", requireAuth, asyncHandler(cartCtrl.getCart));
router.post("/cart/items", requireAuth, validateBody(cartAddItemSchema), asyncHandler(cartCtrl.addCartItem));
router.patch("/cart/items/:itemId", requireAuth, validateBody(cartUpdateItemSchema), asyncHandler(cartCtrl.updateCartItem));
router.delete("/cart/items/:itemId", requireAuth, asyncHandler(cartCtrl.removeCartItem));
router.post("/cart/coupon", requireAuth, couponRateLimiter, validateBody(cartCouponSchema), asyncHandler(cartCtrl.applyCartCoupon));
router.delete("/cart", requireAuth, asyncHandler(cartCtrl.clearCart));

router.get("/addresses", requireAuth, asyncHandler(cartCtrl.listAddresses));
router.post("/addresses", requireAuth, validateBody(addressSchema), asyncHandler(cartCtrl.createAddress));
router.delete("/addresses/:id", requireAuth, asyncHandler(cartCtrl.deleteAddress));

// Orders, GST Invoices, Cancellation, Reorder, Favorites & Payments
router.get("/orders", requireAuth, asyncHandler(orderCtrl.listMyOrders));
router.post("/orders", requireAuth, orderRateLimiter, validateBody(createOrderSchema), asyncHandler(orderCtrl.createOrder));
router.get("/orders/:id", requireAuth, asyncHandler(orderCtrl.getOrderById));
router.get("/orders/:id/invoice", requireAuth, asyncHandler(featuresCtrl.getOrderInvoice));
router.post("/orders/:id/cancel", requireAuth, validateBody(cancelOrderSchema), asyncHandler(featuresCtrl.cancelOrder));
router.post("/orders/:id/reorder", requireAuth, asyncHandler(featuresCtrl.reorderOrder));
router.post("/orders/:id/favorite", requireAuth, asyncHandler(featuresCtrl.toggleFavoriteOrder));
router.patch(
  "/orders/:id/status",
  requireAuth,
  validateBody(updateOrderStatusSchema),
  asyncHandler(orderCtrl.updateOrderStatus),
);

router.post(
  "/delivery/serviceability",
  requireAuth,
  validateBody(serviceabilitySchema),
  asyncHandler(featuresCtrl.checkServiceability),
);

// Loyalty & Membership
router.get("/loyalty", requireAuth, asyncHandler(featuresCtrl.getLoyaltySummary));
router.post("/loyalty/membership", requireAuth, asyncHandler(featuresCtrl.subscribePlusMembership));

// Customer Support Tickets
router.get("/support/tickets", requireAuth, asyncHandler(featuresCtrl.listSupportTickets));
router.post("/support/tickets", requireAuth, validateBody(supportTicketSchema), asyncHandler(featuresCtrl.createSupportTicket));
router.post(
  "/support/tickets/:id/reply",
  requireAuth,
  validateBody(ticketReplySchema),
  asyncHandler(featuresCtrl.replySupportTicket),
);

router.post("/payments/create-order", requireAuth, asyncHandler(orderCtrl.createPaymentOrder));
router.post("/payments/verify", requireAuth, validateBody(verifyPaymentSchema), asyncHandler(orderCtrl.verifyPayment));
router.post("/payments/webhook/razorpay", asyncHandler(orderCtrl.razorpayWebhook));
router.post("/payments/webhook/stripe", asyncHandler(orderCtrl.stripeWebhook));

// Reviews & Notifications
router.post("/reviews", requireAuth, validateBody(reviewSchema), asyncHandler(adminCtrl.createReview));
router.get("/reviews/me", requireAuth, asyncHandler(adminCtrl.listMyReviews));
router.get("/notifications", requireAuth, asyncHandler(adminCtrl.listMyNotifications));
router.post("/notifications/read", requireAuth, asyncHandler(adminCtrl.markNotificationsRead));

// Delivery partner
router.get(
  "/delivery/dashboard",
  requireAuth,
  requireRole("DELIVERY_PARTNER", "ADMIN"),
  asyncHandler(orderCtrl.getDeliveryDashboard),
);
router.post(
  "/delivery/claim/:orderId",
  requireAuth,
  requireRole("DELIVERY_PARTNER", "ADMIN"),
  asyncHandler(orderCtrl.claimDeliveryOrder),
);
router.patch(
  "/delivery/assignments/:id",
  requireAuth,
  requireRole("DELIVERY_PARTNER", "ADMIN"),
  asyncHandler(orderCtrl.respondDeliveryAssignment),
);
router.patch(
  "/delivery/assignments/:id/location",
  requireAuth,
  requireRole("DELIVERY_PARTNER"),
  validateBody(deliveryLocationSchema),
  asyncHandler(orderCtrl.updateDeliveryLocation),
);
router.post(
  "/delivery/assignments/:id/fail",
  requireAuth,
  requireRole("DELIVERY_PARTNER", "ADMIN"),
  validateBody(deliveryFailureSchema),
  asyncHandler(orderCtrl.reportDeliveryFailure),
);

// Admin panel
router.get("/admin/overview", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.getAdminOverview));
router.patch("/admin/restaurants/:id/approval", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.approveRestaurant));
router.patch("/admin/users/:id/role", requireAuth, requireRole("ADMIN"), validateBody(updateUserRoleSchema), asyncHandler(adminCtrl.updateUserRole));
router.post("/admin/categories", requireAuth, requireRole("ADMIN"), validateBody(categorySchema), asyncHandler(adminCtrl.createCategory));
router.delete("/admin/categories/:id", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.deleteCategory));
router.post("/admin/coupons", requireAuth, requireRole("ADMIN"), validateBody(couponSchema), asyncHandler(adminCtrl.createCoupon));
router.patch("/admin/coupons/:id/toggle", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.toggleCoupon));
router.delete("/admin/coupons/:id", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.deleteCoupon));
router.post("/admin/banners", requireAuth, requireRole("ADMIN"), validateBody(bannerSchema), asyncHandler(adminCtrl.createBanner));
router.delete("/admin/banners/:id", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.deleteBanner));
router.post("/admin/payments/:id/refund", requireAuth, requireRole("ADMIN"), validateBody(refundSchema), asyncHandler(adminCtrl.refundPayment));
router.get("/admin/reconciliation", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.getReconciliationReport));
router.post(
  "/admin/orders/:id/assign-partner",
  requireAuth,
  requireRole("ADMIN"),
  validateBody(manualAssignSchema),
  asyncHandler(adminCtrl.manualAssignDeliveryPartner),
);
router.get("/admin/audit-logs", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.listAuditLogs));
router.patch("/admin/feature-flags/:key", requireAuth, requireRole("ADMIN"), asyncHandler(adminCtrl.patchFeatureFlag));

export default router;
