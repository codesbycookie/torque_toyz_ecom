"use client";

import React from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CreditCard } from "lucide-react";

export const View = ({ payment } = {}) => {
  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <CreditCard className="size-5 text-primary" />
          Payment Details
        </DialogTitle>
        <DialogDescription>
          Order ID: {payment?.order_id || payment?.order || "—"}
        </DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm text-muted-foreground space-y-1">
        <p>Status: <span className="capitalize font-medium text-foreground">{payment?.status || "Pending"}</span></p>
        <p>Amount: ₹{payment?.amount?.toLocaleString?.() || 0}</p>
      </div>
    </DialogContent>
  );
};

