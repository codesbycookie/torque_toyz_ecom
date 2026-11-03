import { toast } from "sonner";
import { useUI } from "@/core/contexts/ui.context";
import { useCartStore } from "./cart.store";
import { useWishlistStore } from "@/modules/wishlist/wishlist.store";
import { createCrud } from "@/core/factory/entity.crud";
import { apiurls } from "@/core/api/api.urls";
import { modals } from "./cart.modals";
import {
  resolveProductId,
  restoreCartFromBackup,
  combineSavedAddresses,
  matchAddressLocation,
  formatAddressForPayload,
} from "./cart.helpers";

export const useCartModule = (exported) => {
  const { openModal } = useUI();
  const { cart: cartUrls } = apiurls;

  // Initialize Crud Factory for Cart
  const crud = createCrud({
    entity: "Cart",
    urls: cartUrls,
    store: useCartStore.getState(),
    getRole: () => null,
  });

  const cartState = useCartStore((s) => s.cart);
  const loading = useCartStore((s) => s.loading?.global || false);
  const cartId = useCartStore((s) => s.cartId);

  // ─── Modal Openers ──────────────────────────────────────────────────────────
  const openCreate = (product) => {
    return openModal(modals.create, {
      product,
      submitFn: async (data) => {
        await addToCart(product, data?.quantity || 1);
      },
    });
  };

  const openEdit = (item) => {
    return openModal(modals.edit, {
      item,
      submitFn: async (data) => {
        await updateQuantity(item, data?.quantity || 1);
      },
    });
  };

  const openDelete = (item) => {
    return openModal(modals.delete, {
      item,
      submitFn: async () => {
        await removeFromCart(item);
      },
    });
  };

  const openClear = () => {
    return openModal(modals.clear, {
      submitFn: async () => {
        await clearCart();
      },
    });
  };

  // ─── Core Cart API Operations using Crud Factory ───────────────────────────
  const fetchCart = async () => {
    try {
      useCartStore.getState().startLoading("getAll");
      const res = await crud.get({ __options: { toast: false, error: false } });
      const data = res?.data || res;
      if (data && data.items) {
        useCartStore.getState().setCart(data);
      }
      return data;
    } catch (err) {
      console.error("Failed to fetch cart", err);
    } finally {
      useCartStore.getState().stopLoading("getAll");
    }
  };

  const addToCart = async (product, quantity = 1) => {
    const cleanProductId = resolveProductId(product);
    try {
      useCartStore.getState().startLoading("create");
      const res = await crud.addItem(
        { productId: cleanProductId, quantity },
        { __options: { toast: false } }
      );
      const data = res?.data || res;
      if (data && data.items) {
        useCartStore.getState().setCart(data);
      }

      // If the product was in the wishlist, remove it
      const wishlistList = useWishlistStore.getState().list || [];
      const isInWishlist =
        exported?.wishlist?.isWishlisted?.(cleanProductId) ||
        wishlistList.some((p) => String(p._id || p.id || p) === String(cleanProductId));

      if (isInWishlist && exported?.wishlist?.removeProduct) {
        try {
          await exported.wishlist.removeProduct(cleanProductId, { silent: true });
        } catch (wishlistErr) {
          console.warn("Failed to remove product from wishlist upon adding to cart", wishlistErr);
        }
      }

      return data;
    } catch (err) {
      console.error("Failed to add to cart", err);
      throw err;
    } finally {
      useCartStore.getState().stopLoading("create");
    }
  };

  const updateQuantity = async (productOrId, quantity) => {
    const cleanProductId = resolveProductId(productOrId);
    try {
      useCartStore.getState().startLoading("edit");
      const res = await crud.updateQuantity(
        { productId: cleanProductId, quantity },
        { __options: { toast: false } }
      );
      const data = res?.data || res;
      if (data && data.items) {
        useCartStore.getState().setCart(data);
      }
      return data;
    } catch (err) {
      console.error("Failed to update cart", err);
      throw err;
    } finally {
      useCartStore.getState().stopLoading("edit");
    }
  };

  const removeFromCart = async (productOrId) => {
    const cleanProductId = resolveProductId(productOrId);
    try {
      useCartStore.getState().startLoading("delete");
      const res = await crud.removeItem(cleanProductId, {
        __options: { toast: false },
      });
      const data = res?.data || res;
      if (data && data.items) {
        useCartStore.getState().setCart(data);
      }
      return data;
    } catch (err) {
      console.error("Failed to remove item from cart", err);
      throw err;
    } finally {
      useCartStore.getState().stopLoading("delete");
    }
  };

  const updateShippingAddress = async (shipping_address) => {
    try {
      useCartStore.getState().startLoading("edit");
      const res = await crud.updateAddress(
        { shipping_address },
        { __options: { toast: false } }
      );
      const data = res?.data || res;
      if (data && data.items) {
        useCartStore.getState().setCart(data);
      }
      return data;
    } catch (err) {
      console.error("Failed to update shipping address", err);
      throw err;
    } finally {
      useCartStore.getState().stopLoading("edit");
    }
  };

  const clearCart = async () => {
    try {
      useCartStore.getState().startLoading("delete");
      const res = await crud.clear({ __options: { toast: false } });
      const data = res?.data || res;
      if (data && data.items) {
        useCartStore.getState().setCart(data);
      } else {
        useCartStore.getState().setCart({
          items: [],
          pricing: { subtotal: 0, tax: 0, total_weight: 0, shipping_cost: 0, total: 0 },
          shipping_address: null,
        });
      }
      return data;
    } catch (err) {
      console.error("Failed to clear cart", err);
    } finally {
      useCartStore.getState().stopLoading("delete");
    }
  };

  const checkoutDraft = async (payment_method, shipping_address) => {
    try {
      useCartStore.getState().startLoading("create");
      const res = await crud.checkout(
        { payment_method, shipping_address },
        { __options: { toast: false } }
      );
      const data = res?.data || res;
      if (data) {
        useCartStore.getState().setCart({
          items: [],
          pricing: { subtotal: 0, tax: 0, total_weight: 0, shipping_cost: 0, total: 0 },
          shipping_address: null,
        });
        return data;
      }
    } catch (err) {
      console.error("Failed to checkout", err);
      throw err;
    } finally {
      useCartStore.getState().stopLoading("create");
    }
  };

  // ─── High-Level Checkout Orchestrator ─────────────────────────────────────
  const processCheckout = async ({
    paymentMethod,
    address,
    prefill = {},
    paymentsModule,
    onSuccess,
    onPendingOnline,
  }) => {
    // 1. Create order draft via CRUD checkout
    const res = await checkoutDraft(paymentMethod, address);
    if (!res) throw new Error("Failed to place order.");

    // 2. If Cash on Delivery, finish directly
    if (paymentMethod === "cod") {
      toast.success("Order placed successfully with Cash on Delivery!");
      if (onSuccess) await onSuccess(res);
      return res;
    }

    // 3. Online payment via Razorpay
    try {
      const pm = paymentsModule || exported?.payments || exported?.payment;
      if (!pm?.payOrder) {
        toast.info("Order placed. You can complete payment from your Orders page.");
        if (onPendingOnline) await onPendingOnline(res);
        return res;
      }

      await pm.payOrder({
        orderId: res._id || res.id,
        rzpOrder: res.razorpay,
        prefill,
        onSuccess: async () => {
          toast.success("Payment successful!");
          if (onSuccess) await onSuccess(res);
        },
        onFailure: (err) => {
          console.error("Payment error:", err);
          toast.error(err.message || "Payment rejected. You can complete this order from your Orders page.");
          if (onPendingOnline) onPendingOnline(res);
        },
        onDismiss: () => {
          toast.info("Payment pending. You can complete this order anytime from your Orders page.");
          if (onPendingOnline) onPendingOnline(res);
        },
      });

      return res;
    } catch (paymentErr) {
      console.error("Payment gateway error:", paymentErr);
      toast.error(paymentErr.message || "Could not initiate online payment. You can complete your order here.");
      if (onPendingOnline) onPendingOnline(res);
      return res;
    }
  };

  const restoreCart = async ({ orderId, cartBackup, errorMessage, shippingAddress }) => {
    return restoreCartFromBackup({
      orderId,
      cartBackup,
      errorMessage,
      shippingAddress,
      cartModule: { clearCart, addToCart, updateShippingAddress },
      ordersModule: exported?.orders,
    });
  };

  return {
    cart: cartState,
    items: cartState?.items || [],
    pricing: cartState?.pricing || {
      subtotal: 0,
      tax: 0,
      total_weight: 0,
      shipping_cost: 0,
      total: 0,
    },
    shippingAddress: cartState?.shipping_address,
    cartId,
    loading,
    fetchCart,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateShippingAddress,
    clearCart,
    checkoutDraft,
    processCheckout,
    combineSavedAddresses,
    matchAddressLocation,
    formatAddressForPayload,
    restoreCart,
    openCreate,
    openEdit,
    openDelete,
    openClear,
    modals,
    crud,
  };
};
