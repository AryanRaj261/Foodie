import crypto from "node:crypto";
import { Types } from "mongoose";
import { Cart } from "../models/Cart";
import { Address } from "../models/Address";
import { FoodItem } from "../models/FoodItem";
import { Order, type IOrder, type OrderStatus } from "../models/Order";
import { Payment } from "../models/Payment";
import { Restaurant } from "../models/Restaurant";
import { DeliveryAssignment } from "../models/DeliveryAssignment";
import { User, type UserRole } from "../models/User";
import { calculatePricing } from "../utils/pricing";
import { checkDeliveryServiceability, checkRestaurantAvailability } from "../utils/availability";
import { withTransaction } from "../utils/transaction";
import { Errors } from "../utils/errors";
import { canRolePerformTransition, canTransitionOrder, CANCELLABLE_BY_CUSTOMER } from "./orderStateMachine";
import { recordCouponRedemption, validateCouponForUser } from "./coupon.service";
import { enqueueOrderLoyaltyAward, isUserPlusMember, redeemLoyaltyPoints } from "./loyalty.service";
import { createNotification } from "./notification.service";
import { enqueueJob } from "./jobQueue.service";
import { realtime } from "./socket.service";

const CANCELLATION_WINDOW_MINUTES = 5;

/**
 * Atomically reserves stock for each line item so concurrent orders for the
 * last available plate can never oversell. Rolls back already-reserved items if
 * any later item fails.
 */
async function reserveInventoryAtomically(
  reservations: { foodItemId: Types.ObjectId; name: string; quantity: number }[],
) {
  const reserved: { foodItemId: Types.ObjectId; quantity: number }[] = [];
  try {
    for (const req of reservations) {
      const updated = await FoodItem.findOneAndUpdate(
        {
          _id: req.foodItemId,
          isAvailable: true,
          $or: [{ trackInventory: false }, { stockCount: { $gte: req.quantity } }],
        },
        [
          {
            $set: {
              stockCount: {
                $cond: [
                  "$trackInventory",
                  { $subtract: ["$stockCount", req.quantity] },
                  "$stockCount",
                ],
              },
            },
          },
          {
            $set: {
              isAvailable: {
                $cond: [
                  { $and: ["$trackInventory", { $lte: ["$stockCount", 0] }] },
                  false,
                  "$isAvailable",
                ],
              },
            },
          },
        ],
        { new: true },
      );

      if (!updated) {
        throw Errors.conflict(
          `"${req.name}" does not have enough stock left (${req.quantity} requested). Please adjust your cart.`,
        );
      }
      reserved.push({ foodItemId: req.foodItemId, quantity: req.quantity });
    }
    return reserved;
  } catch (err) {
    // Compensating rollback for any already-decremented items
    await restoreInventory(reserved);
    throw err;
  }
}

export async function restoreInventory(items: { foodItemId: Types.ObjectId | string; quantity: number }[]) {
  for (const item of items) {
    await FoodItem.updateOne(
      { _id: item.foodItemId, trackInventory: true },
      { $inc: { stockCount: item.quantity }, $set: { isAvailable: true } },
    );
  }
}

