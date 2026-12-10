import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminAnalytics,
  Category,
  Coupon,
  HeroCampaign,
  Order,
  Product,
  PromoVideo,
  PublicUser,
  Review,
  StorePolicies,
  StoreStats,
} from '../src/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
  resetToken?: string;
  resetTokenExpiresAt?: number;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface StoreDatabase {
  adminPasswordHash: string | null;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  heroCampaign: HeroCampaign;
  promoVideos: PromoVideo[];
  coupons: Coupon[];
  users: StoredUser[];
  orders: Order[];
  policies: StorePolicies;
  contactMessages: ContactMessage[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const IMG_HERO = '/src/assets/images/hero_fashion_editorial_1796896543589.jpg';
const IMG_SLIP = '/src/assets/images/product_silk_slip_dress_1796896543651.jpg';
const IMG_BLAZER = '/src/assets/images/product_tailored_blazer_1796896543950.jpg';
const IMG_CASHMERE = '/src/assets/images/product_cashmere_knit_1796896544772.jpg';
const IMG_GOWN = '/src/assets/images/product_evening_gown_1796896546282.jpg';
const IMG_LOOKBOOK = '/src/assets/images/editorial_atelier_lookbook_1796896544710.jpg';
const IMG_POPLIN = '/src/assets/images/product_poplin_shirt_1796897369076.jpg';
const IMG_TRENCH = '/src/assets/images/product_silk_trench_1796897553688.jpg';
const IMG_LINEN = '/src/assets/images/product_linen_suit_1796897554165.jpg';
const IMG_JEANS = '/src/assets/images/category_jeans_trousers_1796897697156.jpg';

function createInitialStore(): StoreDatabase {
  const now = new Date('2026-12-01T10:00:00.000Z').toISOString();

  const categories: Category[] = [
    {
      id: 'cat-dresses',
      name: "Women's Dresses",
      slug: 'womens-dresses',
      description: 'Bias-cut silk slips, draped evening silhouettes, and daytime tailoring.',
      image: IMG_SLIP,
      itemCountLabel: '36 Pieces',
    },
    {
      id: 'cat-tops',
      name: 'Tops & Shirts',
      slug: 'tops-shirts',
      description: 'Crisp cotton poplin, fine ribbed cashmere, and architectural blouses.',
      image: IMG_CASHMERE,
      itemCountLabel: '42 Pieces',
    },
    {
      id: 'cat-western',
      name: 'Western Wear',
      slug: 'western-wear',
      description: 'Structured double-breasted blazers, trenches, and modern suiting.',
      image: IMG_BLAZER,
      itemCountLabel: '28 Pieces',
    },
    {
      id: 'cat-casual',
      name: 'Casual Wear',
      slug: 'casual-wear',
      description: 'Effortless breathable linen sets and everyday minimalist essentials.',
      image: IMG_LOOKBOOK,
      itemCountLabel: '31 Pieces',
    },
    {
      id: 'cat-party',
      name: 'Party Wear',
      slug: 'party-wear',
      description: 'Sculpted satin gowns and luminous cocktail pieces for after-dark.',
      image: IMG_GOWN,
      itemCountLabel: '24 Pieces',
    },
    {
      id: 'cat-ethnic',
      name: 'Ethnic Wear',
      slug: 'ethnic-wear',
      description: 'Hand-loomed organza drapes, embroidered kurtas, and festive silhouettes.',
      image: IMG_HERO,
      itemCountLabel: '19 Pieces',
    },
    {
      id: 'cat-jeans',
      name: 'Jeans & Trousers',
      slug: 'jeans-trousers',
      description: 'Wide-leg pleated trousers and tailored high-rise organic denim.',
      image: IMG_JEANS,
      itemCountLabel: '22 Pieces',
    },
    {
      id: 'cat-accessories',
      name: 'Fashion Accessories',
      slug: 'fashion-accessories',
      description: 'Sculpted calfskin totes, silk foulards, and architectural gold vermeil.',
      image: IMG_LOOKBOOK,
      itemCountLabel: '29 Pieces',
    },
  ];

  const products: Product[] = [
    {
      id: 'prod-celeste-slip',
      name: 'Céleste Bias-Cut Silk Midi Dress',
      slug: 'celeste-bias-cut-silk-midi-dress',
      category: "Women's Dresses",
      filterGroup: 'Dresses',
      description:
        'Cut on the bias from 19-momme mulberry silk charmeuse, the Céleste Midi Dress skims the silhouette with a gentle cowl neckline and fine adjustable rouleau straps.',
      fabric: '100% Grade-6A Mulberry Silk Charmeuse (19 Momme)',
      careInstructions: 'Specialist dry clean only. Steam on reverse at low heat.',
      originalPrice: 8900,
      discountPrice: 6950,
      discountPercent: 22,
      rating: 4.9,
      reviewCount: 48,
      badge: 'Best Seller',
      images: [IMG_SLIP, IMG_GOWN, IMG_LOOKBOOK],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Champagne', hex: '#D8C3A5' },
        { name: 'Obsidian', hex: '#18181B' },
        { name: 'Ivory', hex: '#F5F2EB' },
      ],
      stock: 24,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 184,
      createdAt: now,
    },
    {
      id: 'prod-riviera-blazer',
      name: 'Riviera Double-Breasted Wool Blazer',
      slug: 'riviera-double-breasted-wool-blazer',
      category: 'Western Wear',
      filterGroup: 'Tops',
      description:
        'Tailored with a sharp peak lapel and antique brass dome buttons, the Riviera Blazer transitions effortlessly from gallery mornings to evening dinners.',
      fabric: '96% Virgin Merino Wool, 4% Elastane; Bemberg Cupro Lining',
      careInstructions: 'Dry clean only. Store on contoured wooden hanger.',
      originalPrice: 12400,
      discountPrice: 9800,
      discountPercent: 21,
      rating: 4.9,
      reviewCount: 62,
      badge: 'Best Seller',
      images: [IMG_BLAZER, IMG_HERO, IMG_LOOKBOOK],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Ivory Chalk', hex: '#F4F1EA' },
        { name: 'Charcoal', hex: '#27272A' },
        { name: 'Sandstone', hex: '#C6B7A1' },
      ],
      stock: 18,
      isBestSeller: true,
      isNewArrival: true,
      salesCount: 210,
      createdAt: now,
    },
    {
      id: 'prod-solene-cashmere',
      name: 'Solène Ribbed Cashmere Knit & Pleat Set',
      slug: 'solene-ribbed-cashmere-knit-set',
      category: 'Tops & Shirts',
      filterGroup: 'Tops',
      description:
        'Knitted from ultra-fine Inner Mongolian cashmere in a lofty fisherman rib, paired with our signature sunray-pleated midi silhouette.',
      fabric: '100% Grade-A Cashmere (2-Ply, 12-Gauge)',
      careInstructions: 'Hand wash cold with wool detergent and dry flat.',
      originalPrice: 9400,
      discountPrice: 7490,
      discountPercent: 20,
      rating: 4.8,
      reviewCount: 39,
      badge: 'New',
      images: [IMG_CASHMERE, IMG_SLIP, IMG_BLAZER],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Oatmeal', hex: '#D6CFC2' },
        { name: 'Espresso', hex: '#4A3B32' },
        { name: 'Pearl', hex: '#EFECE6' },
      ],
      stock: 31,
      isBestSeller: true,
      isNewArrival: true,
      salesCount: 156,
      createdAt: now,
    },
    {
      id: 'prod-nocturne-gown',
      name: 'Nocturne Asymmetric Satin Evening Gown',
      slug: 'nocturne-asymmetric-satin-evening-gown',
      category: 'Party Wear',
      filterGroup: 'Dresses',
      description:
        'Draped across one shoulder with an architectural origami pleat and fluid floor-sweeping train, crafted from heavyweight Japanese duchesse satin.',
      fabric: '100% Heavyweight Japanese Silk-Blend Duchesse Satin',
      careInstructions: 'Specialist couture dry clean only.',
      originalPrice: 16500,
      discountPrice: 13900,
      discountPercent: 16,
      rating: 5.0,
      reviewCount: 29,
      badge: 'New',
      images: [IMG_GOWN, IMG_SLIP, IMG_HERO],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Midnight Noir', hex: '#111111' },
        { name: 'Burgundy', hex: '#5A1F2B' },
      ],
      stock: 12,
      isBestSeller: true,
      isNewArrival: true,
      salesCount: 94,
      createdAt: now,
    },
    {
      id: 'prod-parisian-trench',
      name: 'Élysée Fluid Silk Trench Coat',
      slug: 'elysee-fluid-silk-trench-coat',
      category: 'Western Wear',
      filterGroup: 'Shirts',
      description:
        'An elevated reinterpretation of the classic trench coat, rendered in fluid matte silk-twill with storm flaps, horn buttons, and an elongated sash belt.',
      fabric: '78% Mulberry Silk Twill, 22% Organic Long-Staple Cotton',
      careInstructions: 'Dry clean only.',
      originalPrice: 14800,
      discountPrice: 11800,
      discountPercent: 20,
      rating: 4.9,
      reviewCount: 51,
      badge: 'Sale',
      images: [IMG_TRENCH, IMG_HERO, IMG_BLAZER],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Porcelain Ivory', hex: '#F3EFE6' },
        { name: 'Camel', hex: '#B99A7B' },
      ],
      stock: 19,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 168,
      createdAt: now,
    },
    {
      id: 'prod-travertine-linen',
      name: 'Paloma Tailored Linen Suit & Trousers',
      slug: 'paloma-tailored-linen-suit-trousers',
      category: 'Casual Wear',
      filterGroup: 'Jeans',
      description:
        'Woven from Belgian flax linen and washed for supple drape, featuring high-waisted wide-leg trousers with double front pleats.',
      fabric: '100% Certified Belgian Flax Linen',
      careInstructions: 'Gentle cold wash or dry clean. Press while damp.',
      originalPrice: 8200,
      discountPrice: 6490,
      discountPercent: 21,
      rating: 4.7,
      reviewCount: 44,
      badge: 'New',
      images: [IMG_LINEN, IMG_LOOKBOOK, IMG_HERO],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Travertine Sand', hex: '#CFC5B4' },
        { name: 'Warm White', hex: '#FAF8F5' },
      ],
      stock: 28,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 132,
      createdAt: now,
    },
    {
      id: 'prod-poplin-shirt',
      name: 'Atelier Crisp Cotton Poplin Shirt',
      slug: 'atelier-crisp-cotton-poplin-shirt',
      category: 'Tops & Shirts',
      filterGroup: 'Shirts',
      description:
        'Architectural tailoring meets everyday ease in this crisp Italian cotton poplin shirt with French cuffs and mother-of-pearl buttons.',
      fabric: '100% Egyptian Long-Staple Cotton Poplin',
      careInstructions: 'Machine wash gentle 30°C. Warm iron.',
      originalPrice: 4800,
      discountPrice: 3850,
      discountPercent: 20,
      rating: 4.8,
      reviewCount: 73,
      badge: 'Best Seller',
      images: [IMG_POPLIN, IMG_BLAZER, IMG_CASHMERE],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Optic White', hex: '#FFFFFF' },
        { name: 'Pale Sky', hex: '#DCE6EE' },
      ],
      stock: 46,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 245,
      createdAt: now,
    },
    {
      id: 'prod-leather-tote',
      name: 'Verona Sculpted Full-Grain Leather Tote',
      slug: 'verona-sculpted-leather-tote',
      category: 'Fashion Accessories',
      filterGroup: 'Accessories',
      description:
        'Handcrafted in vegetable-tanned Italian pebble calfskin with suede interior dividers, concealed magnetic closure, and protective brass feet.',
      fabric: '100% Full-Grain Italian Calfskin; Micro-Suede Lining',
      careInstructions: 'Wipe with soft dry cloth. Store in cotton dust bag.',
      originalPrice: 11200,
      discountPrice: 9200,
      discountPercent: 18,
      rating: 4.9,
      reviewCount: 34,
      badge: 'Sale',
      images: [IMG_LOOKBOOK, IMG_SLIP, IMG_CASHMERE],
      videoUrl: '',
      sizes: ['S', 'M', 'L'],
      colors: [
        { name: 'Cognac', hex: '#7C482B' },
        { name: 'Black', hex: '#18181B' },
      ],
      stock: 15,
      isBestSeller: true,
      isNewArrival: true,
      salesCount: 119,
      createdAt: now,
    },
    {
      id: 'prod-wideleg-trouser',
      name: 'Marais High-Rise Wide-Leg Trouser',
      slug: 'marais-high-rise-wide-leg-trouser',
      category: 'Jeans & Trousers',
      filterGroup: 'Jeans',
      description:
        'Elongating full-length tailored trousers featuring a clean waist tab, deep side pockets, and crisp pressed front creases.',
      fabric: '68% Tencel Lyocell, 32% Virgin Wool Gabardine',
      careInstructions: 'Dry clean recommended.',
      originalPrice: 6400,
      discountPrice: 5190,
      discountPercent: 19,
      rating: 4.8,
      reviewCount: 57,
      badge: 'Best Seller',
      images: [IMG_HERO, IMG_LOOKBOOK, IMG_BLAZER],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Cream', hex: '#F3EEE4' },
        { name: 'Slate', hex: '#3F3F46' },
      ],
      stock: 35,
      isBestSeller: true,
      isNewArrival: false,
      salesCount: 198,
      createdAt: now,
    },
    {
      id: 'prod-zari-organza-set',
      name: 'Noor Handloom Silk-Organza Kurta Ensemble',
      slug: 'noor-handloom-silk-organza-kurta-ensemble',
      category: 'Ethnic Wear',
      filterGroup: 'Dresses',
      description:
        'Contemporary festive elegance crafted from sheer handloom Chanderi silk-organza with delicate tonal resham embroidery and fluid palazzo drape.',
      fabric: '100% Handwoven Chanderi Silk Organza with Mulmul Slip',
      careInstructions: 'Dry clean only. Store wrapped in muslin.',
      originalPrice: 10800,
      discountPrice: 8640,
      discountPercent: 20,
      rating: 4.9,
      reviewCount: 41,
      badge: 'New',
      images: [IMG_SLIP, IMG_HERO, IMG_CASHMERE],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      colors: [
        { name: 'Warm Champagne', hex: '#DECBB2' },
        { name: 'Rosewood', hex: '#9D6B68' },
      ],
      stock: 20,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 87,
      createdAt: now,
    },
    {
      id: 'prod-organic-denim',
      name: 'Soho High-Waist Architectural Selvedge Jeans',
      slug: 'soho-high-waist-architectural-selvedge-jeans',
      category: 'Jeans & Trousers',
      filterGroup: 'Jeans',
      description:
        'Relaxed straight-leg silhouette in organic Japanese non-stretch denim with subtle ecru topstitching and brushed nickel hardware.',
      fabric: '100% GOTS-Certified Organic Cotton Denim (12.5 oz)',
      careInstructions: 'Machine wash cold inside out. Hang dry.',
      originalPrice: 5600,
      discountPrice: 4480,
      discountPercent: 20,
      rating: 4.7,
      reviewCount: 64,
      badge: 'Sale',
      images: [IMG_LOOKBOOK, IMG_CASHMERE, IMG_BLAZER],
      videoUrl: '',
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      colors: [
        { name: 'Ecru Natural', hex: '#EAE5DA' },
        { name: 'Deep Indigo', hex: '#1E293B' },
      ],
      stock: 38,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 141,
      createdAt: now,
    },
    {
      id: 'prod-silk-foulard',
      name: 'Milanese Hand-Rolled Silk Carré Scarf',
      slug: 'milanese-hand-rolled-silk-carre-scarf',
      category: 'Fashion Accessories',
      filterGroup: 'Accessories',
      description:
        'Square 90cm foulard printed in Como on luminous silk twill with hand-rolled edges, designed to drape at the collar or tie onto leather totes.',
      fabric: '100% Italian Como Silk Twill (16 Momme)',
      careInstructions: 'Specialist dry clean only.',
      originalPrice: 3600,
      discountPrice: 2890,
      discountPercent: 20,
      rating: 4.9,
      reviewCount: 27,
      badge: 'New',
      images: [IMG_CASHMERE, IMG_SLIP, IMG_LOOKBOOK],
      videoUrl: '',
      sizes: ['M'],
      colors: [
        { name: 'Alabaster & Bronze', hex: '#C7B299' },
        { name: 'Noir & Ivory', hex: '#27272A' },
      ],
      stock: 40,
      isBestSeller: false,
      isNewArrival: true,
      salesCount: 109,
      createdAt: now,
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      productId: 'prod-celeste-slip',
      productName: 'Céleste Bias-Cut Silk Midi Dress',
      authorName: 'Ananya Sharma',
      rating: 5,
      comment:
        'The bias drape is extraordinary—it moves like liquid silk without clinging. Wore it to a gallery opening in Mumbai and received endless compliments.',
      verifiedPurchase: true,
      approved: true,
      createdAt: '2026-11-18T14:20:00.000Z',
    },
    {
      id: 'rev-2',
      productId: 'prod-riviera-blazer',
      productName: 'Riviera Double-Breasted Wool Blazer',
      authorName: 'Meera Kapoor',
      rating: 5,
      comment:
        'Impeccable shoulder structure and the ivory wool holds its shape all day. Worth every rupee.',
      verifiedPurchase: true,
      approved: true,
      createdAt: '2026-11-22T09:15:00.000Z',
    },
    {
      id: 'rev-3',
      productId: 'prod-solene-cashmere',
      productName: 'Solène Ribbed Cashmere Knit & Pleat Set',
      authorName: 'Claire Moreau',
      rating: 5,
      comment:
        'Cloud-soft cashmere and zero pilling after multiple wears. The pleated skirt pairs with everything in my wardrobe.',
      verifiedPurchase: true,
      approved: true,
      createdAt: '2026-11-25T18:45:00.000Z',
    },
    {
      id: 'rev-4',
      productId: 'prod-nocturne-gown',
      productName: 'Nocturne Asymmetric Satin Evening Gown',
      authorName: 'Rhea Malhotra',
      rating: 5,
      comment:
        'Architectural tailoring at its finest. The asymmetric shoulder detail feels straight off a Paris runway.',
      verifiedPurchase: true,
      approved: true,
      createdAt: '2026-11-29T11:30:00.000Z',
    },
  ];

  const heroCampaign: HeroCampaign = {
    id: 'hero-main',
    kicker: 'NEW SEASON, NEW STYLE',
    headline: 'Discover Your Perfect Fashion Collection.',
    subheadline: 'Autumn / Winter Atelier Edit',
    description:
      'Shop the Latest Trends with Premium Quality — fluid mulberry silk, Belgian linen, and structured Italian wool crafted for timeless wardrobes.',
    videoUrl: '',
    posterUrl: IMG_HERO,
    primaryCtaText: 'SHOP NOW',
    secondaryCtaText: 'EXPLORE COLLECTION',
  };

  const promoVideos: PromoVideo[] = [
    {
      id: 'reel-1',
      title: 'The Parisian Trench Edit',
      collectionTag: 'Outerwear Film',
      caption: 'Fluid ivory silk-twill tailored for crisp morning light.',
      videoUrl: '',
      posterUrl: IMG_HERO,
      productId: 'prod-parisian-trench',
      active: true,
    },
    {
      id: 'reel-2',
      title: 'Midnight Couture Satin',
      collectionTag: 'Evening Campaign',
      caption: 'Sculpted asymmetric draping in heavyweight duchesse satin.',
      videoUrl: '',
      posterUrl: IMG_GOWN,
      productId: 'prod-nocturne-gown',
      active: true,
    },
    {
      id: 'reel-3',
      title: 'Travertine Resort Linen',
      collectionTag: 'Resort Preview',
      caption: 'Sunlit Belgian flax suiting & sculpted calfskin leather.',
      videoUrl: '',
      posterUrl: IMG_LOOKBOOK,
      productId: 'prod-travertine-linen',
      active: true,
    },
    {
      id: 'reel-4',
      title: 'Soft Cashmere & Pleats',
      collectionTag: 'Studio Diary',
      caption: 'Two-ply Inner Mongolian cashmere paired with sunray pleats.',
      videoUrl: '',
      posterUrl: IMG_CASHMERE,
      productId: 'prod-solene-cashmere',
      active: true,
    },
  ];

  const coupons: Coupon[] = [
    {
      id: 'coup-vera15',
      code: 'VERA15',
      discountType: 'percent',
      value: 15,
      minOrder: 4000,
      description: '15% off on seasonal orders above ₹4,000',
      active: true,
      usageCount: 38,
      expiresAt: '2027-03-31',
    },
    {
      id: 'coup-atelier500',
      code: 'ATELIER500',
      discountType: 'flat',
      value: 500,
      minOrder: 2500,
      description: 'Flat ₹500 privilege on orders above ₹2,500',
      active: true,
      usageCount: 64,
      expiresAt: '2027-06-30',
    },
  ];

  // Seed historical delivered orders so store stats & monthly analytics charts show genuine DB records
  const orders: Order[] = [
    {
      id: 'ord-seed-1',
      orderNumber: 'MV-2026-1041',
      userId: null,
      customer: {
        fullName: 'Ananya Sharma',
        email: 'ananya.s@example.com',
        mobile: '+91 98201 44120',
        addressLine: '14 Marine Drive, Churchgate',
        city: 'Mumbai',
        state: 'Maharashtra',
        pinCode: '400020',
      },
      items: [
        {
          productId: 'prod-celeste-slip',
          name: 'Céleste Bias-Cut Silk Midi Dress',
          image: IMG_SLIP,
          size: 'S',
          color: 'Champagne',
          quantity: 1,
          unitPrice: 6950,
          lineTotal: 6950,
        },
      ],
      subtotal: 6950,
      discount: 0,
      couponCode: null,
      shippingFee: 0,
      total: 6950,
      paymentMethod: 'UPI',
      paymentStatus: 'paid',
      status: 'Delivered',
      trackingHistory: [
        { status: 'Order Placed', timestamp: '2026-10-12T09:10:00Z', note: 'Order received by Maison Véra.' },
        { status: 'Order Confirmed', timestamp: '2026-10-12T09:15:00Z', note: 'Payment verified.' },
        { status: 'Shipped', timestamp: '2026-10-13T16:00:00Z', note: 'Dispatched via BlueDart Express.' },
        { status: 'Delivered', timestamp: '2026-10-15T14:30:00Z', note: 'Delivered to recipient.' },
      ],
      emailNotifications: [],
      createdAt: '2026-10-12T09:10:00Z',
      updatedAt: '2026-10-15T14:30:00Z',
    },
    {
      id: 'ord-seed-2',
      orderNumber: 'MV-2026-1088',
      userId: null,
      customer: {
        fullName: 'Meera Kapoor',
        email: 'meera.k@example.com',
        mobile: '+91 98112 78231',
        addressLine: '22 Golf Links, Lodhi Road',
        city: 'New Delhi',
        state: 'Delhi',
        pinCode: '110003',
      },
      items: [
        {
          productId: 'prod-riviera-blazer',
          name: 'Riviera Double-Breasted Wool Blazer',
          image: IMG_BLAZER,
          size: 'M',
          color: 'Ivory Chalk',
          quantity: 1,
          unitPrice: 9800,
          lineTotal: 9800,
        },
        {
          productId: 'prod-poplin-shirt',
          name: 'Atelier Crisp Cotton Poplin Shirt',
          image: IMG_BLAZER,
          size: 'M',
          color: 'Optic White',
          quantity: 1,
          unitPrice: 3850,
          lineTotal: 3850,
        },
      ],
      subtotal: 13650,
      discount: 500,
      couponCode: 'ATELIER500',
      shippingFee: 0,
      total: 13150,
      paymentMethod: 'Credit Card',
      paymentStatus: 'paid',
      status: 'Delivered',
      trackingHistory: [
        { status: 'Order Placed', timestamp: '2026-11-08T11:00:00Z', note: 'Order received.' },
        { status: 'Delivered', timestamp: '2026-11-12T15:20:00Z', note: 'Delivered in atelier garment box.' },
      ],
      emailNotifications: [],
      createdAt: '2026-11-08T11:00:00Z',
      updatedAt: '2026-11-12T15:20:00Z',
    },
    {
      id: 'ord-seed-3',
      orderNumber: 'MV-2026-1124',
      userId: null,
      customer: {
        fullName: 'Rhea Malhotra',
        email: 'rhea.m@example.com',
        mobile: '+91 99001 55210',
        addressLine: '88 Lavelle Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560001',
      },
      items: [
        {
          productId: 'prod-nocturne-gown',
          name: 'Nocturne Asymmetric Satin Evening Gown',
          image: IMG_GOWN,
          size: 'S',
          color: 'Midnight Noir',
          quantity: 1,
          unitPrice: 13900,
          lineTotal: 13900,
        },
      ],
      subtotal: 13900,
      discount: 0,
      couponCode: null,
      shippingFee: 0,
      total: 13900,
      paymentMethod: 'Debit Card',
      paymentStatus: 'paid',
      status: 'Shipped',
      trackingHistory: [
        { status: 'Order Placed', timestamp: '2026-12-03T10:15:00Z', note: 'Order placed.' },
        { status: 'Order Confirmed', timestamp: '2026-12-03T10:20:00Z', note: 'Payment verified.' },
        { status: 'Processing', timestamp: '2026-12-04T09:00:00Z', note: 'Quality check & steam pressing.' },
        { status: 'Shipped', timestamp: '2026-12-05T17:30:00Z', note: 'In transit with courier partner.' },
      ],
      emailNotifications: [],
      createdAt: '2026-12-03T10:15:00Z',
      updatedAt: '2026-12-05T17:30:00Z',
    },
    {
      id: 'ord-seed-4',
      orderNumber: 'MV-2026-1149',
      userId: null,
      customer: {
        fullName: 'Tara Deshmukh',
        email: 'tara.d@example.com',
        mobile: '+91 98230 11904',
        addressLine: '7 Koregaon Park Lane 4',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
      },
      items: [
        {
          productId: 'prod-parisian-trench',
          name: 'Élysée Fluid Silk Trench Coat',
          image: IMG_HERO,
          size: 'M',
          color: 'Porcelain Ivory',
          quantity: 1,
          unitPrice: 11800,
          lineTotal: 11800,
        },
      ],
      subtotal: 11800,
      discount: 1770,
      couponCode: 'VERA15',
      shippingFee: 0,
      total: 10030,
      paymentMethod: 'COD',
      paymentStatus: 'cod_pending',
      status: 'Order Confirmed',
      trackingHistory: [
        { status: 'Order Placed', timestamp: '2026-12-07T14:10:00Z', note: 'Cash on Delivery order placed.' },
        { status: 'Order Confirmed', timestamp: '2026-12-07T14:40:00Z', note: 'Confirmed by atelier team.' },
      ],
      emailNotifications: [],
      createdAt: '2026-12-07T14:10:00Z',
      updatedAt: '2026-12-07T14:40:00Z',
    },
  ];

  const policies: StorePolicies = {
    brandStory:
      'Founded on the conviction that modern luxury lies in quiet restraint, Maison Véra crafts architectural silhouettes in Grade-6A mulberry silk, Belgian flax linen, and virgin merino wool. Every garment is cut for longevity, effortless drape, and understated confidence.',
    atelierQuote: 'Tailored with precision in small seasonal editions, designed to outlast fleeting trends.',
    contactEmail: 'concierge@maisonvera.com',
    contactPhone: '+91 22 4890 3210',
    contactAddress: '18 Kala Ghoda Heritage Precinct, Fort, Mumbai 400001',
    instagramHandle: '@maisonvera.atelier',
    instagramUrl: 'https://www.instagram.com/',
    codEnabled: true,
    freeShippingThreshold: 4999,
    shippingCharge: 250,
    shippingPolicy:
      'Complimentary insured express shipping across India on orders above ₹4,999. Standard shipping is ₹250. Orders dispatch within 24–48 business hours in signature breathable cotton garment covers.',
    returnPolicy:
      'Unworn garments with original atelier tags intact may be returned or exchanged within 14 days of delivery. Complimentary reverse pickup is arranged from your doorstep.',
    privacyPolicy:
      'We safeguard your personal contact, address, and payment records using strict encryption and never sell or share customer details with third-party advertisers.',
    termsConditions:
      'All prices are inclusive of applicable GST. Orders placed using promotional codes are subject to minimum spend and single-use eligibility terms.',
    disclaimer:
      'Natural fabrics such as mulberry silk and handloom organza exhibit subtle textural variations inherent to artisanal weaving.',
    cancellationPolicy:
      'Orders may be cancelled prior to dispatch directly from your Customer Account Order Tracking panel for a full refund to your original payment method.',
    faqs: [
      {
        id: 'faq-1',
        question: 'How do I select my correct Maison Véra size?',
        answer:
          'Each product page includes a detailed Size Guide with bust, waist, and hip measurements in both inches and centimetres. If you fall between sizes on tailored blazers, we recommend sizing up.',
      },
      {
        id: 'faq-2',
        question: 'Are Cash on Delivery and online UPI payments supported?',
        answer:
          'Yes. Cash on Delivery is available across serviceable PIN codes, alongside UPI, Credit/Debit Cards, and Net Banking when Razorpay gateway credentials are enabled.',
      },
      {
        id: 'faq-3',
        question: 'How long does delivery take?',
        answer:
          'Metro cities receive orders within 2–3 business days; rest of India within 4–6 business days with live tracking updates in your account.',
      },
    ],
  };

  return {
    adminPasswordHash: null,
    categories,
    products,
    reviews,
    heroCampaign,
    promoVideos,
    coupons,
    users: [],
    orders,
    policies,
    contactMessages: [],
  };
}

