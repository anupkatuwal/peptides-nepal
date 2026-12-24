import React, { useState } from 'react';
import { X } from 'lucide-react';

const INSTAGRAM_URL = 'https://www.instagram.com/peptidesnepal/';
const DISMISS_KEY = 'pn_ig_banner_dismissed';

const InstagramGlyph: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

// Slim "follow us" strip under the navbar. Visitors can close it; it stays closed
// for the rest of their visit.
export const InstagramBanner: React.FC = () => {
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (hidden) return null;

  const close = () => {
    setHidden(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // private mode: just hide for now
    }
  };

  return (
    <div className="bg-[#111815] text-[#B4C7BE] border-b border-[#273831]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-3 text-xs">
        <InstagramGlyph className="w-4 h-4 shrink-0 text-[#34D399]" />
        <p className="flex-1 leading-snug">
          <span className="text-[#F2F7F4] font-semibold">Research updates every other day</span> with PubMed sources &amp; WADA checks.
        </p>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1C2823] border border-[#395147] text-[#F2F7F4] font-semibold hover:border-[#34D399] hover:text-[#34D399] transition-colors"
        >
          @peptidesnepal
        </a>
        <button
          type="button"
          onClick={close}
          className="shrink-0 p-1 rounded-lg text-[#849D92] hover:text-[#F2F7F4] hover:bg-[#1C2823] transition-colors"
          aria-label="Close Instagram banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
