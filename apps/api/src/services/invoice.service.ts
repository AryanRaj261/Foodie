import { IOrder } from "../models/Order";

export type GstInvoice = {
  invoiceNumber: string;
  orderNumber: string;
  issuedAt: string;
  placeOfSupply: string;
  sacCode: string;
  supplier: {
    name: string;
    address: string;
    city: string;
    gstin: string;
    phone: string;
  };
  platform: {
    legalName: string;
    gstin: string;
    address: string;
  };
  customer: {
    name: string;
    phone: string;
    address: string;
  };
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
};

export function buildGstInvoice(
  order: IOrder & {
    restaurantId?: { name?: string; address?: string; city?: string; gstin?: string; phone?: string } | unknown;
  },
): GstInvoice {
  const rest = (typeof order.restaurantId === "object" && order.restaurantId !== null
    ? order.restaurantId
    : {}) as { name?: string; address?: string; city?: string; gstin?: string; phone?: string };

  const sacCode = order.gstBreakdown?.sacCode || "996331";
  const taxableValue = Math.max(0, order.subtotal - (order.discount ?? 0) - (order.loyaltyDiscount ?? 0));
  const cgstAmount = order.gstBreakdown?.cgst ?? Math.round((order.tax / 2) * 100) / 100;
  const sgstAmount = order.gstBreakdown?.sgst ?? Math.round((order.tax - cgstAmount) * 100) / 100;

  return {
    invoiceNumber: order.invoiceNumber || `INV-${order.orderNumber}`,
    orderNumber: order.orderNumber,
    issuedAt: new Date(order.createdAt).toISOString(),
    placeOfSupply: `${order.addressSnapshot.city}, ${order.addressSnapshot.state}`,
    sacCode,
    supplier: {
      name: rest.name || "FoodieHub Partner Kitchen",
      address: rest.address || "",
      city: rest.city || order.addressSnapshot.city,
      gstin: rest.gstin || order.gstBreakdown?.supplierGstin || "29AABCF1234K1Z5",
      phone: rest.phone || "",
    },
    platform: {
      legalName: "FoodieHub Technologies Pvt. Ltd.",
      gstin: "29AAECF8821D1Z2",
      address: "100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038",
    },
    customer: {
      name: order.addressSnapshot.recipientName,
      phone: order.addressSnapshot.phone,
      address: [
        order.addressSnapshot.line1,
        order.addressSnapshot.line2,
        `${order.addressSnapshot.city}, ${order.addressSnapshot.state} ${order.addressSnapshot.postalCode}`,
      ]
        .filter(Boolean)
        .join(", "),
    },
    items: order.items.map((item) => {
      const addonsTotal = item.selectedAddons.reduce((s, a) => s + a.price, 0);
      return {
        description:
          item.selectedAddons.length > 0
            ? `${item.name} (+ ${item.selectedAddons.map((a) => a.name).join(", ")})`
            : item.name,
        sacCode,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        addonsTotal,
        taxableAmount: item.lineTotal,
      };
    }),
    summary: {
      subtotal: order.subtotal,
      couponDiscount: order.discount ?? 0,
      loyaltyDiscount: order.loyaltyDiscount ?? 0,
      taxableValue,
      cgstRate: 2.5,
      cgstAmount,
      sgstRate: 2.5,
      sgstAmount,
      totalTax: order.tax,
      deliveryFee: order.deliveryFee,
      platformFee: order.platformFee,
      grandTotal: order.total,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    },
  };
}
