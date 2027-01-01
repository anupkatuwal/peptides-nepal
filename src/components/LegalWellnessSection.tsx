import React from 'react';
import { Leaf, CheckCircle2 } from 'lucide-react';
import { LEGAL_WELLNESS_DISCLAIMER, LEGAL_WELLNESS_SUPPLEMENTS } from '../lib/directoryConfig';

/**
 * Clearly separated non-prescription Legal Wellness Supplements section
 * (protein, creatine, vitamins, electrolytes) with structure/function wording only.
 */
export const LegalWellnessSection: React.FC = () => {
  return (
    <section
      id="wellness-supplements"
      aria-labelledby="wellness-supplements-heading"
      className="mt-10 pt-8 border-t-2 border-dashed border-[#C9C2B5] space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#184B3C]">
            <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
            Separated Non-Prescription Nutrition Section
          </span>
          <h2 id="wellness-supplements-heading" className="mt-1 text-2xl sm:text-3xl font-black text-[#16201B]">
            Legal Wellness Supplements (General Nutrition Only)
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#4A5750] max-w-[68ch]">
            Everyday dietary nutrition essentials—protein, creatine, vitamins, and electrolytes—are kept strictly separate
            from our Informational Pharmacy Directory and harm-reduction guides. Descriptions below use structure/function
            wording only.
          </p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E3F2EA] border border-[#9FD0B7] text-[#14603F] text-[11px] font-bold self-start md:self-auto">
          Non-Prescription · Dietary Nutrition
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {LEGAL_WELLNESS_SUPPLEMENTS.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#F3F0EA] border border-[#E2DDD3] text-[10px] font-bold uppercase tracking-wider text-[#184B3C]">
                {item.category}
              </span>
              <h3 className="text-sm font-black text-[#16201B] leading-snug">{item.name}</h3>
              <p className="text-xs text-[#4A5750] leading-relaxed">{item.structureFunctionStatement}</p>
            </div>

            <div className="pt-3 border-t border-[#EAE6DD] space-y-1.5 text-[11px] text-[#4A5750]">
              <p>
                <strong className="text-[#16201B]">Common form:</strong> {item.typicalFormat}
              </p>
              <p className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#184B3C] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item.qualityCheckTip}</span>
              </p>
            </div>
          </article>
        ))}
      </div>

      <p role="note" className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] px-4 py-3 text-[11px] text-[#4A5750] leading-relaxed">
        {LEGAL_WELLNESS_DISCLAIMER}
      </p>
    </section>
  );
};
