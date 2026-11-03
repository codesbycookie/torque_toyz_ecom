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
import { useAsync } from "@/core/hooks/useAsync";
import { useSubmit } from "@/core/hooks/useSubmit";
import { useClearError } from "@/core/hooks/useClearError";
import ProductForm from "./product.form";

export const Create = ({ submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: { name: "", price: 0, description: "" },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>Add Product</DialogTitle>
        <DialogDescription>Enter details of the product.</DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <ProductForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Saving...">Save</Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const Edit = ({ product, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      name: product?.name || "",
      price: product?.price || 0,
      description: product?.description || "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>Edit Product</DialogTitle>
        <DialogDescription>Modify details for {product?.name || "product"}.</DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <ProductForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Updating...">Update</Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const View = ({ product } = {}) => {
  return (
    <DialogContent className="max-w-lg rounded-2xl">
      <DialogHeader>
        <DialogTitle>{product?.name || "Product Details"}</DialogTitle>
        <DialogDescription>Price: ₹{product?.price?.toLocaleString?.() || 0}</DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm text-muted-foreground leading-relaxed">
        {product?.description || "No description provided."}
      </div>
    </DialogContent>
  );
};

