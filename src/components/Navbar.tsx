import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ShoppingBag, Menu, X, User, Scale } from 'lucide-react';

// The Peptides Nepal logo (also the Instagram profile picture and trademark).
// Colours and geometry are fixed: do not restyle this with the site palette.
export const BrandMark: React.FC<{ size?: 'md' | 'sm'; className?: string }> = ({ size = 'md', className = '' }) => {
  const box = size === 'md' ? 'w-10 h-10 rounded-xl' : 'w-8 h-8 rounded-lg';
  const icon = size === 'md' ? 'w-7 h-7' : 'w-5 h-5';
  return (
    <span className={`${box} bg-[#3E481D] text-white inline-flex items-center justify-center shrink-0 ring-1 ring-white/15 ${className}`} aria-hidden="true">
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

const LINKS: { view: string; label: string; href: string; match: string[] }[] = [
  { view: 'shop', label: 'Shop', href: '/shop/', match: ['shop', 'product-detail'] },
  { view: 'guides', label: 'Guides', href: '/guides/', match: ['guides', 'guide-detail'] },
  { view: 'lab-results', label: 'Lab COA', href: '/#lab-results', match: ['lab-results'] },
  { view: 'quiz', label: 'Myth Quiz', href: '/myth-or-fact/', match: ['quiz'] },
  { view: 'calculator', label: 'Calculator', href: '/#calculator', match: ['calculator'] },
  { view: 'contact', label: 'Contact', href: '/#contact', match: ['contact', 'support'] },
];

export const Navbar: React.FC = () => {
  const {
    cartCount,
    cartSubtotalNpr,
    setIsCartOpen,
    currentView,
    navigateTo,
    currentUser,
    switchUserRole,
    compareSlugs,
    setIsCompareOpen,
  } = useStore();
  const [open, setOpen] = useState(false);

  const go = (view: string) => {
    navigateTo(view);
    setOpen(false);
  };

  const handleLinkClick = (view: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go(view);
  };

  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 bg-[#090D0B]/92 backdrop-blur-md border-b border-[#273831]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        <a href="/" onClick={handleLinkClick('home')} className="flex items-center gap-3 shrink-0 group" aria-label="Peptides Nepal home">
          <BrandMark />
          <span className="text-left">
            <span className="block font-black text-base sm:text-lg text-[#F2F7F4] tracking-tight leading-none group-hover:text-[#34D399] transition-colors">
              Peptides Nepal
            </span>
            <span className="hidden sm:block text-[10px] font-bold text-[#849D92] tracking-[0.14em] uppercase mt-1">
              anabolicsnepal.store · HPLC Verified
            </span>
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
          {LINKS.map(l => {
            const active = l.match.includes(currentView);
            return (
              <a
                key={l.view}
                href={l.href}
                onClick={handleLinkClick(l.view)}
                aria-current={active ? 'page' : undefined}
                className={`px-3.5 py-2 text-sm rounded-lg transition-colors font-semibold ${
                  active
                    ? 'bg-[#16201C] text-[#34D399] ring-1 ring-[#34D399]/35'
                    : 'text-[#B4C7BE] hover:text-[#F2F7F4] hover:bg-[#111815]'
                }`}
              >
                {l.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <button
              onClick={() => go('admin')}
              className="hidden sm:inline-flex items-center px-3 py-2 text-xs font-bold text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-lg hover:bg-[#F59E0B]/20 transition-colors"
            >
              Admin
            </button>
          )}

          {compareSlugs.length > 0 && (
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] rounded-xl bg-[#16201C] border border-[#34D399]/40 text-[#34D399] text-xs font-bold hover:bg-[#1C2823] transition-colors"
              aria-label={`Compare ${compareSlugs.length} selected products`}
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Compare</span>
              <span className="tabular-nums px-1.5 py-0.5 rounded-md bg-[#34D399] text-[#04150F] text-[11px] font-black leading-none">
                {compareSlugs.length}
              </span>
            </button>
          )}

          <button
            onClick={() => go('account')}
            className="min-w-[40px] min-h-[40px] p-2 rounded-xl text-[#B4C7BE] hover:text-[#F2F7F4] hover:bg-[#16201C] transition-colors flex items-center justify-center"
            aria-label="Your account and orders"
          >
            <User className="w-5 h-5" />
          </button>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 px-3 sm:px-3.5 min-h-[40px] rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-bold text-xs sm:text-sm transition-colors shadow-sm"
            aria-label={`Open cart drawer, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline tabular-nums">
              {cartCount > 0 ? `रू ${cartSubtotalNpr.toLocaleString()}` : 'Cart'}
            </span>
            <span className="tabular-nums min-w-[20px] h-5 px-1.5 rounded-md bg-[#04150F] text-[#34D399] text-[11px] font-black flex items-center justify-center">
              {cartCount}
            </span>
          </button>

          <button
            onClick={() => setOpen(!open)}
            className="lg:hidden min-w-[42px] min-h-[42px] p-2 rounded-xl text-[#F2F7F4] bg-[#111815] border border-[#273831] hover:bg-[#16201C] flex items-center justify-center"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-[#273831] bg-[#0D1310] px-4 py-3 space-y-1" aria-label="Mobile">
          {LINKS.map(l => {
            const active = l.match.includes(currentView);
            return (
              <a
                key={l.view}
                href={l.href}
                onClick={handleLinkClick(l.view)}
                className={`flex items-center justify-between w-full px-3.5 min-h-[46px] rounded-xl text-base transition-colors ${
                  active
                    ? 'bg-[#16201C] font-bold text-[#34D399] border border-[#34D399]/30'
                    : 'text-[#B4C7BE] hover:bg-[#111815] hover:text-[#F2F7F4]'
                }`}
              >
                <span>{l.label}</span>
                {active && <span className="w-2 h-2 rounded-full bg-[#34D399]" />}
              </a>
            );
          })}
          {isAdmin && (
            <div className="flex gap-3 pt-3 border-t border-[#273831] mt-2">
              <button onClick={() => go('admin')} className="px-3.5 py-2.5 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] text-sm font-bold">
                Admin dashboard
              </button>
              <button
                onClick={() => { switchUserRole('customer'); setOpen(false); }}
                className="px-3.5 py-2.5 rounded-lg bg-[#16201C] text-[#B4C7BE] text-sm font-semibold"
              >
                Sign out admin
              </button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};
