import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ORDER_PHONE_WHATSAPP } from '../data/seedMenu';
import { PageView } from '../types';

export function Header() {
  const {
    page,
    navigate,
    cart,
    setCartDrawerOpen,
    orders,
    setOrderHistoryOpen,
    setConciergeModalOpen,
    setHandi3DModalOpen,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalQty = cart.reduce((s, item) => s + item.qty, 0);

  const navItems: { label: string; target: PageView }[] = [
    { label: 'Home', target: 'home' },
    { label: 'Full Menu', target: 'menu' },
    { label: "Chef's Special", target: 'dish-detail' },
    { label: 'Track Order', target: 'checkout' },
    { label: 'Admin', target: 'admin' },
  ];

  if (page === 'dish-detail') {
    return (
      <header className="sticky top-0 z-40 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-lg h-20 flex items-center justify-between gap-gutter-lg">
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="inline-flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-body text-label-lg">Back to Menu</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-headline text-title-lg text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ruqaiya Kitchen
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHandi3DModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-champagne-gold/60 text-champagne-gold text-label-sm hover:bg-champagne-gold/15 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">3d_rotation</span>
              3D Handi
            </button>

            <button
              type="button"
              onClick={() => setConciergeModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-champagne-gold/15 border border-champagne-gold text-light-primary dark:text-dark-primary text-label-sm hover:bg-champagne-gold/25 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">voice_chat</span>
              Chef AI
            </button>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                shopping_bag
              </span>
              <span className="font-body text-label-lg">View Cart</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary text-label-sm tabular-nums">
                {totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-lg h-20 flex items-center justify-between gap-gutter-lg">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold rounded-sm text-left shrink-0 cursor-pointer"
        >
          <span className="w-10 h-10 rounded-full border border-champagne-gold flex items-center justify-center bg-light-surface-container dark:bg-dark-surface-container shrink-0">
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary text-title-lg"
              aria-hidden="true"
            >
              restaurant
            </span>
          </span>
          <div className="flex flex-col">
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface leading-none whitespace-nowrap">
              Ruqaiya Kitchen
            </span>
            <span className="font-body text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap">
              Delhi Cloud Kitchen
            </span>
          </div>
        </button>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-lg lg:gap-gutter-xl">
          {navItems.map((item) => {
            const active = page === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => navigate(item.target)}
                className={`font-body text-label-lg py-1 whitespace-nowrap shrink-0 transition duration-state-change cursor-pointer ${
                  active
                    ? 'text-light-primary dark:text-dark-primary border-b-2 border-champagne-gold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
          {/* 3D Handi Viewer Button */}
          <button
            type="button"
            onClick={() => setHandi3DModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant hover:border-champagne-gold text-light-on-surface dark:text-dark-on-surface hover:text-champagne-gold transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            title="Inspect our Handi in interactive 3D"
          >
            <span className="material-symbols-outlined text-title-sm text-champagne-gold" aria-hidden="true">
              3d_rotation
            </span>
            <span className="font-body text-label-md">3D Handi</span>
          </button>

          {/* Gemini AI Culinary Concierge Button */}
          <button
            type="button"
            onClick={() => setConciergeModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-champagne-gold/15 border border-champagne-gold text-light-primary dark:text-dark-primary hover:bg-champagne-gold/25 transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            title="Chat or speak with Chef Ruqaiya AI Concierge"
          >
            <span className="material-symbols-outlined text-title-sm text-champagne-gold" aria-hidden="true">
              voice_chat
            </span>
            <span className="font-body text-label-md font-semibold">Chef AI</span>
          </button>

          {/* My Orders Button */}
          <button
            type="button"
            onClick={() => setOrderHistoryOpen(true)}
            className="hidden lg:inline-flex items-center gap-gutter-xs px-3 py-2 rounded-md border border-champagne-gold/60 text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold hover:bg-champagne-gold/10 transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            title="View your past orders & 1-click re-order"
          >
            <span
              className="material-symbols-outlined text-title-sm text-champagne-gold"
              aria-hidden="true"
            >
              receipt_long
            </span>
            <span className="font-body text-label-md">Orders</span>
            {orders.length > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-champagne-gold/20 text-light-primary dark:text-dark-primary text-label-xs font-semibold tabular-nums border border-champagne-gold/40">
                {orders.length}
              </span>
            )}
          </button>

          {/* Cart Button */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-90 transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              shopping_bag
            </span>
            <span className="font-body text-label-lg hidden xs:inline">Cart</span>
            <span
              id="header-cart-count"
              className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary text-label-sm tabular-nums"
            >
              {totalQty}
            </span>
          </button>

          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label="Toggle mobile navigation"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden w-10 h-10 rounded-md border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-lg py-gutter-md flex flex-col gap-gutter-sm"
        >
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate(item.target);
              }}
              className={`text-left py-2 font-body text-label-lg cursor-pointer ${
                page === item.target
                  ? 'text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setHandi3DModalOpen(true);
            }}
            className="text-left py-2 font-body text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2 cursor-pointer border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2"
          >
            <span className="material-symbols-outlined text-title-sm text-champagne-gold">
              3d_rotation
            </span>
            Royal Dum Handi 3D Viewer
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setConciergeModalOpen(true);
            }}
            className="text-left py-2 font-body text-label-lg text-light-primary dark:text-dark-primary flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-sm text-champagne-gold">
              voice_chat
            </span>
            Chef Ruqaiya AI (Chat &amp; Voice)
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setOrderHistoryOpen(true);
            }}
            className="text-left py-2 font-body text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-title-sm text-champagne-gold">
                receipt_long
              </span>
              Past Orders &amp; 1-Click Re-Order
            </span>
            {orders.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-champagne-gold/20 text-light-primary dark:text-dark-primary text-label-xs">
                {orders.length}
              </span>
            )}
          </button>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  const { page, navigate } = useStore();

  return (
    <footer className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-lg py-section-sm grid grid-cols-1 md:grid-cols-4 gap-gutter-xl">
        <div className="md:col-span-2 flex flex-col gap-gutter-sm">
          <span className="font-headline text-headline-md text-light-primary dark:text-dark-primary">
            Ruqaiya Kitchen
          </span>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Luxury cloud kitchen serving Delhi with authentic Mughlai, North Indian, Biryani, Kebabs, and Indo-Chinese cuisine. Home delivery only.
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            WhatsApp Concierge:{' '}
            <a
              href={`https://wa.me/${ORDER_PHONE_WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-light-on-surface dark:text-dark-on-surface hover:text-dark-primary tabular-nums underline decoration-dark-outline-variant"
            >
              +91 9667475104
            </a>
          </p>
        </div>

        <div className="flex flex-col gap-gutter-xs items-start">
          <h4 className="font-body text-label-lg text-light-on-surface dark:text-dark-on-surface mb-1">
            Order
          </h4>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className={`text-body-sm cursor-pointer hover:text-light-primary dark:hover:text-dark-primary ${
              page === 'menu'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Full Menu
          </button>
          <button
            type="button"
            onClick={() => navigate('dish-detail')}
            className={`text-body-sm cursor-pointer hover:text-light-primary dark:hover:text-dark-primary ${
              page === 'dish-detail'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Chef&apos;s Special
          </button>
          <button
            type="button"
            onClick={() => navigate('checkout')}
            className={`text-body-sm cursor-pointer hover:text-light-primary dark:hover:text-dark-primary ${
              page === 'checkout'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Cart &amp; Checkout
          </button>
        </div>

        <div className="flex flex-col gap-gutter-xs items-start">
          <h4 className="font-body text-label-lg text-light-on-surface dark:text-dark-on-surface mb-1">
            Kitchen &amp; Policies
          </h4>
          <button
            type="button"
            onClick={() => navigate('about')}
            className={`text-body-sm cursor-pointer hover:text-light-primary dark:hover:text-dark-primary ${
              page === 'about'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            About Ruqaiya Kitchen
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className={`text-body-sm cursor-pointer hover:text-light-primary dark:hover:text-dark-primary ${
              page === 'contact'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Delhi Delivery Zones &amp; FAQ
          </button>
          <button
            type="button"
            onClick={() => navigate('policies')}
            className={`text-body-sm cursor-pointer hover:text-light-primary dark:hover:text-dark-primary ${
              page === 'policies'
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            Privacy, Terms &amp; Refund Policy
          </button>
        </div>
      </div>
    </footer>
  );
}

export function CartDrawer() {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    navigate,
    orders,
    setOrderHistoryOpen,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const subtotal = cart.reduce((s, item) => s + item.price * item.qty, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-dark-surface-container-lowest/80"
      onClick={() => setCartDrawerOpen(false)}
    >
      <aside
        className="w-full max-w-md bg-light-surface-container dark:bg-dark-surface-container border-l border-light-outline-variant dark:border-dark-outline-variant h-full flex flex-col justify-between p-gutter-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="flex items-center justify-between pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
            <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Your Order Bag
            </h3>
            <button
              type="button"
              aria-label="Close cart"
              onClick={() => setCartDrawerOpen(false)}
              className="w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="py-gutter-md flex flex-col gap-gutter-md overflow-y-auto flex-1">
            {cart.length === 0 ? (
              <div className="py-8 flex flex-col items-center gap-3 text-center">
                <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Your order bag is empty.
                </p>
                <div className="flex flex-col gap-2 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => navigate('menu')}
                    className="w-full px-4 py-2.5 rounded-md border border-champagne-gold text-light-primary dark:text-dark-primary text-label-md cursor-pointer hover:bg-champagne-gold/10"
                  >
                    Browse Full Menu
                  </button>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        setOrderHistoryOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer hover:opacity-90 font-medium"
                    >
                      <span className="material-symbols-outlined text-title-sm">replay</span>
                      Re-order Past Meal ({orders.length})
                    </button>
                  )}
                </div>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.id}-${item.spice || ''}-${idx}`}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                >
                  <div className="min-w-0">
                    <p className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.name}
                    </p>
                    {item.spice && (
                      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.spice}
                      </p>
                    )}
                    <p className="text-body-sm text-light-primary dark:text-dark-primary tabular-nums">
                      ₹{item.price}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} quantity`}
                      onClick={() => updateCartQty(idx, -1)}
                      className="w-7 h-7 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-label-lg tabular-nums w-5 text-center">{item.qty}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name} quantity`}
                      onClick={() => updateCartQty(idx, 1)}
                      className="w-7 h-7 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-champagne-gold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Subtotal
            </span>
            <span className="text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
              ₹{subtotal}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('checkout')}
            className="w-full py-3 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-center font-body text-label-lg hover:opacity-90 transition duration-state-change cursor-pointer shadow-xs"
          >
            Proceed to Checkout
          </button>
          {orders.length > 0 && (
            <div className="flex items-center justify-between text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  setOrderHistoryOpen(true);
                }}
                className="inline-flex items-center gap-1 hover:text-light-primary dark:hover:text-dark-primary underline cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm text-champagne-gold">
                  receipt_long
                </span>
                Past Orders ({orders.length}) &amp; 1-Click Re-order
              </button>
              <span className="font-mono text-champagne-gold">Ruqaiya Kitchen</span>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