export async function createOrderFromCart(input: {
  userId: string;
  addressId: string;
  paymentMethod: "RAZORPAY" | "STRIPE" | "COD";
  deliveryInstructions?: string;
  couponCode?: string;
  scheduledFor?: string;
  loyaltyPointsToRedeem?: number;
  idempotencyKey?: string;
}) {
  if (input.idempotencyKey) {
    const existingOrders = await Order.find({
      $or: [
        { idempotencyKey: input.idempotencyKey },
        { idempotencyKey: { $regex: `^${input.idempotencyKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:` } },
      ],
      customerId: input.userId,
    }).sort({ createdAt: 1 });
    if (existingOrders.length > 0) {
      return {
        order: existingOrders[0],
        orders: existingOrders,
        orderGroupId: existingOrders[0].orderGroupId,
        replayed: true,
      };
    }
  }

  const cart = await Cart.findOne({ userId: input.userId });
  if (!cart || cart.items.length === 0) {
    throw Errors.unprocessable("Your cart is empty");
  }

  const [address, customer] = await Promise.all([
    Address.findOne({ _id: input.addressId, userId: input.userId }),
    User.findById(input.userId),
  ]);
  if (!address) throw Errors.notFound("Selected delivery address not found");
  if (!customer) throw Errors.notFound("Customer account not found");

  // Validate optional scheduled delivery slot
  let scheduledDate: Date | undefined;
  if (input.scheduledFor) {
    scheduledDate = new Date(input.scheduledFor);
    if (Number.isNaN(scheduledDate.getTime())) {
      throw Errors.badRequest("Invalid scheduled delivery time");
    }
    const minSlot = Date.now() + 30 * 60 * 1000;
    const maxSlot = Date.now() + 7 * 24 * 60 * 60 * 1000;
    if (scheduledDate.getTime() < minSlot || scheduledDate.getTime() > maxSlot) {
      throw Errors.unprocessable("Scheduled orders must be between 30 minutes and 7 days from now");
    }
  }

  // Group cart items by restaurant (supports multi-restaurant carts cleanly)
  const grouped = new Map<string, typeof cart.items>();
  for (const item of cart.items) {
    const restId = (item.restaurantId ?? cart.restaurantId)?.toString();
    if (!restId) continue;
    const list = grouped.get(restId) ?? [];
    list.push(item);
    grouped.set(restId, list);
  }
  if (grouped.size === 0) throw Errors.unprocessable("Your cart has no valid restaurant items");

  const restaurantIds = [...grouped.keys()];
  const restaurants = await Restaurant.find({ _id: { $in: restaurantIds } });
  const restMap = new Map(restaurants.map((r) => [r._id.toString(), r]));

  const foodIds = cart.items.map((item) => item.foodItemId);
  const foods = await FoodItem.find({ _id: { $in: foodIds } });
  const foodMap = new Map(foods.map((f) => [f._id.toString(), f]));

  const checkTime = scheduledDate ?? new Date();
  const isPlus = isUserPlusMember(customer);

  // Validate each restaurant's approval, schedule availability, serviceability, and items
  const preparedGroups: {
    restaurant: (typeof restaurants)[number];
    serviceabilityEta: number;
    orderItems: {
      foodItemId: Types.ObjectId;
      name: string;
      image: string;
      unitPrice: number;
      quantity: number;
      selectedAddons: { name: string; price: number }[];
      lineTotal: number;
    }[];
    rawSubtotal: number;
  }[] = [];

  for (const [restId, items] of grouped.entries()) {
    const restaurant = restMap.get(restId);
    if (!restaurant || restaurant.approvalStatus !== "APPROVED") {
      throw Errors.unprocessable("One of the selected restaurants is currently unavailable");
    }

    const availability = checkRestaurantAvailability(restaurant, checkTime);
    if (!availability.available) {
      throw Errors.unprocessable(
        `${restaurant.name}: ${availability.reason}${availability.nextOpenMessage ? ` (${availability.nextOpenMessage})` : ""}`,
      );
    }

    const serviceability = checkDeliveryServiceability(restaurant, address);
    if (!serviceability.serviceable) {
      throw Errors.unprocessable(`${restaurant.name}: ${serviceability.reason}`);
    }

    const orderItems = items.map((cartLine) => {
      const food = foodMap.get(cartLine.foodItemId.toString());
      if (!food) {
        throw Errors.unprocessable(`"${cartLine.name}" is no longer available`);
      }
      if (food.trackInventory && (food.stockCount ?? 0) < cartLine.quantity) {
        throw Errors.conflict(
          `"${cartLine.name}" does not have enough stock left (${cartLine.quantity} requested). Please adjust your cart.`,
        );
      }
      if (!food.isAvailable) {
        throw Errors.unprocessable(`"${cartLine.name}" is no longer available`);
      }
      const validAddons = (cartLine.selectedAddons ?? []).map((sel) => {
        const match = food.addons.find((a) => a.name.toLowerCase() === sel.name.toLowerCase());
        if (!match) throw Errors.unprocessable(`Add-on "${sel.name}" is unavailable for ${food.name}`);
        return { name: match.name, price: match.price };
      });
      const addonsTotal = validAddons.reduce((sum, a) => sum + a.price, 0);
      const lineTotal = (food.price + addonsTotal) * cartLine.quantity;
      return {
        foodItemId: food._id,
        name: food.name,
        image: food.images[0],
        unitPrice: food.price,
        quantity: cartLine.quantity,
        selectedAddons: validAddons,
        lineTotal,
      };
    });

    const rawSubtotal = orderItems.reduce((s, i) => s + i.lineTotal, 0);
    if (rawSubtotal < restaurant.minOrderAmount) {
      throw Errors.unprocessable(
        `Minimum order for ${restaurant.name} is ₹${restaurant.minOrderAmount} (current subtotal: ₹${rawSubtotal})`,
      );
    }

    preparedGroups.push({
      restaurant,
      serviceabilityEta: serviceability.estimatedMinutes,
      orderItems,
      rawSubtotal,
    });
  }

  // Validate coupon across combined subtotal
  const combinedSubtotal = preparedGroups.reduce((s, g) => s + g.rawSubtotal, 0);
  const codeToApply = (input.couponCode || cart.couponCode || "").trim().toUpperCase();
  let validatedCoupon: Awaited<ReturnType<typeof validateCouponForUser>> | null = null;
  if (codeToApply) {
    validatedCoupon = await validateCouponForUser({
      code: codeToApply,
      userId: input.userId,
      subtotal: combinedSubtotal,
      restaurantIds,
    });
  }

  // Validate loyalty redemption
  const requestedPoints = Math.max(0, Math.floor(input.loyaltyPointsToRedeem ?? 0));
  if (requestedPoints > (customer.loyalty?.points ?? 0)) {
    throw Errors.unprocessable("Insufficient loyalty points balance");
  }

  // Atomically reserve stock for every line across all restaurants before creating orders
  const allReservations = preparedGroups.flatMap((g) =>
    g.orderItems.map((i) => ({ foodItemId: i.foodItemId, name: i.name, quantity: i.quantity })),
  );
  const reserved = await reserveInventoryAtomically(allReservations);

  const orderGroupId =
    preparedGroups.length > 1 ? `GRP-${Date.now().toString(36).toUpperCase()}` : undefined;

  let createdOrders: IOrder[] = [];
  let remainingPoints = requestedPoints;

  try {
    createdOrders = await withTransaction(async (session) => {
      const results: IOrder[] = [];
      let couponAppliedToFirst = false;

      for (let idx = 0; idx < preparedGroups.length; idx++) {
        const group = preparedGroups[idx];
        const applyCouponHere = validatedCoupon && !couponAppliedToFirst;
        if (applyCouponHere) couponAppliedToFirst = true;

        const maxPointsHere = Math.min(remainingPoints, Math.floor(group.rawSubtotal * 0.25));
        remainingPoints -= maxPointsHere;

        const pricing = calculatePricing(
          group.orderItems.map((i) => ({
            unitPrice: i.unitPrice,
            addonsTotal: i.selectedAddons.reduce((s, a) => s + a.price, 0),
            quantity: i.quantity,
          })),
          applyCouponHere && validatedCoupon
            ? {
                code: validatedCoupon.coupon.code,
                discountType: validatedCoupon.coupon.discountType,
                value: validatedCoupon.coupon.value,
                minOrderAmount: 0, // already validated on combined subtotal
                maxDiscount: validatedCoupon.coupon.maxDiscount,
              }
            : null,
          {
            loyaltyDiscount: maxPointsHere,
            freeDeliveryOverride: isPlus,
            baseDeliveryFee: group.restaurant.deliveryFee,
          },
        );

        const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
        const orderNumber = `FH-${Date.now().toString(36).toUpperCase().slice(-5)}${suffix}`;
        const invoiceNumber = `INV-${new Date().getFullYear()}-${orderNumber.replace("FH-", "")}`;

        // COD orders are immediately placed & payment-verified as pay-on-delivery; online orders wait for gateway verification
        const initialStatus: OrderStatus =
          input.paymentMethod === "COD" ? "PAYMENT_VERIFIED" : "ORDER_PLACED";

        const etaBase = scheduledDate ? scheduledDate.getTime() : Date.now();
        const maxDishPrep = Math.max(
          12,
          ...group.orderItems.map((i) => foodMap.get(i.foodItemId.toString())?.preparationTime ?? 18),
        );
        const activeKitchenQueue = await Order.countDocuments({
          restaurantId: group.restaurant._id,
          status: { $in: ["RESTAURANT_ACCEPTED", "FOOD_PREPARING"] },
        });
        const estimatedPrepMinutes = maxDishPrep + Math.min(20, activeKitchenQueue * 4);
        const estimatedDeliveryAt = new Date(
          etaBase + (estimatedPrepMinutes + Math.max(10, group.serviceabilityEta - 12)) * 60 * 1000,
        );
        const cancellationWindowExpiresAt = new Date(Date.now() + CANCELLATION_WINDOW_MINUTES * 60 * 1000);
        const lockedAt = new Date();

        const statusHistory: { status: OrderStatus; timestamp: Date; note?: string }[] = [
          {
            status: "ORDER_PLACED",
            timestamp: new Date(),
            note: scheduledDate
              ? `Scheduled for ${scheduledDate.toLocaleString("en-IN")}`
              : "Order placed by customer",
          },
        ];
        if (input.paymentMethod === "COD") {
          statusHistory.push({
            status: "PAYMENT_VERIFIED",
            timestamp: new Date(),
            note: "Cash on Delivery confirmed — payable at doorstep",
          });
        }

        const perOrderIdempotency = input.idempotencyKey
          ? preparedGroups.length === 1
            ? input.idempotencyKey
            : `${input.idempotencyKey}:${idx}`
          : undefined;

        const [orderDoc] = await Order.create(
          [
            {
              orderNumber,
              orderGroupId,
              invoiceNumber,
              customerId: new Types.ObjectId(input.userId),
              restaurantId: group.restaurant._id,
              items: group.orderItems,
              addressSnapshot: {
                label: address.label,
                recipientName: address.recipientName,
                phone: address.phone,
                line1: address.line1,
                line2: address.line2,
                city: address.city,
                state: address.state,
                postalCode: address.postalCode,
              },
              deliveryInstructions: input.deliveryInstructions || address.instructions,
              isScheduled: Boolean(scheduledDate),
              scheduledFor: scheduledDate,
              estimatedPrepMinutes,
              estimatedDeliveryAt,
              pricingSnapshot: {
                lockedAt,
                currency: "INR",
                subtotal: pricing.subtotal,
                couponDiscount: pricing.discount,
                loyaltyDiscount: pricing.loyaltyDiscount,
                deliveryFee: pricing.deliveryFee,
                tax: pricing.tax,
                platformFee: pricing.platformFee,
                total: pricing.total,
              },
              cancellationWindowExpiresAt,
              subtotal: pricing.subtotal,
              discount: pricing.discount,
              loyaltyPointsRedeemed: pricing.loyaltyDiscount,
              loyaltyDiscount: pricing.loyaltyDiscount,
              deliveryFee: pricing.deliveryFee,
              tax: pricing.tax,
              gstBreakdown: {
                cgst: pricing.cgst,
                sgst: pricing.sgst,
                ratePercent: 5,
                sacCode: "996331",
                supplierGstin: group.restaurant.gstin || "29AABCF1234K1Z5",
              },
              platformFee: pricing.platformFee,
              total: pricing.total,
              couponCode: pricing.discount > 0 ? validatedCoupon?.coupon.code : undefined,
              paymentMethod: input.paymentMethod,
              paymentStatus: "PENDING",
              status: initialStatus,
              statusHistory,
              idempotencyKey: perOrderIdempotency,
            },
          ],
          session ? { session } : undefined,
        );

        await Payment.create(
          [
            {
              orderId: orderDoc._id,
              userId: orderDoc.customerId,
              gateway: input.paymentMethod,
              amount: orderDoc.total,
              currency: "INR",
              status: "CREATED",
              idempotencyKey: perOrderIdempotency ? `pay:${perOrderIdempotency}` : undefined,
            },
          ],
          session ? { session } : undefined,
        );

        results.push(orderDoc);
      }

      // Clear customer's cart atomically inside transaction
      cart.items = [];
      cart.restaurantId = undefined;
      cart.couponCode = undefined;
      await cart.save(session ? { session } : undefined);

      return results;
    });
  } catch (err) {
    // Roll back reserved inventory if order creation fails
    await restoreInventory(reserved);
    throw err;
  }

  // Record coupon redemption & deduct redeemed loyalty points
  if (validatedCoupon) {
    await recordCouponRedemption(validatedCoupon.coupon._id.toString(), input.userId);
  }
  const totalRedeemed = createdOrders.reduce((s, o) => s + (o.loyaltyPointsRedeemed ?? 0), 0);
  if (totalRedeemed > 0) {
    await redeemLoyaltyPoints({
      userId: input.userId,
      points: totalRedeemed,
      orderId: createdOrders[0]._id.toString(),
      description: `Redeemed ${totalRedeemed} pts on order ${createdOrders[0].orderNumber}`,
    });
  }

  // Dispatch durable notifications & live Socket.IO kitchen alerts
  for (let i = 0; i < createdOrders.length; i++) {
    const order = createdOrders[i];
    const restaurant = preparedGroups[i].restaurant;

    await createNotification({
      userId: input.userId,
      title: `Order ${order.orderNumber} placed`,
      message: `${restaurant.name} · ₹${order.total}${order.isScheduled ? " (Scheduled)" : ""}`,
      type: "ORDER",
      orderId: order._id,
      idempotencyKey: `notif:placed:${order._id}`,
    });

    await createNotification({
      userId: restaurant.ownerId,
      title: `New incoming order ${order.orderNumber}`,
      message: `${order.items.length} item(s) · ₹${order.total} · ${order.paymentMethod}`,
      type: "ORDER",
      orderId: order._id,
      idempotencyKey: `notif:kitchen:${order._id}`,
    });

    realtime.emitRestaurantOrder(restaurant._id.toString(), {
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      total: order.total,
      status: order.status,
      isScheduled: order.isScheduled,
    });
  }

  return {
    order: createdOrders[0],
    orders: createdOrders,
    orderGroupId,
    replayed: false,
  };
}

