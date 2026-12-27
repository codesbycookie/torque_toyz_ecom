import { describe, it, beforeAll, afterAll, expect } from "vitest";
import { bootstrap } from "../app.ts";
import { tester } from "@core/constants/tester.constant.ts";
import Category from "@db/models/category.model.ts";
import Product from "@db/models/product.model.ts";
import { appCache, CACHE_KEYS } from "@core/utils/cache.util.ts";

const baseRoute = "/api/v1/home";
let createdCategoryId: string | null = null;
let createdProductId: string | null = null;

beforeAll(async () => {
  await bootstrap();

  const existingCategory = await Category.findOne({ active: true, deleted: false }).lean();
  const categoryId = existingCategory
    ? existingCategory._id
    : (
        await new Category({
          name: `Home Test Category ${Date.now()}`,
          images: ["https://placehold.co/600x400?text=Category"],
          active: true,
        }).save()
      )._id;

  if (!existingCategory) createdCategoryId = String(categoryId);

  const existingProduct = await Product.findOne({ active: true, deleted: false }).lean();
  if (!existingProduct) {
    const product = await new Product({
      name: `Home Test Product ${Date.now()}`,
      category: categoryId,
      price: 999,
      weight: 0.5,
      stock: 5,
      images: ["https://placehold.co/600x400?text=Product"],
      active: true,
    }).save();
    createdProductId = String(product._id);
  }

  appCache.del(CACHE_KEYS.homePublic);
});

afterAll(async () => {
  if (createdProductId) await Product.findByIdAndDelete(createdProductId);
  if (createdCategoryId) await Category.findByIdAndDelete(createdCategoryId);
  appCache.del(CACHE_KEYS.homePublic);
});

describe("Home API Endpoint Suite", () => {
  it("should fetch home page data successfully without authentication", async () => {
    const res = await tester.get(baseRoute);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(typeof res.body.data.announcementBanner).toBe("string");
    expect(Array.isArray(res.body.data.categories)).toBe(true);
    expect(res.body.data.categories.length).toBeGreaterThan(0);
    expect(Array.isArray(res.body.data.products)).toBe(true);
    expect(Array.isArray(res.body.data.featuredPicks)).toBe(true);
    expect(Array.isArray(res.body.data.budgetPicks)).toBe(true);
    expect(Array.isArray(res.body.data.trendingProducts)).toBe(true);
    expect(Array.isArray(res.body.data.bestSellers)).toBe(true);
    expect(Array.isArray(res.body.data.recommendations)).toBe(true);
    expect(res.body.data.recommendations.length).toBeGreaterThan(0);
    expect(res.body.data.recommendations[0]._id).toBeDefined();
    expect(res.body.data.recommendations[0].name).toBeDefined();
    expect(Array.isArray(res.body.data.wishlistIds)).toBe(true);
  });
});
