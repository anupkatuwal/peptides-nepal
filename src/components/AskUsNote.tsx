import React from 'react';
import { MessageCircle } from 'lucide-react';
import { SOCIAL_PROFILES } from '../lib/socialUtm';
import { WHATSAPP_NUMBER } from '../lib/storePolicy';
import { trackGA4Event } from '../lib/analytics';

interface AskUsNoteProps {
  compact?: boolean;
  contextLabel?: string;
  className?: string;
}

const WHATSAPP_HELP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Namaste Peptides Nepal! I could not find what I was looking for on the website — could you help look it up?'
)}`;

/**
 * Friendly "Can't find what you're looking for? Just ask." prompt pointing
 * visitors to WhatsApp, Instagram DM, Facebook, and TikTok while staying
 * aligned with the Informational Pharmacy Directory policy.
 */
export const AskUsNote: React.FC<AskUsNoteProps> = ({
  compact = false,
  contextLabel = 'directory',
  className = '',
}) => {
  const channels = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: WHATSAPP_HELP_URL,
      primary: true,
    },
    {
      id: 'instagram',
      label: 'Instagram DM',
      href: SOCIAL_PROFILES.instagram.url,
      primary: false,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: SOCIAL_PROFILES.facebook.url,
      primary: false,
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      href: SOCIAL_PROFILES.tiktok.url,
      primary: false,
    },
  ];

  return (
    <aside
      aria-label="Ask us if you cannot find something"
      className={`rounded-2xl bg-[#FFFFFF] border border-[#184B3C]/30 ${
        compact ? 'p-4 space-y-2.5' : 'p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#184B3C]/12 text-[#184B3C] flex items-center justify-center shrink-0 mt-0.5">
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-black text-[#16201B]">
            Can&rsquo;t find what you&rsquo;re looking for? Just ask.
          </p>
          <p className="text-xs text-[#4A5750] leading-relaxed max-w-2xl">
            Looking for a specific compound guide, directory reference, Nepal city info, or anything else not listed yet? Send us a direct message on WhatsApp, Instagram, Facebook, or TikTok and we&rsquo;ll look it up for you.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {channels.map((ch) => (
          <a
            key={ch.id}
            href={ch.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackGA4Event('ask_us_channel_click', {
                channel: ch.id,
                context: contextLabel,
                page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
              })
            }
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              ch.primary
                ? 'bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF]'
                : 'bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] hover:text-[#184B3C]'
            }`}
          >
            {ch.label}
          </a>
        ))}
      </div>
    </aside>
  );
};
