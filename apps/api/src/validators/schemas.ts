import { z } from "zod";
import { USER_ROLES } from "../models/User";
import { ORDER_STATUSES, PAYMENT_METHODS } from "../models/Order";
import { TICKET_CATEGORIES, TICKET_STATUSES } from "../models/SupportTicket";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  password: z.string().min(8).max(100),
  phone: z.string().trim().min(7).max(20).optional(),
  role: z.enum(["CUSTOMER", "RESTAURANT_OWNER", "DELIVERY_PARTNER"]).default("CUSTOMER"),
  vehicleType: z.enum(["BIKE", "SCOOTER", "BICYCLE", "CAR"]).optional(),
  vehicleNumber: z.string().trim().max(30).optional(),
  city: z.string().trim().max(80).optional(),
  referralCode: z.string().trim().max(24).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16),
  password: z.string().min(8).max(100),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(16),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  avatar: z.string().url().optional().or(z.literal("")),
  preferredLanguage: z.enum(["en", "hi", "od", "kn"]).optional(),
  notificationPreferences: z
    .object({
      orderUpdates: z.boolean().optional(),
      promotions: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
      pushNotifications: z.boolean().optional(),
    })
    .optional(),
  deliveryProfile: z
    .object({
      vehicleType: z.enum(["BIKE", "SCOOTER", "BICYCLE", "CAR"]).optional(),
      vehicleNumber: z.string().trim().max(30).optional(),
      isAvailable: z.boolean().optional(),
      city: z.string().trim().max(80).optional(),
    })
    .optional(),
});

export const restaurantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(800),
  cuisines: z.array(z.string().trim().min(1)).min(1).max(8),
  bannerImage: z.string().min(1),
  logoImage: z.string().optional(),
  address: z.string().trim().min(5).max(240),
  city: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(20),
  estimatedDeliveryTime: z.string().trim().max(40).default("25-35 min"),
  minOrderAmount: z.coerce.number().min(0).default(149),
  deliveryFee: z.coerce.number().min(0).default(39),
  priceTier: z.coerce.number().int().min(1).max(3).default(2),
  isVegOnly: z.boolean().default(false),
  isOpen: z.boolean().default(true),
});

export const restaurantUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(800).optional(),
  cuisines: z.array(z.string().trim().min(1)).min(1).max(8).optional(),
  bannerImage: z.string().min(1).optional(),
  logoImage: z.string().optional(),
  address: z.string().trim().min(5).max(240).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  estimatedDeliveryTime: z.string().trim().max(40).optional(),
  minOrderAmount: z.coerce.number().min(0).optional(),
  deliveryFee: z.coerce.number().min(0).optional(),
  priceTier: z.coerce.number().int().min(1).max(3).optional(),
  isVegOnly: z.boolean().optional(),
  isOpen: z.boolean().optional(),
  deliveryRadiusKm: z.coerce.number().min(1).max(50).optional(),
  serviceablePostalCodes: z.array(z.string().trim().min(3)).optional(),
  gstin: z.string().trim().max(20).optional(),
  operatingHours: z
    .array(
      z.object({
        day: z.coerce.number().int().min(0).max(6),
        open: z.string().regex(/^\d{2}:\d{2}$/),
        close: z.string().regex(/^\d{2}:\d{2}$/),
        closed: z.boolean().optional(),
      }),
    )
    .optional(),
  holidays: z
    .array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().trim().min(2).max(100) }))
    .optional(),
  temporaryClosure: z
    .object({
      isClosed: z.boolean(),
      reason: z.string().trim().max(200).optional(),
      reopenAt: z.string().datetime().optional(),
    })
    .optional(),
});

export const foodItemSchema = z.object({
  restaurantId: z.string().optional(),
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(140),
  description: z.string().trim().min(5).max(800),
  ingredients: z.array(z.string().trim().min(1)).default([]),
  price: z.coerce.number().min(1).max(50000),
  compareAtPrice: z.coerce.number().min(0).optional(),
  images: z.array(z.string().min(1)).min(1),
  isVeg: z.boolean().default(true),
  isAvailable: z.boolean().default(true),
  trackInventory: z.boolean().default(true),
  stockCount: z.coerce.number().int().min(0).max(10000).default(25),
  isBestSeller: z.boolean().default(false),
  isRecommended: z.boolean().default(false),
  spiceLevel: z.enum(["MILD", "MEDIUM", "SPICY"]).default("MEDIUM"),
  preparationTime: z.coerce.number().int().min(5).max(120).default(20),
  addons: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        price: z.coerce.number().min(0).max(5000),
      }),
    )
    .default([]),
});

