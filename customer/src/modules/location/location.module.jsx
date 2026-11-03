import { useUI } from "@/core/contexts/ui.context";
import { useLocationStore } from "./location.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { createEntityQueryActions } from "@/core/utils/entity.util";
import { modals } from "./location.modals";

export const useLocationModule = () => {
  const { openModal } = useUI();
  const { locations } = apiurls;

  const crud = createCrud({
    entity: "Location",
    urls: locations,
    store: useLocationStore.getState(),
    getRole: () => null,
  });

  const { fetch, reset, getQuery } = createEntityQueryActions({
    crud,
    getQuery: () => useLocationStore.getState().query,
    setQuery: (q) => useLocationStore.getState().setQuery(q),
  });

  const list = useLocationStore((s) => s.list);
  const loading = useLocationStore((s) => s.loading);

  const openView = (location) => {
    return openModal(modals.view, { location });
  };

  const fetchLocations = async (params = {}) => {
    return fetch(params);
  };

  return {
    crud,
    get state() {
      return useLocationStore.getState().list || [];
    },
    get list() {
      return this.state;
    },
    get current() {
      return useLocationStore.getState().current;
    },
    get loading() {
      return useLocationStore.getState().loading;
    },
    get query() {
      return useLocationStore.getState().query;
    },
    fetchLocations,
    getAll: fetchLocations,
    getOne: (id) => crud.getOne?.(id),
    fetch,
    reset,
    getQuery,
    openView,
    modals,
  };
};
