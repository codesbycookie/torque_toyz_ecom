import { Router } from "express";
import { authMiddleware } from "@core/middlewares/auth.middleware.ts";
import { orderPaymentLimiter } from "@core/middlewares/ratelimit.middleware.ts";
import { zodValidate } from "@core/middlewares/zod.validator.js";
import {
  addItemSchema,
  updateQuantitySchema,
  updateShippingAddressSchema,
  checkoutCartSchema,
} from "./cart.validator.js";
import {
  getCart,
  addItemToCart,
  updateCartItemQuantity,
  removeItemFromCart,
  updateCartAddress,
  clearCart,
  checkoutCart,
} from "./cart.controller.ts";

const router = Router();

export const basePath = "/carts";

router.use(authMiddleware);

// Direct Cart Routes (All require logged in user)
router.get("/", getCart);
router.post("/items", zodValidate(addItemSchema, "body", "AddItemSchema"), addItemToCart);
router.put("/items", zodValidate(updateQuantitySchema, "body", "UpdateQuantitySchema"), updateCartItemQuantity);
router.delete("/items/:productId", removeItemFromCart);
router.put("/address", zodValidate(updateShippingAddressSchema, "body", "UpdateShippingAddressSchema"), updateCartAddress);
router.delete("/", clearCart);
router.post("/checkout", orderPaymentLimiter, zodValidate(checkoutCartSchema, "body", "CheckoutCartSchema"), checkoutCart);

export default router;
