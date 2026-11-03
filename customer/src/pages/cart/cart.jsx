'use client';

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApi } from "@/core/contexts/api.context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Trash2, ArrowLeft } from "lucide-react";
import { useLoad, useLoader } from "@/core/hooks/useLoad";
import {
  CartStepper,
  CartItemCard,
  CartOrderSummary,
  CartEmptyState,
  CartSkeleton,
} from "@/modules/cart/cart.components";

export default function Cart() {
  const navigate = useNavigate();
  const { cart, wishlist } = useApi();
  const { state: items = [], updateQuantity, removeFromCart, pricing, clearCart, loading: isCartStoreLoading } = cart;
  const { addProduct: addToWishlist } = wishlist;
  const { load, loading: isLoadLoading } = useLoad();

  const [isUpdatingId, setIsUpdatingId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    load(cart);
  }, []);

  const handleUpdateQuantity = async (productId, newQuantity) => {
    setIsUpdatingId(productId);
    if (newQuantity <= 0) {
      await removeFromCart(productId);
    } else {
      await updateQuantity(productId, newQuantity);
    }
    setIsUpdatingId(null);
  };

  const handleRemove = async (productId) => {
    setIsUpdatingId(productId);
    await removeFromCart(productId);
    setIsUpdatingId(null);
  };

  const handleMoveToWishlist = async (item) => {
    const productId = item.product || item.id || item._id;
    setIsUpdatingId(productId);
    await addToWishlist(productId);
    await removeFromCart(productId);
    setIsUpdatingId(null);
  };

  const handleClearCart = async () => {
    setIsClearing(true);
    await clearCart();
    setIsClearing(false);
  };

  const isInitialLoading = loading && items.length === 0;

  return (
    <div className="min-h-screen bg-background text-foreground pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* ─── Cart Stepper (Step 1) ─── */}
        <CartStepper currentStep={1} />

        {/* ─── Header Strip ─── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/80">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/products")}
              className="h-8.5 rounded-xl text-xs gap-1.5 font-medium hover:border-primary hover:text-primary cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Garage</span>
            </Button>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              Shopping Cart
            </h1>
            <Badge className="bg-primary/10 text-primary border border-primary/20 text-xs font-bold">
              {items.length} {items.length === 1 ? "model" : "models"}
            </Badge>
          </div>

          {items.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isClearing}
                  className="text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl gap-1.5 h-8.5 cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>{isClearing ? "Clearing..." : "Clear Entire Cart"}</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-2xl border-border bg-card">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-lg font-bold">
                    Clear shopping cart?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-xs text-muted-foreground">
                    This will remove all precision scale models and collectibles from your current shopping session.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl text-xs">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleClearCart}
                    className="rounded-xl text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Yes, Clear Cart
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* ─── Main Cart Body ─── */}
        {isInitialLoading ? (
          <CartSkeleton />
        ) : items.length === 0 ? (
          <CartEmptyState />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const productId = item.product || item.id || item._id;
                return (
                  <CartItemCard
                    key={productId}
                    item={item}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemove={handleRemove}
                    onMoveToWishlist={handleMoveToWishlist}
                    isUpdating={isUpdatingId === productId}
                  />
                );
              })}
            </div>

            {/* Cart Summary Box (4 cols) */}
            <div className="lg:col-span-4">
              <CartOrderSummary
                pricing={pricing}
                itemCount={items.length}
                onProceedToCheckout={() => navigate("/checkout")}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
