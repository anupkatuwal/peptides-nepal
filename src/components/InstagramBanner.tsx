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
    <div className="bg-[#FFFFFF] text-[#4A5750] border-b border-[#E2DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-3 text-xs">
        <InstagramGlyph className="w-4 h-4 shrink-0 text-[#184B3C]" />
        <p className="flex-1 leading-snug">
          <span className="text-[#16201B] font-semibold">Research updates every other day</span> with PubMed sources &amp; WADA checks.
        </p>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EAE6DD] border border-[#C9C2B5] text-[#16201B] font-semibold hover:border-[#184B3C] hover:text-[#184B3C] transition-colors"
        >
          @peptidesnepal
        </a>
        <button
          type="button"
          onClick={close}
          className="shrink-0 p-1 rounded-lg text-[#6E7B74] hover:text-[#16201B] hover:bg-[#EAE6DD] transition-colors"
          aria-label="Close Instagram banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
