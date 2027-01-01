import { toast } from "sonner";
import { useUI } from "@/core/contexts/ui.context";
import { useOrderStore } from "./order.store";
import { modals } from "./order.modals";
import { useOrderColumns } from "./order.coulmns";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { createEntityQueryActions } from "@/core/utils/entity.util";

export const useOrderModule = (exported) => {
  const { openModal } = useUI();
  const store = useOrderStore();
  const { set, update, setCurrent, setQuery } = store;
  const { orders } = apiurls;

  const crud = createCrud({
    entity: "Order",
    urls: orders,
    store: store,
    getRole: () => "super_admin",
  });

  const paymentCrud = createCrud({
    entity: "Payment",
    urls: apiurls.payments,
    store: null,
    getRole: () => "super_admin",
  });

  const downloadInvoice = (order) => {
    if (!order?._id) return;
    return crud.downloadInvoice(order._id);
  };

  const openPreviewInvoice = (order) => {
    if (!order?._id) return;
    return openModal(modals.previewInvoice, {
      order,
      fetchPreview: (ord) => crud.previewInvoice(ord._id),
      onDownloadInvoice: (ord) => downloadInvoice(ord),
    });
  };

  const openView = (order) => {
    setCurrent(order);
    return openModal(modals.view, {
      order,
      exported,
      onOpenChangeStatus: (ord, initialStatus) => openChangeStatus(ord, initialStatus),
      onOpenRefund: (ord) => openRefund(ord),
      onOpenUpdateTrackingUrl: (ord) => openUpdateTrackingUrl(ord),
      onPreviewInvoice: (ord) => openPreviewInvoice(ord),
      onDownloadInvoice: (ord) => downloadInvoice(ord),
    });
  };

  const refundOrder = async (orderId, reason = "Refund approved by admin") => {
    try {
      const res = await paymentCrud.refund({ orderId, reason });

      const currentOrder = store.list?.find((o) => o._id === orderId) || store.current;
      update(orderId, {
        status: "cancelled",
        payment: { ...(currentOrder?.payment || {}), status: "refunded" },
        status_history: [
          ...(currentOrder?.status_history || []),
          { status: "cancelled", timestamp: new Date().toISOString(), note: reason },
        ],
      });

      if (store.current?._id === orderId) {
        setCurrent({
          ...store.current,
          status: "cancelled",
          payment: { ...(store.current.payment || {}), status: "refunded" },
          status_history: [
            ...(store.current.status_history || []),
            { status: "cancelled", timestamp: new Date().toISOString(), note: reason },
          ],
        });
      }

      toast.success(res?.message || "Refund processed and order marked cancelled");
      return res;
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to process refund");
      throw err;
    }
  };

  const openRefund = (order) => {
    return openModal(modals.refund, {
      order,
      submitFn: (orderId, reason) => refundOrder(orderId, reason),
      exported,
    });
  };

  const openDelete = (id, name) => {
    return openModal(modals.delete, {
      id,
      name,
      submitFn: (id) => crud.delete(id),
      exported,
    });
  };

  const openRetrieve = (id) => {
    return openModal(modals.retrieve, {
      id,
      submitFn: (id) => crud.retrieve(id),
      exported,
    });
  };

  const setStatus = async (order, status, trackingUrl, trackingId) => {
    if (order.status === "cancelled") {
      toast.error("Cannot change status of a cancelled order");
      return;
    }
    const cleanUrl = trackingUrl?.trim() || "";
    const cleanTrackingId = trackingId?.trim() || "";
    if (order.status === status && !cleanUrl && !cleanTrackingId) return;

    if (cleanUrl) {
      await crud.updateDeliveryPartnerUrl(order._id, {
        url: cleanUrl,
        delivery_partner_url: cleanUrl,
        ...(cleanTrackingId ? { tracking_id: cleanTrackingId } : {}),
      });
      update(order._id, {
        delivery_partner_url: cleanUrl,
        ...(cleanTrackingId ? { tracking_id: cleanTrackingId } : {}),
      });
    }

    if (order.status !== status) {
      await crud.updateStatus(order._id, {
        status,
        ...(cleanUrl ? { delivery_partner_url: cleanUrl, url: cleanUrl } : {}),
        ...(cleanTrackingId ? { tracking_id: cleanTrackingId } : {}),
      });

      const isPaid = order.payment?.status === "paid";
      if (status === "cancelled" && isPaid) {
        try {
          await paymentCrud.refund({ orderId: order._id, reason: "Order cancelled by admin" });
        } catch {
          await crud.updatePaymentStatus(order._id, { status: "refunded" });
        }

        update(order._id, {
          status: "cancelled",
          payment: { ...(order.payment || {}), status: "refunded" },
          status_history: [
            ...(order.status_history || []),
            { status: "cancelled", timestamp: new Date().toISOString() },
          ],
        });
        toast.success(`Order ${order.code} cancelled & payment refunded`);
        return;
      }

      update(order._id, {
        status,
        status_history: [
          ...(order.status_history || []),
          { status, timestamp: new Date().toISOString() },
        ],
      });

      if (status === "cancelled") {
        toast.success(`Order ${order.code} cancelled`);
        return;
      }

      if (status === "shipped" && !trackingUrl && !order.delivery_partner_url) {
        toast.success(`Order ${order.code} marked as shipped`);
        openUpdateTrackingUrl({ ...order, status: "shipped" });
        return;
      }
    }

    toast.success(`Order ${order.code} updated to ${status}`);
  };

  const openChangeStatus = (order, initialStatus) => {
    if (order.status === "cancelled") {
      toast.error("Cannot change status of a cancelled order");
      return;
    }
    return openModal(modals.changeStatus, {
      order,
      initialStatus,
      submitFn: (order, status, trackingUrl, trackingId) =>
        setStatus(order, status, trackingUrl, trackingId),
      exported,
    });
  };

  const openUpdateTrackingUrl = (order) => {
    return openModal(modals.updateTrackingUrl, {
      order,
      submitFn: (ord, url, trackingId) => setDeliveryPartnerUrl(ord, url, trackingId),
      exported,
    });
  };

  const setPaymentStatus = (order, paymentStatus) => {
    return crud.updatePaymentStatus(order._id, { status: paymentStatus }).then(() => {
      update(order._id, {
        payment: { ...order.payment, status: paymentStatus },
      });
      toast.success(`Payment for ${order.code} marked as ${paymentStatus}`);
    });
  };

  const setDeliveryPartnerUrl = (order, url, trackingId) => {
    const payload = {
      url,
      delivery_partner_url: url,
      ...(trackingId !== undefined ? { tracking_id: trackingId } : {}),
    };
    return crud.updateDeliveryPartnerUrl(order._id, payload).then(() => {
      const updates = {
        delivery_partner_url: url,
        ...(trackingId !== undefined ? { tracking_id: trackingId } : {}),
      };
      update(order._id, updates);
      if (store.current?._id === order._id) {
        setCurrent({
          ...store.current,
          ...updates,
        });
      }
      toast.success(`Tracking details updated for ${order.code}`);
    });
  };

  const { fetch, reset, sortByColumn, presets, csv, xlsx, pdf, getQuery } =
    createEntityQueryActions({
      crud,
      getQuery: () => useOrderStore.getState().query,
      setQuery,
    });

  return {
    get state() {
      return useOrderStore.getState().list;
    },
    get loading() {
      return useOrderStore.getState().loading;
    },
    get pagination() {
      return useOrderStore.getState().pagination;
    },
    get current() {
      return useOrderStore.getState().current;
    },
    setCurrent,
    useOrderColumns,
    openView,
    openRefund,
    refundOrder,
    openDelete,
    openRetrieve,
    openChangeStatus,
    openUpdateTrackingUrl,
    openPreviewInvoice,
    setStatus,
    setPaymentStatus,
    setDeliveryPartnerUrl,
    downloadInvoice,
    crud,
    fetch,
    reset,
    sortByColumn,
    filters: presets,
    csv,
    xlsx,
    pdf,
    getQuery,
  };
};
