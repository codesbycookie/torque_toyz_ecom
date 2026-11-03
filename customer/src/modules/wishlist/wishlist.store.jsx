import { createEntityStore } from "@/core/factory/entity.store";

export const useWishlistStore = createEntityStore("wishlist");

useWishlistStore.setState({
  set: (data) => {
    const list = Array.isArray(data) ? data : data?.products || [];
    useWishlistStore.setState({ list, current: data });
  },
});
