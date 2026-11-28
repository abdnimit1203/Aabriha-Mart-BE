import { safeSearchRegex } from "../lib/escapeRegex";
import { Response } from "express";
import { Types } from "mongoose";
import { waitUntil } from "@vercel/functions";
import { Order, OrderStatus, PaymentMethod, PaymentStatus, NEXT_STATUSES } from "../models/Order";
import { User, IAddress } from "../models/User";
import { HttpError } from "../middleware/errorHandler";
import { AuthedRequest } from "../middleware/auth";
import { BlockedPhone } from "../models/BlockedPhone";
import { normalizeBdPhone } from "../lib/bdPhone";
import { stripe } from "../config/stripe";
import {
  computeCheckoutPricing,
  decrementStockForItems,
  restoreStockForItems,
  CheckoutItemInput,
} from "../services/checkoutPricing";
import { verifyPayment } from "../services/payments";
import { notifyNewOrder, notifyPaymentSubmitted, notifyOrderCancelled, notifyOrderReturned } from "../services/notifications/notificationService";
import { sendNewOrderTelegramAlert } from "../services/notifications/telegramService";

interface CheckoutBody {
  items: CheckoutItemInput[];
  address: IAddress;
}

function requireAddress(address: unknown): IAddress {
  const a = address as Partial<IAddress> | undefined;
  if (!a?.division || !a.district || !a.area || !a.detailedAddress) {
    throw new HttpError(400, "A complete delivery address is required.");
  }
  return a as IAddress;
}

export async function getCheckoutSummary(req: AuthedRequest, res: Response) {
  const { items, address } = req.body as CheckoutBody;
  const pricing = await computeCheckoutPricing(items, requireAddress(address).district);
  res.json(pricing);
}

export async function createStripeIntent(req: AuthedRequest, res: Response) {
  const { items, address } = req.body as CheckoutBody;
  const pricing = await computeCheckoutPricing(items, requireAddress(address).district);

  // Stripe doesn't support BDT as a charge currency, so the test-mode charge
  // is placed in USD using the same numeric amount as the ৳ total — a
  // stand-in, not a real conversion. Revisit once actually going live.
  const intent = await stripe.paymentIntents.create({
    amount: Math.round(pricing.total * 100),
    currency: "usd",
    payment_method_types: ["card"],
    metadata: { userId: String(req.userId) },
  });

  res.json({ ...pricing, clientSecret: intent.client_secret });
}

interface CreateOrderBody extends CheckoutBody {
  phone: string;
  recipientName: string;
  deliveryNote?: string;
  paymentMethod: PaymentMethod;
  transactionId?: string; // bKash/Nagad manual reference
  senderNumber?: string; // bKash/Nagad number the customer paid from
  paymentIntentId?: string; // Stripe
}

export async function createOrder(req: AuthedRequest, res: Response) {
  const {
    items,
    address: rawAddress,
    phone: rawPhone,
    recipientName,
    deliveryNote,
    paymentMethod,
    transactionId,
    senderNumber,
    paymentIntentId,
  } = req.body as CreateOrderBody;
  const address = requireAddress(rawAddress);

  if (!rawPhone) throw new HttpError(400, "A phone number is required.");
  // Fake-order guard 1: only real BD mobile numbers, stored in one canonical
  // form so the repeat-refusal check and the blocklist can match reliably.
  const phone = normalizeBdPhone(rawPhone);
  if (!phone) throw new HttpError(400, "Enter a valid Bangladeshi mobile number, e.g. 01712345678.");
  if (!recipientName?.trim()) throw new HttpError(400, "A recipient name is required.");
  // Fake-order guard 2: blocked numbers can't use Cash on Delivery
  // (prepaid methods stay open to them).
  if (paymentMethod === "cod" && (await BlockedPhone.exists({ phone }))) {
    throw new HttpError(
      403,
      "Cash on Delivery isn't available for this number. Please pay with bKash/Nagad, or contact us."
    );
  }

  const pricing = await computeCheckoutPricing(items, address.district);

  const verification = await verifyPayment(paymentMethod, {
    transactionId,
    senderNumber,
    paymentIntentId,
    totalAmount: pricing.total,
  });

  const order = await Order.create({
    customer: req.userId,
    items: pricing.items,
    phone,
    recipientName: recipientName.trim(),
    deliveryNote: deliveryNote?.trim() || undefined,
    deliveryAddress: address,
    deliveryZone: pricing.deliveryZone,
    subtotal: pricing.subtotal,
    deliveryCharge: pricing.deliveryCharge,
    total: pricing.total,
    statusHistory: [{ status: "pending", at: new Date() }],
    paymentMethod,
    paymentStatus: verification.paymentStatus,
    paymentTransactionId: verification.paymentTransactionId,
    paymentSenderNumber: verification.paymentSenderNumber,
    stripePaymentIntentId: verification.stripePaymentIntentId,
  });

  await decrementStockForItems(pricing.items);
  const customer = await User.findByIdAndUpdate(req.userId, { defaultAddress: address }, { new: false }).select("name");

  // Notifications are a side effect of a successfully created order — never
  // let a failure here (Mongo hiccup, Telegram down, etc.) affect the
  // customer-facing response, which has already succeeded at this point.
  // waitUntil keeps the Vercel function invocation alive long enough for
  // these to actually finish — without it, a serverless invocation can be
  // frozen/torn down the instant res.json() below resolves, cutting off
  // whatever's still in flight (this is exactly what silently broke the
  // Telegram order alert: the outbound fetch never got the chance to
  // complete, timing out instead — the same call succeeds every time from
  // the "send test" endpoint, which awaits it directly before responding).
  waitUntil(notifyNewOrder(order).catch((err) => console.error("[notifications] new order:", err)));
  if (paymentMethod === "bkash" || paymentMethod === "nagad") {
    waitUntil(notifyPaymentSubmitted(order).catch((err) => console.error("[notifications] payment submitted:", err)));
  }
  waitUntil(
    sendNewOrderTelegramAlert(order, order.recipientName ?? customer?.name ?? "Customer").catch((err) =>
      console.error("[telegram] new order:", err)
    )
  );

  res.status(201).json(order);
}

