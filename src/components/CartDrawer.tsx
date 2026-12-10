import { useState, type FormEvent } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR } from '../lib/format.ts';
import type { ProductSize } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    products,
    updateCartItem,
    removeFromCart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    applyCouponCode,
    removeCoupon,
    policies,
    setActiveView,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const freeThreshold = policies?.freeShippingThreshold ?? 4999;
  const standardCharge = policies?.shippingCharge ?? 250;
  const afterDiscount = Math.max(0, cartSubtotal - couponDiscount);
  const shippingFee = cart.length === 0 ? 0 : afterDiscount >= freeThreshold ? 0 : standardCharge;
  const orderTotal = afterDiscount + shippingFee;

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    setCouponError(null);
    const res = await applyCouponCode(couponInput.trim());
    if (!res.ok) setCouponError(res.error || 'Invalid coupon.');
    else setCouponInput('');
    setApplyingCoupon(false);
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        isCartOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-zinc-950 shadow-2xl border-l border-zinc-200 dark:border-zinc-800 flex flex-col transition-transform duration-300 ease-out ${
          isCartOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Shopping Bag</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
              {cart.reduce((s, i) => s + i.quantity, 0)} item(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" strokeWidth={1.4} />
              <p className="text-sm font-medium text-zinc-900 dark:text-white">Your shopping bag is empty</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Explore our new arrivals and signature silhouettes.
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="mt-5 px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              {/* Free Shipping Progress Note */}
              <div className="p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg border border-zinc-200/70 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300">
                {afterDiscount >= freeThreshold ? (
                  <span>Complimentary express shipping unlocked on your order.</span>
                ) : (
                  <span className="tabular-nums">
                    Add {formatINR(freeThreshold - afterDiscount)} more for complimentary express shipping.
                  </span>
                )}
              </div>

              {cart.map((item, idx) => {
                const catalogProd = products.find((p) => p.id === item.productId);
                const availableSizes = catalogProd?.sizes || ['XS', 'S', 'M', 'L', 'XL'];
                const availableColors = catalogProd?.colors || [{ name: item.color, hex: '#ccc' }];

                return (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}-${idx}`}
                    className="flex gap-4 pb-5 border-b border-zinc-100 dark:border-zinc-800"
                  >
                    <div className="w-20 h-24 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0">
                      <ResilientImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-1">
                          {item.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeFromCart(idx)}
                          aria-label={`Remove ${item.name}`}
                          className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold text-zinc-950 dark:text-white mt-0.5 tabular-nums">
                        {formatINR(item.price)}
                      </p>

                      {/* Size & Color Inline Editors */}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Change size"
                          value={item.size}
                          onChange={(e) =>
                            updateCartItem(idx, { size: e.target.value as ProductSize })
                          }
                          className="px-2 py-1 text-xs border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200"
                        >
                          {availableSizes.map((s) => (
                            <option key={s} value={s}>
                              Size {s}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Change color"
                          value={item.color}
                          onChange={(e) => updateCartItem(idx, { color: e.target.value })}
                          className="px-2 py-1 text-xs border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200"
                        >
                          {availableColors.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity Stepper */}
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center border border-zinc-200 dark:border-zinc-700 rounded-md">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity > 1
                                ? updateCartItem(idx, { quantity: item.quantity - 1 })
                                : removeFromCart(idx)
                            }
                            aria-label="Decrease item quantity"
                            className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItem(idx, {
                                quantity: Math.min(catalogProd?.stock || 10, item.quantity + 1),
                              })
                            }
                            aria-label="Increase item quantity"
                            className="p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 tabular-nums">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer Totals & Coupon */}
        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/80 space-y-4">
            {/* Coupon Form */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-800 dark:text-emerald-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Tag className="w-3.5 h-3.5" />
                  {appliedCoupon.code} applied (−{formatINR(couponDiscount)})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="underline hover:text-emerald-950 dark:hover:text-emerald-100 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (e.g. VERA15)"
                    className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon}
                    className="px-4 py-2 text-xs font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-rose-600 dark:text-rose-400">{couponError}</p>}
              </form>
            )}

            <div className="space-y-1.5 text-xs sm:text-sm tabular-nums">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Privilege Discount</span>
                  <span>−{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-zinc-950 dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <span>Order Total</span>
                <span>{formatINR(orderTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  setActiveView('checkout');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full py-3 px-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-wider rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                PROCEED TO CHECKOUT
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="w-full py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