export async function transitionOrderStatus(input: {
  orderId: string;
  nextStatus: OrderStatus;
  actorId: string;
  actorRole: UserRole;
  note?: string;
}) {
  const order = await Order.findById(input.orderId);
  if (!order) throw Errors.notFound("Order not found");

  if (!canTransitionOrder(order.status, input.nextStatus)) {
    throw Errors.unprocessable(`Invalid order transition from ${order.status} to ${input.nextStatus}`);
  }

  if (!canRolePerformTransition(input.actorRole, order.status, input.nextStatus)) {
    throw Errors.forbidden(`Role ${input.actorRole} cannot move order from ${order.status} to ${input.nextStatus}`);
  }

  // Resource-level ownership authorization
  if (input.actorRole === "CUSTOMER") {
    if (order.customerId.toString() !== input.actorId) throw Errors.forbidden("Not your order");
  } else if (input.actorRole === "RESTAURANT_OWNER") {
    const owned = await Restaurant.exists({ _id: order.restaurantId, ownerId: input.actorId });
    if (!owned) throw Errors.forbidden("You do not own this restaurant");
  } else if (input.actorRole === "DELIVERY_PARTNER") {
    if (order.deliveryPartnerId?.toString() !== input.actorId) {
      throw Errors.forbidden("You are not assigned to this delivery");
    }
  }

  order.status = input.nextStatus;
  order.statusHistory.push({
    status: input.nextStatus,
    timestamp: new Date(),
    note: input.note || `Updated to ${input.nextStatus}`,
  });

  if (input.nextStatus === "CANCELLED") {
    order.cancelReason = input.note || "Cancelled";
    order.cancelledBy = input.actorRole;
    await restoreInventory(order.items.map((i) => ({ foodItemId: i.foodItemId, quantity: i.quantity })));
  }

  if (input.nextStatus === "DELIVERED") {
    if (order.paymentMethod === "COD") {
      order.paymentStatus = "PAID";
      await Payment.updateOne({ orderId: order._id }, { status: "VERIFIED" });
    }
    const customer = await User.findById(order.customerId).select("loyalty").lean();
    const earned = await enqueueOrderLoyaltyAward({
      userId: order.customerId.toString(),
      orderId: order._id.toString(),
      orderNumber: order.orderNumber,
      orderTotal: order.total,
      isPlus: isUserPlusMember(customer),
    });
    order.loyaltyPointsEarned = earned;
  }

  // Auto-assign an available delivery partner when kitchen marks READY_FOR_PICKUP
  if (input.nextStatus === "READY_FOR_PICKUP" && !order.deliveryPartnerId) {
    const partner = await User.findOne({
      role: "DELIVERY_PARTNER",
      isActive: true,
      "deliveryProfile.isAvailable": true,
    }).sort({ "deliveryProfile.completedDeliveries": 1 });

    if (partner) {
      order.deliveryPartnerId = partner._id;
      const payout = Math.max(45, Math.round(order.total * 0.12));
      await DeliveryAssignment.findOneAndUpdate(
        { orderId: order._id },
        {
          orderId: order._id,
          partnerId: partner._id,
          restaurantId: order.restaurantId,
          status: "ASSIGNED",
          payoutAmount: payout,
        },
        { upsert: true, new: true },
      );

      await createNotification({
        userId: partner._id,
        title: `New delivery assigned: ${order.orderNumber}`,
        message: `Estimated payout ₹${payout}. Open your delivery portal to accept and pick up.`,
        type: "DELIVERY",
        orderId: order._id,
      });

      realtime.emitDeliveryAssignment(partner._id.toString(), {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        payoutAmount: payout,
      });
    }
  }

  await order.save();

  await createNotification({
    userId: order.customerId,
    title: `Order ${order.orderNumber}: ${input.nextStatus.replace(/_/g, " ")}`,
    message: input.note || `Your order status is now ${input.nextStatus.replace(/_/g, " ")}.`,
    type: "ORDER",
    orderId: order._id,
  });

  realtime.emitOrderUpdate(order._id.toString(), {
    orderId: order._id.toString(),
    status: order.status,
    paymentStatus: order.paymentStatus,
    deliveryPartnerId: order.deliveryPartnerId?.toString(),
    statusHistory: order.statusHistory,
  });

  return order;
}

