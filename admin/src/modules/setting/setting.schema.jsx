import { z } from "zod";

export const heroBannerSlideSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  title: z.string().min(1, { message: "Slide title is required" }),
  subtitle: z.string().optional().default(""),
  tag: z.string().optional().default(""),
  badge: z.string().optional().default(""),
  ctaText: z.string().min(1, { message: "Button text is required" }),
  ctaLink: z.string().min(1, { message: "Button link is required" }),
  image: z.string().min(1, { message: "Banner image is required" }),
});

export const settingSchema = z.object({
  free_delivery: z.preprocess((val) => Boolean(val), z.boolean()),
  low_stock_threshold: z.coerce.number().min(0, { message: "Cannot be negative" }).default(10),
  gst_percentage: z.coerce.number().min(0, { message: "Cannot be negative" }).max(100, { message: "Cannot exceed 100%" }).default(18),
  platform_fee: z.coerce.number().min(0, { message: "Cannot be negative" }).default(0),
  ecom_announcement_banner: z.preprocess((val) => (typeof val === "string" ? val : ""), z.string()),
  whatsapp_number: z.preprocess((val) => (typeof val === "string" ? val : ""), z.string()),
  ecom_hero_banners: z.array(heroBannerSlideSchema).min(1, { message: "At least one hero banner slide is required" }).default([]),
});