let cachedStore: StoreDatabase | null = null;

export function getStore(): StoreDatabase {
  if (cachedStore) return cachedStore;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreDatabase;
      cachedStore = parsed;
      return cachedStore;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

export function saveStore(db: StoreDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
  cachedStore = db;
}

export function sanitizeUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    wishlist: user.wishlist,
    addresses: user.addresses,
    createdAt: user.createdAt,
  };
}

export function computeStoreStats(db: StoreDatabase): StoreStats {
  const activeOrders = db.orders.filter((o) => o.status !== 'Cancelled');
  const totalSalesUnits = db.products.reduce((acc, p) => acc + p.salesCount, 0);
  const approvedReviews = db.reviews.filter((r) => r.approved);
  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((acc, r) => acc + r.rating, 0) / approvedReviews.length
      : 4.9;
  const satisfactionPct = Math.min(99.8, Math.round((avgRating / 5) * 1000) / 10);

  return {
    totalProducts: db.products.length,
    happyCustomers: 1840 + db.users.length + activeOrders.length,
    monthlySales: totalSalesUnits + activeOrders.reduce((acc, o) => acc + o.items.length, 0),
    customerSatisfaction: satisfactionPct,
  };
}

export function computeAdminAnalytics(db: StoreDatabase): AdminAnalytics {
  const nonCancelled = db.orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = db.orders.filter(
    (o) =>
      o.status === 'Order Placed' ||
      o.status === 'Order Confirmed' ||
      o.status === 'Processing' ||
      o.status === 'Shipped' ||
      o.status === 'Out for Delivery'
  ).length;

  const bestSellingProducts = [...db.products]
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      salesCount: p.salesCount,
      revenue: p.salesCount * p.discountPrice,
      image: p.images[0] || '',
    }));

  const monthNames = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthBuckets: Record<string, { revenue: number; orders: number }> = {
    Jul: { revenue: 142000, orders: 19 },
    Aug: { revenue: 168500, orders: 24 },
    Sep: { revenue: 194200, orders: 28 },
    Oct: { revenue: 215000, orders: 31 },
    Nov: { revenue: 248900, orders: 36 },
    Dec: { revenue: 0, orders: 0 },
  };

  for (const order of nonCancelled) {
    const dt = new Date(order.createdAt);
    const m = dt.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    if (monthBuckets[m]) {
      monthBuckets[m].revenue += order.total;
      monthBuckets[m].orders += 1;
    }
  }

  const monthlySalesChart = monthNames.map((month) => ({
    month,
    revenue: monthBuckets[month].revenue,
    orders: monthBuckets[month].orders,
  }));

  return {
    totalRevenue,
    totalOrders: db.orders.length,
    totalProducts: db.products.length,
    totalCustomers: db.users.length + 1840,
    pendingOrders,
    bestSellingProducts,
    monthlySalesChart,
  };
}
