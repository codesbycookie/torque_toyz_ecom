import Order, { IOrderItem, IOrder } from "@db/models/order.model.ts";
import { Types } from "mongoose";
import Product from "@db/models/product.model.ts";
import Location from "@db/models/location.model.ts";
import Setting from "@db/models/setting.model.ts";
import Payment from "@db/models/payment.model.ts";
import { createPaymentOrder } from "@modules/payment/payment.services.ts";
import { dynamicFilter } from "@core/constants/dynamicfilter.constant.ts";
import { appCache, CACHE_KEYS } from "@core/utils/cache.util.ts";
import { Role } from "@typings/auth.types.js";
import { ApiError } from "@core/errors/api.error.ts";
import { getVisibility } from "./order.constant.ts";
import { enhanceOrder } from "./order.util.ts";
import { orderFilterConfig } from "./order.filterconfig.ts";
import { CreateOrderPayload, OrderStatus, PaymentStatus } from "@typings/order.types.ts";

export const getShippingSlab = async (stateId: any, totalWeight: number) => {
  let slab = await Location.findRateForWeight(stateId, totalWeight);
  if (!slab) {
    const targetId = typeof stateId === "object" && stateId !== null && "_id" in stateId ? stateId._id : stateId;
    const loc = await Location.findOne({ _id: targetId, deliverable: true });
    if (loc && loc.slabs && loc.slabs.length > 0) {
      const sorted = [...loc.slabs].sort((a, b) => b.max - a.max);
      if (totalWeight > sorted[0].max) {
        slab = sorted[0];
      }
    }
  }
  return slab;
};

export const calculateOrderPricing = async (
  items: { price: number; weight: number; quantity: number }[],
  stateId: any
) => {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const total_weight = items.reduce((sum, i) => sum + i.weight * i.quantity, 0);

  const [loc, pricingSettings] = await Promise.all([
    Location.findById(stateId).select("deliverable free_delivery").lean(),
    Setting.getMany(["free_delivery", "gst_percentage", "platform_fee"]),
  ]);

  const rawFreeDelivery = pricingSettings.free_delivery;
  const settingGst = pricingSettings.gst_percentage;
  const settingPlatformFee = pricingSettings.platform_fee;

  if (!loc || !loc.deliverable) {
    throw new ApiError(400, "Shipping is not available for the selected location");
  }

  const isGlobalFreeDelivery = rawFreeDelivery === true || rawFreeDelivery === "true";
  const free_delivery = isGlobalFreeDelivery || loc.free_delivery === true;

  let shipping_cost = 0;
  if (!free_delivery) {
    const slab = await getShippingSlab(stateId, total_weight);
    if (!slab) {
      throw new ApiError(400, "No delivery rate available for this location/weight");
    }
    shipping_cost = slab.rate;
  }

  const parsedGst =
    settingGst !== null && settingGst !== undefined && settingGst !== ""
      ? Number(settingGst)
      : 0;
  const gstRate = Number.isFinite(parsedGst) && parsedGst >= 0 ? parsedGst : 0;
  const tax = Math.round(subtotal * (gstRate / 100) * 100) / 100;

  const parsedPlatformFee =
    settingPlatformFee !== null && settingPlatformFee !== undefined && settingPlatformFee !== ""
      ? Number(settingPlatformFee)
      : 0;
  const platform_fee =
    items.length > 0 && Number.isFinite(parsedPlatformFee) && parsedPlatformFee > 0
      ? Math.round(parsedPlatformFee * 100) / 100
      : 0;

  const pricing = {
    subtotal,
    tax,
    platform_fee,
    total_weight,
    shipping_cost,
    is_free_delivery: free_delivery,
    total: Math.round((subtotal + shipping_cost + tax + platform_fee) * 100) / 100,
  };

  return { free_delivery, pricing };
};

export const createOrder = async (userId: string, data: CreateOrderPayload) => {
  const products = await Product.find(
    {
      _id: { $in: data.items.map((i) => i.product) },
      active: true,
      deleted: false,
    },
    "name images price weight stock"
  ).lean();

  const productIds = new Set<string>();

  const items = data.items.map((item: any) => {
    const pid = String(item.product);
    if (productIds.has(pid)) {
      throw new ApiError(400, `Duplicate product in order: ${pid}`);
    }
    productIds.add(pid);

    const p = products.find((p) => String(p._id) === pid);
    if (!p) {
      throw new ApiError(400, `Product ${pid} not found or inactive`);
    }

    if (p.stock < item.quantity) {
      throw new ApiError(400, `Insufficient stock for ${p.name}`);
    }

    return {
      product: p._id,
      name: p.name,
      image: p.images?.[0] || "https://placehold.co/600x400?text=No+Image",
      price: p.price,
      weight: p.weight,
      quantity: item.quantity,
    };
  });

  const { free_delivery, pricing } = await calculateOrderPricing(
    items,
    data.shipping_address.state
  );

  // Atomically reserve stock with $gte guard in deterministic product-ID order
  // to prevent race-condition overselling under concurrent checkouts.
  const sortedItems = [...items].sort((a, b) => String(a.product).localeCompare(String(b.product)));
  const reserved: { product: Types.ObjectId; quantity: number }[] = [];
  let order: IOrder;

  try {
    for (const item of sortedItems) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          active: true,
          deleted: false,
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updated) {
        throw new ApiError(400, `Insufficient stock for ${item.name}`);
      }

      reserved.push({ product: item.product, quantity: item.quantity });
    }

    order = await Order.createOrder({
      user: new Types.ObjectId(userId),
      items,
      shipping_address: data.shipping_address,
      pricing,
      free_delivery,
      status: "placed",
      payment: { method: data.payment_method },
    });
  } catch (err) {
    if (reserved.length > 0) {
      await Promise.all(
        reserved.map((r) =>
          Product.findByIdAndUpdate(r.product, { $inc: { stock: r.quantity } })
        )
      );
    }
    throw err;
  }

  appCache.del(CACHE_KEYS.homePublic);

  const enhanced = await enhanceOrder(order);

  if (data.payment_method === "online") {
    try {
      const razorpayData = await createPaymentOrder(String(order._id));
      const orderObj = typeof (enhanced as any).toObject === "function" ? (enhanced as any).toObject() : enhanced;
      return {
        ...orderObj,
        razorpay: razorpayData,
        payment: {
          ...orderObj.payment,
          razorpay_order_id: razorpayData.razorpay_order_id,
          key_id: razorpayData.key_id,
          amount: razorpayData.amount,
          currency: razorpayData.currency,
        },
      };
    } catch (paymentErr) {
      console.error("Failed to initialize razorpay order during createOrder:", paymentErr);
      return enhanced;
    }
  }

  return enhanced;
};

