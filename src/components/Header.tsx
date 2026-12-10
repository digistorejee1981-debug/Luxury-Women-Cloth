import { useState } from 'react';
import { Heart, Menu, Moon, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function Header() {
  const {
    activeView,
    setActiveView,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsSearchOpen,
    isSearchOpen,
    searchQuery,
    setSearchQuery,
    cartCount,
    wishlistIds,
    user,
    products,
    openProductPage,
    scrollToCatalog,
    theme,
    toggleTheme,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateToSection = (sectionId: string, filterGroup?: string) => {
    setMobileMenuOpen(false);
    if (filterGroup) {
      scrollToCatalog(filterGroup);
      return;
    }
    setActiveView('store');
    setTimeout(() => {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  const quickSearchResults =
    searchQuery.trim().length > 1
      ? products
          .filter(
            (p) =>
              p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
              p.fabric.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .slice(0, 5)
      : [];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Mobile Menu Trigger + Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-white rounded-md"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('top')}
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              MAISON VÉRA
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] font-medium text-zinc-600 dark:text-zinc-300"
          >
            <button
              type="button"
              onClick={() => navigateToSection('top')}
              className={`hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer ${
                activeView === 'store' ? 'text-zinc-950 dark:text-white' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('categories')}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('new-arrivals')}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer"
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('best-sellers', 'All Products')}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('best-sellers')}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer"
            >
              Best Sellers
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('collections-video')}
              className="hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer ${
                activeView === 'about' ? 'text-zinc-950 dark:text-white border-zinc-900 dark:border-white' : ''
              }`}
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('contact');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-zinc-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-zinc-900 dark:hover:border-white cursor-pointer ${
                activeView === 'contact' ? 'text-zinc-950 dark:text-white border-zinc-900 dark:border-white' : ''
              }`}
            >
              Contact Us
            </button>
          </nav>

          {/* Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="p-2 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.6} />
              ) : (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              aria-label="Search collection"
              className="p-2 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveView('account');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label={user ? `Account: ${user.name}` : 'My Account / Login'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="hidden sm:inline">
                {user ? user.name.split(' ')[0] : 'Account'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              aria-label="Open wishlist"
              className="relative p-2 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative p-2 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {isSearchOpen && (
          <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <div className="max-w-3xl mx-auto px-4 py-4">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setIsSearchOpen(false);
                      scrollToCatalog('All Products');
                    }
                  }}
                  placeholder="Search silk dresses, blazers, linen trousers, cashmere..."
                  autoFocus
                  className="w-full pl-10 pr-24 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-400"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-2 py-1 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      scrollToCatalog('All Products');
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200"
                  >
                    Search
                  </button>
                </div>
              </div>

              {quickSearchResults.length > 0 && (
                <div className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800 border border-zinc-100 dark:border-zinc-800 rounded-lg bg-white dark:bg-zinc-900">
                  {quickSearchResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        openProductPage(p.id);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="w-10 h-10 object-cover rounded"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{p.name}</p>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">{p.category}</p>
                        </div>
                      </div>
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                        ₹{p.discountPrice.toLocaleString('en-IN')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Sliding Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        />
        <aside
          className={`relative w-80 max-w-[85vw] h-full bg-white dark:bg-zinc-950 shadow-xl flex flex-col justify-between p-6 transition-transform duration-300 ease-out ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-zinc-200 dark:border-zinc-800">
              <span className="font-display text-xl font-semibold text-zinc-950 dark:text-white">MAISON VÉRA</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-1">
              {[
                { label: 'Home', action: () => navigateToSection('top') },
                { label: 'Categories', action: () => navigateToSection('categories') },
                { label: 'New Arrivals', action: () => navigateToSection('new-arrivals') },
                { label: 'Shop All', action: () => navigateToSection('best-sellers', 'All Products') },
                { label: 'Best Sellers', action: () => navigateToSection('best-sellers') },
                { label: 'Collections & Films', action: () => navigateToSection('collections-video') },
                {
                  label: 'About Us',
                  action: () => {
                    setMobileMenuOpen(false);
                    setActiveView('about');
                  },
                },
                {
                  label: 'Contact Us',
                  action: () => {
                    setMobileMenuOpen(false);
                    setActiveView('contact');
                  },
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="text-left px-3 py-3 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded-lg transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full py-2 px-4 text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 inline-flex items-center justify-center gap-2"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('account');
              }}
              className="w-full py-2.5 px-4 text-sm font-medium text-white dark:text-zinc-950 bg-zinc-900 dark:bg-white rounded-lg hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              {user ? `My Account (${user.name.split(' ')[0]})` : 'Sign In / Register'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setActiveView('admin');
              }}
              className="w-full py-2 px-4 text-xs font-medium text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              Admin Portal
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
