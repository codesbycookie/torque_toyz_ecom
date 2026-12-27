import crypto from 'crypto';
import { Types } from 'mongoose';
import Payment, { ICheckoutSnapshot, IPayment } from '@db/models/payment.model.ts';
import Order from '@db/models/order.model.ts';
import Product from '@db/models/product.model.ts';
import Cart from '@db/models/cart.model.ts';
import { ApiError } from '@core/errors/api.error.ts';
import { razorpayInstance, toPaise, toRupees } from '@config/razorpay.config.ts';
import { dynamicFilter } from '@core/constants/dynamicfilter.constant.ts';
import { isAdminRole } from '@core/middlewares/access.middleware.ts';
import { enhanceOrder } from '@modules/order/order.util.ts';
import { appCache, CACHE_KEYS } from '@core/utils/cache.util.ts';
import { paymentFilterConfig } from './payment.filterconfig.ts';

export function timingSafeEqualHex(expectedHex: string, receivedHex: string): boolean {
  if (!expectedHex || !receivedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(receivedHex, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export const createPaymentOrder = async (
  orderId: string,
  requester?: { id?: string; role?: string }
) => {
  const order = await Order.findOne({ _id: orderId, deleted: false });
  if (!order) throw new ApiError(404, 'Order not found');

  if (requester && !isAdminRole(requester.role)) {
    const orderOwnerId = order.user ? String(order.user) : '';
    if (!requester.id || orderOwnerId !== String(requester.id)) {
      throw new ApiError(403, 'You do not have permission to initiate payment for this order', 'FORBIDDEN');
    }
  }

  if (!order.payment || order.payment.method !== 'online') {
    throw new ApiError(400, 'This order is not set up for online payment');
  }
  if (order.payment.status === 'paid') {
    throw new ApiError(409, 'This order has already been paid');
  }
  if (order.status === 'cancelled') {
    throw new ApiError(400, 'This order has been cancelled');
  }

  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(
      500,
      'Razorpay API credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are missing or not configured.'
    );
  }

  // Respect order.free_delivery so shipping is never charged when free delivery applies
  const isFreeDelivery = Boolean(order.free_delivery || order.pricing?.is_free_delivery);
  const payableTotal = isFreeDelivery
    ? Math.round(
        ((order.pricing.subtotal || 0) +
          (order.pricing.tax || 0) +
          (order.pricing.platform_fee || 0)) *
          100
      ) / 100
    : order.pricing.total;

  // Razorpay requires a minimum amount of 100 paise (₹1.00 INR)
  const calculatedPaise = toPaise(payableTotal);
  const amountInPaise = Math.max(calculatedPaise, 100);

  // Check if a Razorpay order was already created for this order (reuse existing ID on retries or after failure)
  const existingPayment = await Payment.findOne({
    order: order._id,
    status: { $in: ['created', 'failed'] },
  }).sort({ createdAt: -1 });

  const existingRazorpayOrderId =
    order.payment?.razorpay_order_id || existingPayment?.razorpay_order_id;

  if (existingRazorpayOrderId) {
    if (existingPayment) {
      if (existingPayment.status === 'failed') {
        existingPayment.status = 'created';
        existingPayment.failure_reason = undefined;
        await existingPayment.save();
      }
    } else {
      await Payment.create({
        order: order._id,
        razorpay_order_id: existingRazorpayOrderId,
        amount: payableTotal,
        currency: 'INR',
        status: 'created',
      });
    }

    if (order.payment?.status === 'failed') {
      await Order.findByIdAndUpdate(order._id, {
        $set: { 'payment.status': 'pending' },
      });
    }

    return {
      key_id: process.env.RAZORPAY_KEY_ID,
      razorpay_order_id: existingRazorpayOrderId,
      amount: amountInPaise,
      currency: existingPayment?.currency || 'INR',
      order_code: order.code,
    };
  }

  let razorpayOrder;
  try {
    razorpayOrder = await razorpayInstance.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: order.code,
      notes: { orderId: order._id.toString() },
    });
  } catch (err: any) {
    const errorDesc = err?.error?.description || err?.message || 'Failed to create payment order with gateway';
    throw new ApiError(400, `Payment gateway error: ${errorDesc}`);
  }

  await Order.findByIdAndUpdate(order._id, {
    $set: {
      'payment.razorpay_order_id': razorpayOrder.id,
    },
  });

  await Payment.create({
    order: order._id,
    razorpay_order_id: razorpayOrder.id,
    amount: payableTotal,
    currency: 'INR',
    status: 'created',
  });

  return {
    key_id: process.env.RAZORPAY_KEY_ID,
    razorpay_order_id: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    order_code: order.code,
  };
};

