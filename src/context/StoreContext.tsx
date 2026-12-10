import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type {
  CartItem,
  Category,
  Coupon,
  HeroCampaign,
  Order,
  Product,
  ProductSize,
  PromoVideo,
  PublicUser,
  Review,
  StorePolicies,
  StoreStats,
} from '../types.ts';

export type ActiveView =
  | 'store'
  | 'product'
  | 'checkout'
  | 'account'
  | 'admin'
  | 'about'
  | 'contact'
  | 'policy';

export type PolicyKey =
  | 'faqs'
  | 'shippingPolicy'
  | 'returnPolicy'
  | 'privacyPolicy'
  | 'termsConditions'
  | 'disclaimer'
  | 'cancellationPolicy';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  loading: boolean;
  error: string | null;
  categories: Category[];
  products: Product[];
  heroCampaign: HeroCampaign | null;
  promoVideos: PromoVideo[];
  stats: StoreStats;
  policies: StorePolicies | null;
  reviews: Review[];
  refreshStorefront: () => Promise<void>;

  // Navigation & Overlays
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  selectedProductId: string | null;
  openProductPage: (productId: string) => void;
  selectedPolicy: PolicyKey;
  openPolicyPage: (policy: PolicyKey) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;

  // Catalog Filters
  categoryFilter: string;
  setCategoryFilter: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  scrollToCatalog: (filterGroup?: string) => void;

  // Cart & Coupon
  cart: CartItem[];
  addToCart: (product: Product, size?: ProductSize, color?: string, qty?: number, openDrawer?: boolean) => void;
  removeFromCart: (index: number) => void;
  updateCartItem: (index: number, updates: Partial<CartItem>) => void;
  clearCart: () => void;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => void;
  cartSubtotal: number;
  cartCount: number;

  // Wishlist
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  // Auth (Bearer tokens held strictly in React memory)
  authToken: string | null;
  user: PublicUser | null;
  setCustomerSession: (token: string | null, user: PublicUser | null) => void;
  refreshCustomerProfile: () => Promise<void>;
  logoutCustomer: () => void;

  // Admin Auth (held strictly in React memory)
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;

  // Last Completed Order
  latestOrder: Order | null;
  setLatestOrder: (order: Order | null) => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: 'success' | 'error' | 'info') => void;

  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'maison_vera_cart_v1';
