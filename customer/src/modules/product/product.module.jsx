import { useUI } from "@/core/contexts/ui.context";
import { useProductStore } from "./product.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { createEntityQueryActions } from "@/core/utils/entity.util";
import { modals } from "./product.modals";

export const useProductModule = () => {
  const { openModal } = useUI();
  const { products } = apiurls;

  const crud = createCrud({
    entity: "Product",
    urls: products,
    store: useProductStore.getState(),
    getRole: () => null,
  });

  const { fetch, reset, sortByColumn, presets, getQuery } =
    createEntityQueryActions({
      crud,
      getQuery: () => useProductStore.getState().query,
      setQuery: (q) => useProductStore.getState().setQuery(q),
    });

  const list = useProductStore((s) => s.list || []);
  const current = useProductStore((s) => s.current);
  const loading = useProductStore((s) => s.loading);
  const query = useProductStore((s) => s.query);
  const pagination = useProductStore((s) => s.pagination);

  const openView = (product) => {
    return openModal(modals.view, { product });
  };

  const openCreate = () => {
    return openModal(modals.create, {
      submitFn: (data) => crud.create(data),
    });
  };

  const openEdit = (product) => {
    return openModal(modals.edit, {
      product,
      submitFn: (data) => crud.edit(product?._id || product?.id, data),
    });
  };

  const getBySlug = async (slug) => {
    const res = await crud.getBySlug(slug, { __options: { toast: false } });
    return res?.data || res;
  };

  const getFeatured = (limit = 8) => {
    return fetch({ limit, sortBy: "createdAt", order: "desc", page: 1 });
  };

  return {
    crud,
    get state() {
      return useProductStore.getState().list || [];
    },
    get list() {
      return this.state;
    },
    get current() {
      return useProductStore.getState().current;
    },
    get loading() {
      return useProductStore.getState().loading;
    },
    get query() {
      return useProductStore.getState().query;
    },
    get pagination() {
      return useProductStore.getState().pagination;
    },
    fetch,
    reset,
    sortByColumn,
    presets,
    getQuery,
    getBySlug,
    getFeatured,
    openView,
    openCreate,
    openEdit,
    modals,
  };
};
