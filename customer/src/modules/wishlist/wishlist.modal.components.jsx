"use client";

import React from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trash2, Heart } from "lucide-react";
import { useAsync } from "@/core/hooks/useAsync";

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
          Clear Wishlist
        </DialogTitle>
        <DialogDescription>
          Are you sure you want to remove all saved items from your wishlist?
        </DialogDescription>
      </DialogHeader>

      {ErrorAlert}

      <DialogFooter className="gap-2">
        <DialogClose asChild>
          <Button variant="outline" type="button">Cancel</Button>
        </DialogClose>
        <Button
          variant="destructive"
          onClick={onConfirm}
          loading={loading}
          loadingText="Clearing..."
        >
          Clear Wishlist
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

export const View = ({ product } = {}) => {
  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-primary">
          <Heart className="size-5 fill-primary text-primary" />
          Wishlist Item
        </DialogTitle>
        <DialogDescription>{product?.name || "Product"}</DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm text-muted-foreground">
        Price: ₹{product?.price?.toLocaleString?.() || 0}
      </div>
    </DialogContent>
  );
};

