import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useApi } from "@/core/contexts/api.context";
import { useAuth } from "@/core/contexts/auth.context";
import { useEcom } from "@/core/contexts/ecom.context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useBreadcrumb } from "@/core/contexts/breadcrumb.context";
import { useLoad, useLoader } from "@/core/hooks/useLoad";
import {
  Heart,
  ShoppingCart,
  Star,
  Truck,
  ShieldCheck,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  MessageSquarePlus,
  Edit3,
  Trash2,
  CheckCircle2,
  Loader2,
  ZoomIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CartQuantityControl,
  AmazonProductCard,
  AmazonProductCardSkeleton,
} from "@/modules/product/product.components";

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { products, wishlist, cart, settings, reviews: reviewModule } = useApi();
  const {
    recentlyViewed,
    addRecentlyViewed,
    getRecommendedFor,
  } = useEcom();
  const { setCustomBreadcrumbs } = useBreadcrumb();
  const { loadOnly, loading: isProductLoading } = useLoad();

  const [selectedImage, setSelectedImage] = useState(0);
  const [lensState, setLensState] = useState({
    active: false,
    x: 50,
    y: 50,
    px: 0,
    py: 0,
  });
  const carouselRef = useRef(null);
  const imageContainerRef = useRef(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  // Get product from module
  const product = products.current;
  const storeLoading = products.loading;

  const wishlistItems = wishlist.state || wishlist.list || [];
  const wishlistedIds = user
    ? wishlistItems.map((p) => String(p?._id || p?.id || p || ""))
    : [];
  const isWishlisted = Boolean(product?.is_in_wishlist) || wishlistItems.some((p) => String(p?._id || p?.id || p || "") === String(product?._id));

  // Sync with global breadcrumb strip
  useEffect(() => {
    if (product) {
      const items = [
        { label: "Home", href: "/" },
        { label: "Products", href: "/products" },
      ];
      if (product.category?.name) {
        items.push({
          label: product.category.name,
          href: `/products?category=${product.category._id || product.category.id}`,
        });
      }
      items.push({ label: product.name });
      setCustomBreadcrumbs(items);
    }
  }, [product, setCustomBreadcrumbs]);

  useEffect(() => {
    if (!slug) return;

    loadOnly(async () => {
      try {
        const data = await products.getBySlug(slug);
        if (data) {
          addRecentlyViewed(data);
        }
      } catch {
        toast.error("Product not found");
      }
    });
  }, [slug, user?._id]);

  // Reset selected image when product changes
  useEffect(() => {
    if (product) {
      setSelectedImage(0);
      setLensState((prev) => ({ ...prev, active: false }));
      if (carouselRef.current) {
        carouselRef.current.scrollTo({ left: 0, behavior: "auto" });
      }
      // addRecentlyViewed(product);
    }
  }, [product?._id]);

  const goToImage = (index) => {
    const clamped = Math.max(0, Math.min(index, (product?.images?.length || 1) - 1));
    setSelectedImage(clamped);
    setLensState((prev) => ({ ...prev, active: false }));
    if (carouselRef.current) {
      carouselRef.current.scrollTo({
        left: clamped * carouselRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  };

  const handleCarouselScroll = (e) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== selectedImage) {
      setSelectedImage(nextIdx);
      setLensState((prev) => (prev.active ? { ...prev, active: false } : prev));
    }
  };

  const handleLensMove = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const container = imageContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const x = Math.max(0, Math.min(100, (px / rect.width) * 100));
    const y = Math.max(0, Math.min(100, (py / rect.height) * 100));
    setLensState({ active: true, x, y, px, py });
  };

  const handleLensLeave = () => {
    setLensState((prev) => ({ ...prev, active: false }));
  };

  // Fetch other products from the same category
  useEffect(() => {
    const categoryId = product?.category?._id || product?.category?.id || (typeof product?.category === "string" ? product.category : null);
    const currentProductId = product?._id || product?.id;
    if (!categoryId || !currentProductId) {
      setRelatedProducts([]);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setLoadingRelated(true);

    products.crud
      .getAll(
        { category: categoryId, limit: 8 },
        {
          __options: {
            toast: false,
            error: false,
            silent: true,
            skipStore: true,
            signal: controller.signal,
          },
        }
      )
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const filtered = list
          .filter((item) => String(item?._id || item?.id) !== String(currentProductId))
          .slice(0, 8);
        setRelatedProducts(filtered);
      })
      .catch(() => {
        if (active) setRelatedProducts([]);
      })
      .finally(() => {
        if (active) setLoadingRelated(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [product?._id, product?.category]);

  if (isProductLoading || storeLoading?.getOne) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground text-lg">Product not found</p>
        <Button className="mt-4" onClick={() => navigate("/products")}>
          Back to products
        </Button>
      </div>
    );
  }

  const images = product.images?.length > 0 ? product.images : [];
  const ui = product.ui || {};
  const price = Number(ui.actual_price || product.price || 0);
  const slashPrice = Number(ui.slash_price || 0);
  const hasDiscount = slashPrice > price;
  const discountPercent = hasDiscount ? Math.round(((slashPrice - price) / slashPrice) * 100) : 0;
  const isTrending = Boolean(ui.is_trending);
  const customBadges = Array.isArray(ui.badges) ? ui.badges.filter(Boolean) : [];
  const isOutOfStock = product.stock <= 0;
  const reviews = product.reviews || [];
  const avgRating =
    reviews.length > 0
      ? (
        reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length
      ).toFixed(1)
      : null;

  const handleAddToCart = () => {
    if (product) {
      cart.addToCart(product, 1);
    }
  };

  const handleToggleWishlist = () => {
    if (product) {
      wishlist.toggle(product, isWishlisted);
    }
  };

  const hasPurchased = Boolean(product.has_purchased);
  const myReview =
    product.user_review ||
    (user?._id
      ? reviews.find((r) => String(r.user?._id || r.user) === String(user._id))
      : null);

  const RATING_LABELS = {
    1: "Poor",
    2: "Fair",
    3: "Good",
    4: "Very Good",
    5: "Excellent",
  };

  const handleStartEditReview = () => {
    if (!myReview) return;
    setReviewRating(myReview.rating || 5);
    setReviewComment(myReview.comment || "");
    setIsEditingReview(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewRating || reviewRating < 1 || reviewRating > 5) {
      toast.error("Please select a rating between 1 and 5 stars");
      return;
    }

    try {
      setSubmittingReview(true);
      if (isEditingReview && myReview) {
        await reviewModule.crud.edit(
          myReview._id || myReview.id,
          {
            rating: reviewRating,
            comment: reviewComment.trim() || undefined,
          },
          { __options: { toast: false } }
        );
        toast.success("Your review has been updated");
      } else {
        await reviewModule.crud.create(
          {
            product: product._id,
            rating: reviewRating,
            comment: reviewComment.trim() || undefined,
          },
          { __options: { toast: false } }
        );
        toast.success("Thank you for your review!");
      }

      setIsEditingReview(false);
      setReviewComment("");
      setReviewRating(5);
      await products.getBySlug(slug);
    } catch {
      // Error toast handled by crudFactory
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteMyReview = () => {
    if (!myReview) return;
    reviewModule.openDelete(myReview._id || myReview.id, async () => {
      setIsEditingReview(false);
      await products.getBySlug(slug);
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* ─── LEFT: Images (Sticky until right details finish) ─────── */}
          <div className="lg:col-span-5 xl:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-3">
              {/* Main Image Carousel (Swipeable on mobile + Lens on desktop) */}
              <div
                ref={imageContainerRef}
                onPointerMove={handleLensMove}
                onPointerLeave={handleLensLeave}
                className={cn(
                  "relative aspect-square w-full lg:max-h-[calc(100vh-11rem)] rounded-xl overflow-hidden bg-muted border group",
                  images[selectedImage] && "lg:cursor-crosshair"
                )}
              >
                {images.length > 0 ? (
                  <>
                    <div
                      ref={carouselRef}
                      onScroll={handleCarouselScroll}
                      className="flex size-full overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar touch-pan-x"
                    >
                      {images.map((img, idx) => (
                        <div
                          key={idx}
                          className="min-w-full size-full shrink-0 snap-center flex items-center justify-center bg-muted"
                        >
                          <img
                            src={img}
                            alt={`${product.name}${images.length > 1 ? ` - view ${idx + 1}` : ""}`}
                            className="size-full object-cover select-none"
                            draggable={false}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Desktop Magnifying Lens */}
                    {lensState.active && images[selectedImage] && (
                      <div
                        className="hidden lg:block pointer-events-none absolute z-20 size-44 rounded-full border-2 border-white/90 shadow-2xl ring-1 ring-black/20 bg-no-repeat bg-muted"
                        style={{
                          left: `${lensState.px}px`,
                          top: `${lensState.py}px`,
                          transform: "translate(-50%, -50%)",
                          backgroundImage: `url("${images[selectedImage]}")`,
                          backgroundSize: "250%",
                          backgroundPosition: `${lensState.x}% ${lensState.y}%`,
                        }}
                      />
                    )}

                    {/* Desktop Zoom Hint */}
                    {!lensState.active && (
                      <div className="hidden lg:flex pointer-events-none absolute bottom-3 right-3 z-10 items-center gap-1.5 rounded-full bg-background/85 backdrop-blur-sm border border-border/60 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm opacity-90 group-hover:opacity-0 transition-opacity">
                        <ZoomIn className="size-3.5 text-primary" />
                        <span>Hover to zoom</span>
                      </div>
                    )}

                    {/* Prev / Next Arrows */}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            goToImage(selectedImage - 1);
                          }}
                          disabled={selectedImage === 0}
                          aria-label="Previous image"
                          className={cn(
                            "absolute left-2.5 top-1/2 -translate-y-1/2 z-10 size-8 rounded-full bg-background/85 backdrop-blur-sm border border-border/60 shadow-sm flex items-center justify-center text-foreground transition-all cursor-pointer",
                            "opacity-90 lg:opacity-0 lg:group-hover:opacity-100",
                            selectedImage === 0 && "opacity-30 pointer-events-none"
                          )}
                        >
                          <ChevronLeft className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            goToImage(selectedImage + 1);
                          }}
                          disabled={selectedImage === images.length - 1}
                          aria-label="Next image"
                          className={cn(
                            "absolute right-2.5 top-1/2 -translate-y-1/2 z-10 size-8 rounded-full bg-background/85 backdrop-blur-sm border border-border/60 shadow-sm flex items-center justify-center text-foreground transition-all cursor-pointer",
                            "opacity-90 lg:opacity-0 lg:group-hover:opacity-100",
                            selectedImage === images.length - 1 && "opacity-30 pointer-events-none"
                          )}
                        >
                          <ChevronRight className="size-4" />
                        </button>
                      </>
                    )}

                    {/* Mobile Swipe Pagination Dots */}
                    {images.length > 1 && (
                      <div className="lg:hidden absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-background/70 backdrop-blur-sm px-2.5 py-1.5 border border-border/40">
                        {images.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => goToImage(idx)}
                            aria-label={`View image ${idx + 1}`}
                            className={cn(
                              "h-1.5 rounded-full transition-all cursor-pointer",
                              selectedImage === idx
                                ? "w-4 bg-primary"
                                : "w-1.5 bg-foreground/35"
                            )}
                          />
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="size-full flex items-center justify-center">
                    <span className="text-muted-foreground">No image</span>
                  </div>
                )}
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToImage(idx)}
                      className={cn(
                        "shrink-0 size-14 sm:size-16 rounded-lg overflow-hidden border-2 transition-all cursor-pointer",
                        selectedImage === idx
                          ? "border-primary"
                          : "border-transparent hover:border-muted-foreground/30"
                      )}
                    >
                      <img
                        src={img}
                        alt=""
                        className="size-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Mobile actions (shown only on small screens) */}
              <div className="flex gap-2.5 lg:hidden pt-1">
                <CartQuantityControl
                  product={product}
                  size="md"
                  className="flex-1"
                />
                <Button
                  size="icon"
                  variant="outline"
                  className="rounded-xl size-11 shrink-0 cursor-pointer"
                  onClick={handleToggleWishlist}
                  aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                >
                  <Heart
                    className={cn(
                      "size-5 transition-colors",
                      isWishlisted ? "fill-primary text-primary" : "text-muted-foreground"
                    )}
                  />
                </Button>
              </div>
            </div>
          </div>

          {/* ─── RIGHT: Product Info (Scrollable) ─────────────── */}
          <div className="lg:col-span-7 xl:col-span-7 space-y-6">
            {/* Title & Promotional Badges */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {product.category?.name && (
                  <Badge variant="secondary" className="text-xs font-normal">
                    {product.category.name}
                  </Badge>
                )}
                {isTrending && (
                  <Badge variant="default" className="text-xs bg-amber-500 hover:bg-amber-600 text-white font-bold py-0">
                    Trending
                  </Badge>
                )}
                {customBadges.map((badge, idx) => (
                  <Badge key={idx} variant="default" className="text-xs bg-primary text-primary-foreground font-bold py-0">
                    {badge}
                  </Badge>
                ))}
              </div>

              <h1 className="text-xl sm:text-2xl font-semibold leading-snug">
                {product.name}
              </h1>
            </div>

            {/* Rating */}
            {avgRating && (
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 font-medium">
                  {avgRating}
                  <Star className="size-3 fill-amber-400 text-amber-400" />
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {reviews.length} ratings & reviews
                </span>
              </div>
            )}

            <Separator />

            {/* Price */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold tracking-tight text-foreground">
                  ₹{Number(price).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-lg text-muted-foreground line-through decoration-muted-foreground/60">
                      ₹{Number(slashPrice).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      {discountPercent}% off
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Inclusive of all taxes
              </p>
            </div>

            {/* Stock */}
            <div>
              {isOutOfStock ? (
                <Badge variant="destructive">Out of stock</Badge>
              ) : product.stock < 10 ? (
                <p className="text-amber-600 font-medium text-sm">
                  Only {product.stock} left in stock – order soon
                </p>
              ) : (
                <p className="text-emerald-600 font-medium text-sm">In stock</p>
              )}
            </div>

            {/* Desktop Actions */}
            <div className="hidden lg:flex gap-3">
              <CartQuantityControl
                product={product}
                size="lg"
                className="flex-1 max-w-xs"
              />
              <Button
                size="lg"
                variant="outline"
                className="rounded-xl size-12 shrink-0 cursor-pointer"
                onClick={handleToggleWishlist}
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart
                  className={cn(
                    "size-5 transition-colors",
                    isWishlisted ? "fill-primary text-primary" : "text-muted-foreground"
                  )}
                />
              </Button>
            </div>

            <Separator />

            {/* Highlights */}
            <div className="space-y-3">
              <h3 className="font-semibold">Highlights</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
                {product.weight > 0 && (
                  <li className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-primary" />
                    Weight: {product.weight} kg
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Code: {product.code}
                </li>
                {product.active && (
                  <li className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-primary" />
                    Available for purchase
                  </li>
                )}
              </ul>
            </div>

            <Separator />

            {/* Description */}
            {product.description && (
              <div className="space-y-3">
                <h3 className="font-semibold">Description</h3>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}

            <Separator />

            {/* Delivery & Services */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Delivery & Services
              </h3>
              <div className="rounded-xl border border-border/60 bg-card/70 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border/50 overflow-hidden">
                <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                  <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Truck className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground leading-tight">
                      {settings?.values?.free_delivery ? "Free Delivery" : "Express Delivery"}
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                      {settings?.values?.free_delivery ? "On all orders nationwide" : "Doorstep courier logistics"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                  <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <RotateCcw className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground leading-tight">
                      Replacement Available
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                      With appropriate unboxing video
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                  <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <ShieldCheck className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground leading-tight">
                      Warranty
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                      Manufacturer warranty
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Reviews & Verified Buyer Review Posting Section */}
            {(reviews.length > 0 || hasPurchased) && (
              <>
                <Separator />
                <div id="reviews" className="space-y-5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-semibold text-base">
                        Ratings & Reviews ({reviews.length})
                      </h3>
                      {avgRating && (
                        <Badge variant="secondary" className="gap-1 font-semibold">
                          {avgRating}
                          <Star className="size-3 fill-amber-400 text-amber-400" />
                        </Badge>
                      )}
                    </div>
                    {hasPurchased && (
                      <Badge
                        variant="outline"
                        className="gap-1 text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      >
                        <CheckCircle2 className="size-3" />
                        Verified Purchase
                      </Badge>
                    )}
                  </div>

                  {/* Verified Buyer Review Form (shown when bought & not yet reviewed, or editing) */}
                  {hasPurchased && (!myReview || isEditingReview) && (
                    <form
                      onSubmit={handleSubmitReview}
                      className="rounded-xl border border-border/80 bg-card p-4 sm:p-5 space-y-4 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MessageSquarePlus className="size-4 text-primary" />
                          <h4 className="font-semibold text-sm">
                            {isEditingReview ? "Edit Your Review" : "Write a Review"}
                          </h4>
                        </div>
                        {isEditingReview && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsEditingReview(false)}
                            className="h-7 text-xs cursor-pointer"
                          >
                            Cancel
                          </Button>
                        )}
                      </div>

                      {/* Star Rating Picker */}
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-muted-foreground">
                          Your Rating
                        </p>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = (hoverRating || reviewRating) >= star;
                            return (
                              <button
                                key={star}
                                type="button"
                                onMouseEnter={() => setHoverRating(star)}
                                onMouseLeave={() => setHoverRating(0)}
                                onClick={() => setReviewRating(star)}
                                aria-label={`Rate ${star} out of 5`}
                                className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                              >
                                <Star
                                  className={cn(
                                    "size-6 transition-colors",
                                    active
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-muted-foreground/40"
                                  )}
                                />
                              </button>
                            );
                          })}
                          <span className="ml-2 text-xs font-semibold text-foreground">
                            {RATING_LABELS[hoverRating || reviewRating]}
                          </span>
                        </div>
                      </div>

                      {/* Comment Input */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="product-review-comment"
                            className="text-xs font-medium text-muted-foreground"
                          >
                            Share your experience (optional)
                          </label>
                          <span className="text-[11px] text-muted-foreground">
                            {reviewComment.length}/1000
                          </span>
                        </div>
                        <Textarea
                          id="product-review-comment"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value.slice(0, 1000))}
                          placeholder="Tell other collectors about the build quality, detailing, packaging, or delivery..."
                          rows={3}
                          className="resize-none rounded-xl text-sm"
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          disabled={submittingReview}
                          className="rounded-xl h-9 px-5 text-xs font-semibold gap-1.5 cursor-pointer"
                        >
                          {submittingReview && <Loader2 className="size-3.5 animate-spin" />}
                          {isEditingReview ? "Update Review" : "Post Review"}
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Existing Reviews List */}
                  {reviews.length > 0 ? (
                    <div className="space-y-4">
                      {reviews.map((review) => {
                        const isOwn =
                          user?._id &&
                          String(review.user?._id || review.user) === String(user._id);
                        return (
                          <div
                            key={review._id}
                            className={cn(
                              "rounded-xl border p-4 space-y-2",
                              isOwn
                                ? "border-primary/30 bg-primary/[0.03]"
                                : "border-border/70 bg-card/50"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="secondary" className="gap-1 font-semibold">
                                  {review.rating}
                                  <Star className="size-3 fill-amber-400 text-amber-400" />
                                </Badge>
                                <span className="text-sm font-medium text-foreground">
                                  {review.user?.name || "Verified Collector"}
                                </span>
                                {isOwn && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] border-primary/30 text-primary py-0"
                                  >
                                    Your Review
                                  </Badge>
                                )}
                                {review.createdAt && (
                                  <span className="text-xs text-muted-foreground">
                                    ·{" "}
                                    {new Date(review.createdAt).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>
                                )}
                              </div>

                              {isOwn && !isEditingReview && (
                                <div className="flex items-center gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleStartEditReview}
                                    title="Edit your review"
                                    className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
                                  >
                                    <Edit3 className="size-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleDeleteMyReview}
                                    title="Delete your review"
                                    className="size-7 text-muted-foreground hover:text-destructive cursor-pointer"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </div>
                              )}
                            </div>

                            {review.comment && (
                              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                                {review.comment}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No reviews yet — be the first verified buyer to review this product!
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* ─── More Products in Same Category ─── */}
        {(loadingRelated || relatedProducts.length > 0) && product?.category && (
          <section className="mt-14 pt-8 border-t border-border/80 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  More in {product.category?.name || "this Category"}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  Explore similar models from the same collection
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-semibold gap-1.5 shrink-0 hover:border-primary hover:text-primary"
              >
                <Link
                  to={`/products?category=${product.category?._id || product.category?.id || product.category}`}
                >
                  <span>View All</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>

            {loadingRelated ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <AmazonProductCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
                {relatedProducts.map((item) => {
                  const itemId = String(item?._id || item?.id || "");
                  const isItemWishlisted =
                    wishlistedIds.includes(itemId) || Boolean(item?.is_in_wishlist);
                  return (
                    <AmazonProductCard
                      key={itemId}
                      product={item}
                      onAddToCart={(prod) => {
                        if (!user) {
                          toast.error("Please login to add items to your cart");
                          navigate("/login");
                          return;
                        }
                        return cart.addToCart(prod, 1);
                      }}
                      onToggleWishlist={(prod) => {
                        if (!user) {
                          toast.error("Please login to manage your wishlist");
                          navigate("/login");
                          return;
                        }
                        wishlist.toggle(prod, isItemWishlisted);
                      }}
                      isWishlisted={isItemWishlisted}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

// ─── Skeleton ───────────────────────────────────────────────
function ProductDetailSkeleton() {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="flex gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="size-16 sm:size-20 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-7 space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}