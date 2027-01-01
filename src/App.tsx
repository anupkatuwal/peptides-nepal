import React, { Suspense, lazy } from 'react';
import { useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { InstagramBanner } from './components/InstagramBanner';
import { AskUsTopBar, FloatingAskButton } from './components/AskUsNote';
import { FestiveOfferBanner } from './components/FestiveOfferBanner';
import { OrganizationJsonLd } from './components/JsonLd';
import { CompareTray } from './components/CompareTray';
import { VIEW_META, useDocumentMeta } from './lib/seo';

import { HomePage } from './pages/HomePage';

const ShopPage = lazy(() => import('./pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const LocationsPage = lazy(() => import('./pages/LocationsPage').then((m) => ({ default: m.LocationsPage })));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const GuidesPage = lazy(() => import('./pages/GuidesPage').then((m) => ({ default: m.GuidesPage })));
const LabResultsPage = lazy(() => import('./pages/LabResultsPage').then((m) => ({ default: m.LabResultsPage })));
const DosageCalculatorPage = lazy(() => import('./pages/DosageCalculatorPage').then((m) => ({ default: m.DosageCalculatorPage })));
const QuizPage = lazy(() => import('./pages/QuizPage').then((m) => ({ default: m.QuizPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage').then((m) => ({ default: m.OrderConfirmationPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));

const CartDrawer = lazy(() => import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })));
const ProductQuickViewModal = lazy(() => import('./components/ProductQuickViewModal').then((m) => ({ default: m.ProductQuickViewModal })));
const CompareModal = lazy(() => import('./components/CompareModal').then((m) => ({ default: m.CompareModal })));

const RouteFallback: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6" aria-busy="true" aria-label="Loading page">
    <div className="skeleton h-10 w-64 rounded-xl" />
    <div className="skeleton h-5 w-96 max-w-full rounded-lg" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
      <div className="skeleton h-80 rounded-2xl" />
      <div className="skeleton h-80 rounded-2xl" />
      <div className="skeleton h-80 rounded-2xl hidden lg:block" />
    </div>
  </div>
);

export const AppContent: React.FC = () => {
  const { currentView } = useStore();
  // ProductDetailPage sets its own product-specific title, meta, canonical, and JSON-LD.
  const activeMeta = VIEW_META[currentView] || VIEW_META.home;
  useDocumentMeta(activeMeta, currentView !== 'product-detail');

  const renderView = () => {
    switch (currentView) {
      case 'home':
        return <HomePage />;
      case 'shop':
        return <ShopPage />;
      case 'locations':
        return <LocationsPage />;
      case 'product-detail':
        return <ProductDetailPage />;
      case 'guides':
      case 'guide-detail':
        return <GuidesPage />;
      case 'lab-results':
        return <LabResultsPage />;
      case 'calculator':
        return <DosageCalculatorPage />;
      case 'quiz':
        return <QuizPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'order-confirmation':
        return <OrderConfirmationPage />;
      case 'account':
        return <AccountPage />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'contact':
        return <ContactPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#16201B] selection:bg-[#184B3C]/30 selection:text-[#16201B]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#184B3C] focus:text-[#FFFFFF] focus:font-bold"
      >
        Skip to main content
      </a>
      <OrganizationJsonLd />
      <Navbar />
      {!['checkout', 'order-confirmation', 'admin'].includes(currentView) && <AskUsTopBar />}
      {!['checkout', 'order-confirmation', 'admin'].includes(currentView) && <FestiveOfferBanner />}
      {/* Not on checkout, account or admin screens, where it would distract. */}
      {!['checkout', 'order-confirmation', 'account', 'admin'].includes(currentView) && <InstagramBanner />}
      <main id="main-content" className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          {renderView()}
        </Suspense>
      </main>
      <Footer />
      {!['contact', 'checkout', 'order-confirmation', 'admin'].includes(currentView) && <FloatingAskButton />}
      <Suspense fallback={null}>
        <CartDrawer />
        <ProductQuickViewModal />
        <CompareModal />
      </Suspense>
      <CompareTray />
    </div>
  );
};

export default AppContent;
