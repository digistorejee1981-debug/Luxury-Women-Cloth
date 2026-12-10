import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { Header } from './components/Header.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { StorefrontSections } from './components/StorefrontSections.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AboutView, ContactView, PolicyView } from './components/InfoPages.tsx';
import { Footer } from './components/Footer.tsx';

function StoreShell() {
  const { activeView, loading, error, refreshStorefront, toasts } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      <Header />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-zinc-900 dark:border-zinc-100 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs tracking-widest uppercase text-zinc-500 dark:text-zinc-400">
              Curating Maison Véra Collection
            </p>
          </div>
        ) : error ? (
          <div className="max-w-lg mx-auto my-20 p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-600 dark:text-rose-400 mx-auto" />
            <h2 className="font-display text-xl font-medium text-zinc-950 dark:text-white">
              Unable to load storefront
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{error}</p>
            <button
              type="button"
              onClick={refreshStorefront}
              className="px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium rounded-lg cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {activeView === 'store' && (
              <>
                <HeroSection />
                <StorefrontSections />
              </>
            )}
            {activeView === 'product' && <ProductDetailView />}
            {activeView === 'checkout' && <CheckoutView />}
            {activeView === 'account' && <AccountView />}
            {activeView === 'admin' && <AdminDashboardView />}
            {activeView === 'about' && <AboutView />}
            {activeView === 'contact' && <ContactView />}
            {activeView === 'policy' && <PolicyView />}
          </>
        )}
      </main>

      <Footer />

      {/* Overlays & Drawers */}
      <CartDrawer />
      <WishlistDrawer />
      <QuickViewModal />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2.5 ${
                t.tone === 'error'
                  ? 'bg-rose-950 text-white border-rose-800'
                  : t.tone === 'info'
                  ? 'bg-zinc-900 text-white border-zinc-700'
                  : 'bg-zinc-950 text-white border-zinc-800'
              }`}
            >
              {t.tone === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
              ) : t.tone === 'info' ? (
                <Info className="w-4 h-4 text-stone-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StoreShell />
    </StoreProvider>
  );
}
