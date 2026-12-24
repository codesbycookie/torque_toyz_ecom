export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const startRazorpayPayment = async ({
  rzpOrder,
  verifyPaymentFn,
  prefill = {},
  onSuccess,
  onFailure,
  onDismiss,
}) => {
  if (typeof window === "undefined") return;

  if (!window.Razorpay) {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      throw new Error("Razorpay Payment Gateway failed to load. Please check your connection.");
    }
  }

  return new Promise((resolve, reject) => {
    let paymentHandled = false;

    const options = {
      key: rzpOrder.key_id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency || "INR",
      name: "Torque Toyz",
      description: `Order #${rzpOrder.order_code || (rzpOrder.razorpay_order_id ? rzpOrder.razorpay_order_id.slice(-6) : "")}`,
      order_id: rzpOrder.razorpay_order_id,
      handler: async function (response) {
        paymentHandled = true;
        try {
          let verifyRes = response;
          if (verifyPaymentFn) {
            verifyRes = await verifyPaymentFn({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          }
          if (onSuccess) await onSuccess(verifyRes);
          resolve(verifyRes);
        } catch (err) {
          if (onFailure) onFailure(err);
          reject(err);
        }
      },
      modal: {
        ondismiss: function () {
          if (!paymentHandled) {
            if (onDismiss) onDismiss();
            resolve(null);
          }
        },
      },
      prefill: {
        name: prefill.name || "Customer",
        email: prefill.email || "customer@torquetoyz.com",
        contact: prefill.phone || prefill.contact || "9999999999",
      },
      theme: {
        color: "#e11d48",
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", function (response) {
      paymentHandled = true;
      const msg = response.error?.description || "Payment rejected";
      if (onFailure) onFailure(new Error(msg));
      reject(new Error(msg));
    });
    rzp.open();
  });
};
