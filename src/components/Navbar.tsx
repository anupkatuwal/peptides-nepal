import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ShoppingBag, Menu, X, User, Scale, Lock } from 'lucide-react';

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

const LINKS: { view: string; label: string; href: string; match: string[]; membersOnly?: boolean }[] = [
  { view: 'shop', label: 'Members Catalog', href: '/shop/', match: ['shop', 'product-detail'], membersOnly: true },
  { view: 'locations', label: 'Locations', href: '/locations/', match: ['locations'] },
  { view: 'guides', label: 'Guides', href: '/guides/', match: ['guides', 'guide-detail'] },
  { view: 'lab-results', label: 'Lab COA', href: '/#lab-results', match: ['lab-results'] },
  { view: 'quiz', label: 'Myth Quiz', href: '/myth-or-fact/', match: ['quiz'] },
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
    isApprovedMember,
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
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/92 backdrop-blur-md border-b border-[#E2DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        <a href="/" onClick={handleLinkClick('home')} className="flex items-center gap-3 shrink-0 group" aria-label="Peptides Nepal home">
          <BrandMark />
          <span className="text-left">
            <span className="block font-black text-base sm:text-lg text-[#16201B] tracking-tight leading-none group-hover:text-[#184B3C] transition-colors">
              Peptides Nepal
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-[#6E7B74] tracking-wide mt-0.5">
              Informational Directory · Nepal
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
                className={`px-3.5 py-2 text-sm rounded-lg transition-colors inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#EAE6DD] text-[#184B3C] font-bold'
                    : 'text-[#4A5750] font-medium hover:text-[#16201B] hover:bg-[#F3F0EA]'
                }`}
              >
                {l.membersOnly && !isApprovedMember && <Lock className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />}
                <span>{l.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => go('admin')}
              className="hidden sm:inline-flex items-center px-3 py-2 text-xs font-bold text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-lg hover:bg-[#F59E0B]/20 transition-colors"
            >
              Admin
            </button>
          )}

          {isApprovedMember && compareSlugs.length > 0 && (
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] rounded-xl bg-[#F3F0EA] border border-[#184B3C]/40 text-[#184B3C] text-xs font-bold hover:bg-[#EAE6DD] transition-colors"
              aria-label={`Compare ${compareSlugs.length} selected directory entries`}
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Compare</span>
              <span className="tabular-nums px-1.5 py-0.5 rounded-md bg-[#184B3C] text-[#FFFFFF] text-[11px] font-black leading-none">
                {compareSlugs.length}
              </span>
            </button>
          )}

          {!currentUser ? (
            <button
              type="button"
              onClick={() => go('account')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[40px] rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-bold transition-colors"
            >
              <User className="w-4 h-4 shrink-0" />
              <span>Register / Sign In</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go('account')}
              className="min-w-[40px] min-h-[40px] p-2 rounded-xl text-[#4A5750] hover:text-[#16201B] hover:bg-[#F3F0EA] transition-colors flex items-center justify-center"
              aria-label="Your account"
            >
              <User className="w-5 h-5" />
            </button>
          )}

          {isApprovedMember && cartCount > 0 && (
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-3 sm:px-3.5 min-h-[40px] rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-bold text-xs sm:text-sm transition-colors shadow-sm"
              aria-label={`Open wellness cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline tabular-nums">
                रू {cartSubtotalNpr.toLocaleString()}
              </span>
              <span className="tabular-nums min-w-[20px] h-5 px-1.5 rounded-md bg-[#FFFFFF] text-[#184B3C] text-[11px] font-black flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="lg:hidden min-w-[42px] min-h-[42px] p-2 rounded-xl text-[#16201B] bg-[#FFFFFF] border border-[#E2DDD3] hover:bg-[#F3F0EA] flex items-center justify-center"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="lg:hidden border-t border-[#E2DDD3] bg-[#F3F0EA] px-4 py-3 space-y-1" aria-label="Mobile">
          {LINKS.map(l => {
            const active = l.match.includes(currentView);
            return (
              <a
                key={l.view}
                href={l.href}
                onClick={handleLinkClick(l.view)}
                className={`flex items-center justify-between w-full px-3.5 min-h-[46px] rounded-xl text-base transition-colors ${
                  active
                    ? 'bg-[#F3F0EA] font-bold text-[#184B3C] border border-[#184B3C]/30'
                    : 'text-[#4A5750] hover:bg-[#FFFFFF] hover:text-[#16201B]'
                }`}
              >
                <span>{l.label}</span>
                {active && <span className="w-2 h-2 rounded-full bg-[#184B3C]" />}
              </a>
            );
          })}
          {isAdmin && (
            <div className="flex gap-3 pt-3 border-t border-[#E2DDD3] mt-2">
              <button onClick={() => go('admin')} className="px-3.5 py-2.5 rounded-lg bg-[#F59E0B]/15 text-[#F59E0B] text-sm font-bold">
                Admin dashboard
              </button>
              <button
                onClick={() => { switchUserRole('customer'); setOpen(false); }}
                className="px-3.5 py-2.5 rounded-lg bg-[#F3F0EA] text-[#4A5750] text-sm font-semibold"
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
