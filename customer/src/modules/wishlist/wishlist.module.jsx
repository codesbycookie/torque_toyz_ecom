import { useUI } from "@/core/contexts/ui.context";
import { useWishlistStore } from "./wishlist.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { modals } from "./wishlist.modals";

export const useWishlistModule = () => {
  const { openModal } = useUI();
  const { wishlist } = apiurls;

  const crud = createCrud({
    entity: "Wishlist",
    urls: wishlist,
    store: useWishlistStore.getState(),
    getRole: () => null,
  });

  const list = useWishlistStore((s) => s.list || []);
  const current = useWishlistStore((s) => s.current);
  const loading = useWishlistStore((s) => s.loading);

  const openClear = () => {
    return openModal(modals.clear, {
      submitFn: () => crud.clear(),
    });
  };

  const openView = (product) => {
    return openModal(modals.view, { product });
  };

  const fetchAll = async (options = {}) => {
    try {
      return await crud.get({
        __options: {
          toast: false,
          error: false,
          silent: true,
          ...(options?.__options || options),
        },
      });
    } catch {
      return null;
    }
  };
  const addProduct = (productId) => crud.addProduct({ product: productId });
  const removeProduct = (productId, options) => crud.removeProduct(productId, options);
  const clear = () => crud.clear();

  const toggle = async (product, currentlyWishlisted) => {
    const prodId = String(product?._id || product?.id || product || "");
    if (!prodId) return;

    const prevList = useWishlistStore.getState().list || [];
    const nextList = currentlyWishlisted
      ? prevList.filter((p) => String(p?._id || p?.id || p) !== prodId)
      : [...prevList, typeof product === "object" ? product : { _id: prodId }];

    useWishlistStore.setState({ list: nextList });

    try {
      return currentlyWishlisted
        ? await removeProduct(prodId)
        : await addProduct(prodId);
    } catch (err) {
      useWishlistStore.setState({ list: prevList });
      throw err;
    }
  };

  const isWishlisted = (productId) => {
    const cleanId = String(productId?._id || productId?.id || productId || "");
    if (!cleanId) return false;
    return (useWishlistStore.getState().list || []).some(
      (p) => String(p._id || p.id || p) === cleanId
    );
  };

  return {
    crud,
    get state() {
      return useWishlistStore.getState().list || [];
    },
    get list() {
      return this.state;
    },
    get current() {
      return useWishlistStore.getState().current;
    },
    get loading() {
      return useWishlistStore.getState().loading;
    },
    fetch: fetchAll,
    fetchAll,
    addProduct,
    removeProduct,
    clear,
    toggle,
    isWishlisted,
    openClear,
    openView,
    modals,
  };
};
