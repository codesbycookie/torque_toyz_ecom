"use client";

import { useEffect, useState } from "react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ImagePlusIcon, Loader2, X } from "lucide-react";

function ImagePreview({ image, onRemove }) {
  const [isLoading, setIsLoading] = useState(true);
  const [src, setSrc] = useState(null);

  useEffect(() => {
    if (typeof image === "string") {
      setSrc(image);
      return;
    }

    if (image instanceof File) {
      const objectUrl = URL.createObjectURL(image);
      setSrc(objectUrl);

      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }
  }, [image]);

  if (!src) return null;

  return (
    <div className="relative size-20 rounded-md border overflow-hidden bg-muted flex items-center justify-center">
      {isLoading && (
        <Loader2 className="size-4 animate-spin text-muted-foreground absolute" />
      )}
      <img
        src={src}
        alt=""
        onLoad={() => setIsLoading(false)}
        className={`size-full object-cover transition-opacity duration-300 ${
          isLoading ? "opacity-0" : "opacity-100"
        }`}
      />
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-black/85 transition-colors z-10"
        aria-label="Remove image"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}

export default function CategoryForm({ form }) {
  return (
    <>
      <FormField
        control={form.control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input placeholder="Enter category name" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea placeholder="Enter description" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="images"
        render={({ field }) => {
          const images = field.value || [];

          const removeAt = (index) => {
            const next = images.filter((_, i) => i !== index);
            form.clearErrors("images");
            field.onChange(next);
          };

          return (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Photo</FormLabel>
                <span className="text-xs text-muted-foreground">
                  {images.length} of 5 selected
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {images.map((image, index) => (
                  <ImagePreview
                    key={
                      image instanceof File
                        ? `${image.name}-${image.lastModified}-${index}`
                        : `${image}-${index}`
                    }
                    image={image}
                    onRemove={() => removeAt(index)}
                  />
                ))}

                {images.length < 5 && (
                  <label
                    htmlFor="category-image-input"
                    className="flex size-20 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground cursor-pointer hover:border-muted-foreground/50 hover:text-foreground transition-colors"
                  >
                    <ImagePlusIcon className="size-4" />
                    <span className="text-[10px]">Add</span>
                  </label>
                )}
              </div>

              <FormControl>
                <Input
                  id="category-image-input"
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    const selectedFiles = Array.from(event.target.files || []);
                    const combined = [...images, ...selectedFiles];

                    if (combined.length > 5) {
                      form.setError("images", {
                        type: "manual",
                        message: "You can upload up to 5 images",
                      });
                      event.target.value = "";
                      return;
                    }

                    form.clearErrors("images");
                    field.onChange(combined);
                    event.target.value = "";
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          );
        }}
      />
    </>
  );
}