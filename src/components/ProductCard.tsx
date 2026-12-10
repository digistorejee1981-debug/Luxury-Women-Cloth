import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../lib/format.ts';
import type { Product } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const {
    openProductPage,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setActiveView,
  } = useStore();

  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Studio Media Frame */}
      <div className="relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
        <button
          type="button"
          onClick={() => openProductPage(product.id)}
          className="w-full h-full block cursor-pointer"
          aria-label={`View ${product.name}`}
        >
          <ResilientImage
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>

        {/* Single Subtle Editorial Label */}
        {product.badge && (
          <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-medium tracking-wide bg-white/95 dark:bg-zinc-900/95 text-zinc-900 dark:text-zinc-100 rounded-md shadow-xs">
            {product.badge}
          </span>
        )}

        {/* Wishlist & Quick View Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
              wishlisted
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                : 'bg-white/95 dark:bg-zinc-900/90 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950'
            }`}
          >
            <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-9 h-9 rounded-full bg-white/95 dark:bg-zinc-900/90 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-950 flex items-center justify-center transition-colors shadow-xs cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Details */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1">
            <span className="truncate">{product.category}</span>
            <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 shrink-0 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openProductPage(product.id)}
            className="text-left font-medium text-sm sm:text-[15px] text-zinc-900 dark:text-zinc-100 hover:text-stone-700 dark:hover:text-stone-300 transition-colors line-clamp-2 leading-snug cursor-pointer"
          >
            {product.name}
          </button>

          {/* Pricing Row */}
          <div className="mt-2 flex items-baseline gap-2 flex-wrap tabular-nums">
            <span className="text-base font-semibold text-zinc-950 dark:text-white">
              {formatINR(product.discountPrice)}
            </span>
            {product.discountPercent > 0 && (
              <>
                <span className="text-xs text-zinc-400 dark:text-zinc-500 line-through">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                  −{product.discountPercent}%
                </span>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product)}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold Out' : 'Add to Cart'}
          </button>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addToCart(product, product.sizes[0], product.colors[0]?.name, 1, false);
              setActiveView('checkout');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="py-2 px-3 text-xs font-medium rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}
