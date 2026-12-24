import { toast } from "sonner";
import { useUI } from "@/core/contexts/ui.context";
import { useAuth } from "@/core/contexts/auth.context";
import { useCartStore } from "./cart.store";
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
  const { user } = useAuth();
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

  // ─── Modal Openers ──────────────────────────────────────────────────────────
  const openCreate = (product) => {
    return openModal(modals.create, {
      product,
      submitFn: (data) => addToCart(product, data?.quantity || 1),
    });
  };

  const openEdit = (item) => {
    return openModal(modals.edit, {
      item,
      submitFn: (data) => updateQuantity(item, data?.quantity || 1),
    });
  };

  const openDelete = (item) => {
    return openModal(modals.delete, {
      item,
      submitFn: () => removeFromCart(item),
    });
  };

  const openClear = () => {
    return openModal(modals.clear, {
      submitFn: () => clearCart(),
    });
  };

  // ─── Core Cart API Operations Delegated Directly to Crud Factory ──────────
  const fetchCart = () => {
    if (!user) {
      useCartStore.getState().set({ items: [], pricing: { subtotal: 0, tax: 0, platform_fee: 0, total_weight: 0, shipping_cost: 0, total: 0 } });
      return Promise.resolve(null);
    }
    return crud.get({ __options: { toast: false, error: false, silent: true } });
  };

  const addToCart = async (product, quantity = 1) => {
    if (!user) {
      toast.error("Please log in to add items to your cart");
      return null;
    }
    const cleanProductId = resolveProductId(product);
    const data = await crud.addItem({ productId: cleanProductId, quantity });

    // Remove from wishlist if it was wishlisted
    if (exported?.wishlist?.removeProduct && exported?.wishlist?.isWishlisted?.(cleanProductId)) {
      exported.wishlist.removeProduct(cleanProductId, { silent: true });
    }

    return data;
  };

  const updateQuantity = (productOrId, quantity) => {
    const cleanProductId = resolveProductId(productOrId);
    return crud.updateQuantity({ productId: cleanProductId, quantity });
  };

  const removeFromCart = (productOrId) => {
    const cleanProductId = resolveProductId(productOrId);
    return crud.removeItem(cleanProductId);
  };

  const updateShippingAddress = (shipping_address) => {
    return crud.updateAddress({ shipping_address });
  };

  const clearCart = () => crud.clear();

  const checkoutDraft = (payment_method, shipping_address) => {
    return crud.checkout(
      { payment_method, shipping_address },
      { __options: { toast: false } }
    );
  };

  // ─── High-Level Checkout Orchestrator ─────────────────────────────────────
  const processCheckout = async ({
    paymentMethod = "online",
    address,
    prefill = {},
    paymentsModule,
    onSuccess,
    onPendingOnline,
  }) => {
    // 1. Initiate Razorpay payment session (no Order is created until payment succeeds)
    const res = await checkoutDraft("online", address);
    if (!res) return null;

    // 2. Online payment via Razorpay
    const pm = paymentsModule || exported?.payments || exported?.payment;
    if (!pm?.payOrder) {
      toast.error("Payment gateway is unavailable. Please try again.");
      return null;
    }

    try {
      await pm.payOrder({
        order: res,
        orderId: res._id || res.id,
        rzpOrder: res.razorpay || res.payment,
        prefill,
        onSuccess: async (verifyRes) => {
          toast.success("Payment successful! Order confirmed.");
          await fetchCart();
          const createdOrder =
            verifyRes?.order_details ||
            (verifyRes?.order ? { _id: verifyRes.order } : res);
          if (onSuccess) await onSuccess(createdOrder);
        },
        onFailure: (err) => {
          toast.error(err?.message || "Payment failed. No order was created. Please try again.");
          if (onPendingOnline && (res?._id || res?.id)) onPendingOnline(res);
        },
        onDismiss: () => {
          toast.info("Payment cancelled. No order was created — your cart is still saved.");
          if (onPendingOnline && (res?._id || res?.id)) onPendingOnline(res);
        },
      });
    } catch {
      // Failure toast already handled in onFailure; stay on checkout page
      return null;
    }

    return res;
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
    get state() {
      return useCartStore.getState().cart?.items || useCartStore.getState().list || [];
    },
    get items() {
      return this.state;
    },
    get list() {
      return this.state;
    },
    get cart() {
      return useCartStore.getState().cart;
    },
    get current() {
      return useCartStore.getState().current;
    },
    get pricing() {
      return useCartStore.getState().cart?.pricing || {
        subtotal: 0,
        tax: 0,
        platform_fee: 0,
        total_weight: 0,
        shipping_cost: 0,
        total: 0,
      };
    },
    get shippingAddress() {
      return useCartStore.getState().cart?.shipping_address;
    },
    get shipping_address() {
      return useCartStore.getState().cart?.shipping_address;
    },

    get loading() {
      return useCartStore.getState().loading;
    },
    get totalItems() {
      return this.state.reduce((sum, item) => sum + (item.quantity || 0), 0);
    },
    fetch: () => fetchCart(),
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
