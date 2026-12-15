import { useUI } from "@/core/contexts/ui.context";
import { useCategoryStore } from "./category.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { createEntityQueryActions } from "@/core/utils/entity.util";
import { modals } from "./category.modals";

const CATEGORY_CACHE_TTL_MS = 60 * 1000;
let inFlightCategoryPromise = null;
let lastCategoryFetchKey = "";
let lastCategoryFetchTime = 0;

export const useCategoryModule = () => {
  const { openModal } = useUI();
  const { categories } = apiurls;

  const crud = createCrud({
    entity: "Category",
    urls: categories,
    store: useCategoryStore.getState(),
    getRole: () => null,
  });

  const { fetch: rawFetch, reset, getQuery } = createEntityQueryActions({
    crud,
    getQuery: () => useCategoryStore.getState().query,
    setQuery: (q) => useCategoryStore.getState().setQuery(q),
  });

  const fetch = async (params = {}, options = {}) => {
    const force = options?.force === true;
    const key = JSON.stringify(params || {});
    const cachedList = useCategoryStore.getState().list || [];
    const isFresh =
      key === lastCategoryFetchKey &&
      Date.now() - lastCategoryFetchTime < CATEGORY_CACHE_TTL_MS;

    if (!force && cachedList.length > 0 && isFresh) {
      return cachedList;
    }
    if (inFlightCategoryPromise && key === lastCategoryFetchKey) {
      return inFlightCategoryPromise;
    }

    lastCategoryFetchKey = key;
    inFlightCategoryPromise = (async () => {
      try {
        const res = await rawFetch(params);
        lastCategoryFetchTime = Date.now();
        return res;
      } finally {
        inFlightCategoryPromise = null;
      }
    })();

    return inFlightCategoryPromise;
  };

  const list = useCategoryStore((s) => s.list || []);
  const current = useCategoryStore((s) => s.current);
  const loading = useCategoryStore((s) => s.loading || {});
  const query = useCategoryStore((s) => s.query || {});
  const pagination = useCategoryStore((s) => s.pagination || {});

  const openView = (category) => {
    return openModal(modals.view, { category });
  };

  const openCreate = () => {
    return openModal(modals.create, {
      submitFn: (data) => crud.create(data),
    });
  };

  const openEdit = (category) => {
    return openModal(modals.edit, {
      category,
      submitFn: (data) => crud.edit(category?._id || category?.id, data),
    });
  };

  return {
    crud,
    get state() {
      return useCategoryStore.getState().list || [];
    },
    get list() {
      return this.state;
    },
    get current() {
      return useCategoryStore.getState().current;
    },
    get loading() {
      return useCategoryStore.getState().loading || {};
    },
    get query() {
      return useCategoryStore.getState().query || {};
    },
    get pagination() {
      return useCategoryStore.getState().pagination || {};
    },
    getAll: (params) => fetch(params),
    getOne: (id) => crud.getOne?.(id),
    fetch,
    reset,
    getQuery,
    openView,
    openCreate,
    openEdit,
    modals,
  };
};
