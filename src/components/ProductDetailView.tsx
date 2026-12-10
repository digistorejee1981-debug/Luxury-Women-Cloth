import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatDate, formatINR } from '../lib/format.ts';
import type { ProductSize, Review } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

export function ProductDetailView() {
  const {
    products,
    reviews: allReviews,
    selectedProductId,
    setActiveView,
    addToCart,
    toggleWishlist,
    isWishlisted,
    user,
    authToken,
    policies,
    refreshStorefront,
    pushToast,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) || products[0];

  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const [selectedSize, setSelectedSize] = useState<ProductSize>('M');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [productReviews, setProductReviews] = useState<Review[]>([]);
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveMediaIdx(0);
    setShowVideo(false);
    setSelectedSize(product.sizes[0] || 'M');
    setSelectedColor(product.colors[0]?.name || 'Standard');
    setQty(1);
    setProductReviews(allReviews.filter((r) => r.productId === product.id));
  }, [product?.id, allReviews]);

  useEffect(() => {
    if (user && !revName) setRevName(user.name);
  }, [user, revName]);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-zinc-600 dark:text-zinc-400">Product not found.</p>
        <button
          type="button"
          onClick={() => setActiveView('store')}
          className="mt-4 px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs rounded-lg cursor-pointer"
        >
          Back to Storefront
        </button>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!zoomActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) {
      pushToast('Please enter your name and review comment.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          authorName: revName.trim(),
          rating: revRating,
          comment: revComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit review.');
      setProductReviews((prev) => [data.review, ...prev]);
      setRevComment('');
      pushToast('Thank you for your review');
      await refreshStorefront();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to post review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-950 min-h-screen transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Back Breadcrumb */}
        <button
          type="button"
          onClick={() => setActiveView('store')}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Collection
        </button>

        {/* Main 2-Column Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
            <div
              className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setZoomActive(false)}
            >
              {showVideo && product.videoUrl ? (
                <video
                  src={product.videoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  onClick={() => setZoomActive((z) => !z)}
                  className="w-full h-full cursor-zoom-in overflow-hidden"
                >
                  <img
                    src={product.images[activeMediaIdx] || product.images[0]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    style={
                      zoomActive
                        ? {
                            transform: 'scale(2)',
                            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                          }
                        : undefined
                    }
                    className="w-full h-full object-cover transition-transform duration-200 ease-out"
                  />
                </div>
              )}

              {!showVideo && (
                <button
                  type="button"
                  onClick={() => setZoomActive((z) => !z)}
                  className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xs text-xs font-medium text-zinc-800 dark:text-zinc-100 shadow-xs cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  {zoomActive ? 'Reset Zoom' : 'Click to Zoom'}
                </button>
              )}
            </div>

            {/* Thumbnail Strip + Optional Video Switch */}
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${product.id}-gal-${idx}`}
                  type="button"
                  onClick={() => {
                    setShowVideo(false);
                    setActiveMediaIdx(idx);
                  }}
                  className={`w-20 h-24 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                    !showVideo && activeMediaIdx === idx
                      ? 'border-zinc-900 dark:border-white'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ResilientImage
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}

              {product.videoUrl && (
                <button
                  type="button"
                  onClick={() => setShowVideo(true)}
                  className={`w-20 h-24 rounded-lg border-2 shrink-0 flex flex-col items-center justify-center bg-zinc-900 dark:bg-zinc-800 text-white text-[11px] font-medium cursor-pointer ${
                    showVideo ? 'border-stone-500 dark:border-stone-400' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <span>Product</span>
                  <span>Video</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Purchase Module */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                <span>{product.category}</span>
                <span className="inline-flex items-center gap-1 text-zinc-800 dark:text-zinc-200 font-medium tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {product.rating.toFixed(1)} · {productReviews.length} Reviews
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-white leading-tight">
                {product.name}
              </h1>

              <div className="mt-3 flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-zinc-950 dark:text-white">
                  {formatINR(product.discountPrice)}
                </span>
                {product.discountPercent > 0 && (
                  <>
                    <span className="text-base text-zinc-400 dark:text-zinc-500 line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                    <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Inclusive of all taxes</p>
            </div>

            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{product.description}</p>

            {/* Stock Indicator */}
            <div className="flex items-center gap-2 text-xs font-medium">
              {product.stock > 5 ? (
                <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" /> In Stock — Ready to Dispatch
                </span>
              ) : product.stock > 0 ? (
                <span className="text-amber-700 dark:text-amber-400 tabular-nums">
                  Low Stock — Only {product.stock} pieces remaining
                </span>
              ) : (
                <span className="text-rose-700 dark:text-rose-400">Currently Sold Out</span>
              )}
            </div>

            {/* Color Selector */}
            <div>
              <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 mb-2.5">
                Colour: <span className="font-normal text-zinc-500 dark:text-zinc-400">{selectedColor}</span>
              </p>
              <div className="flex items-center gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    aria-label={`Select colour ${c.name}`}
                    className={`w-8 h-8 rounded-full border transition-all cursor-pointer ${
                      selectedColor === c.name
                        ? 'border-zinc-900 dark:border-white ring-2 ring-zinc-900/20 dark:ring-white/25 scale-105'
                        : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Size Selector + Size Guide */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  Select Size: <span className="font-normal text-zinc-500 dark:text-zinc-400">{selectedSize}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 underline hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size Guide
                </button>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as ProductSize[]).map((sz) => {
                  const available = product.sizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={!available}
                      onClick={() => setSelectedSize(sz)}
                      className={`h-10 text-xs font-medium rounded-lg border transition-colors ${
                        !available
                          ? 'border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600 line-through cursor-not-allowed'
                          : selectedSize === sz
                          ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 cursor-pointer'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-white cursor-pointer'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Quantity</span>
              <div className="inline-flex items-center border border-zinc-200 dark:border-zinc-700 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="p-2.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Primary CTA Buttons */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`px-4 py-3.5 rounded-lg border transition-colors inline-flex items-center justify-center gap-2 text-xs font-medium cursor-pointer ${
                    wishlisted
                      ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-white'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
                  <span className="hidden sm:inline">{wishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
                </button>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product, selectedSize, selectedColor, qty, true)}
                  className="flex-1 py-3.5 px-5 rounded-lg border border-zinc-900 dark:border-zinc-200 text-zinc-900 dark:text-zinc-100 text-xs font-semibold tracking-wide hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  addToCart(product, selectedSize, selectedColor, qty, false);
                  setActiveView('checkout');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full py-3.5 px-6 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-[0.12em] hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors cursor-pointer"
              >
                BUY NOW
              </button>
            </div>

            {/* Fabric, Care & Delivery Accordions */}
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4 text-sm">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-800 dark:text-zinc-200 mb-1">
                  Fabric & Craftsmanship
                </h3>
                <p className="text-zinc-600 dark:text-zinc-400 text-xs leading-relaxed">
                  {product.fabric} · {product.careInstructions}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-start gap-3">
                  <Truck className="w-4 h-4 text-zinc-700 dark:text-zinc-300 mt-0.5 shrink-0" />
                  <div className="text-xs">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">Express Delivery</p>
                    <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Free above {formatINR(policies?.freeShippingThreshold || 4999)} · 2–4 business days
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-zinc-700 dark:text-zinc-300 mt-0.5 shrink-0" />
                  <div className="text-xs">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">14-Day Easy Returns</p>
                    <p className="text-zinc-500 dark:text-zinc-400 mt-0.5">Complimentary doorstep pickup & exchange</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-20 pt-14 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400 mb-2">
              CLIENT IMPRESSIONS
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-white">
              Customer Reviews
            </h2>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Average rating{' '}
              <strong className="text-zinc-900 dark:text-zinc-100 tabular-nums">{product.rating.toFixed(1)} / 5.0</strong>{' '}
              based on {productReviews.length} verified feedback entries.
            </p>

            {/* Write a Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 p-5 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 space-y-4"
            >
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Write a Review</h3>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= revRating ? 'fill-amber-500 text-amber-500' : 'text-zinc-300 dark:text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Your Review</label>
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share fit, fabric feel, and styling notes..."
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 px-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {productReviews.length === 0 ? (
              <div className="p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Be the first client to review this silhouette.
              </div>
            ) : (
              productReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="p-5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      <span>{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="text-[11px] font-normal text-emerald-700 dark:text-emerald-400">
                          · Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-zinc-400 dark:text-zinc-500">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-zinc-200 dark:text-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{rev.comment}</p>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/75 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 border border-transparent dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                Atelier Size Guide (Inches)
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left tabular-nums">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 pr-4 font-medium">Size</th>
                    <th className="py-2.5 px-3 font-medium">Bust</th>
                    <th className="py-2.5 px-3 font-medium">Waist</th>
                    <th className="py-2.5 pl-3 font-medium">Hip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-800 dark:text-zinc-200">
                  {[
                    ['XS', '32"', '25"', '35"'],
                    ['S', '34"', '27"', '37"'],
                    ['M', '36"', '29"', '39"'],
                    ['L', '38"', '31"', '41"'],
                    ['XL', '40"', '33"', '43"'],
                    ['XXL', '42"', '36"', '46"'],
                  ].map(([sz, bust, waist, hip]) => (
                    <tr key={sz}>
                      <td className="py-2.5 pr-4 font-semibold">{sz}</td>
                      <td className="py-2.5 px-3">{bust}</td>
                      <td className="py-2.5 px-3">{waist}</td>
                      <td className="py-2.5 pl-3">{hip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              Model is 5&apos;9&quot; (175 cm) and wears size S. Between sizes? Select the larger size for structured tailoring.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
