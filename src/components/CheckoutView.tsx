import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatDateTime, formatINR, loadRazorpayScript } from '../lib/format.ts';
import type { Order, PaymentMethod } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface PaymentConfig {
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  codEnabled: boolean;
}

export function CheckoutView() {
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    applyCouponCode,
    removeCoupon,
    policies,
    user,
    authToken,
    clearCart,
    setActiveView,
    latestOrder,
    setLatestOrder,
    refreshStorefront,
    pushToast,
  } = useStore();

  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    razorpayEnabled: false,
    razorpayKeyId: null,
    codEnabled: true,
  });

  const defaultAddr = user?.addresses.find((a) => a.isDefault) || user?.addresses[0];

  const [fullName, setFullName] = useState(defaultAddr?.fullName || user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [mobile, setMobile] = useState(defaultAddr?.mobile || user?.mobile || '');
  const [addressLine, setAddressLine] = useState(defaultAddr?.addressLine || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode || '');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((cfg: PaymentConfig) => {
        setPaymentConfig(cfg);
        if (cfg.razorpayEnabled) {
          setPaymentMethod('UPI');
        } else if (cfg.codEnabled) {
          setPaymentMethod('COD');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      if (!fullName) setFullName(defaultAddr?.fullName || user.name);
      if (!email) setEmail(user.email);
      if (!mobile) setMobile(defaultAddr?.mobile || user.mobile);
      if (!addressLine && defaultAddr) setAddressLine(defaultAddr.addressLine);
      if (!city && defaultAddr) setCity(defaultAddr.city);
      if (!stateName && defaultAddr) setStateName(defaultAddr.state);
      if (!pinCode && defaultAddr) setPinCode(defaultAddr.pinCode);
    }
  }, [user, defaultAddr]);

  const freeThreshold = policies?.freeShippingThreshold ?? 4999;
  const standardCharge = policies?.shippingCharge ?? 250;
  const afterDiscount = Math.max(0, cartSubtotal - couponDiscount);
  const shippingFee = cart.length === 0 ? 0 : afterDiscount >= freeThreshold ? 0 : standardCharge;
  const finalTotal = afterDiscount + shippingFee;

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    const res = await applyCouponCode(couponInput.trim());
    if (!res.ok) setCouponError(res.error || 'Invalid coupon.');
    else setCouponInput('');
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (cart.length === 0) {
      setErrorMsg('Your shopping bag is empty.');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customer: {
            fullName: fullName.trim(),
            email: email.trim(),
            mobile: mobile.trim(),
            addressLine: addressLine.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pinCode: pinCode.trim(),
          },
          items: cart,
          couponCode: appliedCoupon?.code || null,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not initiate order.');
      }

      if (!data.requiresRazorpay) {
        setConfirmedOrder(data.order);
        setLatestOrder(data.order);
        clearCart();
        await refreshStorefront();
        pushToast(`Order ${data.order.orderNumber} placed`);
        setSubmitting(false);
        return;
      }

      // Real Razorpay Checkout Flow
      const loaded = await loadRazorpayScript();
      if (!loaded || !(window as unknown as { Razorpay?: unknown }).Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK.');
      }

      const RazorpayCtor = (window as unknown as {
        Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
      }).Razorpay;

      const rzp = new RazorpayCtor({
        key: paymentConfig.razorpayKeyId,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: 'MAISON VÉRA',
        description: `Order ${data.order.orderNumber}`,
        order_id: data.razorpayOrder.id,
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: mobile.trim(),
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: data.order.id,
                ...response,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.verified) {
              throw new Error(verifyData.error || 'Payment verification failed.');
            }
            setConfirmedOrder(verifyData.order);
            setLatestOrder(verifyData.order);
            clearCart();
            await refreshStorefront();
            pushToast(`Payment verified — Order ${verifyData.order.orderNumber} confirmed`);
          } catch (verErr) {
            setErrorMsg(
              verErr instanceof Error ? verErr.message : 'Payment signature verification failed.'
            );
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setErrorMsg('Payment window closed before completion. Your order has not been paid.');
          },
        },
      });

      rzp.open();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed.');
      setSubmitting(false);
    }
  };

  // Post-Order Confirmation View
  const activeReceipt = confirmedOrder || (cart.length === 0 ? latestOrder : null);
  if (confirmedOrder) {
    return (
      <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-12 sm:py-16 transition-colors">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 sm:p-10 shadow-xs space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
                  ORDER CONFIRMED
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-zinc-950 dark:text-white mt-1">
                  Thank you, {confirmedOrder.customer.fullName}
                </h1>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  Order ID <strong className="text-zinc-950 dark:text-white tabular-nums">{confirmedOrder.orderNumber}</strong> ·{' '}
                  Status: <strong className="text-zinc-950 dark:text-white">{confirmedOrder.status}</strong>
                </p>
              </div>
            </div>

            {confirmedOrder.emailNotifications[0] && (
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-start gap-3 text-xs text-zinc-700 dark:text-zinc-300">
                <Mail className="w-4 h-4 text-zinc-700 dark:text-zinc-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {confirmedOrder.emailNotifications[0].subject}
                  </p>
                  <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">
                    Sent to {confirmedOrder.emailNotifications[0].to} ·{' '}
                    {formatDateTime(confirmedOrder.emailNotifications[0].sentAt)}
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                    {confirmedOrder.emailNotifications[0].preview}
                  </p>
                </div>
              </div>
            )}

            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-5 space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Order Summary</h2>
              {confirmedOrder.items.map((item, i) => (
                <div key={`${item.productId}-${i}`} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <ResilientImage
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-14 rounded object-cover"
                    />
                    <div>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Size {item.size} · {item.color} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Payment Method</span>
                <span>
                  {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus === 'paid' ? 'Paid' : 'Pay on Delivery'})
                </span>
              </div>
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Shipping Address</span>
                <span className="text-right max-w-xs">
                  {confirmedOrder.customer.addressLine}, {confirmedOrder.customer.city},{' '}
                  {confirmedOrder.customer.state} {confirmedOrder.customer.pinCode}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-zinc-950 dark:text-white pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span>Total Amount</span>
                <span>{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveView('account')}
                className="px-6 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                Track Order in Account
              </button>
              <button
                type="button"
                onClick={() => setActiveView('store')}
                className="px-6 py-3 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950 min-h-screen py-10 sm:py-14 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setActiveView('store')}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Store
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] text-stone-600 dark:text-stone-400">SECURE CHECKOUT</p>
            <h1 className="font-display text-3xl font-medium text-zinc-950 dark:text-white mt-1">
              Delivery & Payment
            </h1>
          </div>
          {activeReceipt && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Last order: <span className="font-medium text-zinc-800 dark:text-zinc-200">{activeReceipt.orderNumber}</span>
            </p>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-12 text-center">
            <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">Your shopping bag is currently empty.</p>
            <button
              type="button"
              onClick={() => setActiveView('store')}
              className="mt-4 px-6 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              Browse Collection
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Delivery & Payment Details */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-5">
                <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                  1. Customer & Delivery Address
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ananya Sharma"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98201 44120"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Complete Delivery Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      placeholder="House / Flat No., Building, Street, Landmark"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Maharashtra"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">PIN Code *</label>
                    <input
                      type="text"
                      required
                      pattern="[0-9A-Za-z\- ]{4,10}"
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="400001"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Payment Method */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
                    2. Payment Method
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    <Lock className="w-3.5 h-3.5" /> Encrypted Verification
                  </span>
                </div>

                {!paymentConfig.razorpayEnabled && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                    <div>
                      <p className="font-semibold">Razorpay Online Gateway Not Configured</p>
                      <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                        To process live UPI, Card, or Net Banking payments, configure{' '}
                        <code className="font-mono">RAZORPAY_KEY_ID</code> and{' '}
                        <code className="font-mono">RAZORPAY_KEY_SECRET</code> in server Secrets.
                        {paymentConfig.codEnabled && ' Cash on Delivery is active and ready below.'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      { id: 'UPI', label: 'UPI (GPay, PhonePe, Paytm)', online: true },
                      { id: 'Credit Card', label: 'Credit Card', online: true },
                      { id: 'Debit Card', label: 'Debit Card', online: true },
                      { id: 'Net Banking', label: 'Net Banking', online: true },
                      { id: 'COD', label: 'Cash on Delivery (COD)', online: false },
                    ] as const
                  ).map((opt) => {
                    const disabled =
                      (opt.id === 'COD' && !paymentConfig.codEnabled) ||
                      (opt.online && !paymentConfig.razorpayEnabled);
                    const selected = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                          disabled
                            ? 'border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
                            : selected
                            ? 'border-zinc-900 dark:border-white bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 cursor-pointer'
                            : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-zinc-800 dark:text-zinc-200 cursor-pointer'
                        }`}
                      >
                        <span className="text-xs font-medium">{opt.label}</span>
                        {opt.online ? (
                          <CreditCard className="w-4 h-4 shrink-0" />
                        ) : (
                          <Truck className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold tracking-[0.12em] rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'PROCESSING ORDER...'
                    : paymentMethod === 'COD'
                    ? `PLACE COD ORDER · ${formatINR(finalTotal)}`
                    : `PAY SECURELY VIA RAZORPAY · ${formatINR(finalTotal)}`}
                </button>
              </div>
            </div>

            {/* Right Order Summary */}
            <div className="lg:col-span-5">
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
                <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">Order Summary</h2>

                <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                  {cart.map((item, idx) => (
                    <div
                      key={`${item.productId}-${item.size}-${idx}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ResilientImage
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-16 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{item.name}</p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            Size {item.size} · {item.color} · Qty {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums shrink-0">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Coupon */}
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 px-3 py-2 rounded-lg">
                      <span>
                        Coupon <strong>{appliedCoupon.code}</strong> (−{formatINR(couponDiscount)})
                      </span>
                      <button type="button" onClick={removeCoupon} className="underline cursor-pointer">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Promo code (e.g. VERA15)"
                          className="flex-1 px-3 py-2 text-xs bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="px-4 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                      {couponError && <p className="text-xs text-rose-600 dark:text-rose-400">{couponError}</p>}
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-zinc-200 dark:border-zinc-800 text-sm tabular-nums">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>Subtotal</span>
                    <span>{formatINR(cartSubtotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Discount</span>
                      <span>−{formatINR(couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>Shipping</span>
                    <span>{shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-zinc-950 dark:text-white pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <span>Final Payable</span>
                    <span>{formatINR(finalTotal)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 pt-2">
                  <ShieldCheck className="w-4 h-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
                  <span>100% authentic atelier pieces · Server-verified pricing & totals</span>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
