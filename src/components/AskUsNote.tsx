import React from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SOCIAL_PROFILES } from '../lib/socialUtm';
import { WHATSAPP_NUMBER } from '../lib/storePolicy';
import { trackGA4Event } from '../lib/analytics';

interface AskUsNoteProps {
  compact?: boolean;
  contextLabel?: string;
  className?: string;
}

export const WHATSAPP_HELP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Namaste Peptides Nepal! I have a question / am looking for something — could you help?'
)}`;

/**
 * Clearly visible "Looking for anything or have any questions? Just ask." card
 * pointing visitors to the in-page website message form, WhatsApp, Instagram DM,
 * Facebook, and TikTok.
 */
export const AskUsNote: React.FC<AskUsNoteProps> = ({
  compact = false,
  contextLabel = 'directory',
  className = '',
}) => {
  const { navigateTo } = useStore();

  const socialChannels = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: WHATSAPP_HELP_URL,
      accent: 'bg-[#1F8A5B] hover:bg-[#176E48] text-[#FFFFFF]',
    },
    {
      id: 'instagram',
      label: 'Instagram DM',
      href: SOCIAL_PROFILES.instagram.url,
      accent: 'bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] hover:text-[#184B3C]',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: SOCIAL_PROFILES.facebook.url,
      accent: 'bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] hover:text-[#184B3C]',
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      href: SOCIAL_PROFILES.tiktok.url,
      accent: 'bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] hover:text-[#184B3C]',
    },
  ];

  return (
    <aside
      aria-label="Ask us any question or message us"
      className={`rounded-2xl bg-[#FFFFFF] border-2 border-[#184B3C]/35 shadow-xs ${
        compact ? 'p-4 space-y-3' : 'p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#184B3C] text-[#FFFFFF] flex items-center justify-center shrink-0 mt-0.5">
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-black text-[#16201B]">
            Looking for anything or have any questions? Just ask.
          </p>
          <p className="text-xs text-[#4A5750] leading-relaxed max-w-2xl">
            Whether you&rsquo;re looking for something not listed yet, have a question, or want to share a topic or story—send us a message right here on the website, or message us anywhere on WhatsApp, Instagram DM, Facebook, or TikTok. We&rsquo;ll look into it for you.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href="/#contact"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            trackGA4Event('ask_us_channel_click', {
              channel: 'website_form',
              context: contextLabel,
              page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
            });
            navigateTo('contact');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] whitespace-nowrap transition-colors"
        >
          <Send className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Message on Website</span>
        </a>
        {socialChannels.map((ch) => (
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
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${ch.accent}`}
          >
            {ch.label}
          </a>
        ))}
      </div>
    </aside>
  );
};

/**
 * Always-visible site-wide prompt strip below the navbar so every visitor
 * immediately sees they can ask any question on the website or via WhatsApp/social.
 */
export const AskUsTopBar: React.FC = () => {
  const { navigateTo } = useStore();

  return (
    <div className="bg-[#184B3C] text-[#FFFFFF] border-b border-[#11382D]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="flex items-center gap-2 leading-snug">
          <MessageCircle className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
          <span>
            <strong>Looking for anything or have any questions?</strong> Send us a message right here on the website, or reach us on WhatsApp, Instagram, Facebook, or TikTok.
          </span>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/#contact"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              trackGA4Event('ask_us_channel_click', { channel: 'website_form', context: 'top_bar' });
              navigateTo('contact');
            }}
            className="px-3 py-1 rounded-lg bg-[#FFFFFF] text-[#184B3C] hover:bg-[#F3F0EA] font-black transition-colors whitespace-nowrap"
          >
            Ask on Website
          </a>
          <a
            href={WHATSAPP_HELP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackGA4Event('ask_us_channel_click', { channel: 'whatsapp', context: 'top_bar' })}
            className="px-3 py-1 rounded-lg bg-[#11382D] border border-[#34D399]/50 hover:bg-[#0D2B22] text-[#FFFFFF] font-bold transition-colors whitespace-nowrap"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};

/**
 * Floating bottom-right quick-ask action button so visitors on any page can
 * open the website message form in one tap.
 */
export const FloatingAskButton: React.FC = () => {
  const { navigateTo } = useStore();

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2">
      <a
        href="/#contact"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          trackGA4Event('ask_us_channel_click', { channel: 'website_form', context: 'floating_button' });
          navigateTo('contact');
        }}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-black shadow-lg border border-[#34D399]/40 transition-transform hover:scale-[1.02]"
        aria-label="Ask us a question on the website"
      >
        <MessageCircle className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
        <span>Ask Us Anything</span>
      </a>
    </div>
  );
};
