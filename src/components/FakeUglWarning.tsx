import React from 'react';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { FAKE_UGL_WARNING, OFFICIAL_VERIFICATION_LINKS } from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';

interface FakeUglWarningProps {
  compact?: boolean;
  className?: string;
}

/**
 * Visible counterfeit and underground-lab (UGL) risk warning placed adjacent to
 * outbound pharmacy/regulator links.
 */
export const FakeUglWarning: React.FC<FakeUglWarningProps> = ({
  compact = false,
  className = '',
}) => {
  const whoLink = OFFICIAL_VERIFICATION_LINKS[1];

  return (
    <section
      aria-label="Counterfeit and underground lab warning"
      className={`rounded-2xl border border-[#C2362B]/40 bg-[#FDF2F2] text-[#7A1F17] ${
        compact ? 'p-3.5 space-y-2' : 'p-4 sm:p-5 space-y-3'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#C2362B] text-[#FFFFFF] flex items-center justify-center shrink-0 mt-0.5">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 min-w-0">
          <h3 className="text-xs sm:text-sm font-black tracking-tight text-[#7A1F17]">
            {FAKE_UGL_WARNING.heading}
          </h3>
          <p className="text-xs leading-relaxed text-[#7A1F17]/90">
            {FAKE_UGL_WARNING.summary}
          </p>
        </div>
      </div>

      {!compact && (
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
          {FAKE_UGL_WARNING.risks.map((risk) => (
            <li
              key={risk.label}
              className="rounded-xl bg-[#FFFFFF] border border-[#C2362B]/25 p-3 space-y-1"
            >
              <strong className="block text-[#7A1F17] font-bold">{risk.label}</strong>
              <p className="text-[11px] text-[#4A5750] leading-relaxed">{risk.detail}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
        <p className="font-semibold text-[#7A1F17]">{FAKE_UGL_WARNING.actionNote}</p>
        {whoLink && (
          <a
            href={whoLink.url}
            target="_blank"
            rel={whoLink.rel}
            onClick={() =>
              trackOutboundDirectoryClick({
                destinationUrl: whoLink.url,
                label: whoLink.label,
                sourceName: whoLink.sourceName,
                listingCategory: 'fake_ugl_warning',
                isSponsored: false,
                isOfficialRegulator: true,
              })
            }
            className="inline-flex items-center gap-1 font-bold text-[#7A1F17] underline underline-offset-4 hover:text-[#4A110C]"
          >
            <span>WHO Counterfeit Medicine Alert</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
};