/**
 * Enforces cancellation window & initiates automatic refund compensation for paid orders.
 */
export async function cancelOrderWithPolicy(input: {
  orderId: string;
  actorId: string;
  actorRole: UserRole;
  reason: string;
}) {
  const order = await Order.findById(input.orderId);
  if (!order) throw Errors.notFound("Order not found");

  if (input.actorRole === "CUSTOMER") {
    if (order.customerId.toString() !== input.actorId) {
      throw Errors.forbidden("You can only cancel your own orders");
    }
    if (!CANCELLABLE_BY_CUSTOMER.includes(order.status)) {
      throw Errors.unprocessable(
        `Order cannot be cancelled once it is ${order.status.replace(/_/g, " ")}. Please raise a support ticket.`,
      );
    }
    if (order.cancellationWindowExpiresAt && Date.now() > order.cancellationWindowExpiresAt.getTime() && order.status === "RESTAURANT_ACCEPTED") {
      throw Errors.unprocessable(
        "The 5-minute free cancellation window has expired. Please contact support for assistance.",
      );
    }
  }

  const cancelled = await transitionOrderStatus({
    orderId: input.orderId,
    nextStatus: "CANCELLED",
    actorId: input.actorId,
    actorRole: input.actorRole,
    note: `Cancelled: ${input.reason}`,
  });

  // If online payment was already captured, transition to REFUND_PENDING and queue compensation refund
  if (cancelled.paymentStatus === "PAID" && cancelled.paymentMethod !== "COD") {
    cancelled.status = "REFUND_PENDING";
    cancelled.paymentStatus = "REFUND_PENDING";
    cancelled.statusHistory.push({
      status: "REFUND_PENDING",
      timestamp: new Date(),
      note: "Automatic refund queued after cancellation",
    });
    await cancelled.save();

    await enqueueJob({
      type: "PROCESS_REFUND_COMPENSATION",
      idempotencyKey: `refund:cancel:${cancelled._id}`,
      payload: {
        orderId: cancelled._id.toString(),
        reason: input.reason,
      },
      runImmediately: true,
    });
  }

  return cancelled;
}

