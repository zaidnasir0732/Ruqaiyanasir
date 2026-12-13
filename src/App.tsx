import { ErrorBoundary } from './components/ErrorBoundary';
import { CartDrawer, Footer, Header } from './components/HeaderFooter';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { DishDetailPage } from './pages/DishDetailPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { PoliciesPage } from './pages/PoliciesPage';

function AppShell() {
  const { page, toast } = useStore();

  const renderPage = () => {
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

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body">
      {page !== 'admin' && <Header />}
      <main className="flex-1 flex flex-col">{renderPage()}</main>
      {page !== 'admin' && <Footer />}
      <CartDrawer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-md bg-dark-surface-container-high border border-champagne-gold text-dark-on-surface text-label-md shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
