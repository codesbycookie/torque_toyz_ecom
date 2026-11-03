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
import OrderForm from "./order.form";

export const Cancel = ({ order, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: { reason: "Changed my mind" },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="text-destructive">Cancel Order</DialogTitle>
        <DialogDescription>
          Are you sure you want to cancel order #{order?.code || order?._id?.slice?.(-6)}?
        </DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <OrderForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">Keep Order</Button>
            </DialogClose>
            <Button
              variant="destructive"
              type="submit"
              loading={loading}
              loadingText="Cancelling..."
            >
              Confirm Cancellation
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const View = ({ order } = {}) => {
  return (
    <DialogContent className="max-w-lg rounded-2xl">
      <DialogHeader>
        <DialogTitle>Order #{order?.code || order?._id?.slice?.(-6)}</DialogTitle>
        <DialogDescription>Status: {order?.status} | Total: ₹{order?.pricing?.total || 0}</DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm text-muted-foreground">
        <p>Placed on: {new Date(order?.createdAt || Date.now()).toLocaleDateString()}</p>
        <p>Items count: {order?.items?.length || 0}</p>
      </div>
    </DialogContent>
  );
};