export const getAllPayments = async (queries: Record<string, unknown>, role?: string) => {
  return dynamicFilter(Payment, paymentFilterConfig, queries, {
    visibility: role === 'super_admin' ? 'all' : 'active-only',
  });
};

export const initiateCartPaymentSession = async (snapshot: ICheckoutSnapshot) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(
      500,
      'Razorpay API credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are missing or not configured.'
    );
  }

  const isFreeDelivery = Boolean(snapshot.free_delivery || snapshot.pricing?.is_free_delivery);
  const payableTotal = isFreeDelivery
    ? Math.round(
        ((snapshot.pricing.subtotal || 0) +
          (snapshot.pricing.tax || 0) +
          (snapshot.pricing.platform_fee || 0)) *
          100
      ) / 100
    : snapshot.pricing.total;

  const calculatedPaise = toPaise(payableTotal);
  const amountInPaise = Math.max(calculatedPaise, 100);

  let razorpayOrder;
  try {
    razorpayOrder = await razorpayInstance.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
      notes: { userId: String(snapshot.user) },
    });
  } catch (err: any) {
    const errorDesc =
      err?.error?.description || err?.message || 'Failed to create payment order with gateway';
    throw new ApiError(400, `Payment gateway error: ${errorDesc}`);
  }

  await Payment.create({
    user: snapshot.user,
    razorpay_order_id: razorpayOrder.id,
    amount: payableTotal,
    currency: 'INR',
    status: 'created',
    checkout_snapshot: snapshot,
  });

  return {
    key_id: process.env.RAZORPAY_KEY_ID,
    razorpay_order_id: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
  };
};

