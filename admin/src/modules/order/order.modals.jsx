// order.modals.jsx
import {
  ViewOrder,
  ChangeOrderStatus,
  ApproveInitiateRefund,
  UpdateTrackingUrl,
  PreviewInvoice,
} from "./order.modal.components";

export const modals = {
  view: ViewOrder,
  changeStatus: ChangeOrderStatus,
  refund: ApproveInitiateRefund,
  updateTrackingUrl: UpdateTrackingUrl,
  previewInvoice: PreviewInvoice,
};
