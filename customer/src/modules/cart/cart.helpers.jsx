export const resolveProductId = (target) => {
  if (!target) return "";
  if (typeof target === "string") return target;
  if (typeof target.product === "string") return target.product;
  if (target.product && typeof target.product === "object") {
    return String(target.product._id || target.product.id || "");
  }
  return String(target._id || target.id || "");
};

export const getCartHeaders = (getCartIdState, initCartId) => {
  let cartId = getCartIdState?.();
  if (!cartId) {
    try {
      initCartId?.();
      cartId = getCartIdState?.();
    } catch {}
  }
  return { "x-cart-id": cartId || "guest-session" };
};

export const combineSavedAddresses = (user, storedAddresses = []) => {
  const combined = [...storedAddresses];

  if (user) {
    if (Array.isArray(user.addresses)) {
      user.addresses.forEach((ua) => {
        const id = ua?._id ? String(ua._id) : (ua?.id ? String(ua.id) : "");
        if (id && !combined.some((c) => String(c?._id || c?.id) === id)) {
          combined.unshift({ ...ua, id, _id: id });
        }
      });
    }

    if (user.address && user.address.state && !combined.some((c) => String(c?.id || c?._id) === "profile_default")) {
      const stateVal = typeof user.address.state === "object" ? String(user.address.state._id || "") : String(user.address.state);
      combined.unshift({
        id: "profile_default",
        _id: "profile_default",
        label: "Primary Profile",
        name: user.name || "Default Contact",
        firstName: user.name ? user.name.split(" ")[0] : "",
        lastName: user.name ? user.name.split(" ").slice(1).join(" ") : "",
        phone: user.phone || "",
        email: user.email || "",
        door: user.address.door || "",
        street: user.address.street || "",
        city: user.address.city || "",
        state: stateVal,
        zip: user.address.pincode ? String(user.address.pincode) : "",
        pincode: user.address.pincode || 0,
        isDefault: true,
      });
    }
  }

  return combined;
};

export const matchAddressLocation = (address, locations = []) => {
  if (!address || !locations?.length) return null;
  const targetState = address.stateName || address.state;
  return (
    locations.find((l) => String(l._id) === String(address.state)) ||
    (targetState
      ? locations.find((l) => l.state?.trim().toLowerCase() === String(targetState).trim().toLowerCase())
      : null) ||
    (targetState
      ? locations.find((l) => l.state?.trim().toLowerCase().startsWith(String(targetState).trim().toLowerCase()))
      : null) ||
    (address.city
      ? locations.find((l) => l.state?.trim().toLowerCase().includes(String(address.city).trim().toLowerCase()))
      : null) ||
    null
  );
};

export const formatAddressForPayload = (address, selectedLoc) => {
  const stateToUse = selectedLoc?._id || address?.state;
  return {
    door: address?.door ? address.door.trim() : undefined,
    street: address?.street ? address.street.trim() : undefined,
    city: address?.city ? address.city.trim() : undefined,
    state: stateToUse ? String(stateToUse) : undefined,
    pincode: Number(address?.zip || address?.pincode) || undefined,
  };
};

export const restoreCartFromBackup = async ({
  orderId,
  cartBackup,
  errorMessage,
  shippingAddress,
  cartModule,
  ordersModule,
}) => {
  try {
    if (orderId && ordersModule?.cancelOrder) {
      await ordersModule.cancelOrder(orderId, errorMessage || "Online payment incomplete");
    }

    // Ensure backend cart is cleared first to prevent quantity duplication
    await cartModule.clearCart();

    if (cartBackup && cartBackup.length > 0) {
      for (const item of cartBackup) {
        const productId = resolveProductId(item);
        if (productId) {
          await cartModule.addToCart(productId, item.quantity);
        }
      }
    }

    if (shippingAddress) {
      await cartModule.updateShippingAddress(shippingAddress);
    }
  } catch (err) {
    console.error("Failed to restore cart from backup:", err);
  }
};
