"use client";

import React from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export const View = ({ settingKey, value } = {}) => {
  return (
    <DialogContent className="max-w-md rounded-2xl">
      <DialogHeader>
        <DialogTitle>{settingKey || "Setting"}</DialogTitle>
        <DialogDescription>Current configuration value</DialogDescription>
      </DialogHeader>
      <div className="py-2 text-sm font-mono text-muted-foreground">
        {typeof value === "object" ? JSON.stringify(value, null, 2) : String(value ?? "")}
      </div>
    </DialogContent>
  );
};

