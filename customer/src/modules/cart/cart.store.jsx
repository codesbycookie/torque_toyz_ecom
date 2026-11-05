import { createEntityStore } from "@/core/factory/entity.store";

export const useCartStore = createEntityStore("cart");

const initialCart = {
  items: [],
  pricing: { subtotal: 0, tax: 0, total_weight: 0, shipping_cost: 0, total: 0 },
  shipping_address: null,
};

useCartStore.setState({
  cart: initialCart,
  current: initialCart,
  list: [],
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
});

export default useCartStore;
