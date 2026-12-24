import Product from '@db/models/product.model.ts';
import Order from '@db/models/order.model.ts';
import Wishlist from '@db/models/wishlist.model.ts';
import Cart from '@db/models/cart.model.ts';
import mongoose from 'mongoose';

export interface RecommendationQuery {
  limit?: number;
  productId?: string;
  category?: string;
  userId?: string;
  excludeCartIds?: string[];
}

export const getRecommendations = async (params: RecommendationQuery) => {
  const limit = Math.min(Math.max(Number(params.limit) || 20, 1), 50);
  const { productId, category, userId, excludeCartIds } = params;

  const filter: any = { active: true, deleted: false };
  const excludeIds: string[] = [];

  if (productId && mongoose.isValidObjectId(productId)) {
    excludeIds.push(productId);
  }

  // Exclude explicitly provided cart product IDs
  if (Array.isArray(excludeCartIds)) {
    excludeCartIds.forEach((id) => {
      if (mongoose.isValidObjectId(id)) excludeIds.push(id);
    });
  }

  // Fetch user context (cart, wishlist, recent orders) and targetProduct in parallel
  const validUserId = userId && mongoose.isValidObjectId(userId) ? userId : null;
  const validProductId = productId && mongoose.isValidObjectId(productId) ? productId : null;

  const [userCart, userWishlist, userOrders, targetProduct] = await Promise.all([
    validUserId
      ? Cart.findOne({ user: validUserId, deleted: false, active: true })
          .select('items.product')
          .lean()
      : Promise.resolve(null),
    validUserId
      ? Wishlist.findOne({ user: validUserId }).select('products').lean()
      : Promise.resolve(null),
    validUserId
      ? Order.find({ user: validUserId })
          .select('items.product')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean()
      : Promise.resolve([]),
    validProductId
      ? Product.findOne({ _id: validProductId, deleted: false })
          .select('category')
          .lean()
      : Promise.resolve(null),
  ]);

  if (userCart?.items?.length) {
    userCart.items.forEach((item: any) => {
      if (item.product) excludeIds.push(item.product.toString());
    });
  }

  // 1. Identify target category if productId or category provided
  let targetCategoryId = category;
  if (targetProduct?.category) {
    targetCategoryId = targetCategoryId || targetProduct.category.toString();
  }

  const recommendations: any[] = [];
  const seenIds = new Set<string>(excludeIds);

  // Helper to append unique items up to target limit
  const appendProducts = (items: any[]) => {
    for (const item of items) {
      const raw = item?._doc
        ? { ...item._doc, ...item }
        : item?.toObject
        ? item.toObject()
        : item;
      const idStr = String(raw._id);
      if (!seenIds.has(idStr)) {
        seenIds.add(idStr);
        recommendations.push(raw);
        if (recommendations.length >= limit) break;
      }
    }
  };

  // 2. Target Category Matching (High relevance)
  if (targetCategoryId && mongoose.isValidObjectId(targetCategoryId)) {
    const categoryProducts = await Product.find({
      ...filter,
      category: targetCategoryId,
      _id: { $nin: Array.from(seenIds) },
    })
      .populate('category', 'name slug')
      .populate({
        path: 'reviews',
        select: 'rating',
        match: { deleted: false, active: true },
      })
      .sort({ stock: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    appendProducts(categoryProducts);
  }

  // 3. User History / Preference Matching (Personalized)
  if (validUserId && recommendations.length < limit) {
    const userCatIds = new Set<string>();
    if (userWishlist?.products?.length) {
      const wishedProducts = await Product.find({ _id: { $in: userWishlist.products } })
        .select('category')
        .lean();
      wishedProducts.forEach((p) => p.category && userCatIds.add(p.category.toString()));
    }
    (userOrders || []).forEach((o: any) => {
      o.items?.forEach((item: any) => {
        if (item.product) seenIds.add(item.product.toString());
      });
    });

    if (userCatIds.size > 0) {
      const personalizedProducts = await Product.find({
        ...filter,
        category: { $in: Array.from(userCatIds) },
        _id: { $nin: Array.from(seenIds) },
      })
        .populate('category', 'name slug')
        .populate({
          path: 'reviews',
          select: 'rating',
          match: { deleted: false, active: true },
        })
        .sort({ createdAt: -1 })
        .limit(limit - recommendations.length)
        .lean();

      appendProducts(personalizedProducts);
    }
  }

  // 4. Popular & Featured Fallback Top-Up (ensures exactly limit items returned)
  if (recommendations.length < limit) {
    const fallbackProducts = await Product.find({
      ...filter,
      _id: { $nin: Array.from(seenIds) },
    })
      .populate('category', 'name slug')
      .populate({
        path: 'reviews',
        select: 'rating',
        match: { deleted: false, active: true },
      })
      .sort({ stock: -1, createdAt: -1 })
      .limit(limit - recommendations.length)
      .lean();

    appendProducts(fallbackProducts);
  }

  return recommendations;
};
