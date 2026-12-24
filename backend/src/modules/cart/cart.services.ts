import Cart, { ICart } from "@db/models/cart.model.ts";
import Order from "@db/models/order.model.ts";
import Product from "@db/models/product.model.ts";
import Location from "@db/models/location.model.ts";
import Setting from "@db/models/setting.model.ts";
import Wishlist from "@db/models/wishlist.model.ts";
import { Types } from "mongoose";
import { ApiError } from "@core/errors/api.error.ts";
import { appCache, CACHE_KEYS } from "@core/utils/cache.util.ts";
import { getShippingSlab } from "@modules/order/order.services.ts";
import { enhanceCart } from "./cart.util.ts";
import { enhanceOrder } from "@modules/order/order.util.ts";
import { createPaymentOrder, initiateCartPaymentSession } from "@modules/payment/payment.services.ts";

export const recalculateCartPricing = async (cart: any) => {
  let subtotal = 0;
  let total_weight = 0;

  if (cart.items && cart.items.length > 0) {
    const productIds = cart.items.map((i: any) => i.product);
    const products = await Product.find({ _id: { $in: productIds } }).lean();

    for (const item of cart.items) {
      const p = products.find((prod) => String(prod._id) === String(item.product));
      if (p) {
        item.name = p.name;
        item.image = p.images?.[0] || "https://placehold.co/600x400?text=No+Image";
        item.price = p.price;
        item.weight = p.weight;

        subtotal += p.price * item.quantity;
        total_weight += p.weight * item.quantity;
      }
    }
  }

  let shipping_cost = 0;
  const isGlobalFreeDelivery = await Setting.get("free_delivery");
  let isLocationFreeDelivery = false;

  if (cart.shipping_address && cart.shipping_address.state) {
    const stateId =
      typeof cart.shipping_address.state === "object" && "_id" in cart.shipping_address.state
        ? cart.shipping_address.state._id
        : cart.shipping_address.state;
    const loc = await Location.findOne({ _id: stateId, deliverable: true })
      .select("free_delivery")
      .lean();
    isLocationFreeDelivery = Boolean(loc?.free_delivery);

    if (!isGlobalFreeDelivery && !isLocationFreeDelivery) {
      const slab = await getShippingSlab(cart.shipping_address.state, total_weight);
      if (slab) {
        shipping_cost = slab.rate;
      }
    }
  }

  const isFreeDelivery = Boolean(isGlobalFreeDelivery) || isLocationFreeDelivery;

  const settingGst = await Setting.get("gst_percentage");
  const gstRate = typeof settingGst === "number" ? settingGst : 18;
  const tax = Math.round(subtotal * (gstRate / 100) * 100) / 100;

  const settingPlatformFee = await Setting.get("platform_fee");
  const hasItems = Boolean(cart.items && cart.items.length > 0);
  const platform_fee =
    hasItems && typeof settingPlatformFee === "number" && settingPlatformFee > 0
      ? Math.round(settingPlatformFee * 100) / 100
      : 0;

  cart.pricing = {
    subtotal,
    tax,
    platform_fee,
    total_weight,
    shipping_cost,
    is_free_delivery: Boolean(isFreeDelivery),
    total: Math.round((subtotal + shipping_cost + tax + platform_fee) * 100) / 100,
  };

  await cart.save();
};

export const getCart = async (userId: string) => {
  let cart = await Cart.findOne({ user: userId, deleted: false });

  if (!cart) {
    cart = await new Cart({
      user: new Types.ObjectId(userId),
      items: [],
    }).save();
  }

  await recalculateCartPricing(cart);
  return enhanceCart(cart);
};

const resolveCleanProductId = (productId: any): string => {
  if (!productId) return "";
  if (typeof productId === "string") return productId;
  if (typeof productId === "object") {
    return String(productId._id || productId.id || productId.product || "");
  }
  return String(productId);
};

export const addItemToCart = async (
  userId: string,
  productId: any,
  quantity: number = 1
) => {
  const cleanProductId = resolveCleanProductId(productId);
  if (!cleanProductId) {
    throw new ApiError(400, "Invalid product ID");
  }

  const cartObj = await getCart(userId);
  const cartRaw = await Cart.findById(cartObj._id || cartObj.id);
  if (!cartRaw) throw new ApiError(404, "Cart not found");

  const product = await Product.findById(cleanProductId);
  if (!product || !product.active || product.deleted) {
    throw new ApiError(400, `Product ${cleanProductId} not found or inactive`);
  }

  if (product.stock < quantity) {
    throw new ApiError(400, `Insufficient stock for ${product.name}`);
  }

  const existingItem = cartRaw.items.find((i: any) => String(i.product) === cleanProductId);
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cartRaw.items.push({
      product: product._id,
      name: product.name,
      image: product.images?.[0] || "https://placehold.co/600x400?text=No+Image",
      price: product.price,
      weight: product.weight,
      quantity,
    });
  }

  await recalculateCartPricing(cartRaw);

  try {
    await Wishlist.removeProduct(userId, cleanProductId);
  } catch {
    // Ignore if wishlist removal fails
  }

  return enhanceCart(cartRaw);
};

