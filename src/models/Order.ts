import { Schema, model, Types } from "mongoose";
import { IAddress } from "./User";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned";

export type PaymentMethod = "cod" | "bkash" | "nagad" | "stripe";
export type PaymentStatus = "unpaid" | "pending_verification" | "paid" | "refunded";
export type OrderSource = "website" | "facebook" | "manual" | "other";

// Orders ship (shipped/out_for_delivery/delivered/returned) can no longer be cancelled.
export const CANCELLABLE_STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "packed"];

// The single source of truth for which status an order can move to next —
// enforced server-side in updateOrderStatus, and mirrored on the frontend
// only to decide which actions to render. Cancellation disappears once an
// order has shipped; Return takes its place. cancelled/returned are terminal.
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "returned"],
  out_for_delivery: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export interface IOrderItem {
  product: Types.ObjectId;
  variantId?: Types.ObjectId;
  nameSnapshot: string;
  attributesSnapshot: Record<string, string>;
  unitPrice: number;
  quantity: number;
  weightGrams: number;
}

// One entry per status the order has actually passed through, in order —
// seeded with "pending" at creation, appended to on every real status
// change in updateOrderStatus. A chronological log of what really
// happened, not a fixed template of every possible future step.
export interface IOrderStatusEvent {
  status: OrderStatus;
  at: Date;
}

export interface IOrder {
  customer: Types.ObjectId;
  items: IOrderItem[];
  phone: string; // re-confirmed at checkout regardless of profile
  // Same idea as phone — collected fresh at checkout (never trusted from the
  // profile), since the person receiving a delivery isn't always the exact
  // name on the account. Required going forward (createOrder validates it),
  // but optional on the type since orders placed before this shipped simply
  // don't have it — the admin UI falls back to the customer's account name for those.
  recipientName?: string;
  // Freeform, always optional — e.g. "leave with security guard", "call
  // before arriving". Never validated/required, unlike recipientName/phone.
  deliveryNote?: string;
  deliveryAddress: IAddress;
  deliveryZone: "inside_dhaka" | "outside_dhaka";
  subtotal: number;
  discount: number;
  deliveryCharge: number; // auto-computed, admin-overridable
  total: number;
  // Bookkeeping only — Super Admin enters this manually per order for their
  // own tax records. Never computed from a rate (none is configured
  // anywhere in this app) and never affects `total`, which stays exactly
  // what the customer was actually charged. A plain stored number is
  // automatically a point-in-time snapshot: nothing ever recalculates it
  // from a live rate, so it can't drift if tax rules change later.
  vatAmount?: number;
  status: OrderStatus;
  statusHistory: IOrderStatusEvent[];
  // Admin-entered once the order actually ships — both optional, shown to
  // the customer on their own order page alongside the timeline.
  courierName?: string;
  trackingNumber?: string;
  source: OrderSource;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentTransactionId?: string; // bKash/Nagad manual reference
  // The bKash/Nagad number the customer actually sent from — distinct from
  // `phone` (the delivery contact number), which isn't always the same
  // number the payment app is registered to.
  paymentSenderNumber?: string;
  stripePaymentIntentId?: string;
  refundAmount?: number;
  refundReference?: string;
  // Set the first time a Telegram "new order" alert is actually sent for
  // this order — an idempotency guard so an accidental duplicate call for
  // the same order (e.g. a retried request handler) can't double-send.
  telegramNotifiedAt?: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId },
    nameSnapshot: { type: String, required: true },
    attributesSnapshot: { type: Schema.Types.Mixed, default: {} },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    weightGrams: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const addressSchema = new Schema<IAddress>(
  {
    division: { type: String, required: true },
    district: { type: String, required: true },
    area: { type: String, required: true },
    detailedAddress: { type: String, required: true },
  },
  { _id: false }
);

const statusEventSchema = new Schema<IOrderStatusEvent>(
  {
    status: {
      type: String,
      enum: ["pending", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"],
      required: true,
    },
    at: { type: Date, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    customer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: { type: [orderItemSchema], required: true, validate: (v: unknown[]) => v.length > 0 },
    phone: { type: String, required: true },
    recipientName: { type: String },
    deliveryNote: { type: String },
    deliveryAddress: { type: addressSchema, required: true },
    deliveryZone: { type: String, enum: ["inside_dhaka", "outside_dhaka"], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    vatAmount: { type: Number, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"],
      default: "pending",
    },
    statusHistory: { type: [statusEventSchema], default: [] },
    courierName: { type: String },
    trackingNumber: { type: String },
    source: { type: String, enum: ["website", "facebook", "manual", "other"], default: "website" },
    paymentMethod: { type: String, enum: ["cod", "bkash", "nagad", "stripe"], required: true },
    paymentStatus: { type: String, enum: ["unpaid", "pending_verification", "paid", "refunded"], default: "unpaid" },
    paymentTransactionId: { type: String },
    paymentSenderNumber: { type: String },
    stripePaymentIntentId: { type: String },
    refundAmount: { type: Number, min: 0 },
    refundReference: { type: String },
    telegramNotifiedAt: { type: Date },
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

export const Order = model<IOrder>("Order", orderSchema);
