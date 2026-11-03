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
import { MapPin, Trash2 } from "lucide-react";
import { useAsync } from "@/core/hooks/useAsync";
import { useSubmit } from "@/core/hooks/useSubmit";
import { useClearError } from "@/core/hooks/useClearError";
import UserAddressForm from "./user.form";

export const CreateAddress = ({ submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: { door: "", street: "", city: "", pincode: "" },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <MapPin className="size-5 text-primary" />
          Add Shipping Address
        </DialogTitle>
        <DialogDescription>Enter your delivery destination.</DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <UserAddressForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Saving...">Save Address</Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const EditAddress = ({ address, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      door: address?.door || "",
      street: address?.street || "",
      city: address?.city || "",
      pincode: address?.pincode || address?.zip || "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <MapPin className="size-5 text-primary" />
          Edit Shipping Address
        </DialogTitle>
        <DialogDescription>Update destination details.</DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <UserAddressForm form={form} />
          {ErrorAlert}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" type="button">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Updating...">Update Address</Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const DeleteAddress = ({ address, submitFn = () => {}, closeModal = () => {} } = {}) => {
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
          Delete Address
        </DialogTitle>
        <DialogDescription>
          Are you sure you want to delete this address from your account?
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
          loadingText="Deleting..."
        >
          Delete Address
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