export const updateCartItemQuantity = async (
  userId: string,
  productId: any,
  quantity: number
) => {
  const cleanProductId = resolveCleanProductId(productId);

  const cartObj = await getCart(userId);
  const cartRaw = await Cart.findById(cartObj._id || cartObj.id);
  if (!cartRaw) throw new ApiError(404, "Cart not found");

  const existingItem = cartRaw.items.find((i: any) => String(i.product) === cleanProductId);
  if (!existingItem) {
    throw new ApiError(404, "Item not found in cart");
  }

  if (quantity <= 0) {
    cartRaw.items = cartRaw.items.filter((i: any) => String(i.product) !== cleanProductId);
  } else {
    existingItem.quantity = quantity;
  }

  await recalculateCartPricing(cartRaw);
  return enhanceCart(cartRaw);
};

export const removeItemFromCart = async (
  userId: string,
  productId: any
) => {
  const cleanProductId = resolveCleanProductId(productId);

  const cartObj = await getCart(userId);
  const cartRaw = await Cart.findById(cartObj._id || cartObj.id);
  if (!cartRaw) throw new ApiError(404, "Cart not found");

  cartRaw.items = cartRaw.items.filter((i: any) => String(i.product) !== cleanProductId);

  await recalculateCartPricing(cartRaw);
  return enhanceCart(cartRaw);
};

export const resolveLocationObjectId = async (stateVal: any): Promise<Types.ObjectId> => {
  if (!stateVal) {
    throw new ApiError(400, "Shipping address state is required");
  }

  const str = String(stateVal).trim();
  if (Types.ObjectId.isValid(str) && String(new Types.ObjectId(str)) === str) {
    return new Types.ObjectId(str);
  }

  const escapedState = str.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // Lookup by exact state name
  const loc = await Location.findOne({
    state: { $regex: new RegExp(`^${escapedState}$`, "i") },
  });
  if (loc) {
    return loc._id as Types.ObjectId;
  }

  // Lookup by state prefix
  const locPrefix = await Location.findOne({
    state: { $regex: new RegExp(`^${escapedState}`, "i") },
  });
  if (locPrefix) {
    return locPrefix._id as Types.ObjectId;
  }

  throw new ApiError(400, `Invalid location state: "${str}" could not be resolved`);
};

export const updateCartShippingAddress = async (
  userId: string,
  shipping_address: any
) => {
  const cartObj = await getCart(userId);
  const cartRaw = await Cart.findById(cartObj._id || cartObj.id);
  if (!cartRaw) throw new ApiError(404, "Cart not found");

  if (shipping_address) {
    const resolvedState = await resolveLocationObjectId(shipping_address.state);
    cartRaw.shipping_address = {
      ...shipping_address,
      state: resolvedState,
    };
  } else {
    cartRaw.shipping_address = undefined;
  }

  await recalculateCartPricing(cartRaw);
  return enhanceCart(cartRaw);
};

export const clearCart = async (userId: string) => {
  const cartObj = await getCart(userId);
  const cartRaw = await Cart.findById(cartObj._id || cartObj.id);
  if (!cartRaw) throw new ApiError(404, "Cart not found");

  cartRaw.items = [];
  cartRaw.shipping_address = undefined;

  await recalculateCartPricing(cartRaw);
  return enhanceCart(cartRaw);
};

