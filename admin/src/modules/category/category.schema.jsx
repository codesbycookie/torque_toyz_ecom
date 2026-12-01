import { z } from "zod";

export const categoryCreateSchema = z.object({
  name: z.string().min(2, { error: "Please enter the category name" }),
  description: z.string().optional(),
  images: z
    .array(z.custom((value) => value instanceof File || typeof value === "string"))
    .min(1, { error: "Please upload at least one category image" })
    .max(5, { error: "You can upload up to 5 images" }),
  active: z.boolean().default(true),
});

export const categoryEditSchema = categoryCreateSchema.extend({
  active: z.boolean().optional(),
});