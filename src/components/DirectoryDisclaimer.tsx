import React from 'react';
import { ShieldAlert, ExternalLink } from 'lucide-react';
import { DIRECTORY_DISCLAIMER, OFFICIAL_VERIFICATION_LINKS } from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';

interface DirectoryDisclaimerProps {
  compact?: boolean;
  className?: string;
}

/**
 * Persistent Informational Pharmacy Directory compliance notice rendered on every
 * directory, listing, and localized hub page.
 */
export const DirectoryDisclaimer: React.FC<DirectoryDisclaimerProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <aside
      role="note"
      aria-label="Informational Pharmacy Directory compliance notice"
      className={`rounded-2xl border border-[#184B3C]/35 bg-[#F3F0EA] text-[#16201B] ${
        compact ? 'p-3.5 space-y-2' : 'p-4 sm:p-5 space-y-3'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#184B3C] text-[#FFFFFF] flex items-center justify-center shrink-0 mt-0.5">
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs sm:text-sm font-black tracking-tight text-[#16201B]">
            {DIRECTORY_DISCLAIMER.heading}
          </p>
          <p className="text-xs text-[#4A5750] leading-relaxed">
            {compact ? DIRECTORY_DISCLAIMER.shortBody : DIRECTORY_DISCLAIMER.body}
          </p>
          {!compact && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {DIRECTORY_DISCLAIMER.alignmentBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#CBD5CF] text-[10px] font-bold text-[#184B3C]"
                >
                  {badge}
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-bold">
            {OFFICIAL_VERIFICATION_LINKS.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel={link.rel}
                onClick={() =>
                  trackOutboundDirectoryClick({
                    destinationUrl: link.url,
                    label: link.label,
                    sourceName: link.sourceName,
                    listingCategory: 'regulatory_verification',
                    isSponsored: link.isSponsored,
                    isOfficialRegulator: link.isOfficialRegulator,
                  })
                }
                className="inline-flex items-center gap-1 text-[#184B3C] hover:underline underline-offset-4"
              >
                <span>{link.sourceName}</span>
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