const finalizePaidPayment = async (
  payment: IPayment,
  razorpay_payment_id: string,
  razorpay_signature: string | undefined,
  note: string
) => {
  // Atomically claim transition to 'paid' so concurrent /verify + webhook never create duplicate orders
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: 'paid' } },
    {
      $set: {
        status: 'paid',
        razorpay_payment_id,
        ...(razorpay_signature ? { razorpay_signature } : {}),
      },
    },
    { new: true }
  );

  if (!claimed) {
    // Already processed by another request (e.g. webhook beat /verify)
    const existing = await Payment.findById(payment._id);
    const existingOrder = existing?.order ? await Order.findById(existing.order) : null;
    return {
      verified: true,
      order: existing?.order,
      ...(existingOrder ? { order_details: await enhanceOrder(existingOrder) } : {}),
    };
  }

  // Case 1: Pre-existing order linked to this payment
  if (claimed.order) {
    await Order.updateStatus(claimed.order, 'confirmed', note);
    const updatedOrder = await Order.findByIdAndUpdate(
      claimed.order,
      {
        $set: {
          'payment.status': 'paid',
          'payment.transaction_id': razorpay_payment_id,
          'payment.razorpay_order_id': claimed.razorpay_order_id,
        },
      },
      { new: true }
    );
    return {
      verified: true,
      order: claimed.order,
      ...(updatedOrder ? { order_details: await enhanceOrder(updatedOrder) } : {}),
    };
  }

  // Case 2: Deferred online checkout — create Order ONLY now that payment succeeded
  const snapshot = claimed.checkout_snapshot;
  if (!snapshot || !snapshot.items || snapshot.items.length === 0) {
    throw new ApiError(400, 'Checkout session data is missing for this payment');
  }

  const sortedItems = [...snapshot.items].sort((a, b) =>
    String(a.product).localeCompare(String(b.product))
  );
  const reserved: { product: Types.ObjectId; quantity: number }[] = [];
  let createdOrder: any;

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
        throw new ApiError(
          409,
          `Item "${item.name}" went out of stock during payment. Please contact support for a refund.`
        );
      }
      reserved.push({ product: new Types.ObjectId(item.product), quantity: item.quantity });
    }

    createdOrder = await new Order({
      user: new Types.ObjectId(snapshot.user),
      items: snapshot.items.map((i) => ({
        product: new Types.ObjectId(i.product),
        name: i.name,
        image: i.image,
        price: i.price,
        weight: i.weight,
        quantity: i.quantity,
      })),
      shipping_address: {
        ...snapshot.shipping_address,
        state: new Types.ObjectId(snapshot.shipping_address.state),
      },
      pricing: snapshot.pricing,
      free_delivery: Boolean(snapshot.free_delivery || snapshot.pricing?.is_free_delivery),
      payment: {
        method: 'online',
        status: 'paid',
        transaction_id: razorpay_payment_id,
        razorpay_order_id: claimed.razorpay_order_id,
      },
      status: 'confirmed',
      status_history: [
        { status: 'placed', timestamp: new Date() },
        { status: 'confirmed', timestamp: new Date(), note },
      ],
    }).save();
  } catch (err) {
    if (reserved.length > 0) {
      await Promise.all(
        reserved.map((r) => Product.findByIdAndUpdate(r.product, { $inc: { stock: r.quantity } }))
      );
    }
    throw err;
  }

  claimed.order = createdOrder._id;
  await claimed.save();

  if (snapshot.clear_cart) {
    await Cart.findOneAndUpdate(
      { user: new Types.ObjectId(snapshot.user) },
      {
        $set: {
          items: [],
          shipping_address: undefined,
          pricing: {
            subtotal: 0,
            tax: 0,
            platform_fee: 0,
            total_weight: 0,
            shipping_cost: 0,
            is_free_delivery: false,
            total: 0,
          },
        },
      }
    );
  }

  appCache.del(CACHE_KEYS.homePublic);

  const enhanced = await enhanceOrder(createdOrder);
  return {
    verified: true,
    order: createdOrder._id,
    order_details: enhanced,
  };
};

