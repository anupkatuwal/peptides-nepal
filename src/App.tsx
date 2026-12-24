import React from 'react';
import { useContent } from './context/ContentContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { InstagramBanner } from './components/InstagramBanner';

import { HomePage } from './pages/HomePage';
import { GuidesPage } from './pages/GuidesPage';
import { QuizPage } from './pages/QuizPage';
import { ContactPage } from './pages/ContactPage';

export const AppContent: React.FC = () => {
  const { currentView } = useContent();

  const renderView = () => {
    switch (currentView) {
      case 'guides':
      case 'guide-detail':
        return <GuidesPage />;
      case 'quiz':
        return <QuizPage />;
      case 'contact':
        return <ContactPage />;
      case 'home':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F5F3] text-[#10241E] selection:bg-[#B9C7BF] selection:text-[#0A1F19]">
      <Navbar />
      <InstagramBanner />
      <main className="flex-1">{renderView()}</main>
      <Footer />
    </div>
  );
};

export default AppContent;