export const checkoutCart = async (
  userId: string,
  data: { payment_method: "online"; shipping_address?: any }
) => {
  const cartObj = await getCart(userId);
  const cartRaw = await Cart.findById(cartObj._id || cartObj.id);
  if (!cartRaw) throw new ApiError(404, "Cart not found");

  if (data.shipping_address) {
    const rawState = data.shipping_address.state || cartRaw.shipping_address?.state;
    let resolvedState: Types.ObjectId | undefined;
    if (rawState) {
      resolvedState = await resolveLocationObjectId(rawState);
    }
    cartRaw.shipping_address = {
      ...((cartRaw.shipping_address as any)?.toObject ? (cartRaw.shipping_address as any).toObject() : cartRaw.shipping_address),
      ...data.shipping_address,
      ...(resolvedState ? { state: resolvedState } : {}),
    };
  }

  if (!cartRaw.shipping_address || !cartRaw.shipping_address.state) {
    throw new ApiError(400, "Shipping address is incomplete");
  }

  if (cartRaw.items.length === 0) {
    throw new ApiError(400, "Cannot checkout an empty cart");
  }

  await recalculateCartPricing(cartRaw);

  const isGlobalFreeDelivery = await Setting.get("free_delivery");
  const isFreeDelivery = Boolean(isGlobalFreeDelivery) || Boolean(cartRaw.pricing.is_free_delivery);
  if (!isFreeDelivery && cartRaw.pricing.shipping_cost === 0) {
    const slab = await getShippingSlab(
      cartRaw.shipping_address.state,
      cartRaw.pricing.total_weight
    );
    if (!slab) {
      const loc = await Location.findById(cartRaw.shipping_address.state);
      if (!loc || !loc.deliverable) {
        throw new ApiError(400, "Shipping is not available for the selected location");
      }
      throw new ApiError(400, "No delivery rate available for this location/weight");
    } else {
      cartRaw.pricing.shipping_cost = slab.rate;
      cartRaw.pricing.is_free_delivery = false;
      cartRaw.pricing.total = Math.round((cartRaw.pricing.subtotal + (cartRaw.pricing.tax || 0) + (cartRaw.pricing.platform_fee || 0) + slab.rate) * 100) / 100;
    }
  } else if (isFreeDelivery) {
    cartRaw.pricing.shipping_cost = 0;
    cartRaw.pricing.is_free_delivery = true;
    cartRaw.pricing.total = Math.round((cartRaw.pricing.subtotal + (cartRaw.pricing.tax || 0) + (cartRaw.pricing.platform_fee || 0)) * 100) / 100;
  }

  // For online payments: DO NOT create an Order, deduct stock, or clear the cart yet.
  // Only create a Razorpay payment session with a checkout snapshot; the Order is created
  // exclusively after payment verification succeeds (or via payment.captured webhook).
  if (data.payment_method === "online") {
    const productIds = cartRaw.items.map((i: any) => i.product);
    const liveProducts = await Product.find(
      { _id: { $in: productIds }, active: true, deleted: false },
      "name stock"
    ).lean();

    for (const item of cartRaw.items) {
      const p = liveProducts.find((lp: any) => String(lp._id) === String(item.product));
      if (!p || p.stock < item.quantity) {
        throw new ApiError(400, `Insufficient stock for ${item.name}`);
      }
    }

    const snapshotItems = cartRaw.items.map((i: any) => ({
      product: i.product,
      name: i.name,
      image: i.image,
      price: i.price,
      weight: i.weight,
      quantity: i.quantity,
    }));

    const pricingSnapshot = {
      subtotal: cartRaw.pricing.subtotal,
      tax: cartRaw.pricing.tax || 0,
      platform_fee: cartRaw.pricing.platform_fee || 0,
      total_weight: cartRaw.pricing.total_weight,
      shipping_cost: cartRaw.pricing.shipping_cost,
      is_free_delivery: Boolean(cartRaw.pricing.is_free_delivery),
      total: cartRaw.pricing.total,
    };

    const razorpayData = await initiateCartPaymentSession({
      user: new Types.ObjectId(userId),
      items: snapshotItems,
      shipping_address: {
        door: cartRaw.shipping_address.door,
        street: cartRaw.shipping_address.street,
        city: cartRaw.shipping_address.city,
        state: cartRaw.shipping_address.state,
        pincode: cartRaw.shipping_address.pincode,
      },
      pricing: pricingSnapshot,
      clear_cart: true,
    });

    return {
      pending_payment: true,
      pricing: pricingSnapshot,
      razorpay: razorpayData,
      payment: {
        method: "online",
        status: "pending",
        razorpay_order_id: razorpayData.razorpay_order_id,
        key_id: razorpayData.key_id,
        amount: razorpayData.amount,
        currency: razorpayData.currency,
      },
    };
  }

  // COD flow: Atomically reserve stock with $gte guard in deterministic product-ID order
  // to prevent race-condition overselling under concurrent cart checkouts.
  const sortedItems = [...cartRaw.items].sort((a: any, b: any) =>
    String(a.product).localeCompare(String(b.product))
  );
  const reserved: { product: Types.ObjectId; quantity: number }[] = [];
  let newOrder: any;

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

    // Convert Cart to placed Order
    newOrder = await new Order({
      user: new Types.ObjectId(userId),
      items: cartRaw.items.map((i: any) => ({
        product: i.product,
        name: i.name,
        image: i.image,
        price: i.price,
        weight: i.weight,
        quantity: i.quantity,
      })),
      shipping_address: cartRaw.shipping_address,
      pricing: cartRaw.pricing,
      payment: {
        method: data.payment_method,
        status: "pending",
      },
      status: "placed",
    }).save();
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

  // Reset cart after converting to order
  cartRaw.items = [];
  cartRaw.shipping_address = undefined;
  await recalculateCartPricing(cartRaw);

  const enhanced = await enhanceOrder(newOrder);

  if (data.payment_method === "online") {
    try {
      const razorpayData = await createPaymentOrder(String(newOrder._id));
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
      console.error("Failed to initialize razorpay order during checkout:", paymentErr);
      return enhanced;
    }
  }

  return enhanced;
};
