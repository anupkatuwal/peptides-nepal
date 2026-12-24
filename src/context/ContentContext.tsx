import React, { createContext, useContext, useEffect, useState } from 'react';
import type { GuideItem, QuizQuestion } from '../types';
import education from '../data/education.json';

const GUIDES = education.guides as GuideItem[];
const QUIZ = education.quiz as QuizQuestion[];

// The views the app renders. Each one has a crawlable pre-rendered page built
// by scripts/build-learn.mjs; these hash routes are the in-app equivalents.
export type View = 'home' | 'guides' | 'guide-detail' | 'quiz' | 'contact';

const VIEWS: View[] = ['home', 'guides', 'guide-detail', 'quiz', 'contact'];

interface ContentContextType {
  guides: GuideItem[];
  quizQuestions: QuizQuestion[];
  currentView: View;
  selectedGuideId: string | null;
  navigateTo: (view: View, params?: { id?: string }) => void;
}

const ContentContext = createContext<ContentContextType | undefined>(undefined);

export const ContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentView] = useState<View>('home');
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);

  const navigateTo: ContentContextType['navigateTo'] = (view, params) => {
    setCurrentView(view);
    setSelectedGuideId(params?.id ?? null);
    if (typeof window === 'undefined') return;
    const target = params?.id ? `/#guide/${params.id}` : view !== 'home' ? `/#${view}` : '/';
    if (window.location.pathname + window.location.hash !== target) history.pushState(null, '', target);
    window.scrollTo({ top: 0 });
  };

  // Hash routing, so a shared /#guides link opens the right view.
  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      const guide = hash.match(/^guide\/(.+)$/);
      if (guide) {
        setCurrentView('guide-detail');
        setSelectedGuideId(decodeURIComponent(guide[1]));
      } else if ((VIEWS as string[]).includes(hash)) {
        setCurrentView(hash as View);
        setSelectedGuideId(null);
      } else {
        setCurrentView('home');
        setSelectedGuideId(null);
      }
    };
    apply();
    window.addEventListener('popstate', apply);
    window.addEventListener('hashchange', apply);
    return () => {
      window.removeEventListener('popstate', apply);
      window.removeEventListener('hashchange', apply);
    };
  }, []);

  return (
    <ContentContext.Provider value={{ guides: GUIDES, quizQuestions: QUIZ, currentView, selectedGuideId, navigateTo }}>
      {children}
    </ContentContext.Provider>
  );
};

export const useContent = (): ContentContextType => {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used inside ContentProvider');
  return ctx;
};
