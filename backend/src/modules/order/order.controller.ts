import { Request, Response } from "express";

import * as service from "./order.services.ts";
import { streamOrderInvoicePdf } from "./order.invoice.ts";
import { CreateOrderPayload } from "@typings/order.types.ts";
import { createStatusControllers } from "@core/constants/createstatuscontroller.constant.ts";
import sendResponse from "@core/constants/responsewrapper.constant.ts";
import { buildQuery } from "@core/constants/querybuilder.constant.ts";
import { wrapControllers } from "@core/constants/wrapcontroller.constant.ts";
import { AccessRequest, isAdminRole } from "@core/middlewares/access.middleware.ts";
import { ApiError } from "@core/errors/api.error.ts";
import Setting from "@db/models/setting.model.ts";

const assertOrderAccess = (order: any, user?: { id?: string; role?: string }) => {
  if (!user) {
    throw new ApiError(401, "Unauthenticated", "UNAUTHENTICATED");
  }
  if (isAdminRole(user.role)) return;
  const ownerId =
    order?.user && typeof order.user === "object"
      ? String(order.user._id || order.user)
      : String(order?.user || "");
  if (!user.id || ownerId !== String(user.id)) {
    throw new ApiError(403, "You do not have permission to access this order", "FORBIDDEN");
  }
};

const orderStatus = createStatusControllers(
  {
    remove: service.removeOrder,
    retrieve: service.retrieveOrder,
  },
  "order"
);

const controllers = {
  createOrder: async (
    req: AccessRequest<{}, {}, CreateOrderPayload>,
    res: Response
  ) => {
    const userId = req.user!.id;
    const order = await service.createOrder(userId, req.body);
    return sendResponse.created(res, "Order", order);
  },

  getAllOrders: async (req: AccessRequest, res: Response) => {
    const queries = buildQuery(req);
    const result = await service.getAllOrders(queries, req.user?.role);
    return sendResponse.paginated(res, "order", result);
  },

  getMyOrders: async (req: AccessRequest, res: Response) => {
    const queries = buildQuery(req);
    const result = await service.getOrdersByUser(req?.user, queries);
    return sendResponse.paginated(res, "order", result);
  },

  getOrderById: async (req: AccessRequest<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const order = await service.getOrderById(id);
    if (!order) return sendResponse.notFound(res, "order");
    assertOrderAccess(order, req.user);
    return sendResponse.fetched(res, "order", order);
  },

  downloadOrderInvoice: async (req: AccessRequest<{ id: string }>, res: Response) => {
    const { id } = req.params;
    const order = await service.getOrderById(id);
    if (!order) return sendResponse.notFound(res, "order");
    assertOrderAccess(order, req.user);
    const rawWhatsapp = await Setting.get("whatsapp_number");
    const whatsappNumber =
      typeof rawWhatsapp === "string" ? rawWhatsapp.trim() : "";
    const inline = req.query?.preview === "true";
    return streamOrderInvoicePdf(order, res, { whatsappNumber, inline });
  },

  updateOrderStatus: async (
    req: AccessRequest<
      { id: string },
      {},
      { status: string; note?: string; delivery_partner_url?: string; url?: string; tracking_url?: string; tracking_id?: string }
    >,
    res: Response
  ) => {
    if (!req.user || !["admin", "super_admin"].includes(req.user.role)) {
      throw new ApiError(403, "Only admins can update or cancel order status", "FORBIDDEN");
    }
    const { id } = req.params;
    const { status, note } = req.body;
    const trackingUrl = req.body.delivery_partner_url || req.body.url || req.body.tracking_url;
    const trackingId = req.body.tracking_id;
    const order = await service.updateOrderStatus(id, status as any, note, trackingUrl, trackingId);
    if (!order) return sendResponse.notFound(res, "order");
    return sendResponse.updated(res, "order", order);
  },

  setDeliveryPartnerUrl: async (
    req: Request<{ id: string }, {}, { url?: string; delivery_partner_url?: string; tracking_id?: string }>,
    res: Response
  ) => {
    const { id } = req.params;
    const url = req.body.url || req.body.delivery_partner_url || "";
    const trackingId = req.body.tracking_id;
    const order = await service.setDeliveryPartnerUrl(id, url, trackingId);
    if (!order) return sendResponse.notFound(res, "order");
    return sendResponse.updated(res, "order", order);
  },

  updatePaymentStatus: async (
    req: Request<
      { id: string },
      {},
      { status: string; transaction_id?: string }
    >,
    res: Response
  ) => {
    const { id } = req.params;
    const { status, transaction_id } = req.body;
    const order = await service.updatePaymentStatus(
      id,
      status as any,
      transaction_id
    );
    if (!order) return sendResponse.notFound(res, "order");
    return sendResponse.updated(res, "order", order);
  },

  deleteOrder: orderStatus.softDelete,
  retrieveOrder: orderStatus.retrieve,
};

export const {
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  downloadOrderInvoice,
  updateOrderStatus,
  updatePaymentStatus,
  setDeliveryPartnerUrl,
  deleteOrder,
  retrieveOrder,
} = wrapControllers(controllers);
