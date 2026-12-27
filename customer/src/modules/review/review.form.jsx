import React, { useState } from "react";
import { Star } from "lucide-react";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

export default function ReviewForm({ form }) {
  const [hoveredRating, setHoveredRating] = useState(0);
  const currentRating = Number(form.watch("rating") || 0);
  const displayRating = hoveredRating || currentRating;

  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="rating"
        rules={{
          required: "Please select a star rating",
          min: { value: 1, message: "Please select at least 1 star" },
          max: { value: 5, message: "Maximum rating is 5 stars" },
        }}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Rating *</FormLabel>
            <FormControl>
              <div className="flex items-center gap-2 pt-1">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      onClick={() => field.onChange(star)}
                      className="p-0.5 transition-transform hover:scale-110 focus:outline-none cursor-pointer"
                    >
                      <Star
                        className={cn(
                          "size-7 transition-colors",
                          star <= displayRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/40"
                        )}
                      />
                    </button>
                  ))}
                </div>
                {displayRating > 0 && (
                  <span className="text-xs font-semibold text-muted-foreground ml-1">
                    {RATING_LABELS[displayRating]} ({displayRating}/5)
                  </span>
                )}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="comment"
        rules={{
          maxLength: {
            value: 1000,
            message: "Review cannot exceed 1000 characters",
          },
        }}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Your Review (Optional)</FormLabel>
            <FormControl>
              <Textarea
                rows={4}
                placeholder="Share your thoughts about the build quality, detailing, packaging, or delivery..."
                className="resize-none rounded-xl"
                {...field}
              />
            </FormControl>
            <div className="flex items-center justify-between">
              <FormMessage />
              <span className="text-[11px] text-muted-foreground ml-auto">
                {(field.value || "").length}/1000
              </span>
            </div>
          </FormItem>
        )}
      />
    </div>
  );
}
