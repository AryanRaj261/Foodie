import type { Locale } from "@/lib/i18n";

export type UserRole = "CUSTOMER" | "RESTAURANT_OWNER" | "DELIVERY_PARTNER" | "ADMIN";

export interface LoyaltyProfile {
  points: number;
  lifetimePoints: number;
  tier: "BRONZE" | "SILVER" | "GOLD";
  referralCode: string;
  membershipPlan: "FREE" | "PLUS";
  membershipExpiresAt: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  preferredLanguage?: Locale;
  notificationPreferences?: {
    orderUpdates: boolean;
    promotions: boolean;
    emailNotifications: boolean;
    pushNotifications: boolean;
  };
  isActive: boolean;
  isEmailVerified: boolean;
  favoriteRestaurants: string[];
  wishlistFoods: string[];
  loyalty?: LoyaltyProfile;
  deliveryProfile?: {
    vehicleType: "BIKE" | "SCOOTER" | "BICYCLE" | "CAR";
    vehicleNumber: string;
    isAvailable: boolean;
    city: string;
    totalEarnings: number;
    completedDeliveries: number;
  };
}

export interface FoodCategory {
  _id: string;
  name: string;
  slug: string;
  image: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface DayHours {
  day: number;
  open: string;
  close: string;
  closed?: boolean;
}

export interface Restaurant {
  _id: string;
  ownerId: string | { _id: string; name: string; email: string };
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  bannerImage: string;
  logoImage?: string;
  address: string;
  city: string;
  phone: string;
  gstin?: string;
  deliveryRadiusKm?: number;
  serviceablePostalCodes?: string[];
  operatingHours?: DayHours[];
  holidays?: { date: string; reason: string }[];
  temporaryClosure?: { isClosed: boolean; reason?: string; reopenAt?: string };
  rating: number;
  reviewCount: number;
  estimatedDeliveryTime: string;
  minOrderAmount: number;
  deliveryFee: number;
  priceTier: 1 | 2 | 3;
  isVegOnly: boolean;
  isOpen: boolean;
  isFeatured: boolean;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
}

export interface FoodAddon {
  name: string;
  price: number;
}

export interface FoodItem {
  _id: string;
  restaurantId: string | Restaurant;
  categoryId: string | { _id: string; name: string; slug: string };
  name: string;
  slug: string;
  description: string;
  ingredients: string[];
  price: number;
  compareAtPrice?: number;
  images: string[];
  isVeg: boolean;
  isAvailable: boolean;
  trackInventory?: boolean;
  stockCount?: number;
  isBestSeller: boolean;
  isRecommended: boolean;
  spiceLevel: "MILD" | "MEDIUM" | "SPICY";
  preparationTime: number;
  rating: number;
  reviewCount: number;
  addons: FoodAddon[];
}

export interface CartItem {
  _id: string;
  foodItemId: string;
  restaurantId?: string;
  restaurantName?: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  isVeg: boolean;
  selectedAddons: FoodAddon[];
}

export interface CartRestaurantGroup {
  restaurantId: string;
  restaurant: Pick<Restaurant, "_id" | "name" | "slug" | "city" | "minOrderAmount" | "deliveryFee" | "isOpen"> | null;
  availability: { available: boolean; reason?: string; nextOpenMessage?: string };
  items: CartItem[];
  subtotal: number;
  meetsMinOrder: boolean;
}

export interface CartState {
  restaurant: Pick<Restaurant, "_id" | "name" | "slug" | "city" | "minOrderAmount" | "deliveryFee" | "isOpen"> | null;
  restaurantGroups?: CartRestaurantGroup[];
  isMultiRestaurant?: boolean;
  items: CartItem[];
  couponCode: string | null;
  pricing: {
    subtotal: number;
    discount: number;
    loyaltyDiscount?: number;
    deliveryFee: number;
    tax: number;
    cgst?: number;
    sgst?: number;
    platformFee: number;
    total: number;
  };
}

export interface Address {
  _id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  instructions?: string;
  isDefault: boolean;
}

export interface Order {
  _id: string;
  orderNumber: string;
  orderGroupId?: string;
  invoiceNumber?: string;
  customerId: string | { _id: string; name: string; email: string; phone?: string };
  restaurantId: string | { _id: string; name: string; slug: string; address?: string; city?: string; phone?: string; bannerImage?: string };
  deliveryPartnerId?: string | { _id: string; name: string; phone?: string; deliveryProfile?: { vehicleType: string; vehicleNumber: string } };
  items: {
    foodItemId: string;
    name: string;
    image: string;
    unitPrice: number;
    quantity: number;
    selectedAddons: FoodAddon[];
    lineTotal: number;
  }[];
  addressSnapshot: {
    label: string;
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  };
  deliveryInstructions?: string;
  isScheduled?: boolean;
  scheduledFor?: string;
  estimatedDeliveryAt?: string;
  cancellationWindowExpiresAt?: string;
  cancelReason?: string;
  isFavoriteOrder?: boolean;
  subtotal: number;
  discount: number;
  loyaltyPointsRedeemed?: number;
  loyaltyDiscount?: number;
  loyaltyPointsEarned?: number;
  deliveryFee: number;
  tax: number;
  gstBreakdown?: {
    cgst: number;
    sgst: number;
    ratePercent: number;
    sacCode: string;
    supplierGstin: string;
  };
  platformFee: number;
  total: number;
  couponCode?: string;
  paymentMethod: "RAZORPAY" | "STRIPE" | "COD";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUND_PENDING" | "REFUNDED";
  status: string;
  statusHistory: { status: string; timestamp: string; note?: string }[];
  createdAt: string;
}

export interface GstInvoice {
  invoiceNumber: string;
  orderNumber: string;
  issuedAt: string;
  placeOfSupply: string;
  sacCode: string;
  supplier: { name: string; address: string; city: string; gstin: string; phone: string };
  platform: { legalName: string; gstin: string; address: string };
  customer: { name: string; phone: string; address: string };
  items: {
    description: string;
    sacCode: string;
    quantity: number;
    unitPrice: number;
    addonsTotal: number;
    taxableAmount: number;
  }[];
  summary: {
    subtotal: number;
    couponDiscount: number;
    loyaltyDiscount: number;
    taxableValue: number;
    cgstRate: number;
    cgstAmount: number;
    sgstRate: number;
    sgstAmount: number;
    totalTax: number;
    deliveryFee: number;
    platformFee: number;
    grandTotal: number;
    paymentMethod: string;
    paymentStatus: string;
  };
}

export interface SupportTicket {
  _id: string;
  ticketNumber: string;
  userId?: { _id: string; name: string; email: string } | string;
  orderId?: { _id: string; orderNumber: string; status: string; total: number } | string;
  category: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  subject: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  messages: { senderRole: string; senderName: string; body: string; createdAt: string }[];
  createdAt: string;
}

export interface PromoBanner {
  _id: string;
  title: string;
  subtitle: string;
  badge: string;
  couponCode?: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface Coupon {
  _id: string;
  code: string;
  description: string;
  discountType: "PERCENT" | "FLAT";
  value: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit?: number;
  firstOrderOnly?: boolean;
  plusMembersOnly?: boolean;
  expiresAt?: string;
  isActive: boolean;
}

export interface ReviewItem {
  _id: string;
  userId?: { _id: string; name: string; avatar?: string };
  restaurantId?: { _id: string; name: string; slug: string; city?: string };
  foodItemId?: { _id: string; name: string };
  rating: number;
  comment: string;
  createdAt: string;
}
