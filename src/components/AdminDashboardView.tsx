import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  Film,
  FolderOpen,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatDate, formatINR } from '../lib/format.ts';
import type {
  AdminAnalytics,
  Category,
  Coupon,
  HeroCampaign,
  Order,
  OrderStatus,
  Product,
  ProductSize,
  PromoVideo,
  PublicUser,
  Review,
  StorePolicies,
} from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

type AdminTab =
  | 'analytics'
  | 'products'
  | 'categories'
  | 'orders'
  | 'videos'
  | 'coupons'
  | 'customers'
  | 'policies';

interface AdminOverviewData {
  analytics: AdminAnalytics;
  orders: Order[];
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  users: PublicUser[];
  reviews: Review[];
  heroCampaign: HeroCampaign;
  promoVideos: PromoVideo[];
  policies: StorePolicies;
  contactMessages: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }>;
}

export function AdminDashboardView() {
  const { adminToken, setAdminToken, refreshStorefront, setActiveView, pushToast } = useStore();

  const [bootstrapStatus, setBootstrapStatus] = useState<{
    requiresSetup: boolean;
    envConfigured: boolean;
  } | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState("Women's Dresses");
  const [pFilterGroup, setPFilterGroup] = useState<Product['filterGroup']>('Dresses');
  const [pDesc, setPDesc] = useState('');
  const [pFabric, setPFabric] = useState('');
  const [pOrigPrice, setPOrigPrice] = useState('8900');
  const [pDiscPrice, setPDiscPrice] = useState('6950');
  const [pStock, setPStock] = useState('25');
  const [pBadge, setPBadge] = useState<'' | 'New' | 'Sale' | 'Best Seller'>('New');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pVideoUrl, setPVideoUrl] = useState('');
  const [pSizes, setPSizes] = useState<ProductSize[]>(['XS', 'S', 'M', 'L', 'XL']);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pNewArrival, setPNewArrival] = useState(true);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('');

  // Hero & Promo Video State
  const [heroKicker, setHeroKicker] = useState('');
  const [heroHeadline, setHeroHeadline] = useState('');
  const [heroDesc, setHeroDesc] = useState('');
  const [heroVideoUrl, setHeroVideoUrl] = useState('');
  const [heroPosterUrl, setHeroPosterUrl] = useState('');

  const [reelTitle, setReelTitle] = useState('');
  const [reelTag, setReelTag] = useState('Seasonal Film');
  const [reelCaption, setReelCaption] = useState('');
  const [reelVideoUrl, setReelVideoUrl] = useState('');
  const [reelPosterUrl, setReelPosterUrl] = useState('');
  const [reelProductId, setReelProductId] = useState('');

  // Coupon State
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percent' | 'flat'>('percent');
  const [cValue, setCValue] = useState('15');
  const [cMinOrder, setCMinOrder] = useState('3000');
  const [cDesc, setCDesc] = useState('');

  // Policies State
  const [polStory, setPolStory] = useState('');
  const [polEmail, setPolEmail] = useState('');
  const [polPhone, setPolPhone] = useState('');
  const [polCod, setPolCod] = useState(true);
  const [polFreeThreshold, setPolFreeThreshold] = useState('4999');
  const [polShippingPolicy, setPolShippingPolicy] = useState('');
  const [polReturnPolicy, setPolReturnPolicy] = useState('');

  useEffect(() => {
    fetch('/api/admin/bootstrap-status')
      .then((r) => r.json())
      .then(setBootstrapStatus)
      .catch(() => {});
  }, []);

  const loadOverview = async (token: string) => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setAdminToken(null);
        }
        return;
      }
      const data = (await res.json()) as AdminOverviewData;
      setOverview(data);

      // Sync editable forms
      setHeroKicker(data.heroCampaign.kicker);
      setHeroHeadline(data.heroCampaign.headline);
      setHeroDesc(data.heroCampaign.description);
      setHeroVideoUrl(data.heroCampaign.videoUrl);
      setHeroPosterUrl(data.heroCampaign.posterUrl);
      if (data.products[0] && !reelProductId) setReelProductId(data.products[0].id);

      setPolStory(data.policies.brandStory);
      setPolEmail(data.policies.contactEmail);
      setPolPhone(data.policies.contactPhone);
      setPolCod(data.policies.codEnabled);
      setPolFreeThreshold(String(data.policies.freeShippingThreshold));
      setPolShippingPolicy(data.policies.shippingPolicy);
      setPolReturnPolicy(data.policies.returnPolicy);
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadOverview(adminToken);
    }
  }, [adminToken]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passcodeInput.length < 8) {
      setAuthError('Passcode must be at least 8 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Setup failed.');
      setAdminToken(data.token);
      setBootstrapStatus({ requiresSetup: false, envConfigured: false });
      pushToast('Admin passcode claimed and signed in');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to claim admin access.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed.');
      setAdminToken(data.token);
      pushToast('Signed in to Admin Portal');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid passcode.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    setUploadingMedia(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onUrl(data.url);
      pushToast(`Uploaded ${data.mediaType} successfully`);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setPName('');
    setPDesc('');
    setPFabric('');
    setPOrigPrice('8900');
    setPDiscPrice('6950');
    setPStock('25');
    setPImageUrl('');
    setPVideoUrl('');
    setPBestSeller(false);
    setPNewArrival(true);
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPCategory(p.category);
    setPFilterGroup(p.filterGroup);
    setPDesc(p.description);
    setPFabric(p.fabric);
    setPOrigPrice(String(p.originalPrice));
    setPDiscPrice(String(p.discountPrice));
    setPStock(String(p.stock));
    setPBadge(p.badge || '');
    setPImageUrl(p.images[0] || '');
    setPVideoUrl(p.videoUrl || '');
    setPSizes(p.sizes);
    setPBestSeller(p.isBestSeller);
    setPNewArrival(p.isNewArrival);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const payload = {
      name: pName,
      category: pCategory,
      filterGroup: pFilterGroup,
      description: pDesc,
      fabric: pFabric,
      originalPrice: Number(pOrigPrice),
      discountPrice: Number(pDiscPrice),
      stock: Number(pStock),
      badge: pBadge,
      images: pImageUrl ? [pImageUrl] : undefined,
      videoUrl: pVideoUrl,
      sizes: pSizes,
      isBestSeller: pBestSeller,
      isNewArrival: pNewArrival,
    };

    const url = editingProductId
      ? `/api/admin/products/${editingProductId}`
      : '/api/admin/products';
    const method = editingProductId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast(data.error || 'Could not save product.', 'error');
      return;
    }
    pushToast(editingProductId ? 'Product updated' : 'Product added to catalog');
    resetProductForm();
    await loadOverview(adminToken);
    await refreshStorefront();
  };

  const handleDeleteProduct = async (id: string) => {
    if (!adminToken) return;
    await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    pushToast('Product deleted', 'info');
    await loadOverview(adminToken);
    await refreshStorefront();
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      pushToast(`Order updated to ${status}`);
      await loadOverview(adminToken);
      await refreshStorefront();
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: catName, description: catDesc, image: catImage }),
    });
    if (res.ok) {
      setCatName('');
      setCatDesc('');
      setCatImage('');
      pushToast('Category added');
      await loadOverview(adminToken);
      await refreshStorefront();
    }
  };

  const handleSaveHero = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/hero', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        kicker: heroKicker,
        headline: heroHeadline,
        description: heroDesc,
        videoUrl: heroVideoUrl,
        posterUrl: heroPosterUrl,
      }),
    });
    if (res.ok) {
      pushToast('Hero campaign updated');
      await loadOverview(adminToken);
      await refreshStorefront();
    }
  };

  const handleAddPromoVideo = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/promo-videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: reelTitle,
        collectionTag: reelTag,
        caption: reelCaption,
        videoUrl: reelVideoUrl,
        posterUrl: reelPosterUrl,
        productId: reelProductId,
      }),
    });
    if (res.ok) {
      setReelTitle('');
      setReelCaption('');
      setReelVideoUrl('');
      setReelPosterUrl('');
      pushToast('Promotional video reel added');
      await loadOverview(adminToken);
      await refreshStorefront();
    }
  };

  const handleAddCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: cCode,
        discountType: cType,
        value: Number(cValue),
        minOrder: Number(cMinOrder),
        description: cDesc,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast(data.error || 'Failed to add coupon.', 'error');
      return;
    }
    setCCode('');
    setCDesc('');
    pushToast(`Coupon ${data.coupon.code} created`);
    await loadOverview(adminToken);
  };

  const handleSavePolicies = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/policies', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        brandStory: polStory,
        contactEmail: polEmail,
        contactPhone: polPhone,
        codEnabled: polCod,
        freeShippingThreshold: Number(polFreeThreshold),
        shippingPolicy: polShippingPolicy,
        returnPolicy: polReturnPolicy,
      }),
    });
    if (res.ok) {
      pushToast('Store policies & settings updated');
      await loadOverview(adminToken);
      await refreshStorefront();
    }
  };

  // Auth Gate (First-Run Claim or Login)
  if (!adminToken) {
    return (
      <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-16 px-4 transition-colors">
        <div className="max-w-md mx-auto bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">ADMINISTRATION</p>
          <h1 className="font-display text-2xl font-medium text-zinc-950 dark:text-white mt-1">
            {bootstrapStatus?.requiresSetup
              ? 'Set Up Administrator Passcode'
              : 'Admin Portal Sign In'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
            {bootstrapStatus?.requiresSetup
              ? 'First-run security setup: choose an 8+ character administrator passcode to lock and manage your storefront.'
              : 'Enter your administrator passcode to manage catalog, orders, media campaigns, and analytics.'}
          </p>

          <form
            onSubmit={bootstrapStatus?.requiresSetup ? handleBootstrap : handleAdminLogin}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                {bootstrapStatus?.requiresSetup ? 'New Admin Passcode (min 8 chars)' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={bootstrapStatus?.requiresSetup ? 8 : 1}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
            </div>

            {bootstrapStatus?.requiresSetup && (
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Confirm Admin Passcode
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
              </div>
            )}

            {authError && <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-wider rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              {authLoading
                ? 'Verifying...'
                : bootstrapStatus?.requiresSetup
                ? 'CLAIM ADMIN ACCESS'
                : 'UNLOCK ADMIN DASHBOARD'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setActiveView('store')}
            className="mt-4 w-full py-2 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const maxChartRev = Math.max(
    1,
    ...(overview?.analytics.monthlySalesChart.map((m) => m.revenue) || [1])
  );

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-8 sm:py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Admin Bar */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">
              MAISON VÉRA · ADMIN SUITE
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-white">
              Store Management & Analytics
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('store')}
              className="px-4 py-2 text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              View Storefront
            </button>
            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock Portal
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          {(
            [
              { id: 'analytics', label: 'Analytics & Sales', icon: BarChart3 },
              { id: 'products', label: 'Products & Inventory', icon: Package },
              { id: 'orders', label: 'Orders & Tracking', icon: ShoppingCart },
              { id: 'videos', label: 'Hero & Promo Videos', icon: Film },
              { id: 'categories', label: 'Categories', icon: FolderOpen },
              { id: 'coupons', label: 'Coupons', icon: Tag },
              { id: 'customers', label: 'Customers & Reviews', icon: Users },
              { id: 'policies', label: 'Policies & Content', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {loadingOverview && !overview ? (
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Loading store analytics...
          </div>
        ) : !overview ? null : (
          <>
            {/* 1. ANALYTICS TAB */}
            {tab === 'analytics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {[
                    { label: 'Total Revenue', val: formatINR(overview.analytics.totalRevenue) },
                    { label: 'Total Orders', val: String(overview.analytics.totalOrders) },
                    { label: 'Pending Orders', val: String(overview.analytics.pendingOrders) },
                    { label: 'Total Products', val: String(overview.analytics.totalProducts) },
                    { label: 'Total Customers', val: String(overview.analytics.totalCustomers) },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5"
                    >
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">{kpi.label}</p>
                      <p className="text-2xl font-semibold text-zinc-950 dark:text-white mt-1 tabular-nums">
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Monthly Sales Chart */}
                  <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
                    <h2 className="font-display text-lg font-medium text-zinc-950 dark:text-white mb-6">
                      Monthly Revenue & Order Volume
                    </h2>
                    <div className="grid grid-cols-6 gap-3 items-end h-56 pt-4">
                      {overview.analytics.monthlySalesChart.map((m) => {
                        const pct = Math.max(8, Math.round((m.revenue / maxChartRev) * 100));
                        return (
                          <div key={m.month} className="flex flex-col items-center h-full justify-end gap-2">
                            <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
                              {formatINR(m.revenue)}
                            </span>
                            <div className="w-full max-w-[44px] bg-zinc-100 dark:bg-zinc-800 rounded-t-md h-36 flex items-end overflow-hidden">
                              <div
                                className="w-full bg-zinc-900 dark:bg-white rounded-t-md transition-all"
                                style={{ height: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{m.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Best Selling Products */}
                  <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
                    <h2 className="font-display text-lg font-medium text-zinc-950 dark:text-white mb-4">
                      Best-Selling Pieces
                    </h2>
                    <div className="space-y-3">
                      {overview.analytics.bestSellingProducts.map((bp) => (
                        <div
                          key={bp.id}
                          className="flex items-center justify-between gap-3 py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <ResilientImage
                              src={bp.image}
                              alt={bp.name}
                              className="w-10 h-12 rounded object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">{bp.name}</p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                                {bp.salesCount} units sold
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-zinc-950 dark:text-white tabular-nums shrink-0">
                            {formatINR(bp.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. PRODUCTS TAB */}
            {tab === 'products' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSaveProduct}
                  className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 h-fit"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                      {editingProductId ? 'Edit Product' : 'Add New Product'}
                    </h2>
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={resetProductForm}
                        className="text-xs underline text-zinc-500 dark:text-zinc-400 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="Product Name"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={pCategory}
                      onChange={(e) => setPCategory(e.target.value)}
                      className="px-3 py-2 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                    >
                      {overview.categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={pFilterGroup}
                      onChange={(e) => setPFilterGroup(e.target.value as Product['filterGroup'])}
                      className="px-3 py-2 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                    >
                      {['Dresses', 'Tops', 'Shirts', 'Jeans', 'Accessories'].map((fg) => (
                        <option key={fg} value={fg}>
                          Filter: {fg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">Original ₹</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={pOrigPrice}
                        onChange={(e) => setPOrigPrice(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">Sale ₹</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={pDiscPrice}
                        onChange={(e) => setPDiscPrice(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">Stock</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={pStock}
                        onChange={(e) => setPStock(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Product description"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                  <input
                    type="text"
                    value={pFabric}
                    onChange={(e) => setPFabric(e.target.value)}
                    placeholder="Fabric details (e.g. 100% Mulberry Silk)"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />

                  {/* Image URL + Real File Upload */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Product Image (Upload or URL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={pImageUrl}
                        onChange={(e) => setPImageUrl(e.target.value)}
                        placeholder="/uploads/... or https://..."
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingMedia ? '...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setPImageUrl)}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Optional Product Video (MP4 Upload or URL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={pVideoUrl}
                        onChange={(e) => setPVideoUrl(e.target.value)}
                        placeholder="Optional MP4 URL"
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        MP4
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setPVideoUrl)}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-800 dark:text-zinc-200">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pBestSeller}
                        onChange={(e) => setPBestSeller(e.target.checked)}
                      />
                      Best Seller
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pNewArrival}
                        onChange={(e) => setPNewArrival(e.target.checked)}
                      />
                      New Arrival
                    </label>
                    <select
                      value={pBadge}
                      onChange={(e) => setPBadge(e.target.value as typeof pBadge)}
                      className="px-2 py-1 border border-zinc-200 dark:border-zinc-700 rounded bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="">No Badge</option>
                      <option value="New">Badge: New</option>
                      <option value="Sale">Badge: Sale</option>
                      <option value="Best Seller">Badge: Best Seller</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    {editingProductId ? 'Update Product' : 'Add Product'}
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                  <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <h3 className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
                      Catalog Inventory ({overview.products.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[680px] overflow-y-auto">
                    {overview.products.map((p) => (
                      <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <ResilientImage
                            src={p.images[0]}
                            alt={p.name}
                            className="w-12 h-14 rounded object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{p.name}</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                              {p.category} · {formatINR(p.discountPrice)} · Stock: {p.stock}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            className="px-3 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            aria-label="Delete product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. ORDERS TAB */}
            {tab === 'orders' && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                    <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                      <tr>
                        <th className="py-3 px-4 font-medium">Order ID</th>
                        <th className="py-3 px-4 font-medium">Customer</th>
                        <th className="py-3 px-4 font-medium">Payment</th>
                        <th className="py-3 px-4 font-medium">Total</th>
                        <th className="py-3 px-4 font-medium">Fulfillment Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {overview.orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">{o.orderNumber}</p>
                            <p className="text-[11px] text-zinc-400 dark:text-zinc-500">{formatDate(o.createdAt)}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium text-zinc-900 dark:text-zinc-100">{o.customer.fullName}</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {o.customer.city}, {o.customer.state}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs text-zinc-700 dark:text-zinc-300">
                            <p>{o.paymentMethod}</p>
                            <p className="text-zinc-500 dark:text-zinc-400 capitalize">
                              {o.paymentStatus.replace('_', ' ')}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-semibold text-zinc-950 dark:text-white">
                            {formatINR(o.total)}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={o.status}
                              onChange={(e) =>
                                handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)
                              }
                              className="px-2.5 py-1.5 text-xs border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                            >
                              {(
                                [
                                  'Order Placed',
                                  'Order Confirmed',
                                  'Processing',
                                  'Shipped',
                                  'Out for Delivery',
                                  'Delivered',
                                  'Cancelled',
                                ] as OrderStatus[]
                              ).map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. HERO & PROMO VIDEOS TAB */}
            {tab === 'videos' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSaveHero}
                  className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-4"
                >
                  <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                    Hero Fashion Video Advertisement
                  </h2>
                  <input
                    type="text"
                    value={heroKicker}
                    onChange={(e) => setHeroKicker(e.target.value)}
                    placeholder="Kicker (e.g. NEW SEASON, NEW STYLE)"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                  <input
                    type="text"
                    value={heroHeadline}
                    onChange={(e) => setHeroHeadline(e.target.value)}
                    placeholder="Hero Headline"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={heroDesc}
                    onChange={(e) => setHeroDesc(e.target.value)}
                    placeholder="Hero Subtitle / Description"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Hero MP4 Video (Upload MP4 or Paste URL)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={heroVideoUrl}
                        onChange={(e) => setHeroVideoUrl(e.target.value)}
                        placeholder="/uploads/video-...mp4"
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Upload MP4
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setHeroVideoUrl)}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Hero Poster / Fallback Image
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={heroPosterUrl}
                        onChange={(e) => setHeroPosterUrl(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Image
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setHeroPosterUrl)}
                        />
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    Save Hero Campaign
                  </button>
                </form>

                <div className="lg:col-span-6 space-y-6">
                  <form
                    onSubmit={handleAddPromoVideo}
                    className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-3"
                  >
                    <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                      Add Promotional Reel
                    </h2>
                    <input
                      type="text"
                      required
                      value={reelTitle}
                      onChange={(e) => setReelTitle(e.target.value)}
                      placeholder="Reel Title"
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={reelTag}
                        onChange={(e) => setReelTag(e.target.value)}
                        placeholder="Collection Tag"
                        className="px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <select
                        value={reelProductId}
                        onChange={(e) => setReelProductId(e.target.value)}
                        className="px-3 py-2 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                      >
                        {overview.products.map((p) => (
                          <option key={p.id} value={p.id}>
                            Link: {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={reelCaption}
                      onChange={(e) => setReelCaption(e.target.value)}
                      placeholder="Short promotional caption"
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={reelVideoUrl}
                        onChange={(e) => setReelVideoUrl(e.target.value)}
                        placeholder="MP4 Video URL or Upload"
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <label className="px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-lg cursor-pointer">
                        Upload MP4
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setReelVideoUrl)}
                        />
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={reelPosterUrl}
                        onChange={(e) => setReelPosterUrl(e.target.value)}
                        placeholder="Thumbnail Image URL or Upload"
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                      />
                      <label className="px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-lg cursor-pointer">
                        Thumbnail
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setReelPosterUrl)}
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                    >
                      Publish Promotional Video
                    </button>
                  </form>

                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
                    {overview.promoVideos.map((v) => (
                      <div key={v.id} className="p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <ResilientImage
                            src={v.posterUrl}
                            alt={v.title}
                            className="w-10 h-14 rounded object-cover"
                          />
                          <div>
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{v.title}</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">{v.collectionTag}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/promo-videos/${v.id}`, {
                              method: 'DELETE',
                              headers: { Authorization: `Bearer ${adminToken}` },
                            });
                            await loadOverview(adminToken);
                            await refreshStorefront();
                          }}
                          className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 5. CATEGORIES TAB */}
            {tab === 'categories' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddCategory}
                  className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-3 h-fit"
                >
                  <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Add Category</h2>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Category Name"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                  <input
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Short Description"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={catImage}
                      onChange={(e) => setCatImage(e.target.value)}
                      placeholder="Image URL or Upload"
                      className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                    <label className="px-3 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-lg cursor-pointer">
                      Upload
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, setCatImage)}
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    Create Category
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {overview.categories.map((c) => (
                    <div key={c.id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <ResilientImage
                          src={c.image}
                          alt={c.name}
                          className="w-12 h-14 rounded object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{c.name}</p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">{c.description}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/categories/${c.id}`, {
                            method: 'DELETE',
                            headers: { Authorization: `Bearer ${adminToken}` },
                          });
                          await loadOverview(adminToken);
                          await refreshStorefront();
                        }}
                        className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. COUPONS TAB */}
            {tab === 'coupons' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleAddCoupon}
                  className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-3 h-fit"
                >
                  <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Create Coupon Code
                  </h2>
                  <input
                    type="text"
                    required
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value.toUpperCase())}
                    placeholder="CODE (e.g. LUXE20)"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg uppercase"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={cType}
                      onChange={(e) => setCType(e.target.value as 'percent' | 'flat')}
                      className="px-3 py-2 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="percent">% Off</option>
                      <option value="flat">Flat ₹</option>
                    </select>
                    <input
                      type="number"
                      required
                      value={cValue}
                      onChange={(e) => setCValue(e.target.value)}
                      placeholder="Value"
                      className="px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                    <input
                      type="number"
                      required
                      value={cMinOrder}
                      onChange={(e) => setCMinOrder(e.target.value)}
                      placeholder="Min ₹"
                      className="px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                    placeholder="Description"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    Create Coupon
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
                  {overview.coupons.map((c) => (
                    <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-zinc-950 dark:text-white font-mono">{c.code}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {c.discountType === 'percent' ? `${c.value}% off` : `${formatINR(c.value)} off`} ·
                          Min {formatINR(c.minOrder)} · Used {c.usageCount} times
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/coupons/${c.id}`, {
                              method: 'PUT',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${adminToken}`,
                              },
                              body: JSON.stringify({ active: !c.active }),
                            });
                            await loadOverview(adminToken);
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                            c.active
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {c.active ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/coupons/${c.id}`, {
                              method: 'DELETE',
                              headers: { Authorization: `Bearer ${adminToken}` },
                            });
                            await loadOverview(adminToken);
                          }}
                          className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. CUSTOMERS, REVIEWS & INQUIRIES */}
            {tab === 'customers' && (
              <div className="space-y-6">
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
                  <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white mb-4">
                    Registered Customer Accounts ({overview.users.length})
                  </h2>
                  {overview.users.length === 0 ? (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">No newly registered customer accounts yet.</p>
                  ) : (
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {overview.users.map((u) => (
                        <div key={u.id} className="py-3 flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium text-zinc-900 dark:text-zinc-100">{u.name}</p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {u.email} · {u.mobile || 'No mobile'}
                            </p>
                          </div>
                          <span className="text-xs text-zinc-400 dark:text-zinc-500">{formatDate(u.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
                  <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white mb-4">
                    Customer Reviews Moderation ({overview.reviews.length})
                  </h2>
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {overview.reviews.map((r) => (
                      <div key={r.id} className="py-3 flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {r.authorName} · <span className="text-zinc-500 dark:text-zinc-400">{r.productName}</span>
                          </p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{r.comment}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/reviews/${r.id}`, {
                                method: 'PUT',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({ approved: !r.approved }),
                              });
                              await loadOverview(adminToken);
                              await refreshStorefront();
                            }}
                            className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                              r.approved
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            {r.approved ? 'Visible' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/reviews/${r.id}`, {
                                method: 'DELETE',
                                headers: { Authorization: `Bearer ${adminToken}` },
                              });
                              await loadOverview(adminToken);
                              await refreshStorefront();
                            }}
                            className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {overview.contactMessages.length > 0 && (
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
                    <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white mb-4 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" /> Contact Inquiries
                    </h2>
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {overview.contactMessages.map((m) => (
                        <div key={m.id} className="py-3">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {m.subject} — {m.name} ({m.email})
                          </p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{m.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 8. POLICIES & CONTENT TAB */}
            {tab === 'policies' && (
              <form
                onSubmit={handleSavePolicies}
                className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 max-w-3xl space-y-4"
              >
                <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                  Website Content, Checkout & Policy Settings
                </h2>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Brand Story (About Us)
                  </label>
                  <textarea
                    rows={3}
                    value={polStory}
                    onChange={(e) => setPolStory(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Concierge Email
                    </label>
                    <input
                      type="email"
                      value={polEmail}
                      onChange={(e) => setPolEmail(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={polPhone}
                      onChange={(e) => setPolPhone(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Free Shipping Threshold (₹)
                    </label>
                    <input
                      type="number"
                      value={polFreeThreshold}
                      onChange={(e) => setPolFreeThreshold(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={polCod}
                    onChange={(e) => setPolCod(e.target.checked)}
                  />
                  Enable Cash on Delivery (COD) at Checkout
                </label>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Shipping Policy
                  </label>
                  <textarea
                    rows={2}
                    value={polShippingPolicy}
                    onChange={(e) => setPolShippingPolicy(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Return & Refund Policy
                  </label>
                  <textarea
                    rows={2}
                    value={polReturnPolicy}
                    onChange={(e) => setPolReturnPolicy(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
                >
                  Save Site Settings
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
