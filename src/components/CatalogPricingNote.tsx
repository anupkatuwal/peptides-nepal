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
        className={`border-l-2 border-[#184B3C] bg-[#F3F0EA]/80 rounded-r-xl px-3.5 py-2.5 text-[11px] leading-relaxed text-[#4A5750] space-y-1 ${className}`}
      >
        <p>
          <strong className="text-[#16201B]">Note on prices &amp; stock:</strong> Listed prices aren&rsquo;t always up to date—message us and we&rsquo;ll confirm the exact price and availability. Unlisted items are sometimes available too, and small non-cold-chain products may already be in stock in Nepal. Just ask.
        </p>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <a
            href="https://wa.me/9779808318864?text=Namaste%20Peptides%20Nepal!%20I%20would%20like%20to%20confirm%20current%20price%20and%20Nepal%20stock%20availability."
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#184B3C] hover:underline inline-flex items-center gap-1"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Ask on WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => navigateTo('contact')}
            className="text-[#4A5750] hover:text-[#16201B] underline"
          >
            Inquiry form
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`border-l-2 border-[#184B3C] bg-[#F3F0EA]/70 rounded-r-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="space-y-1 text-xs sm:text-sm text-[#4A5750] leading-relaxed max-w-3xl">
        <p className="font-bold text-[#16201B]">
          A quick note on pricing &amp; Nepal stock
        </p>
        <p>
          Listed prices aren&rsquo;t always up to date—if you want to be certain about anything, just ask and someone on our team will confirm. Even items not listed on the site are sometimes available, and select small non-cold-chain products may already be in stock in Nepal.
        </p>
      </div>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0 text-xs font-semibold">
        <a
          href="https://wa.me/9779808318864?text=Namaste%20Peptides%20Nepal!%20I%20would%20like%20to%20confirm%20current%20pricing%20or%20ask%20about%20stock%20in%20Nepal."
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-lg bg-[#184B3C] hover:bg-[#11382D] text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Ask on WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={() => navigateTo('contact')}
          className="text-[#16201B] hover:text-[#184B3C] underline underline-offset-4 whitespace-nowrap"
        >
          Send inquiry
        </button>
      </div>
    </div>
  );
};
