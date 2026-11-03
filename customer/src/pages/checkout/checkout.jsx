import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useApi } from "@/core/contexts/api.context";
import {
  CreditCard,
  Banknote,
  ShieldCheck,
  Truck,
  ArrowLeft,
  ArrowRight,
  Lock,
  ShoppingBag,
  Package,
} from "lucide-react";
import {
  CartStepper,
  ShippingAddressManager,
  ShippingAddressConfirmedCard,
} from "@/modules/cart/cart.components";
import { useCheckoutSession } from "@/modules/cart/cart.helpers";
import { cn } from "@/lib/utils";

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, locations: locationModule, payments, users } = useApi();

  const {
    items = [],
    pricing,
    subtotal = 0,
    tax = 0,
    shipping = 0,
    grandTotal = 0,
    locations = [],
    checkoutStep,
    setCheckoutStep,
    paymentMethod,
    setPaymentMethod,
    isUpdatingAddress,
    savedAddresses = [],
    selectedAddress,
    selectedLoc,
    isStateDeliverable,
    handleSelectAddress,
    handleSaveAddress,
    handleDeleteAddress,
    handleProceedToPayment,
    handleFinalCheckout,
    isProcessing,
  } = useCheckoutSession({ cart, locations: locationModule, payments, users });

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="size-20 rounded-2xl bg-muted/40 border border-border/80 flex items-center justify-center mx-auto text-muted-foreground shadow-2xs">
            <ShoppingBag className="size-10 stroke-[1.5] text-primary" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-foreground">
            No Items in Checkout
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your shopping cart is currently empty. Add precision scale models from our catalog before proceeding with checkout.
          </p>
          <Button
            onClick={() => navigate("/products")}
            className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-2 shadow-xs cursor-pointer"
          >
            <ShoppingBag className="size-4" />
            <span>Browse Model Catalog</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* ─── Stepper Progress ─── */}
        <CartStepper currentStep={checkoutStep} />

        {/* ─── Navigation Header Strip ─── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/80">
          <div className="flex items-center gap-3">
            {checkoutStep === 2 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/cart")}
                className="h-8.5 rounded-xl text-xs gap-1.5 font-medium hover:border-primary hover:text-primary cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                <span>Return to Cart</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCheckoutStep(2)}
                className="h-8.5 rounded-xl text-xs gap-1.5 font-medium hover:border-primary hover:text-primary cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back to Shipping</span>
              </Button>
            )}

            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              {checkoutStep === 2 ? "Shipping Destination" : "Payment & Order Finalization"}
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="size-3.5 text-primary" />
            <span className="font-medium text-foreground">Secure Checkout (256-bit SSL)</span>
          </div>
        </div>

        {/* ─── Checkout Main Grid ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Left Workspace (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {checkoutStep === 2 ? (
              <ShippingAddressManager
                savedAddresses={savedAddresses}
                selectedAddress={selectedAddress}
                onSelectAddress={handleSelectAddress}
                onDeleteAddress={handleDeleteAddress}
                onSaveNewAddress={handleSaveAddress}
                locations={locations}
                onSubmit={handleProceedToPayment}
                isUpdating={isUpdatingAddress}
              />
            ) : (
              <form onSubmit={handleFinalCheckout} className="space-y-6">
                {/* Confirmed Shipping Address Summary Card */}
                <ShippingAddressConfirmedCard
                  address={selectedAddress}
                  selectedLocation={selectedLoc}
                  onEditAddress={() => setCheckoutStep(2)}
                />

                {/* Payment Method Selector Card */}
                <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs">
                  <div className="bg-muted/40 dark:bg-muted/20 border-b border-border/80 px-5 sm:px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs shrink-0 shadow-2xs">
                        3
                      </span>
                      <div>
                        <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                          Payment Method Selection
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Choose a payment method
                        </p>
                      </div>
                    </div>

                    <Badge className="bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                      Instant Verification
                    </Badge>
                  </div>

                  <div className="p-5 sm:p-6 space-y-4">
                    <RadioGroup
                      value={paymentMethod}
                      onValueChange={setPaymentMethod}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                      {/* Razorpay Online */}
                      <label
                        className={cn(
                          "flex items-start gap-3.5 p-4 rounded-xl border transition-all bg-card hover:border-primary/50 cursor-pointer",
                          paymentMethod === "online"
                            ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                            : "border-border/80"
                        )}
                      >
                        <RadioGroupItem value="online" id="pay-online" className="mt-1" />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CreditCard className="size-4 text-primary" />
                            <span className="font-bold text-sm text-foreground">
                              Online UPI / Cards
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Razorpay secure gateway. Supports UPI (Google Pay, PhonePe, Paytm), Netbanking, and Credit/Debit Cards.
                          </p>
                        </div>
                      </label>

                      {/* Cash on Delivery */}
                      <label
                        className={cn(
                          "flex items-start gap-3.5 p-4 rounded-xl border transition-all bg-card hover:border-primary/50 cursor-pointer",
                          paymentMethod === "cod"
                            ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                            : "border-border/80"
                        )}
                      >
                        <RadioGroupItem value="cod" id="pay-cod" className="mt-1" />
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Banknote className="size-4 text-primary" />
                            <span className="font-bold text-sm text-foreground">
                              Cash on Delivery (COD)
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Pay directly upon physical delivery at your doorstep via cash or courier UPI.
                          </p>
                        </div>
                      </label>
                    </RadioGroup>
                  </div>
                </div>

                {/* Final Submit CTA */}
                <Button
                  type="submit"
                  disabled={isProcessing || !isStateDeliverable}
                  className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm shadow-xs transition-all gap-2 cursor-pointer"
                >
                  {isProcessing
                    ? "Placing Order..."
                    : paymentMethod === "cod"
                      ? `Confirm Order (COD) - ₹${grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                      : `Pay ₹${grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })} via Razorpay`}
                  <ArrowRight className="size-4" />
                </Button>
              </form>
            )}
          </div>

          {/* Right Order Items & Pricing Sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-xs sticky top-24">
              <div className="bg-muted/40 dark:bg-muted/20 border-b border-border/80 px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="size-4 text-primary" />
                  <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                    Order Summary
                  </h3>
                </div>
                <Badge className="bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                  {items.length} {items.length === 1 ? "model" : "models"}
                </Badge>
              </div>

              <div className="p-5 space-y-4">
                {/* Items List */}
                <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                  {items.map((item) => {
                    const itemId = item.product || item.id || item._id;
                    const price = Number(item.price || 0);
                    const qty = Number(item.quantity || 1);

                    return (
                      <div key={itemId} className="flex items-center gap-3">
                        <div className="size-14 rounded-xl bg-muted/40 border border-border/80 shrink-0 overflow-hidden flex items-center justify-center p-1">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="size-full object-contain"
                              onError={(e) => {
                                e.target.src = "https://placehold.co/100x100?text=Model";
                              }}
                            />
                          ) : (
                            <ShoppingBag className="size-5 text-muted-foreground" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Qty: <span className="font-semibold text-foreground">{qty}</span> × ₹{price.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <span className="text-xs font-bold text-foreground shrink-0">
                          ₹{(price * qty).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <Separator />

                {/* Pricing Calculations */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="font-medium text-foreground">
                      ₹{Number(subtotal).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex justify-between text-muted-foreground">
                    <span>GST / Taxes</span>
                    <span className="font-medium text-foreground">
                      {tax > 0 ? `₹${Number(tax).toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "Included"}
                    </span>
                  </div>

                  <div className="flex justify-between text-muted-foreground items-center">
                    <span className="flex items-center gap-1.5">
                      <Truck className="size-3.5 text-primary" />
                      <span>Estimated Shipping</span>
                    </span>
                    <span className="font-semibold text-foreground">
                      {shipping === 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">FREE</span>
                      ) : (
                        `₹${Number(shipping).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                      )}
                    </span>
                  </div>

                  <Separator className="my-2" />

                  <div className="flex justify-between items-baseline pt-1">
                    <span className="text-sm font-extrabold text-foreground">Total Due</span>
                    <span className="text-lg font-black tracking-tight text-primary">
                      ₹{grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Assurance Trust Badges */}
                <div className="pt-2 border-t border-border/60 grid grid-cols-2 gap-2 text-center text-2xs text-muted-foreground">
                  <div className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-muted/30">
                    <ShieldCheck className="size-3.5 text-emerald-500 shrink-0" />
                    <span>Verified Authenticity</span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-muted/30">
                    <Truck className="size-3.5 text-primary shrink-0" />
                    <span>Safe Delivery</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