/**
 * One-click reorder: validates current menu availability/stock and loads items into cart.
 */
export async function reorderToCart(orderId: string, userId: string) {
  const order = await Order.findOne({ _id: orderId, customerId: userId }).populate("restaurantId", "name isOpen approvalStatus");
  if (!order) throw Errors.notFound("Order not found");

  const restaurant = order.restaurantId as unknown as { _id: Types.ObjectId; name: string; isOpen: boolean; approvalStatus: string };
  if (!restaurant || restaurant.approvalStatus !== "APPROVED") {
    throw Errors.unprocessable("This restaurant is no longer active");
  }

  const foodIds = order.items.map((i) => i.foodItemId);
  const currentFoods = await FoodItem.find({ _id: { $in: foodIds }, isAvailable: true });
  const foodMap = new Map(currentFoods.map((f) => [f._id.toString(), f]));

  const cartItems = [];
  const skipped: string[] = [];

  for (const item of order.items) {
    const liveFood = foodMap.get(item.foodItemId.toString());
    if (!liveFood || (liveFood.trackInventory && liveFood.stockCount < item.quantity)) {
      skipped.push(item.name);
      continue;
    }
    cartItems.push({
      foodItemId: liveFood._id,
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      name: liveFood.name,
      image: liveFood.images[0],
      unitPrice: liveFood.price,
      quantity: item.quantity,
      isVeg: liveFood.isVeg,
      selectedAddons: item.selectedAddons,
    });
  }

  if (cartItems.length === 0) {
    throw Errors.unprocessable("None of the dishes from this order are currently in stock");
  }

  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({
      userId,
      restaurantId: restaurant._id,
      items: cartItems,
    });
  } else {
    cart.restaurantId = restaurant._id;
    cart.items = cartItems;
    cart.couponCode = undefined;
    await cart.save();
  }

  return { cart, addedCount: cartItems.length, skipped };
}
