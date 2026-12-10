import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Heart,
  Instagram,
  Package,
  Pause,
  Play,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../lib/format.ts';
import type { Product, ProductSize, PromoVideo } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { ResilientImage } from './ResilientImage.tsx';

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let raf = 0;
    const duration = 900;
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = target % 1 === 0 ? Math.round(target * eased) : Math.round(target * eased * 10) / 10;
      setValue(next);
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return (
    <span className="tabular-nums">
      {target % 1 === 0 ? value.toLocaleString('en-IN') : value.toFixed(1)}
      {suffix}
    </span>
  );
}

function NewArrivalCard({ product }: { product: Product }) {
  const { openProductPage, addToCart, toggleWishlist, isWishlisted, setActiveView } = useStore();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ProductSize>(product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState<string>(product.colors[0]?.name || 'Standard');

  const wishlisted = isWishlisted(product.id);

  return (
    <article className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden grid grid-cols-1 md:grid-cols-12">
      {/* Left Multi-Image Gallery */}
      <div className="md:col-span-5 bg-zinc-50 dark:bg-zinc-950/60 p-4 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => openProductPage(product.id)}
          className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800 cursor-pointer"
        >
          <ResilientImage
            src={product.images[activeImageIdx] || product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-md">
            New Arrival
          </span>
        </button>

        {product.images.length > 1 && (
          <div className="grid grid-cols-3 gap-2">
            {product.images.slice(0, 3).map((img, idx) => (
              <button
                key={`${product.id}-thumb-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`aspect-square rounded-md overflow-hidden border transition-colors cursor-pointer ${
                  activeImageIdx === idx ? 'border-zinc-900 dark:border-white' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <ResilientImage src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Interactive Details */}
      <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
            <span>{product.category}</span>
            <span>{product.stock > 0 ? `${product.stock} in stock` : 'Sold Out'}</span>
          </div>
          <button
            type="button"
            onClick={() => openProductPage(product.id)}
            className="text-left font-display text-xl sm:text-2xl font-medium text-zinc-950 dark:text-white hover:text-stone-700 dark:hover:text-stone-300 transition-colors cursor-pointer"
          >
            {product.name}
          </button>

          <div className="mt-2.5 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-lg font-semibold text-zinc-950 dark:text-white">
              {formatINR(product.discountPrice)}
            </span>
            {product.discountPercent > 0 && (
              <>
                <span className="text-sm text-zinc-400 dark:text-zinc-500 line-through">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
            {product.description}
          </p>

          {/* Colors */}
          <div className="mt-4">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Colour: <span className="text-zinc-500 dark:text-zinc-400 font-normal">{selectedColor}</span>
            </p>
            <div className="flex items-center gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.name)}
                  aria-label={`Select color ${c.name}`}
                  className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                    selectedColor === c.name
                      ? 'border-zinc-900 dark:border-white ring-2 ring-zinc-900/20 dark:ring-white/30 scale-105'
                      : 'border-zinc-300 dark:border-zinc-600'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div className="mt-4">
            <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">Size</p>
            <div className="flex flex-wrap gap-1.5">
              {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as ProductSize[]).map((sz) => {
                const available = product.sizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-[38px] h-8 px-2 text-xs font-medium rounded-md border transition-colors ${
                      !available
                        ? 'border-zinc-100 dark:border-zinc-800 text-zinc-300 dark:text-zinc-600 cursor-not-allowed line-through'
                        : selectedSize === sz
                        ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 cursor-pointer'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 cursor-pointer'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
              wishlisted
                ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-white'
            }`}
          >
            <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, selectedSize, selectedColor, 1, true)}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium rounded-lg border border-zinc-900 dark:border-zinc-300 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add to Cart
          </button>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => {
              addToCart(product, selectedSize, selectedColor, 1, false);
              setActiveView('checkout');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex-1 py-2.5 px-4 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            Order Now
          </button>
        </div>
      </div>
    </article>
  );
}

function VerticalVideoCard({ reel }: { reel: PromoVideo }) {
  const { openProductPage } = useStore();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);

  const hasMp4 = Boolean(reel.videoUrl && reel.videoUrl.trim().length > 0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !hasMp4) return;
    v.muted = muted;
    if (playing) v.play().catch(() => {});
    else v.pause();
  }, [playing, muted, hasMp4]);

  return (
    <div className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-zinc-900 border border-zinc-200">
      {hasMp4 ? (
        <video
          ref={videoRef}
          src={reel.videoUrl}
          poster={reel.posterUrl}
          autoPlay
          muted={muted}
          loop
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className={`w-full h-full transition-transform duration-[10000ms] ease-linear ${
            playing ? 'scale-110' : 'scale-100'
          }`}
        >
          <ResilientImage
            src={reel.posterUrl}
            alt={reel.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/25" />

      {/* Top Controls */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
        <span className="text-[11px] font-medium tracking-wide text-white/90 bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-md">
          {reel.collectionTag}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause reel' : 'Play reel'}
            className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute reel' : 'Mute reel'}
            className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Bottom Copy & Shop CTA */}
      <div className="absolute bottom-4 left-4 right-4 text-white">
        <h3 className="font-display text-lg font-medium leading-snug">{reel.title}</h3>
        <p className="text-xs text-stone-200 mt-1 line-clamp-2">{reel.caption}</p>
        <button
          type="button"
          onClick={() => openProductPage(reel.productId)}
          className="mt-3 w-full py-2.5 px-3 bg-white text-zinc-950 text-xs font-semibold rounded-lg hover:bg-stone-100 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          Shop This Look
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

const CATEGORY_FILTER_TABS = ['All Products', 'Dresses', 'Tops', 'Shirts', 'Jeans', 'Accessories'] as const;

type SortOption = 'popularity' | 'newest' | 'price-asc' | 'price-desc' | 'rating';

const BRAND_PARTNERS = [
  'ATELIER COMO',
  'LINEN DE BELGIQUE',
  'SEDA MILANO',
  'MAISON LYS',
  'KASHMIR LOOM',
  'VERONA PELLAMI',
  'PARISIAN SILK HOUSE',
];

export function StorefrontSections() {
  const {
    categories,
    products,
    stats,
    promoVideos,
    policies,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    scrollToCatalog,
    openProductPage,
  } = useStore();

  const [sortBy, setSortBy] = useState<SortOption>('popularity');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesTab =
        categoryFilter === 'All Products' ||
        p.filterGroup === categoryFilter ||
        p.category.toLowerCase() === categoryFilter.toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'newest':
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'price-asc':
        sorted.sort((a, b) => a.discountPrice - b.discountPrice);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.discountPrice - a.discountPrice);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'popularity':
      default:
        sorted.sort((a, b) => b.salesCount - a.salesCount);
        break;
    }
    return sorted;
  }, [products, categoryFilter, searchQuery, sortBy]);

  const newArrivals = useMemo(
    () => products.filter((p) => p.isNewArrival).slice(0, 4),
    [products]
  );

  const mapCategoryToFilter = (categoryName: string) => {
    const lower = categoryName.toLowerCase();
    if (lower.includes('dress') || lower.includes('party') || lower.includes('ethnic')) return 'Dresses';
    if (lower.includes('top')) return 'Tops';
    if (lower.includes('shirt') || lower.includes('western')) return 'Shirts';
    if (lower.includes('jean') || lower.includes('trouser') || lower.includes('casual')) return 'Jeans';
    if (lower.includes('accessor')) return 'Accessories';
    return 'All Products';
  };

  return (
    <div className="bg-white dark:bg-zinc-950 transition-colors">
      {/* 1. Fashion Categories Section */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400 mb-2">
              CURATED WARDROBE
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-medium text-zinc-950 dark:text-white text-balance">
              Shop by Category
            </h2>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
            Explore eight signature silhouettes spanning silk eveningwear, tailored suiting, and everyday essentials.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => scrollToCatalog(mapCategoryToFilter(cat.name))}
              className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 text-left cursor-pointer border border-zinc-200/70 dark:border-zinc-800"
            >
              <ResilientImage
                src={cat.image}
                alt={cat.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-[11px] text-stone-300 mb-0.5">{cat.itemCountLabel}</p>
                <h3 className="font-display text-lg sm:text-xl font-medium leading-tight">
                  {cat.name}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-white/95 group-hover:translate-x-0.5 transition-transform">
                  View Collection
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Store Statistics Section */}
      <section className="bg-zinc-50 dark:bg-zinc-900/60 border-y border-zinc-200/80 dark:border-zinc-800 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-6 flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200 shrink-0">
                <Package className="w-5 h-5" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white font-display">
                  <AnimatedCounter target={stats.totalProducts} />
                </p>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">Total Products</p>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-6 flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200 shrink-0">
                <Users className="w-5 h-5" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white font-display">
                  <AnimatedCounter target={stats.happyCustomers} suffix="+" />
                </p>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">Happy Customers</p>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-6 flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200 shrink-0">
                <TrendingUp className="w-5 h-5" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white font-display">
                  <AnimatedCounter target={stats.monthlySales} />
                </p>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">Monthly Sales</p>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-6 flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200 shrink-0">
                <Award className="w-5 h-5" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white font-display">
                  <AnimatedCounter target={stats.customerSatisfaction} suffix="%" />
                </p>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">Customer Satisfaction</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Best Sellers & Full Shop Catalog */}
      <section id="best-sellers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400 mb-2">
              SIGNATURE COLLECTION
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-medium text-zinc-950 dark:text-white text-balance">
              Best Sellers & Atelier Edit
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="catalog-sort" className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3.5 py-2 text-xs sm:text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
            >
              <option value="popularity">Popularity</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price Low to High</option>
              <option value="price-desc">Price High to Low</option>
              <option value="rating">Best Rated</option>
            </select>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg overflow-x-auto max-w-full">
            {CATEGORY_FILTER_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryFilter(tab)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === tab
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {searchQuery && (
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span>Showing results for &ldquo;{searchQuery}&rdquo;</span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="underline text-zinc-900 dark:text-white hover:text-stone-700 cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        {/* 4-Column Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <Sparkles className="w-7 h-7 text-zinc-400 mx-auto mb-3" />
            <p className="text-base font-medium text-zinc-900 dark:text-white">No garments match this selection</p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Try clearing your search or selecting All Products.</p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('All Products');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2.5 text-xs font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              View All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. New Arrivals Section */}
      <section id="new-arrivals" className="bg-zinc-50/80 dark:bg-zinc-900/40 border-y border-zinc-200/80 dark:border-zinc-800 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400 mb-2">
                JUST LANDED
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-medium text-zinc-950 dark:text-white">
                New Arrivals
              </h2>
            </div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
              Select your preferred size and colourway directly below or inspect every atelier detail.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {newArrivals.map((product) => (
              <NewArrivalCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Fashion Advertisement Video Gallery */}
      <section id="collections-video" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400 mb-2">
              CAMPAIGN FILMS
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-medium text-zinc-950 dark:text-white">
              Runway & Lookbook Reels
            </h2>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
            See how each fabric moves in natural light and shop the featured look in one click.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {promoVideos.map((reel) => (
            <VerticalVideoCard key={reel.id} reel={reel} />
          ))}
        </div>
      </section>

      {/* 6. Brand Partners Marquee */}
      <section className="border-y border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 py-10 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 text-center">
          <p className="text-xs font-medium tracking-[0.22em] text-zinc-500 dark:text-zinc-400">
            HERITAGE MILLS & ATELIER PARTNERS
          </p>
        </div>
        <div className="overflow-hidden">
          <div className="animate-marquee flex items-center gap-16 pr-16">
            {[...BRAND_PARTNERS, ...BRAND_PARTNERS].map((brand, idx) => (
              <span
                key={`${brand}-${idx}`}
                className="font-display text-lg sm:text-xl tracking-[0.18em] text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors whitespace-nowrap select-none"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Instagram Fashion Community */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400 mb-2">
              @MAISONVERA.ATELIER
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-medium text-zinc-950 dark:text-white">
              Styled by Our Community
            </h2>
          </div>
          <a
            href={policies?.instagramUrl || 'https://www.instagram.com/'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium border border-zinc-900 dark:border-zinc-300 text-zinc-900 dark:text-zinc-100 rounded-lg hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Instagram className="w-4 h-4" />
            Follow Us
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {products.slice(0, 6).map((p) => (
            <button
              key={`ig-${p.id}`}
              type="button"
              onClick={() => openProductPage(p.id)}
              className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 cursor-pointer"
            >
              <ResilientImage
                src={p.images[0]}
                alt={`${p.name} on Instagram`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-colors flex items-end p-3">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-medium text-white line-clamp-2 text-left">
                  {p.name}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
