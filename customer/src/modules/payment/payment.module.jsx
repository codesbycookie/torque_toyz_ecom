import { useUI } from "@/core/contexts/ui.context";
import { apiurls } from "@/core/api/api.urls";
import { createCrud } from "@/core/factory/entity.crud";
import { loadRazorpayScript, startRazorpayPayment } from "./payment.helpers";
import { modals } from "./payment.modals";

export const usePaymentModule = () => {
  const { openModal } = useUI();
  const { payments } = apiurls;

  const crud = createCrud({
    entity: "Payment",
    urls: payments,
    store: null,
    getRole: () => null,
  });

  const openView = (payment) => {
    return openModal(modals.view, { payment });
  };

  const createPaymentOrder = async (orderId) => {
    return crud.createOrder({ orderId }, { __options: { toast: false } });
  };

  const verifyPayment = async (verificationData) => {
    return crud.verify(verificationData, { __options: { toast: false } });
  };

  const payOrder = async ({
    orderId,
    rzpOrder,
    prefill = {},
    onSuccess,
    onFailure,
    onDismiss,
  }) => {
    let orderData = rzpOrder;
    if (!orderData) {
      orderData = await createPaymentOrder(orderId);
    }
    if (!orderData || !orderData.key_id) {
      throw new Error("Online payment gateway is temporarily unavailable. Please try again later.");
    }

    return startRazorpayPayment({
      rzpOrder: orderData,
      verifyPaymentFn: verifyPayment,
      prefill,
      onSuccess,
      onFailure,
      onDismiss,
    });
  };

  return {
    crud,
    createPaymentOrder,
    verifyPayment,
    payOrder,
    loadScript: loadRazorpayScript,
    openView,
    modals,
  };
};
