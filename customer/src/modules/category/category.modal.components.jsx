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
import CategoryForm from "./category.form";

export const Create = ({ submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: { name: "", description: "" },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>Create Category</DialogTitle>
        <DialogDescription>Enter details of the category.</DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <CategoryForm form={form} />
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

export const Edit = ({ category, submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    defaultValues: {
      name: category?.name || "",
      description: category?.description || "",
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>Edit Category</DialogTitle>
        <DialogDescription>Update details for {category?.name || "category"}.</DialogDescription>
      </DialogHeader>

      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <CategoryForm form={form} />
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

export const View = ({ category } = {}) => {
  return (
    <DialogContent className="max-w-lg rounded-2xl">
      <DialogHeader>
        <DialogTitle>{category?.name || "Category"}</DialogTitle>
        <DialogDescription>Slug: {category?.slug || ""}</DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm text-muted-foreground">
        {category?.description || "No description provided."}
      </div>
    </DialogContent>
  );
};

