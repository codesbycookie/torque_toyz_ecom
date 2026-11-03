import { createEntityStore } from "@/core/factory/entity.store";

const generateUUID = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    try {
      return crypto.randomUUID();
    } catch {}
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const getInitialCartId = () => {
  if (typeof window === "undefined") return null;
  let cartId = localStorage.getItem("torque-cart-id");
  if (!cartId) {
    const persisted = localStorage.getItem("torque-cart-identity");
    if (persisted) {
      try {
        const parsed = JSON.parse(persisted);
        cartId = parsed?.state?.cartId;
      } catch {}
    }
  }
  if (!cartId) {
    cartId = generateUUID();
    try {
      localStorage.setItem("torque-cart-id", cartId);
      localStorage.setItem(
        "torque-cart-identity",
        JSON.stringify({ state: { cartId } })
      );
    } catch {}
  }
  return cartId;
};

export const useCartStore = createEntityStore("cart");

const initialCart = {
  items: [],
  pricing: { subtotal: 0, tax: 0, total_weight: 0, shipping_cost: 0, total: 0 },
  shipping_address: null,
};

const initialCartId = getInitialCartId();

useCartStore.setState({
  cartId: initialCartId,
  cart: initialCart,
  current: initialCart,
  list: [],
  initCartId: () => {
    const existing = useCartStore.getState().cartId;
    if (!existing) {
      const newId = generateUUID();
      try {
        localStorage.setItem("torque-cart-id", newId);
        localStorage.setItem(
          "torque-cart-identity",
          JSON.stringify({ state: { cartId: newId } })
        );
      } catch {}
      useCartStore.setState({ cartId: newId });
      return newId;
    }
    return existing;
  },
  set: (cartData) => {
    const cleanCart =
      cartData && typeof cartData === "object" && !Array.isArray(cartData) && cartData.items
        ? cartData
        : { items: Array.isArray(cartData) ? cartData : [], pricing: initialCart.pricing, shipping_address: null };
    useCartStore.setState({
      cart: cleanCart,
      current: cleanCart,
      list: cleanCart.items || [],
    });
  },
  setCurrent: (cartData) => {
    const cleanCart =
      cartData && typeof cartData === "object" && !Array.isArray(cartData) && cartData.items
        ? cartData
        : initialCart;
    useCartStore.setState({
      cart: cleanCart,
      current: cleanCart,
      list: cleanCart.items || [],
    });
  },
  setCart: (cartData) => {
    const cleanCart = cartData || initialCart;
    useCartStore.setState({
      cart: cleanCart,
      current: cleanCart,
      list: cleanCart.items || [],
    });
  },
  clearCartId: () => {
    try {
      localStorage.removeItem("torque-cart-id");
      localStorage.removeItem("torque-cart-identity");
    } catch {}
    useCartStore.setState({ cartId: null });
  },
});

export default useCartStore;
