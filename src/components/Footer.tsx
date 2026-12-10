import { Facebook, Instagram, Lock, ShieldCheck, Twitter, Youtube } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function Footer() {
  const { setActiveView, openPolicyPage, scrollToCatalog, setIsWishlistOpen } = useStore();

  const goTop = () => {
    setActiveView('store');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Brand Information */}
          <div className="space-y-4">
            <span className="font-display text-2xl font-semibold tracking-tight text-white block">
              MAISON VÉRA
            </span>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Contemporary women&apos;s fashion house crafting tailored outerwear, mulberry silk
              dresses, and cashmere essentials with quiet architectural precision.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Maison Véra Instagram"
                className="w-9 h-9 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Maison Véra Facebook"
                className="w-9 h-9 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Maison Véra YouTube"
                className="w-9 h-9 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href="https://x.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Maison Véra X"
                className="w-9 h-9 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-400">
              <li>
                <button type="button" onClick={goTop} className="hover:text-white cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('about');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToCatalog('All Products')}
                  className="hover:text-white cursor-pointer"
                >
                  Shop
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('store');
                    setTimeout(
                      () => document.getElementById('new-arrivals')?.scrollIntoView({ behavior: 'smooth' }),
                      60
                    );
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToCatalog('All Products')}
                  className="hover:text-white cursor-pointer"
                >
                  Best Sellers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('contact');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Customer Support */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white mb-4">
              Customer Support
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('account');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  My Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('account');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white cursor-pointer"
                >
                  My Orders & Order Tracking
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsWishlistOpen(true)}
                  className="hover:text-white cursor-pointer"
                >
                  Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('faqs')}
                  className="hover:text-white cursor-pointer"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('shippingPolicy')}
                  className="hover:text-white cursor-pointer"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('returnPolicy')}
                  className="hover:text-white cursor-pointer"
                >
                  Return & Refund Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal Information */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white mb-4">
              Legal Information
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-400">
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('privacyPolicy')}
                  className="hover:text-white cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('termsConditions')}
                  className="hover:text-white cursor-pointer"
                >
                  Terms & Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('disclaimer')}
                  className="hover:text-white cursor-pointer"
                >
                  Disclaimer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('cancellationPolicy')}
                  className="hover:text-white cursor-pointer"
                >
                  Cancellation Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicyPage('shippingPolicy')}
                  className="hover:text-white cursor-pointer"
                >
                  Shipping & Delivery Policy
                </button>
              </li>
              <li className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-white cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Footer */}
        <div className="mt-12 pt-8 border-t border-zinc-800/80 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Maison Véra Atelier. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="text-zinc-400 font-medium">UPI</span>
            <span className="text-zinc-400 font-medium">VISA</span>
            <span className="text-zinc-400 font-medium">MASTERCARD</span>
            <span className="text-zinc-400 font-medium">NET BANKING</span>
            <span className="text-zinc-400 font-medium">COD</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium pl-2 border-l border-zinc-800">
              <ShieldCheck className="w-4 h-4" />
              Secure Shopping
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