const WISHLIST_STORAGE_KEY = 'maison_vera_wishlist_v1';
const THEME_STORAGE_KEY = 'maison_vera_theme_v1';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [heroCampaign, setHeroCampaign] = useState<HeroCampaign | null>(null);
  const [promoVideos, setPromoVideos] = useState<PromoVideo[]>([]);
  const [stats, setStats] = useState<StoreStats>({
    totalProducts: 12,
    happyCustomers: 1844,
    monthlySales: 1733,
    customerSatisfaction: 99.2,
  });
  const [policies, setPolicies] = useState<StorePolicies | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);

  const [activeView, setActiveView] = useState<ActiveView>('store');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyKey>('shippingPolicy');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('All Products');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [latestOrder, setLatestOrder] = useState<Order | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const pushToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Unable to load storefront catalog.');
      const data = await res.json();
      setCategories(data.categories || []);
      setProducts(data.products || []);
      setHeroCampaign(data.heroCampaign || null);
      setPromoVideos(data.promoVideos || []);
      if (data.stats) setStats(data.stats);
      setPolicies(data.policies || null);
      setReviews(data.reviews || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to store server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  // Persist cart & guest wishlist in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Recalculate coupon discount when cart subtotal changes
  useEffect(() => {
    if (!appliedCoupon) {
      setCouponDiscount(0);
      return;
    }
    if (cartSubtotal < appliedCoupon.minOrder) {
      setAppliedCoupon(null);
      setCouponDiscount(0);
      return;
    }
    const amt =
      appliedCoupon.discountType === 'percent'
        ? Math.round((cartSubtotal * appliedCoupon.value) / 100)
        : Math.min(cartSubtotal, appliedCoupon.value);
    setCouponDiscount(amt);
  }, [cartSubtotal, appliedCoupon]);

  const applyCouponCode = useCallback(
    async (code: string) => {
      try {
        const res = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal: cartSubtotal }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Invalid coupon code.' };
        }
        setAppliedCoupon(data.coupon);
        setCouponDiscount(data.discountAmount);
        pushToast(`Coupon ${data.coupon.code} applied`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to verify coupon right now.' };
      }
    },
    [cartSubtotal, pushToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
  }, []);

  const addToCart = useCallback(
    (
      product: Product,
      size?: ProductSize,
      color?: string,
      qty = 1,
      openDrawer = true
    ) => {
      if (product.stock <= 0) {
        pushToast('This piece is currently out of stock.', 'error');
        return;
      }
      const chosenSize = size || product.sizes[0] || 'M';
      const chosenColor = color || product.colors[0]?.name || 'Standard';

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.productId === product.id &&
            i.size === chosenSize &&
            i.color === chosenColor
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(product.stock, updated[idx].quantity + qty);
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            image: product.images[0] || '',
            price: product.discountPrice,
            originalPrice: product.originalPrice,
            size: chosenSize,
            color: chosenColor,
            quantity: Math.min(product.stock, qty),
          },
        ];
      });
      pushToast(`Added ${product.name} to bag`);
      if (openDrawer) setIsCartOpen(true);
    },
    [pushToast]
  );

  const removeFromCart = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const updateCartItem = useCallback((index: number, updates: Partial<CartItem>) => {
    setCart((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...updates } : item))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
    setCouponDiscount(0);
  }, []);

  const setCustomerSession = useCallback((token: string | null, nextUser: PublicUser | null) => {
    setAuthToken(token);
    setUser(nextUser);
    if (nextUser) {
      setWishlistIds((prev) => Array.from(new Set([...prev, ...nextUser.wishlist])));
    }
  }, []);

  const refreshCustomerProfile = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch {
      // ignore
    }
  }, [authToken]);

  const logoutCustomer = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    pushToast('Signed out of your account', 'info');
  }, [pushToast]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        pushToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
        if (authToken) {
          fetch('/api/auth/wishlist', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ wishlist: next }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [authToken, pushToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const openProductPage = useCallback((productId: string) => {
    setSelectedProductId(productId);
    setQuickViewProduct(null);
    setActiveView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openPolicyPage = useCallback((policy: PolicyKey) => {
    setSelectedPolicy(policy);
    setActiveView('policy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToCatalog = useCallback((filterGroup?: string) => {
    if (filterGroup) setCategoryFilter(filterGroup);
    setActiveView('store');
    setTimeout(() => {
      const el = document.getElementById('best-sellers');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        loading,
        error,
        categories,
        products,
        heroCampaign,
        promoVideos,
        stats,
        policies,
        reviews,
        refreshStorefront,
        activeView,
        setActiveView,
        selectedProductId,
        openProductPage,
        selectedPolicy,
        openPolicyPage,
        quickViewProduct,
        setQuickViewProduct,
        isCartOpen,
        setIsCartOpen,
        isWishlistOpen,
        setIsWishlistOpen,
        isSearchOpen,
        setIsSearchOpen,
        categoryFilter,
        setCategoryFilter,
        searchQuery,
        setSearchQuery,
        scrollToCatalog,
        cart,
        addToCart,
        removeFromCart,
        updateCartItem,
        clearCart,
        appliedCoupon,
        couponDiscount,
        applyCouponCode,
        removeCoupon,
        cartSubtotal,
        cartCount,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
        authToken,
        user,
        setCustomerSession,
        refreshCustomerProfile,
        logoutCustomer,
        adminToken,
        setAdminToken,
        latestOrder,
        setLatestOrder,
        toasts,
        pushToast,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
