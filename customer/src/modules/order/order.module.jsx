import { useUI } from "@/core/contexts/ui.context";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { useOrderStore } from "./order.store";
import { createEntityQueryActions } from "@/core/utils/entity.util";
import { modals } from "./order.modals";

export const useOrderModule = () => {
  const { openModal } = useUI();
  const { orders } = apiurls;

  const crud = createCrud({
    entity: "Order",
    urls: orders,
    store: useOrderStore.getState(),
    getRole: () => null,
  });

  const { fetch, reset, sortByColumn, presets, getQuery } =
    createEntityQueryActions({
      crud,
      getQuery: () => useOrderStore.getState().query,
      setQuery: (q) => useOrderStore.getState().setQuery(q),
    });

  const list = useOrderStore((s) => s.list || []);
  const current = useOrderStore((s) => s.current);
  const loading = useOrderStore((s) => s.loading);
  const query = useOrderStore((s) => s.query);
  const pagination = useOrderStore((s) => s.pagination);

  const openView = (order) => {
    return openModal(modals.view, { order });
  };

  const openCancel = (order) => {
    return openModal(modals.cancel, {
      order,
      submitFn: async (data) => {
        await cancelOrder(order._id || order.id, data?.reason);
      },
    });
  };

  const getMine = async (incoming = {}) => {
    const currentQuery = useOrderStore.getState().query;
    const nextQuery = { ...currentQuery, ...incoming };
    useOrderStore.getState().setQuery(nextQuery);
    return crud.getMine(nextQuery);
  };

  const getOne = (id) => {
    return crud.getOne(id, { __options: { toast: false } });
  };

  const cancelOrder = (id, note = "Cancelled by customer") => {
    return crud.updateStatus(id, { status: "cancelled", note });
  };

  const downloadInvoice = (order) => {
    const id = order?._id || order?.id || order;
    return crud.downloadInvoice(id);
  };

  return {
    crud,
    get state() {
      const l = useOrderStore.getState().list;
      return Array.isArray(l) ? l : [];
    },
    get list() {
      return this.state;
    },
    get current() {
      return useOrderStore.getState().current;
    },
    get loading() {
      return useOrderStore.getState().loading;
    },
    get query() {
      return useOrderStore.getState().query;
    },
    get pagination() {
      return useOrderStore.getState().pagination;
    },
    fetch,
    reset,
    sortByColumn,
    presets,
    getQuery,
    getMine,
    myOrders: getMine,
    getOne,
    cancelOrder,
    downloadInvoice,
    openView,
    openCancel,
    modals,
  };
};
