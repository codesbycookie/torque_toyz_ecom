import { Router } from "express";
import { authMiddleware } from "@core/middlewares/auth.middleware.ts";
import { requireAdmin } from "@core/middlewares/access.middleware.ts";
import { orderPaymentLimiter, invoiceLimiter } from "@core/middlewares/ratelimit.middleware.ts";
import { zodValidate } from "@core/middlewares/zod.validator.js";
import {
  createOrderSchema,
  updateStatusSchema,
  updatePaymentStatusSchema,
  updateDeliveryPartnerUrl,
} from "./order.validator.js";

import {
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  downloadOrderInvoice,
  updateOrderStatus,
  updatePaymentStatus,
  deleteOrder,
  retrieveOrder,
  setDeliveryPartnerUrl,
} from "./order.controller.ts";

const router = Router();

router.use(authMiddleware);

router.post(
  "/",
  orderPaymentLimiter,
  zodValidate(createOrderSchema, "body", "CreateOrderSchema"),
  createOrder,
);

router.get("/", requireAdmin, getAllOrders);

router.get("/my-orders", getMyOrders);
router.get("/mine", getMyOrders);

router.get("/:id/invoice", invoiceLimiter, downloadOrderInvoice);
router.get("/:id", getOrderById);

router.patch(
  "/:id/status",
  requireAdmin,
  zodValidate(updateStatusSchema, "body", "UpdateStatusSchema"),
  updateOrderStatus,
);

router.patch(
  "/:id/payment-status",
  requireAdmin,
  zodValidate(updatePaymentStatusSchema, "body", "UpdatePaymentStatusSchema"),
  updatePaymentStatus,
);

router.patch("/:id/delivery-partner-url", requireAdmin, zodValidate(updateDeliveryPartnerUrl), setDeliveryPartnerUrl);

router.delete("/:id", requireAdmin, deleteOrder);

router.put("/:id/retrieve", requireAdmin, retrieveOrder);

export default router;
