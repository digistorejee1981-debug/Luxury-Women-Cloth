export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod =
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Net Banking'
  | 'COD';

export type PaymentStatus = 'pending' | 'paid' | 'cod_pending' | 'failed';

export type ProductSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  itemCountLabel: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  filterGroup: 'Dresses' | 'Tops' | 'Shirts' | 'Jeans' | 'Accessories';
  description: string;
  fabric: string;
  careInstructions: string;
  originalPrice: number;
  discountPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  badge?: 'New' | 'Sale' | 'Best Seller';
  images: string[];
  videoUrl?: string;
  sizes: ProductSize[];
  colors: ProductColor[];
  stock: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  salesCount: number;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  userId?: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt: string;
}

export interface HeroCampaign {
  id: string;
  kicker: string;
  headline: string;
  subheadline: string;
  description: string;
  videoUrl: string;
  posterUrl: string;
  primaryCtaText: string;
  secondaryCtaText: string;
}

export interface PromoVideo {
  id: string;
  title: string;
  collectionTag: string;
  caption: string;
  videoUrl: string;
  posterUrl: string;
  productId: string;
  active: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrder: number;
  description: string;
  active: boolean;
  usageCount: number;
  expiresAt: string;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  addressLine: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'customer' | 'admin';
  wishlist: string[];
  addresses: Address[];
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  originalPrice: number;
  size: ProductSize;
  color: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  size: ProductSize;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface TrackingStep {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface EmailNotificationLog {
  id: string;
  to: string;
  subject: string;
  sentAt: string;
  preview: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customer: {
    fullName: string;
    email: string;
    mobile: string;
    addressLine: string;
    city: string;
    state: string;
    pinCode: string;
  };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: OrderStatus;
  trackingHistory: TrackingStep[];
  emailNotifications: EmailNotificationLog[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreStats {
  totalProducts: number;
  happyCustomers: number;
  monthlySales: number;
  customerSatisfaction: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface StorePolicies {
  brandStory: string;
  atelierQuote: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  instagramHandle: string;
  instagramUrl: string;
  codEnabled: boolean;
  freeShippingThreshold: number;
  shippingCharge: number;
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsConditions: string;
  disclaimer: string;
  cancellationPolicy: string;
  faqs: FaqItem[];
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  pendingOrders: number;
  bestSellingProducts: Array<{
    id: string;
    name: string;
    salesCount: number;
    revenue: number;
    image: string;
  }>;
  monthlySalesChart: Array<{
    month: string;
    revenue: number;
    orders: number;
  }>;
}
