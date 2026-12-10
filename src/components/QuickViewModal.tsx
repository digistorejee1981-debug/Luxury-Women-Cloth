import { useState } from 'react';
import { ArrowRight, Heart, ShoppingBag, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../lib/format.ts';
import type { ProductSize } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    openProductPage,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  const [size, setSize] = useState<ProductSize | null>(null);
  const [color, setColor] = useState<string | null>(null);

  if (!quickViewProduct) return null;

  const activeSize = size && quickViewProduct.sizes.includes(size) ? size : quickViewProduct.sizes[0] || 'M';
  const activeColor =
    color && quickViewProduct.colors.some((c) => c.name === color)
      ? color
      : quickViewProduct.colors[0]?.name || 'Standard';
  const wishlisted = isWishlisted(quickViewProduct.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="relative bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 max-w-3xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white flex items-center justify-center shadow-xs cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[3/4] bg-zinc-100 dark:bg-zinc-800">
          <ResilientImage
            src={quickViewProduct.images[0]}
            alt={quickViewProduct.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1">
              <span>{quickViewProduct.category}</span>
              <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                {quickViewProduct.rating.toFixed(1)} ({quickViewProduct.reviewCount})
              </span>
            </div>
            <h3 className="font-display text-2xl font-medium text-zinc-950 dark:text-white">
              {quickViewProduct.name}
            </h3>
            <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
              <span className="text-lg font-semibold text-zinc-950 dark:text-white">
                {formatINR(quickViewProduct.discountPrice)}
              </span>
              {quickViewProduct.discountPercent > 0 && (
                <span className="text-sm text-zinc-400 dark:text-zinc-500 line-through">
                  {formatINR(quickViewProduct.originalPrice)}
                </span>
              )}
            </div>
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
              {quickViewProduct.description}
            </p>

            {/* Color Selection */}
            <div className="mt-4">
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Colour: <span className="text-zinc-500 dark:text-zinc-400 font-normal">{activeColor}</span>
              </p>
              <div className="flex items-center gap-2">
                {quickViewProduct.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColor(c.name)}
                    className={`w-7 h-7 rounded-full border cursor-pointer ${
                      activeColor === c.name ? 'border-zinc-900 dark:border-white ring-2 ring-zinc-900/20 dark:ring-white/30' : 'border-zinc-300 dark:border-zinc-600'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={c.name}
                  />
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div className="mt-4">
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">Size</p>
              <div className="flex flex-wrap gap-1.5">
                {quickViewProduct.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`min-w-[38px] h-8 px-2 text-xs font-medium rounded-md border cursor-pointer ${
                      activeSize === sz
                        ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleWishlist(quickViewProduct.id)}
                className={`p-2.5 rounded-lg border cursor-pointer ${
                  wishlisted ? 'bg-zinc-900 dark:bg-white border-zinc-900 dark:border-white text-white dark:text-zinc-950' : 'border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
                aria-label="Toggle wishlist"
              >
                <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                disabled={quickViewProduct.stock <= 0}
                onClick={() => {
                  addToCart(quickViewProduct, activeSize, activeColor, 1, true);
                  setQuickViewProduct(null);
                }}
                className="flex-1 py-2.5 px-4 text-xs font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Shopping Bag
              </button>
            </div>
            <button
              type="button"
              onClick={() => openProductPage(quickViewProduct.id)}
              className="w-full py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              View Full Product Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
