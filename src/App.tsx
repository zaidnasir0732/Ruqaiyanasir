/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ErrorBoundary } from './components/ErrorBoundary';
import { CartDrawer, Footer, Header } from './components/HeaderFooter';
import { OrderHistoryModal } from './components/OrderHistoryModal';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { DishDetailPage } from './pages/DishDetailPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { PoliciesPage } from './pages/PoliciesPage';

function MainAppShell() {
  const { page, toast } = useStore();

  const renderContent = () => {
    switch (page) {
      case 'home':
        return <HomePage />;
      case 'menu':
        return <MenuPage />;
      case 'dish-detail':
        return <DishDetailPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'policies':
        return <PoliciesPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  const isAdmin = page === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface transition-colors duration-150">
      {/* Consumer header only shown on storefront views */}
      {!isAdmin && <Header />}

      {/* Main page content */}
      <main className="flex-1 flex flex-col">{renderContent()}</main>

      {/* Consumer footer only shown on storefront views */}
      {!isAdmin && <Footer />}

      {/* Slide-out cart drawer */}
      <CartDrawer />

      {/* Customer order history and 1-click re-order modal */}
      <OrderHistoryModal />

      {/* Toast Notification Container */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 max-w-sm bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface px-4 py-3 rounded-md shadow-xl border border-champagne-gold/60 flex items-center gap-3 animate-bounce-subtle"
        >
          <span
            className="material-symbols-outlined text-champagne-gold text-title-md shrink-0"
            aria-hidden="true"
          >
            check_circle
          </span>
          <span className="text-body-sm font-medium">{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <MainAppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