export const foodItemUpdateSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().min(5).max(800).optional(),
  ingredients: z.array(z.string().trim().min(1)).optional(),
  price: z.coerce.number().min(1).max(50000).optional(),
  compareAtPrice: z.coerce.number().min(0).optional(),
  images: z.array(z.string().min(1)).min(1).optional(),
  isVeg: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  trackInventory: z.boolean().optional(),
  stockCount: z.coerce.number().int().min(0).max(10000).optional(),
  isBestSeller: z.boolean().optional(),
  isRecommended: z.boolean().optional(),
  spiceLevel: z.enum(["MILD", "MEDIUM", "SPICY"]).optional(),
  preparationTime: z.coerce.number().int().min(5).max(120).optional(),
  addons: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        price: z.coerce.number().min(0).max(5000),
      }),
    )
    .optional(),
});

export const cartAddItemSchema = z.object({
  foodItemId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
  selectedAddons: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        price: z.coerce.number().min(0).optional(),
      }),
    )
    .default([]),
  replaceCart: z.boolean().default(false),
  allowMultiRestaurant: z.boolean().default(true),
});

export const cartUpdateItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(50),
});

export const cartCouponSchema = z.object({
  code: z.string().trim().max(40),
});

export const addressSchema = z.object({
  label: z.string().trim().min(2).max(40),
  recipientName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  line1: z.string().trim().min(4).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(4).max(20),
  instructions: z.string().trim().max(300).optional(),
  isDefault: z.boolean().default(false),
});

export const createOrderSchema = z.object({
  addressId: z.string().min(1),
  paymentMethod: z.enum(PAYMENT_METHODS),
  deliveryInstructions: z.string().trim().max(300).optional(),
  couponCode: z.string().trim().max(40).optional(),
  scheduledFor: z.string().datetime().optional(),
  loyaltyPointsToRedeem: z.coerce.number().int().min(0).max(5000).optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3).max(240).default("Customer requested cancellation"),
});

export const serviceabilitySchema = z.object({
  addressId: z.string().min(1),
  restaurantIds: z.array(z.string().min(1)).min(1).max(5),
  scheduledFor: z.string().datetime().optional(),
});

export const supportTicketSchema = z.object({
  orderId: z.string().optional(),
  category: z.enum(TICKET_CATEGORIES).default("ORDER_ISSUE"),
  subject: z.string().trim().min(4).max(160),
  description: z.string().trim().min(6).max(1500),
});

export const ticketReplySchema = z.object({
  body: z.string().trim().min(2).max(1200),
  status: z.enum(TICKET_STATUSES).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(240).optional(),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const refundSchema = z.object({
  reason: z.string().trim().min(3).max(240),
  amount: z.coerce.number().positive().optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(30),
  description: z.string().trim().min(3).max(200),
  discountType: z.enum(["PERCENT", "FLAT"]),
  value: z.coerce.number().positive(),
  minOrderAmount: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().min(0).optional(),
  usageLimit: z.coerce.number().int().min(1).default(500),
  perUserLimit: z.coerce.number().int().min(1).default(5),
  firstOrderOnly: z.boolean().default(false),
  plusMembersOnly: z.boolean().default(false),
  startsAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  image: z.string().min(1),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const reviewSchema = z.object({
  restaurantId: z.string().min(1),
  foodItemId: z.string().optional(),
  orderId: z.string().optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(600),
});

export const bannerSchema = z.object({
  title: z.string().trim().min(3).max(120),
  subtitle: z.string().trim().min(3).max(260),
  badge: z.string().trim().min(2).max(40),
  couponCode: z.string().trim().max(30).optional(),
  image: z.string().min(1),
  ctaLabel: z.string().trim().max(40).default("Order now"),
  ctaHref: z.string().trim().max(120).default("/restaurants"),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(USER_ROLES),
  isActive: z.boolean().optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email(),
});

export const deliveryLocationSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  consentGranted: z.boolean(),
});

export const deliveryFailureSchema = z.object({
  reason: z.string().trim().min(4).max(240),
});

export const manualAssignSchema = z.object({
  partnerId: z.string().min(1),
});
