import React from 'react';
import { useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { InstagramBanner } from './components/InstagramBanner';
import { FestiveOfferBanner } from './components/FestiveOfferBanner';
import { OrganizationJsonLd } from './components/JsonLd';
import { ProductQuickViewModal } from './components/ProductQuickViewModal';
import { CompareTray } from './components/CompareTray';
import { CompareModal } from './components/CompareModal';
import { VIEW_META, useDocumentMeta } from './lib/seo';

import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { GuidesPage } from './pages/GuidesPage';
import { LabResultsPage } from './pages/LabResultsPage';
import { DosageCalculatorPage } from './pages/DosageCalculatorPage';
import { QuizPage } from './pages/QuizPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ContactPage } from './pages/ContactPage';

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
    <div className="min-h-screen flex flex-col bg-[#090D0B] text-[#F2F7F4] selection:bg-[#34D399]/30 selection:text-[#F2F7F4]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#34D399] focus:text-[#04150F] focus:font-bold"
      >
        Skip to main content
      </a>
      <OrganizationJsonLd />
      <Navbar />
      {!['checkout', 'order-confirmation', 'admin'].includes(currentView) && <FestiveOfferBanner />}
      {/* Not on checkout, account or admin screens, where it would distract. */}
      {!['checkout', 'order-confirmation', 'account', 'admin'].includes(currentView) && <InstagramBanner />}
      <main id="main-content" className="flex-1">
        {renderView()}
      </main>
      <Footer />
      <CartDrawer />
      <ProductQuickViewModal />
      <CompareTray />
      <CompareModal />
    </div>
  );
};

export default AppContent;
