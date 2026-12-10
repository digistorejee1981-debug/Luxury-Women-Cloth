import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../lib/format.ts';
import { ResilientImage } from './ResilientImage.tsx';

export function WishlistDrawer() {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlistIds,
    products,
    toggleWishlist,
    addToCart,
    openProductPage,
  } = useStore();

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        isWishlistOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setIsWishlistOpen(false)}
      />

      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          isWishlistOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Saved Wishlist</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
              {savedProducts.length} saved piece(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            aria-label="Close wishlist"
            className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {savedProducts.length === 0 ? (
            <div className="py-16 text-center">
              <Heart className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" strokeWidth={1.4} />
              <p className="text-sm font-medium text-zinc-900 dark:text-white">Your wishlist is empty</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Tap the heart icon on any piece to save it for later.
              </p>
              <button
                type="button"
                onClick={() => setIsWishlistOpen(false)}
                className="mt-5 px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                Discover Collection
              </button>
            </div>
          ) : (
            savedProducts.map((p) => (
              <div
                key={p.id}
                className="flex gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsWishlistOpen(false);
                    openProductPage(p.id);
                  }}
                  className="w-20 h-24 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0 cursor-pointer"
                >
                  <ResilientImage
                    src={p.images[0]}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsWishlistOpen(false);
                          openProductPage(p.id);
                        }}
                        className="text-left text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-1 hover:underline cursor-pointer"
                      >
                        {p.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        aria-label="Remove from wishlist"
                        className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                      <span className="text-sm font-semibold text-zinc-950 dark:text-white">
                        {formatINR(p.discountPrice)}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        · {p.stock > 0 ? 'In Stock' : 'Sold Out'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={p.stock <= 0}
                    onClick={() => {
                      addToCart(p, p.sizes[0], p.colors[0]?.name, 1, true);
                      setIsWishlistOpen(false);
                    }}
                    className="mt-2 w-full py-2 px-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Move to Bag
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
