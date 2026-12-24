import Product from '@db/models/product.model.ts';
import Category from '@db/models/category.model.ts';
import Wishlist from '@db/models/wishlist.model.ts';
import Setting from '@db/models/setting.model.ts';
import { getRecommendations } from '@modules/recommendation/recommendation.services.ts';
import { appCache, CACHE_KEYS, CACHE_TTL } from '@core/utils/cache.util.ts';

const loadPublicHomeData = async () => {
  const [categories, products, rawBanner, rawHeroBanners, rawWhatsappNumber, rawPublicRecommendations] =
    await Promise.all([
      Category.find({ deleted: false, active: true })
        .select('name slug description images')
        .sort({ createdAt: -1 })
        .lean(),
      Product.find({ deleted: false, active: true })
        .populate('category', 'name slug')
        .populate({
          path: 'reviews',
          select: 'rating',
          match: { deleted: false, active: true },
        })
        .sort({ createdAt: -1 })
        .limit(24)
        .lean(),
      Setting.get('ecom_announcement_banner'),
      Setting.get('ecom_hero_banners'),
      Setting.get('whatsapp_number'),
      getRecommendations({ limit: 12 }),
    ]);

  const announcementBanner =
    typeof rawBanner === 'string' && rawBanner.trim().length > 0
      ? rawBanner
          .replace(/^[^\w\s\d₹%+-]+/, '')
          .replace(/\?(\d+)/g, '₹$1')
          .trim()
      : 'Special Offer: Free Shipping on prepaid orders above ₹999!';

  const heroBanners =
    Array.isArray(rawHeroBanners) && rawHeroBanners.length > 0
      ? rawHeroBanners
      : null;

  const whatsappNumber =
    typeof rawWhatsappNumber === 'string' && rawWhatsappNumber.trim().length > 0
      ? rawWhatsappNumber.trim()
      : null;

  return {
    categories,
    products,
    announcementBanner,
    heroBanners,
    whatsappNumber,
    rawPublicRecommendations,
  };
};

export const getHomePageData = async (userId?: string) => {
  const [publicData, wishlist, userRecommendations] = await Promise.all([
    appCache.getOrSet(CACHE_KEYS.homePublic, CACHE_TTL.HOME_MS, loadPublicHomeData),
    userId ? Wishlist.findOne({ user: userId }).select('products').lean() : Promise.resolve(null),
    userId
      ? appCache.getOrSet(`home:recs:${userId}`, 30_000, () =>
          getRecommendations({ userId, limit: 12 })
        )
      : Promise.resolve(null),
  ]);

  const {
    categories,
    products,
    announcementBanner,
    heroBanners,
    whatsappNumber,
    rawPublicRecommendations,
  } = publicData;

  const rawRecommendations = userRecommendations ?? rawPublicRecommendations;

  const wishlistSet = new Set(
    (wishlist?.products || []).map((p: any) => String(p))
  );

  const mapProduct = (p: any) => {
    const raw = p?._doc
      ? { ...p._doc, ...p }
      : p?.toObject
      ? p.toObject()
      : p;
    return {
      ...raw,
      is_in_wishlist: wishlistSet.has(String(raw._id)),
    };
  };

  const mappedProducts = products.map(mapProduct);
  const mappedRecommendations = (rawRecommendations || []).map(mapProduct);

  const featuredPicks = mappedProducts.slice(0, 4);
  const budgetPicks = mappedProducts
    .filter((p: any) => Number(p.price || 0) <= 2500)
    .slice(0, 4);
  const trendingProducts = mappedProducts.slice(0, 12);
  const bestSellers = mappedProducts.slice(4, 12);

  return {
    announcementBanner,
    heroBanners,
    whatsappNumber,
    categories,
    products: mappedProducts,
    featuredPicks,
    budgetPicks: budgetPicks.length >= 4 ? budgetPicks : mappedProducts.slice(0, 4),
    trendingProducts,
    bestSellers,
    recommendations: mappedRecommendations,
    wishlistIds: Array.from(wishlistSet),
  };
};
