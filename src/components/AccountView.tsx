import { useEffect, useState, type FormEvent } from 'react';
import {
  CreditCard,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatDate, formatDateTime, formatINR } from '../lib/format.ts';
import type { Order, OrderStatus } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

const ORDER_STEPS: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';
type AccountTab = 'orders' | 'profile' | 'addresses' | 'wishlist' | 'payments' | 'track';

export function AccountView() {
  const {
    user,
    authToken,
    setCustomerSession,
    refreshCustomerProfile,
    logoutCustomer,
    wishlistIds,
    products,
    toggleWishlist,
    addToCart,
    setActiveView,
    pushToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [tab, setTab] = useState<AccountTab>('orders');

  // Auth Forms
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [issuedDemoCode, setIssuedDemoCode] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Orders & Tracking
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Public Order Tracker
  const [trackOrderId, setTrackOrderId] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  // Profile Edit
  const [editName, setEditName] = useState('');
  const [editMobile, setEditMobile] = useState('');

  // New Address Form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrFullName, setAddrFullName] = useState('');
  const [addrMobile, setAddrMobile] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditMobile(user.mobile);
    }
  }, [user]);

  const loadMyOrders = async () => {
    if (!authToken) return;
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/orders/my', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyOrders(data.orders || []);
      }
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (authToken) loadMyOrders();
  }, [authToken]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed.');
        setCustomerSession(data.token, data.user);
        pushToast(`Welcome back, ${data.user.name}`);
      } else if (authMode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, mobile, password, wishlist: wishlistIds }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed.');
        setCustomerSession(data.token, data.user);
        pushToast(`Account created for ${data.user.name}`);
      } else if (authMode === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not initiate reset.');
        setIssuedDemoCode(data.demoVerificationCode);
        setAuthMode('reset');
        pushToast('Reset code issued');
      } else if (authMode === 'reset') {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: resetCode, newPassword: password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Password reset failed.');
        setIssuedDemoCode(null);
        setPassword('');
        setAuthMode('login');
        pushToast('Password reset successfully. Please sign in.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleTrackLookup = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackedOrder(null);
    try {
      const res = await fetch(
        `/api/orders/track/${encodeURIComponent(trackOrderId.trim())}?email=${encodeURIComponent(
          trackEmail.trim()
        )}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order not found.');
      setTrackedOrder(data.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Unable to locate order.');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ name: editName, mobile: editMobile }),
    });
    if (res.ok) {
      await refreshCustomerProfile();
      pushToast('Profile updated');
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    const res = await fetch('/api/auth/addresses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        label: addrLabel,
        fullName: addrFullName,
        mobile: addrMobile,
        addressLine: addrLine,
        city: addrCity,
        state: addrState,
        pinCode: addrPin,
      }),
    });
    if (res.ok) {
      await refreshCustomerProfile();
      setAddrFullName('');
      setAddrMobile('');
      setAddrLine('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      pushToast('Address saved');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/auth/addresses/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await refreshCustomerProfile();
      pushToast('Address removed', 'info');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await res.json();
    if (res.ok) {
      setMyOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      pushToast('Order cancelled and stock restored', 'info');
    } else {
      pushToast(data.error || 'Could not cancel order.', 'error');
    }
  };

  const renderOrderTimeline = (order: Order) => {
    const cancelled = order.status === 'Cancelled';
    const currentStepIdx = ORDER_STEPS.indexOf(order.status);

    return (
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Order ID</p>
            <p className="text-base font-semibold text-zinc-950 dark:text-white tabular-nums">{order.orderNumber}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Placed On</p>
            <p className="text-sm text-zinc-800 dark:text-zinc-200">{formatDate(order.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Total</p>
            <p className="text-sm font-semibold text-zinc-950 dark:text-white tabular-nums">{formatINR(order.total)}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Status</p>
            <p
              className={`text-sm font-semibold ${
                cancelled ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {order.status}
            </p>
          </div>
        </div>

        {/* Visual Progress Bar */}
        {!cancelled && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 py-2">
            {ORDER_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div key={step} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full ${
                      reached ? 'bg-zinc-900 dark:bg-white' : 'bg-zinc-200 dark:bg-zinc-800'
                    }`}
                  />
                  <p
                    className={`text-[11px] leading-tight ${
                      reached ? 'font-medium text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {step}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Items */}
        <div className="space-y-2.5">
          {order.items.map((item, idx) => (
            <div key={`${item.productId}-${idx}`} className="flex items-center justify-between text-xs sm:text-sm">
              <div className="flex items-center gap-3">
                <ResilientImage
                  src={item.image}
                  alt={item.name}
                  className="w-10 h-12 rounded object-cover"
                />
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Size {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
              </div>
              <span className="font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">{formatINR(item.lineTotal)}</span>
            </div>
          ))}
        </div>

        {/* Latest Tracking Events */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
          {order.trackingHistory.map((ev, i) => (
            <p key={i} className="text-xs text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-800 dark:text-zinc-200">{ev.status}</span> ·{' '}
              <span className="text-zinc-400 dark:text-zinc-500">{formatDateTime(ev.timestamp)}</span> — {ev.note}
            </p>
          ))}
        </div>

        {authToken && ['Order Placed', 'Order Confirmed', 'Processing'].includes(order.status) && (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => handleCancelOrder(order.id)}
              className="px-3.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Cancel Order
            </button>
          </div>
        )}
      </div>
    );
  };

  // Unauthenticated View: Sign In / Register / Forgot + Guest Order Tracking
  if (!user || !authToken) {
    return (
      <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-12 sm:py-16 transition-colors">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Customer Auth Card */}
          <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 shadow-xs">
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">CLIENT ACCOUNT</p>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-white mt-1">
              {authMode === 'login' && 'Sign In to Maison Véra'}
              {authMode === 'register' && 'Create Your Account'}
              {authMode === 'forgot' && 'Forgot Password'}
              {authMode === 'reset' && 'Reset Your Password'}
            </h1>

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Sharma"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Mobile Number</label>
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98201 44120"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
              </div>

              {authMode === 'reset' && (
                <>
                  {issuedDemoCode && (
                    <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs text-zinc-700 dark:text-zinc-300">
                      Verification code issued: <strong className="font-mono">{issuedDemoCode}</strong>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                </>
              )}

              {(authMode === 'login' || authMode === 'register' || authMode === 'reset') && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    {authMode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                  />
                </div>
              )}

              {authError && <p className="text-xs text-rose-600 dark:text-rose-400">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 px-5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-wider rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'SIGN IN'
                  : authMode === 'register'
                  ? 'CREATE ACCOUNT'
                  : authMode === 'forgot'
                  ? 'SEND RESET CODE'
                  : 'UPDATE PASSWORD'}
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              {authMode === 'login' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthMode('register');
                    }}
                    className="underline hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    New customer? Register
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setAuthMode('forgot');
                    }}
                    className="hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setAuthMode('login');
                  }}
                  className="underline hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                >
                  Back to Sign In
                </button>
              )}
            </div>
          </div>

          {/* Guest Order Tracking Card */}
          <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 shadow-xs space-y-5">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">ORDER TRACKING</p>
              <h2 className="font-display text-2xl font-medium text-zinc-950 dark:text-white mt-1">
                Track an Existing Order
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Try tracking a seeded order like <code className="font-mono">MV-2026-1124</code> with{' '}
                <code className="font-mono">rhea.m@example.com</code> or any order you placed.
              </p>
            </div>

            <form onSubmit={handleTrackLookup} className="space-y-3">
              <input
                type="text"
                required
                value={trackOrderId}
                onChange={(e) => setTrackOrderId(e.target.value)}
                placeholder="Order ID (e.g. MV-2026-1124)"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <input
                type="email"
                required
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="Order email address"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 px-4 border border-zinc-900 dark:border-zinc-200 text-zinc-900 dark:text-zinc-100 text-xs font-semibold rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Track Order Status
              </button>
            </form>

            {trackError && <p className="text-xs text-rose-600 dark:text-rose-400">{trackError}</p>}
            {trackedOrder && renderOrderTimeline(trackedOrder)}
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Customer Dashboard
  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-10 sm:py-14 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Welcome Banner */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-stone-600 dark:text-stone-400">CLIENT ATELIER</p>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-white mt-0.5">
              Welcome, {user.name}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('store')}
              className="px-4 py-2 text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Shop Collection
            </button>
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          {(
            [
              { id: 'orders', label: 'My Orders & Tracking', icon: Package },
              { id: 'profile', label: 'My Profile', icon: UserIcon },
              { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
              { id: 'wishlist', label: 'Wishlist', icon: Heart },
              { id: 'payments', label: 'Payment History', icon: CreditCard },
              { id: 'track', label: 'Track Any Order', icon: Search },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950'
                    : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {ordersLoading ? (
              <div className="bg-white dark:bg-zinc-900 rounded-xl p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Loading your orders...
              </div>
            ) : myOrders.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-10 text-center">
                <Package className="w-8 h-8 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">No orders placed yet</p>
                <button
                  type="button"
                  onClick={() => setActiveView('store')}
                  className="mt-4 px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium rounded-lg cursor-pointer"
                >
                  Explore New Arrivals
                </button>
              </div>
            ) : (
              myOrders.map((order) => <div key={order.id}>{renderOrderTimeline(order)}</div>)
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 max-w-lg space-y-4"
          >
            <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Personal Details</h2>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Email</label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-500 dark:text-zinc-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={editMobile}
                onChange={(e) => setEditMobile(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              Save Profile
            </button>
          </form>
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              {user.addresses.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No saved addresses yet. Add a delivery address on the right.
                </div>
              ) : (
                user.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 flex items-start justify-between gap-4"
                  >
                    <div className="text-sm">
                      <p className="font-semibold text-zinc-950 dark:text-white">
                        {addr.label} {addr.isDefault && '· Default'}
                      </p>
                      <p className="text-zinc-800 dark:text-zinc-200 mt-1">{addr.fullName}</p>
                      <p className="text-zinc-600 dark:text-zinc-400 text-xs mt-0.5">
                        {addr.addressLine}, {addr.city}, {addr.state} — {addr.pinCode}
                      </p>
                      <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-0.5">Mobile: {addr.mobile}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddAddress}
              className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-3"
            >
              <h3 className="font-display text-lg font-medium text-zinc-950 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4" /> Add Delivery Address
              </h3>
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home / Office)"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <input
                type="text"
                required
                value={addrFullName}
                onChange={(e) => setAddrFullName(e.target.value)}
                placeholder="Recipient Full Name"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <input
                type="tel"
                required
                value={addrMobile}
                onChange={(e) => setAddrMobile(e.target.value)}
                placeholder="Mobile Number"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <input
                type="text"
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="Street Address"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
              </div>
              <input
                type="text"
                required
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value)}
                placeholder="PIN Code"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wishlistProducts.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                Your wishlist is empty.
              </div>
            ) : (
              wishlistProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex gap-4 items-center"
                >
                  <ResilientImage
                    src={p.images[0]}
                    alt={p.name}
                    className="w-16 h-20 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{p.name}</p>
                    <p className="text-sm font-semibold text-zinc-950 dark:text-white mt-0.5 tabular-nums">
                      {formatINR(p.discountPrice)}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => addToCart(p)}
                        className="px-3 py-1.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs rounded-md inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3" /> Add
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        className="px-2.5 py-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            {myOrders.length === 0 ? (
              <p className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">No payment transactions yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                  <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                    <tr>
                      <th className="py-3 px-4 font-medium">Order ID</th>
                      <th className="py-3 px-4 font-medium">Date</th>
                      <th className="py-3 px-4 font-medium">Method</th>
                      <th className="py-3 px-4 font-medium">Payment Status</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {myOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100">{o.orderNumber}</td>
                        <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400">{formatDate(o.createdAt)}</td>
                        <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400">{o.paymentMethod}</td>
                        <td className="py-3 px-4 text-zinc-700 dark:text-zinc-300 capitalize">
                          {o.paymentStatus.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-zinc-950 dark:text-white">
                          {formatINR(o.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'track' && (
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 max-w-2xl space-y-4">
            <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Track Any Order</h2>
            <form onSubmit={handleTrackLookup} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={trackOrderId}
                onChange={(e) => setTrackOrderId(e.target.value)}
                placeholder="Order ID (MV-2026-...)"
                className="px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <input
                type="email"
                required
                value={trackEmail}
                onChange={(e) => setTrackEmail(e.target.value)}
                placeholder="Order email"
                className="px-3.5 py-2 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
              <button
                type="submit"
                className="py-2 px-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                Track
              </button>
            </form>
            {trackError && <p className="text-xs text-rose-600 dark:text-rose-400">{trackError}</p>}
            {trackedOrder && renderOrderTimeline(trackedOrder)}
          </div>
        )}
      </div>
    </div>
  );
}