export async function getOrder(req: AuthedRequest, res: Response) {
  const order = await Order.findOne({ _id: req.params.id, customer: req.userId });
  if (!order) throw new HttpError(404, "Order not found.");
  res.json(order);
}

export async function listMyOrders(req: AuthedRequest, res: Response) {
  const orders = await Order.find({ customer: req.userId }).sort({ createdAt: -1 }).limit(50);
  res.json({ orders });
}

// A cancelled/returned order already had stock decremented at creation — flag
// which statuses represent that "stock is out" state so a status transition
// can tell whether it's restoring stock for the first time or not.
const RESTOCKING_STATUSES: OrderStatus[] = ["cancelled", "returned"];

// An order is "closed" once nothing further is expected of staff — delivered
// (bar a later return), or cancelled/returned outright. Everything else is
// still actively moving through the pipeline.
const CLOSED_STATUSES: OrderStatus[] = ["delivered", "cancelled", "returned"];

export async function listAllOrders(req: AuthedRequest, res: Response) {
  const { status, paymentStatus, source, deliveryZone, dateFrom, dateTo, search, page = "1", limit = "20" } =
    req.query as Record<string, string>;

  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (source) filter.source = source;
  if (deliveryZone) filter.deliveryZone = deliveryZone;
  if (dateFrom || dateTo) {
    const createdAt: Record<string, Date> = {};
    if (dateFrom) createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      // Treat dateTo as inclusive of the whole day, not just its midnight instant.
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      createdAt.$lte = end;
    }
    filter.createdAt = createdAt;
  }
  if (search) {
    const or: Record<string, unknown>[] = [{ phone: { $regex: safeSearchRegex(search), $options: "i" } }];
    if (Types.ObjectId.isValid(search)) or.push({ _id: search });
    filter.$or = or;
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  // Store-wide, independent of whatever filters are active above — a stable
  // "how much still needs attention" snapshot rather than one that shifts
  // confusingly as the admin filters the list.
  const [total, orders, closedCount, allOrdersCount] = await Promise.all([
    Order.countDocuments(filter),
    Order.find(filter).populate("customer", "name email phone").sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Order.countDocuments({ status: { $in: CLOSED_STATUSES } }),
    Order.countDocuments({}),
  ]);

  // Fake-order guard 3: flag each order whose phone has other orders that
  // were cancelled or returned, or that is on the blocklist. Two small
  // queries for the whole page, not one per row.
  const phones = [...new Set(orders.map((o) => o.phone))];
  const [refusals, blocked] = await Promise.all([
    Order.aggregate<{ _id: string; ids: Types.ObjectId[] }>([
      { $match: { phone: { $in: phones }, status: { $in: ["cancelled", "returned"] } } },
      { $group: { _id: "$phone", ids: { $push: "$_id" } } },
    ]),
    BlockedPhone.find({ phone: { $in: phones } }).select("phone").lean(),
  ]);
  const refusalIdsByPhone = new Map(refusals.map((r) => [r._id, r.ids.map(String)]));
  const blockedSet = new Set(blocked.map((b) => b.phone));
  const ordersWithRisk = orders.map((o) => ({
    ...o.toObject(),
    risk: {
      // Other orders only: this order's own cancellation isn't a warning about it.
      pastRefusals: (refusalIdsByPhone.get(o.phone) ?? []).filter((id) => id !== String(o._id)).length,
      blocked: blockedSet.has(o.phone),
    },
  }));

  res.json({
    orders: ordersWithRisk,
    total,
    page: pageNum,
    limit: limitNum,
    openCount: allOrdersCount - closedCount,
    closedCount,
  });
}

