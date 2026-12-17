import { Router } from 'express';
import { authMiddleware } from '@core/middlewares/auth.middleware.ts';
import { requireAdmin } from '@core/middlewares/access.middleware.ts';
import { orderPaymentLimiter } from '@core/middlewares/ratelimit.middleware.ts';
import { zodValidate } from '@core/middlewares/zod.validator.js';
import { createPaymentOrderSchema, refundPaymentSchema, verifyPaymentSchema } from './payment.validator.js';
import { getAllPayments, createPaymentOrder, verifyPayment, refundPayment, handleWebhook } from './payment.controller.js';

const router = Router();

// Razorpay webhook authenticates via HMAC x-razorpay-signature on req.rawBody
router.post('/webhook', handleWebhook);

router.use(authMiddleware);

router.get('/', requireAdmin, getAllPayments);

router.post(
  '/create-order',
  orderPaymentLimiter,
  zodValidate(createPaymentOrderSchema, 'body', 'CreatePaymentOrderSchema'),
  createPaymentOrder
);

router.post(
  '/verify',
  orderPaymentLimiter,
  zodValidate(verifyPaymentSchema, 'body', 'VerifyPaymentSchema'),
  verifyPayment
);

router.post(
  '/refund',
  requireAdmin,
  zodValidate(refundPaymentSchema, 'body', 'RefundPaymentSchema'),
  refundPayment
);

export default router;