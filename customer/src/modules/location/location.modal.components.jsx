"use client";

import React from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export const View = ({ location } = {}) => {
  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>{location?.state || "Location"}</DialogTitle>
        <DialogDescription>
          Status: {location?.deliverable ? "Deliverable" : "Restricted"}
        </DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm text-muted-foreground">
        Standard delivery available for eligible postal codes.
      </div>
    </DialogContent>
  );
};

