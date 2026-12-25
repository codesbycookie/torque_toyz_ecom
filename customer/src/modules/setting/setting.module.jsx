import { useUI } from "@/core/contexts/ui.context";
import { useSettingStore } from "./setting.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { modals } from "./setting.modals";

const isPlainObject = (val) =>
  val !== null && typeof val === "object" && !Array.isArray(val);

const flattenSettings = (data) => {
  if (!isPlainObject(data)) return {};
  let flat = {};
  for (const key in data) {
    if (isPlainObject(data[key])) {
      flat = { ...flat, ...data[key] };
    } else {
      flat[key] = data[key];
    }
  }
  return flat;
};

let inFlightSettingsPromise = null;
let lastSettingsFetchTime = 0;
const SETTINGS_CACHE_TTL_MS = 60 * 1000;

export const useSettingModule = (exported) => {
  const { openModal } = useUI();
  const store = useSettingStore();
  const { current, setCurrent, startLoading, stopLoading } = store;
  const { settings } = apiurls;

  const crud = createCrud({
    entity: "Setting",
    urls: settings,
    store: useSettingStore.getState(),
    getRole: () => null,
  });

  const fetchPublic = async (options) => {
    const { force = false } = options || {};
    const cached = useSettingStore.getState().current;
    const isFresh = Date.now() - lastSettingsFetchTime < SETTINGS_CACHE_TTL_MS;
    if (!force && cached && Object.keys(cached).length > 0 && isFresh) {
      return cached;
    }
    if (inFlightSettingsPromise) {
      return inFlightSettingsPromise;
    }

    inFlightSettingsPromise = (async () => {
      startLoading("getAll");
      try {
        const res = await crud.public({ __options: { toast: false, error: false } });
        const data = res?.data ?? res;

        if (!isPlainObject(data)) {
          return null;
        }

        const flatData = flattenSettings(data);
        setCurrent(flatData);
        lastSettingsFetchTime = Date.now();
        return flatData;
      } catch (err) {
        console.warn("[settings] Failed to load public settings", err);
        return null;
      } finally {
        stopLoading("getAll");
        inFlightSettingsPromise = null;
      }
    })();

    return inFlightSettingsPromise;
  };

  const openView = (settingKey) => {
    return openModal(modals.view, {
      settingKey,
      value: current?.[settingKey],
    });
  };

  return {
    crud,
    get state() {
      return useSettingStore.getState().current;
    },
    get current() {
      return useSettingStore.getState().current;
    },
    get values() {
      return useSettingStore.getState().current;
    },
    get loading() {
      return useSettingStore.getState().loading;
    },
    setCurrent,
    fetch: fetchPublic,
    fetchPublic,
    getSetting: (key) => current?.[key],
    openView,
    modals,
  };
};
