import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/core/contexts/auth.context';
import { useLoader } from '@/core/hooks/useLoader';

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

export function useCheckoutSession({ cart, locations: locationModule, payments, users }) {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { loadOnly, loading: isProcessing } = useLoader();

  const {
    items = [],
    pricing,
    shippingAddress,
    updateShippingAddress,
    processCheckout,
  } = cart || {};

  const locations = useMemo(() => locationModule?.list || [], [locationModule?.list]);

  const [checkoutStep, setCheckoutStep] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [isUpdatingAddress, setIsUpdatingAddress] = useState(false);
  const [storedAddresses, setStoredAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  useEffect(() => {
    locationModule?.fetchLocations?.();
    try {
      localStorage.removeItem("torque_garage_addresses");
    } catch {}
  }, [locationModule]);

  const savedAddresses = useMemo(() => {
    return combineSavedAddresses(user, storedAddresses);
  }, [user, storedAddresses]);

  const selectedAddress = useMemo(() => {
    if (selectedAddressId) {
      const match = savedAddresses.find((a) => (a.id || a._id) === selectedAddressId);
      if (match) return match;
    }
    if (savedAddresses.length > 0) {
      return (
        savedAddresses.find((a) => {
          const loc = matchAddressLocation(a, locations);
          return loc && loc.deliverable;
        }) || savedAddresses[0]
      );
    }
    return null;
  }, [selectedAddressId, savedAddresses, locations]);

  const selectedLoc = useMemo(() => {
    return matchAddressLocation(selectedAddress, locations);
  }, [selectedAddress, locations]);

  const isStateDeliverable = selectedLoc ? selectedLoc.deliverable : true;

  const handleSelectAddress = async (addr) => {
    setSelectedAddressId(addr.id || addr._id);
    const loc = matchAddressLocation(addr, locations);
    if (loc && !loc.deliverable) {
      toast.error(`Notice: Deliveries to ${loc.state} are currently restricted. You cannot proceed until a deliverable address is selected.`);
    } else if (addr.state && (addr.zip || addr.pincode)) {
      try {
        const stateId = loc?._id || addr.state;
        if (updateShippingAddress) {
          await updateShippingAddress({
            door: addr.door || "",
            street: addr.street || "",
            city: addr.city || "",
            state: stateId,
            pincode: Number(addr.zip || addr.pincode) || 0,
          });
        }
      } catch {}
    }
  };

  useEffect(() => {
    if (selectedAddress && locations.length > 0 && isStateDeliverable) {
      const currentState = shippingAddress?.state;
      const currentStateId = typeof currentState === "object" ? String(currentState?._id || "") : String(currentState || "");
      const loc = matchAddressLocation(selectedAddress, locations);
      const targetStateId = String(loc?._id || selectedAddress.state || "");
      if (!currentStateId || (targetStateId && currentStateId !== targetStateId)) {
        handleSelectAddress(selectedAddress);
      }
    }
  }, [selectedAddress, locations.length, isStateDeliverable, shippingAddress?.state]);

  const handleSaveAddress = async (newAddr) => {
    const loc = matchAddressLocation(newAddr, locations);
    const cleanedAddr = {
      ...newAddr,
      state: loc?._id ? String(loc._id) : newAddr.state,
      stateName: loc?.state || newAddr.stateName || "",
    };

    if (user?._id && users?.saveUserAddress) {
      try {
        const updatedUser = await users.saveUserAddress(user, cleanedAddr);
        if (updatedUser) setUser(updatedUser);
      } catch (err) {
        console.error("Failed to persist address to user account:", err);
      }
    }

    const exists = storedAddresses.some((a) => (a.id || a._id) === (cleanedAddr.id || cleanedAddr._id));
    let updated;
    if (exists) {
      updated = storedAddresses.map((a) =>
        (a.id || a._id) === (cleanedAddr.id || cleanedAddr._id) ? cleanedAddr : a
      );
    } else {
      updated = [cleanedAddr, ...storedAddresses];
    }

    setStoredAddresses(updated);
    handleSelectAddress(cleanedAddr);
    toast.success("Shipping address saved!");
  };

  const handleDeleteAddress = async (addrId) => {
    if (user?._id && users?.deleteUserAddress) {
      try {
        const updatedUser = await users.deleteUserAddress(user, addrId);
        if (updatedUser) setUser(updatedUser);
      } catch (err) {
        console.error("Failed to delete address from user account:", err);
      }
    }

    const filtered = storedAddresses.filter((a) => (a.id || a._id) !== addrId);
    setStoredAddresses(filtered);
    toast.success("Address removed from your address book");

    if ((selectedAddress?.id || selectedAddress?._id) === addrId) {
      const remaining = savedAddresses.filter((a) => (a.id || a._id) !== addrId);
      if (remaining.length > 0) {
        handleSelectAddress(remaining[0]);
      } else {
        setSelectedAddressId(null);
      }
    }
  };

  const handleProceedToPayment = async () => {
    if (!selectedAddress) {
      toast.error("Please select or add a shipping destination to continue.");
      return;
    }
    if (!selectedLoc || !selectedAddress.state) {
      toast.error("Please select or edit your shipping address to specify a State.");
      return;
    }
    if (!isStateDeliverable) {
      toast.error(`Cannot proceed: Delivery is restricted in ${selectedLoc?.state || "the selected state"}. Please choose a deliverable address.`);
      return;
    }
    try {
      setIsUpdatingAddress(true);
      const address = formatAddressForPayload(selectedAddress, selectedLoc);
      if (updateShippingAddress) {
        await updateShippingAddress(address);
      }
      setCheckoutStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Failed to update shipping address");
    } finally {
      setIsUpdatingAddress(false);
    }
  };

  const { subtotal = 0, tax = 0, shipping_cost: shipping = 0, total = 0 } = pricing || {};
  const grandTotal = total > 0 ? total : subtotal + shipping + tax;

  const handleFinalCheckout = async (e) => {
    e?.preventDefault?.();
    if (items.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }
    if (!selectedLoc || !selectedAddress?.state) {
      toast.error("Delivery state is missing. Please select your address again.");
      setCheckoutStep(2);
      return;
    }
    if (!isStateDeliverable) {
      toast.error(`Cannot place order: Destination in ${selectedLoc?.state || ""} is not deliverable.`);
      setCheckoutStep(2);
      return;
    }

    const currentAddress = formatAddressForPayload(selectedAddress, selectedLoc);

    try {
      await loadOnly(() =>
        processCheckout({
          paymentMethod,
          address: currentAddress,
          prefill: {
            name: selectedAddress?.name || `${selectedAddress?.firstName || ""} ${selectedAddress?.lastName || ""}`.trim() || user?.name || "Customer",
            email: selectedAddress?.email || user?.email || "customer@torquetoyz.com",
            phone: selectedAddress?.phone || user?.phone || "9999999999",
          },
          paymentsModule: payments,
          onSuccess: (order) => {
            navigate(`/orders/${order._id || order.id}`);
          },
          onPendingOnline: (order) => {
            navigate(`/orders/${order._id || order.id}`);
          },
        })
      );
    } catch (err) {
      console.error("Checkout submission error:", err);
      toast.error(err?.response?.data?.message || err?.message || "Failed to place order. Please try again.");
    }
  };

  return {
    items,
    pricing,
    subtotal,
    tax,
    shipping,
    grandTotal,
    locations,
    checkoutStep,
    setCheckoutStep,
    paymentMethod,
    setPaymentMethod,
    isUpdatingAddress,
    savedAddresses,
    selectedAddress,
    selectedLoc,
    isStateDeliverable,
    handleSelectAddress,
    handleSaveAddress,
    handleDeleteAddress,
    handleProceedToPayment,
    handleFinalCheckout,
    isProcessing,
  };
}
