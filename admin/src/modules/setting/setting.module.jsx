import { toast } from "sonner";
import { useSettingStore } from "./setting.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import handleApiError from "@/core/errors/error.handler";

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

export const useSettingModule = (exported) => {
  const store = useSettingStore();
  const { current, setCurrent, startLoading, stopLoading } = store;
  const { settings } = apiurls;

  const crud = createCrud({
    entity: "Setting",
    urls: settings,
    store,
    getRole: () => "super_admin",
  });

  const fetch = async () => {
    startLoading("getAll");
    try {
      const res = await crud.get({ __options: { toast: false } });
      const data = res?.data ?? res;

      if (!isPlainObject(data)) {
        console.error("[settings] Unexpected response shape — got:", data);
        toast.error("Couldn't load settings — unexpected response from server");
        return null;
      }

      const flatData = flattenSettings(data);
      setCurrent(flatData);
      return flatData;
    } catch (err) {
      handleApiError(err, "Failed to load settings");
      throw err;
    } finally {
      stopLoading("getAll");
    }
  };

  const fetchRaw = async () => {
    startLoading("getAll");
    try {
      const res = await crud.getRaw({ __options: { toast: false } });
      const data = res?.data ?? res;

      if (!isPlainObject(data)) {
        console.error("[settings] Unexpected raw response shape — got:", data);
        toast.error("Couldn't load settings — unexpected response from server");
        return null;
      }

      return data;
    } catch (err) {
      handleApiError(err, "Failed to load raw settings");
      throw err;
    } finally {
      stopLoading("getAll");
    }
  };

  // Update a single setting by key — PUT /settings/:key
  const updateKey = async (key, value) => {
    startLoading("edit");
    try {
      const res = await crud.update(key, { value }, { __options: { toast: false } });
      setCurrent({ ...useSettingStore.getState().current, [key]: value });
      toast.success("Setting updated successfully");
      return res;
    } catch (err) {
      handleApiError(err, "Failed to update setting");
      throw err;
    } finally {
      stopLoading("edit");
    }
  };

  // Save multiple settings at once — PUT /settings/bulk
  const save = async (data) => {
    startLoading("edit");
    try {
      const settingsList = Array.isArray(data?.settings)
        ? data.settings
        : isPlainObject(data)
        ? Object.entries(data).map(([key, value]) => ({ key, value }))
        : [];

      const res = await crud.bulkUpdate(
        { settings: settingsList },
        { __options: { toast: false } }
      );
      const updatedValues = isPlainObject(data) && !data.settings ? data : {};
      setCurrent({ ...useSettingStore.getState().current, ...updatedValues });
      toast.success("Settings updated successfully");
      return res;
    } catch (err) {
      handleApiError(err, "Failed to update settings");
      throw err;
    } finally {
      stopLoading("edit");
    }
  };

  const downloadDump = async () => {
    try {
      if (typeof crud.downloadDump === "function") {
        await crud.downloadDump();
      }
      toast.success("Backup downloaded successfully");
    } catch (err) {
      handleApiError(err, "Failed to download backup");
    }
  };

  const uploadBannerImage = async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await crud.uploadBanner(formData, { __options: { toast: false } });
      const url = res?.data?.url || res?.url;
      if (!url) {
        throw new Error("No image URL returned from server");
      }
      toast.success("Banner image uploaded");
      return url;
    } catch (err) {
      handleApiError(err, "Failed to upload banner image");
      throw err;
    }
  };

  return {
    crud,
    get values() {
      return useSettingStore.getState().current;
    },
    get loading() {
      return useSettingStore.getState().loading;
    },
    setCurrent,
    fetch,
    fetchRaw,
    updateKey,
    save,
    downloadDump,
    uploadBannerImage,
  };
};
