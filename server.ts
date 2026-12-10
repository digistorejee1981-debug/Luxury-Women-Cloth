import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  computeAdminAnalytics,
  computeStoreStats,
  getStore,
  hashPassword,
  sanitizeUser,
  saveStore,
  verifyPassword,
} from './server/store.ts';
import type {
  CartItem,
  Category,
  Coupon,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductSize,
  PromoVideo,
  Review,
} from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email: string;
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlMs = 1000 * 60 * 60 * 24): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifyToken(token);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  req.auth = payload;
  next();
}

function isSafeMediaUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return true; // empty string allowed for optional fields
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function safeStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function safeNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const ALLOWED_MIME_EXT: Record<string, { ext: string; type: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', type: 'image' },
  'image/png': { ext: '.png', type: 'image' },
  'image/webp': { ext: '.webp', type: 'image' },
  'video/mp4': { ext: '.mp4', type: 'video' },
  'video/webm': { ext: '.webm', type: 'video' },
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Serve uploaded images/videos safely
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(UPLOAD_DIR)
  );

  // Initialize DB
  getStore();

  // ========================
  // PUBLIC STOREFRONT ROUTES
  // ========================
  app.get('/api/storefront', (_req, res) => {
    const db = getStore();
    res.json({
      categories: db.categories,
      products: db.products,
      heroCampaign: db.heroCampaign,
      promoVideos: db.promoVideos.filter((v) => v.active),
      stats: computeStoreStats(db),
      policies: db.policies,
      reviews: db.reviews.filter((r) => r.approved),
    });
  });

  app.get('/api/products/:id', (req, res) => {
    const db = getStore();
    const product = db.products.find(
      (p) => p.id === req.params.id || p.slug === req.params.id
    );
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const reviews = db.reviews.filter((r) => r.productId === product.id && r.approved);
    res.json({ product, reviews });
  });

  app.post('/api/products/:id/reviews', (req, res) => {
    const db = getStore();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const auth = extractBearer(req);
    const authorName = safeStr(req.body?.authorName, 80);
    const comment = safeStr(req.body?.comment, 800);
    const rating = Math.min(5, Math.max(1, Math.round(safeNum(req.body?.rating, 5))));
    if (!authorName || !comment) {
      res.status(400).json({ error: 'Name and review comment are required.' });
      return;
    }

    const verifiedPurchase = auth
      ? db.orders.some(
          (o) =>
            (o.userId === auth.sub || o.customer.email.toLowerCase() === auth.email.toLowerCase()) &&
            o.items.some((i) => i.productId === product.id)
        )
      : false;

    const review: Review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.name,
      userId: auth?.sub,
      authorName,
      rating,
      comment,
      verifiedPurchase,
      approved: true,
      createdAt: new Date().toISOString(),
    };

    db.reviews.unshift(review);
    const productReviews = db.reviews.filter((r) => r.productId === product.id && r.approved);
    product.reviewCount = productReviews.length;
    product.rating =
      Math.round(
        (productReviews.reduce((acc, r) => acc + r.rating, 0) / productReviews.length) * 10
      ) / 10;

    saveStore(db);
    res.status(201).json({ review, product });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const db = getStore();
    const code = safeStr(req.body?.code, 40).toUpperCase();
    const subtotal = safeNum(req.body?.subtotal, 0);
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!coupon) {
      res.status(404).json({ error: 'Invalid or inactive coupon code.' });
      return;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'This coupon code has expired.' });
      return;
    }
    if (subtotal < coupon.minOrder) {
      res.status(400).json({
        error: `Minimum order of ₹${coupon.minOrder.toLocaleString('en-IN')} required for ${coupon.code}.`,
      });
      return;
    }
    const discountAmount =
      coupon.discountType === 'percent'
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.min(subtotal, coupon.value);

    res.json({ coupon, discountAmount });
  });

  app.post('/api/contact', (req, res) => {
    const name = safeStr(req.body?.name, 100);
    const email = safeStr(req.body?.email, 120);
    const subject = safeStr(req.body?.subject, 160);
    const message = safeStr(req.body?.message, 2000);
    if (!name || !email || !message) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }
    const db = getStore();
    db.contactMessages.unshift({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      subject: subject || 'Boutique Concierge Inquiry',
      message,
      createdAt: new Date().toISOString(),
    });
    saveStore(db);
    res.status(201).json({ success: true, message: 'Thank you. Our concierge team will respond within 24 hours.' });
  });

  // ========================
  // CUSTOMER AUTH & ACCOUNT
  // ========================
  app.post('/api/auth/register', (req, res) => {
    const name = safeStr(req.body?.name, 100);
    const email = safeStr(req.body?.email, 140).toLowerCase();
    const mobile = safeStr(req.body?.mobile, 24);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || !email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Valid name, email, and a password of at least 6 characters are required.' });
      return;
    }

    const db = getStore();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user = {
      id: `usr-${crypto.randomUUID().slice(0, 10)}`,
      name,
      email,
      mobile,
      role: 'customer' as const,
      wishlist: Array.isArray(req.body?.wishlist)
        ? req.body.wishlist.filter((id: unknown) => typeof id === 'string').slice(0, 50)
        : [],
      addresses: [],
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    saveStore(db);

    const token = signToken({ sub: user.id, role: 'customer', email: user.email });
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = safeStr(req.body?.email, 140).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = getStore();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = safeStr(req.body?.email, 140).toLowerCase();
    const db = getStore();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({ error: 'No customer account found with that email address.' });
      return;
    }
    const resetCode = String(crypto.randomInt(100000, 999999));
    user.resetToken = crypto.createHash('sha256').update(resetCode).digest('hex');
    user.resetTokenExpiresAt = Date.now() + 15 * 60 * 1000;
    saveStore(db);
    res.json({
      message: 'A 6-digit password reset verification code has been issued.',
      demoVerificationCode: resetCode,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = safeStr(req.body?.email, 140).toLowerCase();
    const code = safeStr(req.body?.code, 20);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!email || !code || newPassword.length < 6) {
      res.status(400).json({ error: 'Email, verification code, and a 6+ character password are required.' });
      return;
    }
    const db = getStore();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    const hashed = crypto.createHash('sha256').update(code).digest('hex');
    if (
      !user ||
      !user.resetToken ||
      !user.resetTokenExpiresAt ||
      Date.now() > user.resetTokenExpiresAt ||
      user.resetToken !== hashed
    ) {
      res.status(400).json({ error: 'Invalid or expired reset verification code.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    delete user.resetToken;
    delete user.resetTokenExpiresAt;
    saveStore(db);
    res.json({ success: true, message: 'Password updated successfully. You may now sign in.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const name = safeStr(req.body?.name, 100);
    const mobile = safeStr(req.body?.mobile, 24);
    if (name) user.name = name;
    user.mobile = mobile;
    saveStore(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/auth/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const wishlist = Array.isArray(req.body?.wishlist)
      ? req.body.wishlist.filter((id: unknown) => typeof id === 'string').slice(0, 100)
      : user.wishlist;
    user.wishlist = wishlist;
    saveStore(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/addresses', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const fullName = safeStr(req.body?.fullName, 100);
    const mobile = safeStr(req.body?.mobile, 24);
    const addressLine = safeStr(req.body?.addressLine, 240);
    const city = safeStr(req.body?.city, 80);
    const state = safeStr(req.body?.state, 80);
    const pinCode = safeStr(req.body?.pinCode, 12);
    const label = safeStr(req.body?.label, 40) || 'Home';
    if (!fullName || !mobile || !addressLine || !city || !state || !pinCode) {
      res.status(400).json({ error: 'All delivery address fields are required.' });
      return;
    }
    const isDefault = Boolean(req.body?.isDefault) || user.addresses.length === 0;
    if (isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    user.addresses.push({
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      label,
      fullName,
      mobile,
      addressLine,
      city,
      state,
      pinCode,
      isDefault,
    });
    saveStore(db);
    res.status(201).json({ user: sanitizeUser(user) });
  });

  app.delete('/api/auth/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.addresses = user.addresses.filter((a) => a.id !== req.params.id);
    saveStore(db);
    res.json({ user: sanitizeUser(user) });
  });

  // ========================
  // CHECKOUT, ORDERS & RAZORPAY
  // ========================
  app.get('/api/payments/config', (_req, res) => {
    const db = getStore();
    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
    res.json({
      razorpayEnabled: Boolean(keyId && keySecret),
      razorpayKeyId: keyId && keySecret ? keyId : null,
      codEnabled: db.policies.codEnabled,
    });
  });

  app.post('/api/orders', async (req, res) => {
    const db = getStore();
    const auth = extractBearer(req);

    const customerInput = req.body?.customer || {};
    const fullName = safeStr(customerInput.fullName, 100);
    const email = safeStr(customerInput.email, 140);
    const mobile = safeStr(customerInput.mobile, 24);
    const addressLine = safeStr(customerInput.addressLine, 260);
    const city = safeStr(customerInput.city, 80);
    const state = safeStr(customerInput.state, 80);
    const pinCode = safeStr(customerInput.pinCode, 12);

    if (!fullName || !email || !email.includes('@') || !mobile || !addressLine || !city || !state || !pinCode) {
      res.status(400).json({ error: 'Please complete all required customer delivery details.' });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? (req.body.items as CartItem[]) : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    const paymentMethod = safeStr(req.body?.paymentMethod, 30) as PaymentMethod;
    const validMethods: PaymentMethod[] = ['UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'COD'];
    if (!validMethods.includes(paymentMethod)) {
      res.status(400).json({ error: 'Please select a valid payment method.' });
      return;
    }

    if (paymentMethod === 'COD' && !db.policies.codEnabled) {
      res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
      return;
    }

    // Validate items & compute authoritative server-side totals
    const verifiedItems: Order['items'] = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const product = db.products.find((p) => p.id === item.productId);
      if (!product) {
        res.status(400).json({ error: `Product unavailable: ${safeStr(item.name, 60)}` });
        return;
      }
      const qty = Math.max(1, Math.min(10, Math.round(safeNum(item.quantity, 1))));
      if (product.stock < qty) {
        res.status(400).json({ error: `Only ${product.stock} unit(s) left in stock for ${product.name}.` });
        return;
      }
      const lineTotal = product.discountPrice * qty;
      subtotal += lineTotal;
      verifiedItems.push({
        productId: product.id,
        name: product.name,
        image: product.images[0] || '',
        size: (item.size || product.sizes[0] || 'M') as ProductSize,
        color: safeStr(item.color, 40) || product.colors[0]?.name || 'Standard',
        quantity: qty,
        unitPrice: product.discountPrice,
        lineTotal,
      });
    }

    let discount = 0;
    let appliedCoupon: Coupon | null = null;
    const couponCodeInput = safeStr(req.body?.couponCode, 40).toUpperCase();
    if (couponCodeInput) {
      const coupon = db.coupons.find((c) => c.code.toUpperCase() === couponCodeInput && c.active);
      if (coupon && subtotal >= coupon.minOrder) {
        appliedCoupon = coupon;
        discount =
          coupon.discountType === 'percent'
            ? Math.round((subtotal * coupon.value) / 100)
            : Math.min(subtotal, coupon.value);
      }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const shippingFee =
      afterDiscount >= db.policies.freeShippingThreshold ? 0 : db.policies.shippingCharge;
    const total = afterDiscount + shippingFee;

    const orderNumber = `MV-2026-${crypto.randomInt(2000, 9999)}`;
    const now = new Date().toISOString();

    if (paymentMethod !== 'COD') {
      const keyId = process.env.RAZORPAY_KEY_ID?.trim();
      const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (!keyId || !keySecret) {
        res.status(503).json({
          error:
            'Online payment requires Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) in server Secrets. Please choose Cash on Delivery or configure Razorpay.',
        });
        return;
      }

      try {
        const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rpResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: Math.round(total * 100),
            currency: 'INR',
            receipt: orderNumber,
          }),
        });
        if (!rpResp.ok) {
          const errText = await rpResp.text();
          res.status(502).json({ error: `Razorpay order creation failed: ${errText.slice(0, 180)}` });
          return;
        }
        const razorpayOrder = (await rpResp.json()) as { id: string; amount: number; currency: string };

        const pendingOrder: Order = {
          id: `ord-${crypto.randomUUID().slice(0, 10)}`,
          orderNumber,
          userId: auth?.sub || null,
          customer: { fullName, email, mobile, addressLine, city, state, pinCode },
          items: verifiedItems,
          subtotal,
          discount,
          couponCode: appliedCoupon?.code || null,
          shippingFee,
          total,
          paymentMethod,
          paymentStatus: 'pending',
          razorpayOrderId: razorpayOrder.id,
          status: 'Order Placed',
          trackingHistory: [
            { status: 'Order Placed', timestamp: now, note: 'Awaiting Razorpay payment verification.' },
          ],
          emailNotifications: [],
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(pendingOrder);
        saveStore(db);
        res.status(201).json({ order: pendingOrder, requiresRazorpay: true, razorpayOrder });
        return;
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Unable to reach Razorpay payment gateway.',
        });
        return;
      }
    }

    // COD Order finalization
    for (const item of verifiedItems) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.salesCount += item.quantity;
      }
    }
    if (appliedCoupon) {
      appliedCoupon.usageCount += 1;
    }

    const codOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 10)}`,
      orderNumber,
      userId: auth?.sub || null,
      customer: { fullName, email, mobile, addressLine, city, state, pinCode },
      items: verifiedItems,
      subtotal,
      discount,
      couponCode: appliedCoupon?.code || null,
      shippingFee,
      total,
      paymentMethod: 'COD',
      paymentStatus: 'cod_pending',
      status: 'Order Placed',
      trackingHistory: [
        {
          status: 'Order Placed',
          timestamp: now,
          note: 'Cash on Delivery order placed and queued for dispatch.',
        },
      ],
      emailNotifications: [
        {
          id: `eml-${crypto.randomUUID().slice(0, 8)}`,
          to: email,
          subject: `Maison Véra Order Confirmation — ${orderNumber}`,
          sentAt: now,
          preview: `Thank you ${fullName}. Your COD order ${orderNumber} totaling ₹${total.toLocaleString('en-IN')} has been received.`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(codOrder);
    saveStore(db);
    res.status(201).json({ order: codOrder, requiresRazorpay: false });
  });

  app.post('/api/payments/razorpay/verify', (req, res) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      res.status(503).json({ error: 'Razorpay secret is not configured.' });
      return;
    }

    const orderId = safeStr(req.body?.orderId, 64);
    const razorpayOrderId = safeStr(req.body?.razorpay_order_id, 100);
    const razorpayPaymentId = safeStr(req.body?.razorpay_payment_id, 100);
    const razorpaySignature = safeStr(req.body?.razorpay_signature, 200);

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'Incomplete Razorpay verification payload.' });
      return;
    }

    const db = getStore();
    const order = db.orders.find((o) => o.id === orderId && o.razorpayOrderId === razorpayOrderId);
    if (!order) {
      res.status(404).json({ error: 'Matching order not found.' });
      return;
    }

    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpaySignature, 'utf-8');
    const expBuf = Buffer.from(expectedSig, 'utf-8');

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      order.paymentStatus = 'failed';
      order.updatedAt = new Date().toISOString();
      saveStore(db);
      res.status(400).json({ error: 'Cryptographic payment signature verification failed.' });
      return;
    }

    const now = new Date().toISOString();
    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpayPaymentId;
    order.status = 'Order Confirmed';
    order.updatedAt = now;
    order.trackingHistory.push({
      status: 'Order Confirmed',
      timestamp: now,
      note: `Razorpay payment ${razorpayPaymentId} verified.`,
    });
    order.emailNotifications.push({
      id: `eml-${crypto.randomUUID().slice(0, 8)}`,
      to: order.customer.email,
      subject: `Maison Véra Payment & Order Confirmed — ${order.orderNumber}`,
      sentAt: now,
      preview: `Payment verified (${razorpayPaymentId}). Order ${order.orderNumber} for ₹${order.total.toLocaleString('en-IN')} is confirmed.`,
    });

    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.salesCount += item.quantity;
      }
    }
    if (order.couponCode) {
      const coupon = db.coupons.find((c) => c.code === order.couponCode);
      if (coupon) coupon.usageCount += 1;
    }

    saveStore(db);
    res.json({ verified: true, order });
  });

  app.get('/api/orders/my', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const myOrders = db.orders.filter(
      (o) =>
        o.userId === req.auth?.sub ||
        o.customer.email.toLowerCase() === req.auth?.email.toLowerCase()
    );
    res.json({ orders: myOrders });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const orderNumber = safeStr(req.params.orderNumber, 40).toUpperCase();
    const email = safeStr(req.query.email, 140).toLowerCase();
    if (!orderNumber || !email) {
      res.status(400).json({ error: 'Order number and customer email are required to track.' });
      return;
    }
    const db = getStore();
    const order = db.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber &&
        o.customer.email.toLowerCase() === email
    );
    if (!order) {
      res.status(404).json({ error: 'No matching order found for that Order ID and email.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/orders/:id/cancel', requireAuth, (req: AuthedRequest, res) => {
    const db = getStore();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (
      order.userId !== req.auth?.sub &&
      order.customer.email.toLowerCase() !== req.auth?.email.toLowerCase()
    ) {
      res.status(403).json({ error: 'You do not have permission to cancel this order.' });
      return;
    }
    if (!['Order Placed', 'Order Confirmed', 'Processing'].includes(order.status)) {
      res.status(400).json({ error: `Cannot cancel order in ${order.status} stage.` });
      return;
    }
    const now = new Date().toISOString();
    order.status = 'Cancelled';
    order.updatedAt = now;
    order.trackingHistory.push({
      status: 'Cancelled',
      timestamp: now,
      note: 'Cancelled by customer prior to dispatch.',
    });
    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) prod.stock += item.quantity;
    }
    saveStore(db);
    res.json({ order });
  });

  // ========================
  // ADMIN AUTH & DASHBOARD
  // ========================
  app.get('/api/admin/bootstrap-status', (_req, res) => {
    const db = getStore();
    const envPass = process.env.ADMIN_PASSCODE?.trim() || '';
    res.json({
      envConfigured: Boolean(envPass),
      requiresSetup: !envPass && !db.adminPasswordHash,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const db = getStore();
    const envPass = process.env.ADMIN_PASSCODE?.trim() || '';
    if (envPass || db.adminPasswordHash) {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 8) {
      res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
      return;
    }
    db.adminPasswordHash = hashPassword(passcode);
    saveStore(db);
    const token = signToken({ sub: 'admin-root', role: 'admin', email: 'admin@maisonvera.com' });
    res.status(201).json({ token, admin: { email: 'admin@maisonvera.com', role: 'admin' } });
  });

  app.post('/api/admin/login', (req, res) => {
    const db = getStore();
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPass = process.env.ADMIN_PASSCODE?.trim() || '';
    let valid = false;
    if (envPass) {
      const a = Buffer.from(passcode, 'utf-8');
      const b = Buffer.from(envPass, 'utf-8');
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.adminPasswordHash) {
      valid = verifyPassword(passcode, db.adminPasswordHash);
    }
    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }
    const token = signToken({ sub: 'admin-root', role: 'admin', email: 'admin@maisonvera.com' });
    res.json({ token, admin: { email: 'admin@maisonvera.com', role: 'admin' } });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = getStore();
    res.json({
      analytics: computeAdminAnalytics(db),
      orders: db.orders,
      products: db.products,
      categories: db.categories,
      coupons: db.coupons,
      users: db.users.map(sanitizeUser),
      reviews: db.reviews,
      heroCampaign: db.heroCampaign,
      promoVideos: db.promoVideos,
      policies: db.policies,
      contactMessages: db.contactMessages,
    });
  });

  // Real File Upload (Images & MP4/WebM Videos)
  app.post('/api/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No media file attached.' });
      return;
    }
    const meta = ALLOWED_MIME_EXT[file.mimetype];
    if (!meta) {
      res.status(400).json({
        error: 'Unsupported file type. Allowed: JPG, PNG, WebP images or MP4/WebM videos.',
      });
      return;
    }
    const filename = `${meta.type}-${crypto.randomUUID()}${meta.ext}`;
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, file.buffer);
    res.status(201).json({ url: `/uploads/${filename}`, mediaType: meta.type });
  });

  // Admin Products CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const db = getStore();
    const b = req.body || {};
    const name = safeStr(b.name, 140);
    const category = safeStr(b.category, 80);
    if (!name || !category) {
      res.status(400).json({ error: 'Product name and category are required.' });
      return;
    }
    const originalPrice = Math.max(1, safeNum(b.originalPrice, 5000));
    const discountPrice = Math.min(originalPrice, Math.max(1, safeNum(b.discountPrice, originalPrice)));
    const discountPercent =
      originalPrice > 0 ? Math.round(((originalPrice - discountPrice) / originalPrice) * 100) : 0;

    const images = Array.isArray(b.images)
      ? b.images.filter((u: unknown) => isSafeMediaUrl(u) && String(u).trim() !== '').slice(0, 6)
      : [];
    const videoUrl = isSafeMediaUrl(b.videoUrl) ? safeStr(b.videoUrl, 400) : '';

    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      category,
      filterGroup: (['Dresses', 'Tops', 'Shirts', 'Jeans', 'Accessories'].includes(b.filterGroup)
        ? b.filterGroup
        : 'Dresses') as Product['filterGroup'],
      description: safeStr(b.description, 1500) || 'Tailored atelier piece in fine natural fabric.',
      fabric: safeStr(b.fabric, 300) || '100% Natural Atelier Weave',
      careInstructions: safeStr(b.careInstructions, 300) || 'Dry clean only.',
      originalPrice,
      discountPrice,
      discountPercent,
      rating: 5.0,
      reviewCount: 0,
      badge: b.badge === 'New' || b.badge === 'Sale' || b.badge === 'Best Seller' ? b.badge : undefined,
      images: images.length > 0 ? images : ['/src/assets/images/product_silk_slip_dress_1796896543651.jpg'],
      videoUrl,
      sizes:
        Array.isArray(b.sizes) && b.sizes.length > 0
          ? b.sizes.filter((s: unknown) => ['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(String(s)))
          : ['XS', 'S', 'M', 'L', 'XL'],
      colors:
        Array.isArray(b.colors) && b.colors.length > 0
          ? b.colors.slice(0, 8)
          : [{ name: 'Ivory', hex: '#F4F1EA' }],
      stock: Math.round(safeNum(b.stock, 20)),
      isBestSeller: Boolean(b.isBestSeller),
      isNewArrival: Boolean(b.isNewArrival),
      salesCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    saveStore(db);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = getStore();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const b = req.body || {};
    if (b.name) product.name = safeStr(b.name, 140);
    if (b.category) product.category = safeStr(b.category, 80);
    if (['Dresses', 'Tops', 'Shirts', 'Jeans', 'Accessories'].includes(b.filterGroup)) {
      product.filterGroup = b.filterGroup;
    }
    if (typeof b.description === 'string') product.description = safeStr(b.description, 1500);
    if (typeof b.fabric === 'string') product.fabric = safeStr(b.fabric, 300);
    if (b.originalPrice !== undefined) product.originalPrice = Math.max(1, safeNum(b.originalPrice));
    if (b.discountPrice !== undefined) {
      product.discountPrice = Math.min(product.originalPrice, Math.max(1, safeNum(b.discountPrice)));
    }
    product.discountPercent =
      product.originalPrice > 0
        ? Math.round(((product.originalPrice - product.discountPrice) / product.originalPrice) * 100)
        : 0;
    if (b.stock !== undefined) product.stock = Math.round(safeNum(b.stock));
    if (typeof b.isBestSeller === 'boolean') product.isBestSeller = b.isBestSeller;
    if (typeof b.isNewArrival === 'boolean') product.isNewArrival = b.isNewArrival;
    if (b.badge === 'New' || b.badge === 'Sale' || b.badge === 'Best Seller' || b.badge === '') {
      product.badge = b.badge || undefined;
    }
    if (Array.isArray(b.images)) {
      const validImgs = b.images.filter((u: unknown) => isSafeMediaUrl(u) && String(u).trim() !== '');
      if (validImgs.length > 0) product.images = validImgs.slice(0, 6);
    }
    if (isSafeMediaUrl(b.videoUrl)) {
      product.videoUrl = safeStr(b.videoUrl, 400);
    }
    if (Array.isArray(b.sizes) && b.sizes.length > 0) product.sizes = b.sizes;
    if (Array.isArray(b.colors) && b.colors.length > 0) product.colors = b.colors;

    saveStore(db);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = getStore();
    db.products = db.products.filter((p) => p.id !== req.params.id);
    saveStore(db);
    res.json({ success: true });
  });

  // Admin Categories
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const db = getStore();
    const name = safeStr(req.body?.name, 80);
    const description = safeStr(req.body?.description, 240);
    const image = isSafeMediaUrl(req.body?.image) ? safeStr(req.body?.image, 400) : '';
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const category: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: description || 'Curated luxury womenswear collection.',
      image: image || '/src/assets/images/product_silk_slip_dress_1796896543651.jpg',
      itemCountLabel: safeStr(req.body?.itemCountLabel, 40) || 'New Edit',
    };
    db.categories.push(category);
    saveStore(db);
    res.status(201).json({ category });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = getStore();
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    saveStore(db);
    res.json({ success: true });
  });

  // Admin Hero & Promo Videos
  app.put('/api/admin/hero', requireAdmin, (req, res) => {
    const db = getStore();
    const b = req.body || {};
    if (typeof b.kicker === 'string') db.heroCampaign.kicker = safeStr(b.kicker, 100);
    if (typeof b.headline === 'string') db.heroCampaign.headline = safeStr(b.headline, 160);
    if (typeof b.subheadline === 'string') db.heroCampaign.subheadline = safeStr(b.subheadline, 120);
    if (typeof b.description === 'string') db.heroCampaign.description = safeStr(b.description, 400);
    if (typeof b.primaryCtaText === 'string') db.heroCampaign.primaryCtaText = safeStr(b.primaryCtaText, 40);
    if (typeof b.secondaryCtaText === 'string') db.heroCampaign.secondaryCtaText = safeStr(b.secondaryCtaText, 40);
    if (isSafeMediaUrl(b.videoUrl)) db.heroCampaign.videoUrl = safeStr(b.videoUrl, 400);
    if (isSafeMediaUrl(b.posterUrl) && safeStr(b.posterUrl, 400)) {
      db.heroCampaign.posterUrl = safeStr(b.posterUrl, 400);
    }
    saveStore(db);
    res.json({ heroCampaign: db.heroCampaign });
  });

  app.post('/api/admin/promo-videos', requireAdmin, (req, res) => {
    const db = getStore();
    const b = req.body || {};
    const title = safeStr(b.title, 100);
    if (!title) {
      res.status(400).json({ error: 'Video title is required.' });
      return;
    }
    const video: PromoVideo = {
      id: `reel-${crypto.randomUUID().slice(0, 8)}`,
      title,
      collectionTag: safeStr(b.collectionTag, 60) || 'Editorial Film',
      caption: safeStr(b.caption, 200) || 'Seasonal atelier runway preview.',
      videoUrl: isSafeMediaUrl(b.videoUrl) ? safeStr(b.videoUrl, 400) : '',
      posterUrl:
        isSafeMediaUrl(b.posterUrl) && safeStr(b.posterUrl, 400)
          ? safeStr(b.posterUrl, 400)
          : '/src/assets/images/editorial_atelier_lookbook_1796896544710.jpg',
      productId: safeStr(b.productId, 60) || db.products[0]?.id || '',
      active: true,
    };
    db.promoVideos.unshift(video);
    saveStore(db);
    res.status(201).json({ promoVideo: video });
  });

  app.delete('/api/admin/promo-videos/:id', requireAdmin, (req, res) => {
    const db = getStore();
    db.promoVideos = db.promoVideos.filter((v) => v.id !== req.params.id);
    saveStore(db);
    res.json({ success: true });
  });

  // Admin Orders Management
  app.put('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const db = getStore();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const status = safeStr(req.body?.status, 40) as OrderStatus;
    const validStatuses: OrderStatus[] = [
      'Order Placed',
      'Order Confirmed',
      'Processing',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
    ];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const note = safeStr(req.body?.note, 240) || `Order status updated to ${status}.`;
    const now = new Date().toISOString();
    order.status = status;
    order.updatedAt = now;
    if (status === 'Delivered' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'paid';
    }
    order.trackingHistory.push({ status, timestamp: now, note });
    order.emailNotifications.push({
      id: `eml-${crypto.randomUUID().slice(0, 8)}`,
      to: order.customer.email,
      subject: `Order ${order.orderNumber} Update: ${status}`,
      sentAt: now,
      preview: note,
    });
    saveStore(db);
    res.json({ order });
  });

  // Admin Coupons
  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const db = getStore();
    const code = safeStr(req.body?.code, 30).toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Coupon code is required.' });
      return;
    }
    if (db.coupons.some((c) => c.code === code)) {
      res.status(409).json({ error: 'Coupon code already exists.' });
      return;
    }
    const coupon: Coupon = {
      id: `coup-${crypto.randomUUID().slice(0, 8)}`,
      code,
      discountType: req.body?.discountType === 'flat' ? 'flat' : 'percent',
      value: Math.max(1, safeNum(req.body?.value, 10)),
      minOrder: safeNum(req.body?.minOrder, 0),
      description: safeStr(req.body?.description, 160) || `Privilege code ${code}`,
      active: true,
      usageCount: 0,
      expiresAt: safeStr(req.body?.expiresAt, 30) || '2027-12-31',
    };
    db.coupons.unshift(coupon);
    saveStore(db);
    res.status(201).json({ coupon });
  });

  app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = getStore();
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') coupon.active = req.body.active;
    saveStore(db);
    res.json({ coupon });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = getStore();
    db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
    saveStore(db);
    res.json({ success: true });
  });

  // Admin Reviews Moderation
  app.put('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = getStore();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    if (typeof req.body?.approved === 'boolean') review.approved = req.body.approved;
    saveStore(db);
    res.json({ review });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = getStore();
    db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
    saveStore(db);
    res.json({ success: true });
  });

  // Admin Policies & Content
  app.put('/api/admin/policies', requireAdmin, (req, res) => {
    const db = getStore();
    const b = req.body || {};
    const fields = [
      'brandStory',
      'atelierQuote',
      'contactEmail',
      'contactPhone',
      'contactAddress',
      'shippingPolicy',
      'returnPolicy',
      'privacyPolicy',
      'termsConditions',
      'disclaimer',
      'cancellationPolicy',
    ] as const;
    for (const f of fields) {
      if (typeof b[f] === 'string') {
        db.policies[f] = safeStr(b[f], 2000);
      }
    }
    if (typeof b.codEnabled === 'boolean') db.policies.codEnabled = b.codEnabled;
    if (b.freeShippingThreshold !== undefined) {
      db.policies.freeShippingThreshold = safeNum(b.freeShippingThreshold, 4999);
    }
    if (b.shippingCharge !== undefined) {
      db.policies.shippingCharge = safeNum(b.shippingCharge, 250);
    }
    saveStore(db);
    res.json({ policies: db.policies });
  });

  // Vite / Static Frontend
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison Vera server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
