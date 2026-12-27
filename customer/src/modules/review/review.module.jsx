import { useUI } from "@/core/contexts/ui.context";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { useReviewStore } from "./review.store";
import { modals } from "./review.modals";

export const useReviewModule = () => {
  const { openModal } = useUI();
  const { reviews } = apiurls;

  const crud = createCrud({
    entity: "Review",
    urls: reviews,
    store: useReviewStore.getState(),
    getRole: () => null,
  });

  const openCreate = (product, onCreated) => {
    return openModal(modals.create, {
      product,
      submitFn: async (payload) => {
        const res = await crud.create(payload);
        onCreated?.(res);
        return res;
      },
    });
  };

  const openEdit = (review, product, onUpdated) => {
    return openModal(modals.edit, {
      review,
      product,
      submitFn: async (payload) => {
        const res = await crud.edit(review._id || review.id, payload);
        onUpdated?.(res);
        return res;
      },
    });
  };

  const openDelete = (id, onDeleted) => {
    return openModal(modals.delete, {
      submitFn: async () => {
        const res = await crud.delete(id);
        onDeleted?.(res);
        return res;
      },
    });
  };

  const getByProduct = (productId) => {
    return crud.getByProduct(productId, { __options: { toast: false } });
  };

  return {
    crud,
    get state() {
      return useReviewStore.getState().list || [];
    },
    get list() {
      return this.state;
    },
    get current() {
      return useReviewStore.getState().current;
    },
    get loading() {
      return useReviewStore.getState().loading;
    },
    getByProduct,
    openCreate,
    openEdit,
    openDelete,
    modals,
  };
};