export const getAllOrders = async (queries: Record<string, unknown>, role?: Role) => {
  return dynamicFilter(Order, orderFilterConfig, queries, {
    visibility: getVisibility(role),
  });
};

export const getOrdersByUser = async (user: any, queries: Record<string, unknown>) => {
  const userId = user?.id || user?._id;
  return dynamicFilter(Order, orderFilterConfig, queries, {
    visibility: getVisibility(user?.role),
    rawQuery: { user: userId },
  });
};

export const getOrderById = async (id: string) => {
  const query = Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { code: id }], deleted: false }
    : { code: id, deleted: false };
  const order = await Order.findOne(query);
  if (!order) return null;
  return enhanceOrder(order);
};

export const updateOrderStatus = async (
  id: string,
  status: OrderStatus,
  note?: string,
  deliveryPartnerUrl?: string,
  trackingId?: string
) => {
  const query = Types.ObjectId.isValid(id)
    ? { $or: [{ _id: id }, { code: id }], deleted: false }
    : { code: id, deleted: false };
  const existingOrder = await Order.findOne(query);

  if (!existingOrder) return null;

  if (existingOrder.status === "cancelled") {
    throw new ApiError(400, "Cannot change status of a cancelled order");
  }

  // Restock products if order status is transitioning to cancelled
  if (status === "cancelled") {
    await Promise.all(
      existingOrder.items.map((i: IOrderItem) =>
        Product.findByIdAndUpdate(i.product, { $inc: { stock: i.quantity } })
      )
    );
    appCache.del(CACHE_KEYS.homePublic);
  }

  const updateFields: Record<string, any> = { status };
  if (deliveryPartnerUrl) {
    updateFields.delivery_partner_url = deliveryPartnerUrl;
  }
  if (trackingId) {
    updateFields.tracking_id = trackingId;
  }
  const isPaid = existingOrder.payment?.status === "paid";
  if (status === "cancelled") {
    if (isPaid) {
      updateFields["payment.status"] = "refund_pending";
    } else if (existingOrder.payment?.status !== "refunded") {
      updateFields["payment.status"] = "cancelled";
    }

    // If order gets cancelled and payment was created/failed, mark Payment document status as 'cancelled'
    await Payment.updateMany(
      { order: existingOrder._id, status: { $in: ["created", "failed"] } },
      { $set: { status: "cancelled", failure_reason: "Order was cancelled before payment completion" } }
    );
  }

  const statusNote =
    status === "cancelled" && isPaid
      ? (note ? `${note} (Refund pending)` : "Cancelled - Refund pending")
      : note;

  const updated = await Order.findOneAndUpdate(
    { _id: existingOrder._id, deleted: false },
    {
      $set: updateFields,
      $push: {
        status_history: {
          status,
          timestamp: new Date(),
          ...(statusNote && { note: statusNote }),
        },
      },
    },
    { new: true }
  );

  if (!updated) return null;
  return enhanceOrder(updated);
};

export const updatePaymentStatus = async (
  id: string,
  status: PaymentStatus,
  transaction_id?: string
) => {
  const updated = await Order.findOneAndUpdate(
    { _id: id, deleted: false },
    {
      $set: {
        "payment.status": status,
        ...(transaction_id && { "payment.transaction_id": transaction_id }),
      },
    },
    { new: true }
  );
  if (!updated) return null;
  return enhanceOrder(updated);
};

export const removeOrder = async (id: string) => {
  const removed = await Order.removeOrder(id);
  if (!removed) return null;
  return enhanceOrder(removed);
};

export const retrieveOrder = async (id: string) => {
  const retrieved = await Order.retrieveOrder(id);
  if (!retrieved) return null;
  return enhanceOrder(retrieved);
};

export const setDeliveryPartnerUrl = async (id: string, url: string, trackingId?: string) => {
  const updated = await Order.updateDeliveryPartnerUrl(id, url, trackingId);
  if (!updated) return null;
  return enhanceOrder(updated);
};
