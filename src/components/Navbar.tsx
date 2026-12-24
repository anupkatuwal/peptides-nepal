import React, { useState } from 'react';
import { useContent, type View } from '../context/ContentContext';
import { Menu, X } from 'lucide-react';

// The Peptides Nepal logo (also the Instagram profile picture and trademark).
// Colours and geometry are fixed: do not restyle this with the site palette.
export const BrandMark: React.FC<{ size?: 'md' | 'sm'; className?: string }> = ({ size = 'md', className = '' }) => {
  const box = size === 'md' ? 'w-10 h-10 rounded-xl' : 'w-8 h-8 rounded-lg';
  const icon = size === 'md' ? 'w-7 h-7' : 'w-5 h-5';
  return (
    <span className={`${box} bg-[#3E481D] text-white inline-flex items-center justify-center shrink-0 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 40 40" className={icon}>
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4,32 12,20 17,26 24,10 31,22 36,32" />
        </g>
        <g fill="currentColor">
          <circle cx="4" cy="32" r="2.6" /><circle cx="12" cy="20" r="2.6" /><circle cx="17" cy="26" r="2.6" />
          <circle cx="31" cy="22" r="2.6" /><circle cx="36" cy="32" r="2.6" />
        </g>
        <circle cx="24" cy="10" r="4.5" fill="#DC143C" />
      </svg>
    </span>
  );
};

const LINKS: { view: View; label: string; match: string[] }[] = [
  { view: 'guides', label: 'Guides', match: ['guides', 'guide-detail'] },
  { view: 'quiz', label: 'Myth quiz', match: ['quiz'] },
  { view: 'contact', label: 'Contact', match: ['contact'] },
];

// Pre-rendered pages (built by scripts/build-learn.mjs) that the app links to
// as real URLs rather than hash routes, so crawlers and readers share the same
// address.
const PAGE_LINKS: { href: string; label: string }[] = [
  { href: '/steroids/', label: 'Steroid safety' },
  { href: '/posts/', label: 'Posts' },
];

export const Navbar: React.FC = () => {
  const { currentView, navigateTo } = useContent();
  const [open, setOpen] = useState(false);

  const go = (view: View) => {
    navigateTo(view);
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F2F5F3]/92 backdrop-blur-md border-b border-[#CBD5CF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <button onClick={() => go('home')} className="flex items-center gap-3 shrink-0" aria-label="Peptides Nepal home">
          <BrandMark />
          <span className="text-left">
            <span className="block font-bold text-lg text-[#0E2A23] tracking-tight leading-none">Peptides Nepal</span>
            <span className="hidden sm:block text-[11px] font-medium text-[#4B635A] tracking-wider uppercase mt-1">Peptide science, with sources</span>
          </span>
        </button>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
          {LINKS.map(l => {
            const active = l.match.includes(currentView);
            return (
              <button
                key={l.view}
                onClick={() => go(l.view)}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-2 text-[15px] rounded-md transition-colors ${
                  active ? 'text-[#0E2A23] font-semibold underline decoration-2 underline-offset-[10px] decoration-[#2152B8]' : 'text-[#3F574D] hover:text-[#0E2A23]'
                }`}
              >
                {l.label}
              </button>
            );
          })}
          {PAGE_LINKS.map(l => (
            <a
              key={l.href}
              href={l.href}
              className="px-3 py-2 text-[15px] rounded-md text-[#3F574D] hover:text-[#0E2A23]"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setOpen(!open)}
            className="lg:hidden p-2.5 rounded-full text-[#0E2A23] hover:bg-[#E4EBE7]"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-[#CBD5CF] bg-[#F2F5F3] px-4 py-3" aria-label="Mobile">
          {LINKS.map(l => (
            <button
              key={l.view}
              onClick={() => go(l.view)}
              className={`block w-full text-left px-2 py-3 text-lg border-b border-[#E4EBE7] last:border-0 ${
                l.match.includes(currentView) ? 'font-semibold text-[#0E2A23]' : 'text-[#3F574D]'
              }`}
            >
              {l.label}
            </button>
          ))}
          {PAGE_LINKS.map(l => (
            <a
              key={l.href}
              href={l.href}
              className="block w-full text-left px-2 py-3 text-lg border-b border-[#E4EBE7] last:border-0 text-[#3F574D]"
            >
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
};
