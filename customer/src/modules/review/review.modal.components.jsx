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
import { Loader2, Star } from "lucide-react";
import { useAsync } from "@/core/hooks/useAsync";
import { useSubmit } from "@/core/hooks/useSubmit";
import { useClearError } from "@/core/hooks/useClearError";
import ReviewForm from "./review.form";

export const Create = ({ product, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      rating: 5,
      comment: "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({
    run: (values) => {
      const rawId = product?._id || product?.id || product?.product;
      const productId = String(
        rawId && typeof rawId === "object"
          ? rawId._id || rawId.id || ""
          : rawId || ""
      ).trim();
      const trimmedComment = values.comment?.trim();
      const payload = {
        product: productId,
        rating: Math.round(Number(values.rating)),
        ...(trimmedComment ? { comment: trimmedComment } : {}),
      };
      return run(payload);
    },
    form,
    onSuccess: closeModal,
  });

  const handleFormSubmit = async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // Displayed inside ErrorAlert
    }
  };

  const img =
    product?.image ||
    product?.images?.[0] ||
    "/logo.png";

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Star className="size-5 fill-amber-400 text-amber-400" />
          Write a Review
        </DialogTitle>
        <DialogDescription>
          You can review products from your delivered orders.
        </DialogDescription>
      </DialogHeader>

      {product && (
        <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/30 p-2.5">
          <img
            src={img}
            alt={product.name || "Product"}
            className="size-12 rounded-lg object-cover border border-border/60 shrink-0 bg-background"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground line-clamp-1">
              {product.name || "Purchased Product"}
            </p>
            <p className="text-[11px] text-muted-foreground">Verified Purchase</p>
          </div>
        </div>
      )}

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(handleFormSubmit)}>
          <ReviewForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2 pt-1">
            <DialogClose asChild>
              <Button variant="outline" type="button" className="rounded-xl">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
            >
              {loading && <Loader2 className="size-3.5 animate-spin" />}
              <span>{loading ? "Submitting..." : "Submit Review"}</span>
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const Edit = ({ review, product, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      rating: Number(review?.rating || 5),
      comment: review?.comment || "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({
    run: (values) => {
      const trimmedComment = values.comment?.trim();
      return run({
        rating: Math.round(Number(values.rating)),
        ...(trimmedComment ? { comment: trimmedComment } : {}),
      });
    },
    form,
    onSuccess: closeModal,
  });

  const handleFormSubmit = async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // Displayed inside ErrorAlert
    }
  };

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>Edit Review</DialogTitle>
        <DialogDescription>
          Update your review for {product?.name || "this product"}.
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(handleFormSubmit)}>
          <ReviewForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2 pt-1">
            <DialogClose asChild>
              <Button variant="outline" type="button" className="rounded-xl">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
            >
              {loading && <Loader2 className="size-3.5 animate-spin" />}
              <span>{loading ? "Saving..." : "Save Changes"}</span>
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const Delete = ({ submitFn = () => {}, closeModal = () => {} } = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const handleConfirm = async () => {
    try {
      await run();
      closeModal();
    } catch {
      // handled by ErrorAlert
    }
  };

  return (
    <DialogContent className="max-w-sm rounded-2xl">
      <DialogHeader>
        <DialogTitle className="text-destructive">Delete Review</DialogTitle>
        <DialogDescription>
          Are you sure you want to delete your review?
        </DialogDescription>
      </DialogHeader>
      {ErrorAlert}
      <DialogFooter className="gap-2">
        <DialogClose asChild>
          <Button variant="outline" type="button" className="rounded-xl">
            Cancel
          </Button>
        </DialogClose>
        <Button
          variant="destructive"
          disabled={loading}
          onClick={handleConfirm}
          className="rounded-xl gap-1.5"
        >
          {loading && <Loader2 className="size-3.5 animate-spin" />}
          <span>Delete</span>
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};
