import { Response } from "express";
import sendResponse from "@core/constants/responsewrapper.constant.ts";
import { AuthRequest } from "@core/middlewares/auth.middleware.ts";
import * as cartService from "./cart.services.ts";

export const getCart = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const cart = await cartService.getCart(userId);
  return sendResponse.fetched(res, "Cart", cart);
};

export const addItemToCart = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { productId, quantity } = req.body;
  const cart = await cartService.addItemToCart(userId, productId, quantity);
  return sendResponse.created(res, "Item added to cart", cart);
};

export const updateCartItemQuantity = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { productId, quantity } = req.body;
  const cart = await cartService.updateCartItemQuantity(userId, productId, quantity);
  return sendResponse.updated(res, "Cart updated", cart);
};

export const removeItemFromCart = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const productId = req.params.productId as string;
  const cart = await cartService.removeItemFromCart(userId, productId);
  return sendResponse.updated(res, "Item removed from cart", cart);
};

export const updateCartAddress = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { shipping_address } = req.body;
  const cart = await cartService.updateCartShippingAddress(userId, shipping_address);
  return sendResponse.updated(res, "Shipping address updated", cart);
};

export const clearCart = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const cart = await cartService.clearCart(userId);
  return sendResponse.deleted(res, "Cart cleared", cart);
};

export const checkoutCart = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const order = await cartService.checkoutCart(userId, req.body);
  return sendResponse.created(res, "Order placed successfully from cart", order);
};
