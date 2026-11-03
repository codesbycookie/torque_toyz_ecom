"use client";

import React from "react";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

export default function CartForm({ form }) {
  return (
    <div className="space-y-4 py-2">
      <FormField
        control={form.control}
        name="quantity"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Quantity</FormLabel>
            <FormControl>
              <Input
                type="number"
                min={1}
                max={99}
                placeholder="Enter quantity"
                {...field}
                value={field.value ?? 1}
                onChange={(e) => field.onChange(Number(e.target.value) || 1)}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Order / Gift Note (Optional)</FormLabel>
            <FormControl>
              <Input
                type="text"
                placeholder="e.g. Please pack carefully for gifting"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