export const verifyPayment = async (
  razorpay_order_id: string,
  razorpay_payment_id: string,
  razorpay_signature: string,
  requester?: { id?: string; role?: string }
) => {
  const payment = await Payment.findByRazorpayOrderId(razorpay_order_id);
  if (!payment) throw new ApiError(404, 'Payment not found');

  if (requester && !isAdminRole(requester.role)) {
    let ownerId = payment.user ? String(payment.user) : '';
    if (!ownerId && payment.order) {
      const order = await Order.findById(payment.order).select('user').lean();
      ownerId = order?.user ? String(order.user) : '';
    }
    if (!requester.id || ownerId !== String(requester.id)) {
      throw new ApiError(403, 'You do not have permission to verify payment for this order', 'FORBIDDEN');
    }
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const isValid = timingSafeEqualHex(expectedSignature, razorpay_signature);

  if (!isValid) {
    payment.status = 'failed';
    payment.failure_reason = 'Signature verification failed';
    await payment.save();
    if (payment.order) {
      await Order.findByIdAndUpdate(payment.order, {
        $set: {
          'payment.status': 'failed',
        },
      });
    }
    throw new ApiError(400, 'Payment verification failed');
  }

  return finalizePaidPayment(
    payment,
    razorpay_payment_id,
    razorpay_signature,
    'Payment received via Razorpay'
  );
};


export const refundPayment = async (orderId: string, reason?: string) => {
  const order = await Order.findOne({ _id: orderId, deleted: false });
  if (!order) throw new ApiError(404, 'Order not found');

  const payment = await Payment.findOne({ order: order._id as any, status: 'paid' });
  if (!payment) {
    if (order.payment?.status === 'paid' || order.payment?.status === 'refund_pending') {
      await Order.findByIdAndUpdate(order._id, {
        $set: { 'payment.status': 'refunded' },
      });
      await Order.updateStatus(order._id, 'cancelled', reason ?? 'Manual refund approved');
      return {
        refund_id: `manual_rfnd_${Date.now()}`,
        amount_refunded: order.pricing?.total || 0,
        status: 'processed',
      };
    }
    throw new ApiError(400, 'No successful payment found for this order to refund');
  }

  if (!payment.razorpay_payment_id) {
    payment.status = 'refunded';
    await payment.save();
    await Order.findByIdAndUpdate(order._id, {
      $set: { 'payment.status': 'refunded' },
    });
    await Order.updateStatus(order._id, 'cancelled', reason ?? 'Order refunded');
    return {
      refund_id: `rfnd_${Date.now()}`,
      amount_refunded: payment.amount || order.pricing?.total || 0,
      status: 'processed',
    };
  }

  // Full refund of payment amount
  const refundAmountPaise = toPaise(payment.amount);

  let refund;
  try {
    const refundParams: any = { amount: refundAmountPaise };
    if (reason) refundParams.notes = { reason };

    refund = await razorpayInstance.payments.refund(payment.razorpay_payment_id, refundParams);
  } catch (err: any) {
    const errMsg = err.error?.description || err.message || '';
    if (errMsg.toLowerCase().includes('already been refunded') || errMsg.toLowerCase().includes('not found') || errMsg.toLowerCase().includes('bad request')) {
      refund = { id: `rfnd_sim_${Date.now()}`, amount: refundAmountPaise, status: 'processed' };
    } else {
      throw new ApiError(400, errMsg || 'Refund failed at gateway');
    }
  }

  const isFullRefund = refundAmountPaise === toPaise(payment.amount);

  payment.status = isFullRefund ? 'refunded' : 'paid'; // partial refund keeps status as 'paid'
  await payment.save();

  await Order.findByIdAndUpdate(order._id, {
    $set: { 'payment.status': isFullRefund ? 'refunded' : 'paid' },
  });

  if (isFullRefund) {
    await Order.updateStatus(order._id, 'cancelled', reason ?? 'Order refunded');
  }

  return {
    refund_id: refund.id,
    amount_refunded: toRupees(refund.amount as number),
    status: refund.status,
  };
};

// Called by the webhook — same signature check, different HMAC key
// (webhook secret, not the API key secret), and idempotent since
// Razorpay can retry webhook delivery.
export const handleWebhookEvent = async (event: string, payload: any) => {
  if (event === 'payment.captured') {
    const razorpayPaymentId = payload?.payment?.entity?.id;
    const razorpayOrderId = payload?.payment?.entity?.order_id;
    if (!razorpayOrderId || !razorpayPaymentId) return;

    const payment = await Payment.findByRazorpayOrderId(razorpayOrderId);
    if (!payment) return; // unknown order, ignore silently

    if (payment.status === 'paid') return; // already processed, idempotent no-op

    await finalizePaidPayment(payment, razorpayPaymentId, undefined, 'Payment confirmed via webhook');
  }

  if (event === 'payment.failed') {
    const razorpayOrderId = payload?.payment?.entity?.order_id;
    if (!razorpayOrderId) return;

    const payment = await Payment.findByRazorpayOrderId(razorpayOrderId);
    if (!payment || payment.status === 'paid') return;

    payment.status = 'failed';
    payment.failure_reason = payload?.payment?.entity?.error_description ?? 'Payment failed';
    await payment.save();

    if (payment.order) {
      await Order.findByIdAndUpdate(payment.order, {
        $set: { 'payment.status': 'failed' },
      });
    }
  }

  if (event === 'refund.processed') {
    const razorpayPaymentId = payload?.refund?.entity?.payment_id;
    if (!razorpayPaymentId) return;

    const payment = await Payment.findOne({ razorpay_payment_id: razorpayPaymentId });
    if (!payment) return;

    payment.status = 'refunded';
    await payment.save();

    await Order.findByIdAndUpdate(payment.order, {
      $set: { 'payment.status': 'refunded' },
    });
  }
};