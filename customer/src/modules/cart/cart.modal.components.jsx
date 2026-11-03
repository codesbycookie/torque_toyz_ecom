"use client";

import React from "react";
import { useForm } from "react-hook-form";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Trash2, ShoppingBag, ShoppingCart } from "lucide-react";
import { useAsync } from "@/core/hooks/useAsync";
import { useSubmit } from "@/core/hooks/useSubmit";
import { useClearError } from "@/core/hooks/useClearError";
import CartForm from "./cart.form";

// ─── Modal: Add Item to Cart (Create Mode - Empty Fields) ────────────────────
export const Create = ({ product, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      quantity: 1,
      notes: "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ShoppingBag className="size-5 text-primary" />
          Add to Cart
        </DialogTitle>
        <DialogDescription>
          {product?.name ? `Configure quantity for "${product.name}"` : "Configure item details to add to your cart."}
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <CartForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Adding to cart...">
              Add to Cart
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

// ─── Modal: Edit Cart Item (Edit Mode - Prefilled Fields) ─────────────────────
export const Edit = ({ item, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      quantity: item?.quantity || 1,
      notes: item?.notes || "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ShoppingCart className="size-5 text-primary" />
          Update Cart Item
        </DialogTitle>
        <DialogDescription>
          {item?.name ? `Update quantity for "${item.name}"` : "Update item quantity and notes in your cart."}
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <CartForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Updating cart...">
              Update Quantity
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

// ─── Modal: Delete Cart Item Confirmation ────────────────────────────────────
export const Delete = ({ item, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);
  const onConfirm = async () => {
    await run();
    closeModal();
  };

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-destructive">
          <Trash2 className="size-5 text-destructive" />
          Remove from Cart
        </DialogTitle>
        <DialogDescription>
          Are you sure you want to remove {item?.name ? `"${item.name}"` : "this item"} from your cart?
        </DialogDescription>
      </DialogHeader>

      {ErrorAlert}

      <DialogFooter className="gap-2">
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cancel
          </Button>
        </DialogClose>
        <Button
          variant="destructive"
          onClick={onConfirm}
          loading={loading}
          loadingText="Removing..."
        >
          Remove Item
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

// ─── Modal: Clear Entire Cart Confirmation ───────────────────────────────────
export const Clear = ({ submitFn = () => {}, closeModal = () => {} } = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);
  const onConfirm = async () => {
    await run();
    closeModal();
  };

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-destructive">
          <Trash2 className="size-5 text-destructive" />
          Clear Cart
        </DialogTitle>
        <DialogDescription>
          Are you sure you want to clear all items from your cart? You can add them back later from the catalog.
        </DialogDescription>
      </DialogHeader>

      {ErrorAlert}

      <DialogFooter className="gap-2">
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cancel
          </Button>
        </DialogClose>
        <Button
          variant="destructive"
          onClick={onConfirm}
          loading={loading}
          loadingText="Clearing cart..."
        >
          Clear Cart
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

