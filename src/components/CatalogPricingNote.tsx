import React from 'react';
import { Info, MessageSquare } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface CatalogPricingNoteProps {
  compact?: boolean;
  className?: string;
}

export const CatalogPricingNote: React.FC<CatalogPricingNoteProps> = ({
  compact = false,
  className = '',
}) => {
  const { navigateTo } = useStore();

  if (compact) {
    return (
      <div
        className={`rounded-xl bg-[#090D0B] border border-[#273831] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#B4C7BE] space-y-1 ${className}`}
      >
        <p className="flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
          <span>
            <strong className="text-[#F2F7F4]">Prices &amp; stock note:</strong> Listed prices are not always up to date, and offers run from time to time—if you ask, we will confirm the current rate and any offer on it. Items marked <strong className="text-[#F2F7F4]">“Ask for price”</strong> are in stock with no settled rate yet. Unlisted products are sometimes available, and small non-cold-chain items may already be in stock in Nepal. Just ask!
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-3 pl-5 text-[11px] font-bold">
          <a
            href="https://wa.me/9779808318864?text=Namaste%20Peptides%20Nepal!%20I%20would%20like%20to%20confirm%20current%20price%20and%20Nepal%20stock%20availability."
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#34D399] hover:underline inline-flex items-center gap-1"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Ask on WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => navigateTo('contact')}
            className="text-[#B4C7BE] hover:text-[#F2F7F4] underline"
          >
            Inquiry Form
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl bg-[#111815] border border-[#273831] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#F59E0B] flex items-center justify-center shrink-0 mt-0.5">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1 text-xs sm:text-sm text-[#B4C7BE] leading-relaxed">
          <p className="font-bold text-[#F2F7F4]">
            Prices &amp; Availability Notice — Just Ask
          </p>
          <p>
            Listed prices are not always up to date, and offers run from time to time, so the rate you pay may well be lower than the figure shown—someone on our team will confirm the current price and any offer if you ask. Items marked “Ask for price” are in stock with no settled rate yet. Even products not listed on the website are sometimes available, and select small non-cold-chain items may already have stock in Nepal—so just ask.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
        <a
          href="https://wa.me/9779808318864?text=Namaste%20Peptides%20Nepal!%20I%20would%20like%20to%20confirm%20current%20pricing%20or%20ask%20about%20stock%20in%20Nepal."
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] text-xs font-black inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Ask on WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={() => navigateTo('contact')}
          className="px-4 py-2.5 rounded-xl bg-[#16201C] border border-[#273831] hover:border-[#34D399] text-[#F2F7F4] text-xs font-bold transition-colors whitespace-nowrap"
        >
          Send Inquiry
        </button>
      </div>
    </div>
  );
};