export async function getOrderAdmin(req: AuthedRequest, res: Response) {
  const order = await Order.findById(req.params.id).populate("customer", "name email phone");
  if (!order) throw new HttpError(404, "Order not found.");
  res.json(order);
}

// Bookkeeping only — see IOrder.vatAmount's comment in the model. Kept as
// its own endpoint (rather than folded into updateOrderStatus) specifically
// so it can be gated to Super Admin only at the route level, without
// touching updateOrderStatus's existing super_admin+order_manager gating.
export async function updateOrderVat(req: AuthedRequest, res: Response) {
  const { vatAmount } = req.body as { vatAmount?: number | null };

  if (vatAmount !== null && vatAmount !== undefined && (!Number.isFinite(vatAmount) || vatAmount < 0)) {
    throw new HttpError(400, "VAT amount must be zero or more.");
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, "Order not found.");

  order.vatAmount = vatAmount === null ? undefined : vatAmount;
  await order.save();
  await order.populate("customer", "name email phone");
  res.json(order);
}

export async function updateOrderStatus(req: AuthedRequest, res: Response) {
  const { status, courierName, trackingNumber } = req.body as {
    status: OrderStatus;
    courierName?: string;
    trackingNumber?: string;
  };
  let order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, "Order not found.");

  if (status !== order.status && !NEXT_STATUSES[order.status].includes(status)) {
    throw new HttpError(400, `Cannot move an order from "${order.status}" to "${status}".`);
  }

  // Courier details can be set/updated independently of an actual status
  // change (the same endpoint, called with status left unchanged) — only a
  // genuine transition gets a timeline entry, a restock and a notification.
  const previousStatus = order.status;
  const transitioned = status !== previousStatus;
  if (transitioned) {
    // Claim the transition atomically: the write only matches while the
    // order is still in the status we just read. Without this, concurrent
    // requests (double-click, retries, two admins) all read the same
    // "pending" order and each restored stock, inflating inventory.
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, status: previousStatus },
      { $set: { status }, $push: { statusHistory: { status, at: new Date() } } },
      { new: true }
    );
    if (!claimed) {
      throw new HttpError(409, "This order was just updated by someone else. Refresh and try again.");
    }
    order = claimed;

    // Restore stock only on the transition into a restocking status — moving
    // between cancelled and returned (both already restocked) must not
    // double-credit inventory.
    if (RESTOCKING_STATUSES.includes(status) && !RESTOCKING_STATUSES.includes(previousStatus)) {
      await restoreStockForItems(order.items);
    }
  }

  if (courierName !== undefined) order.courierName = courierName;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (order.isModified()) await order.save();

  if (transitioned && status === "cancelled") {
    waitUntil(notifyOrderCancelled(order).catch((err) => console.error("[notifications] cancelled:", err)));
  }
  if (transitioned && status === "returned") {
    waitUntil(notifyOrderReturned(order).catch((err) => console.error("[notifications] returned:", err)));
  }

  // Admin responses populate customer (see getOrderAdmin) — without this the
  // client overwrites a populated order in state with one where `customer`
  // is a bare id, and renders it as "Deleted user" until the next refetch.
  await order.populate("customer", "name email phone");
  res.json(order);
}

export async function updateOrderPayment(req: AuthedRequest, res: Response) {
  const { paymentStatus, refundAmount, refundReference } = req.body as {
    paymentStatus: PaymentStatus;
    refundAmount?: number;
    refundReference?: string;
  };
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, "Order not found.");

  order.paymentStatus = paymentStatus;
  if (paymentStatus === "refunded") {
    order.refundAmount = refundAmount;
    order.refundReference = refundReference;
  }
  await order.save();

  // See updateOrderStatus above — admin responses populate customer so the
  // client doesn't clobber the populated order already in state.
  await order.populate("customer", "name email phone");
  res.json(order);
}
