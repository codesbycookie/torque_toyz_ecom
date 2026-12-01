import { Router } from "express";
import { authMiddleware } from "@core/middlewares/auth.middleware.ts";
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
  zodValidate(createOrderSchema, "body", "CreateOrderSchema"),
  createOrder,
);

router.get("/", getAllOrders);

router.get("/my-orders", getMyOrders);
router.get("/mine", getMyOrders);

router.get("/:id/invoice", downloadOrderInvoice);
router.get("/:id", getOrderById);

router.patch(
  "/:id/status",
  zodValidate(updateStatusSchema, "body", "UpdateStatusSchema"),
  updateOrderStatus,
);

router.patch(
  "/:id/payment-status",
  zodValidate(updatePaymentStatusSchema, "body", "UpdatePaymentStatusSchema"),
  updatePaymentStatus,
);

router.patch("/:id/delivery-partner-url", zodValidate(updateDeliveryPartnerUrl), setDeliveryPartnerUrl);

router.delete("/:id", deleteOrder);

router.put("/:id/retrieve", retrieveOrder);

export default router;
