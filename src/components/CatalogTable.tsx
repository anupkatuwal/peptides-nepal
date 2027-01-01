import React from 'react';
import { Product } from '../types';
import { Thermometer, FileCheck2, ExternalLink } from 'lucide-react';
import { isPrescriptionOnly } from '../lib/prescription';
import { productCode, storageNote } from '../lib/catalogGroups';
import { resolveOutboundPharmacyLink } from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';

interface CatalogTableProps {
  products: Product[];
  onOpenDetails: (product: Product) => void;
}

/**
 * Dense comparison view of the Informational Pharmacy Directory.
 * No direct cart or checkout buttons are rendered for prescription medications or peptides.
 */
export const CatalogTable: React.FC<CatalogTableProps> = ({ products, onOpenDetails }) => {
  return (
    <div className="bg-white rounded-2xl border border-[#CBD5CF] overflow-hidden">
      {/* Column headings: desktop only */}
      <div className="hidden lg:grid grid-cols-[minmax(0,2.4fr)_1fr_1fr_1.1fr_1fr_auto] gap-3 px-4 py-2.5 bg-[#F7F9F8] border-b border-[#CBD5CF] text-[11px] font-black uppercase tracking-wider text-[#4B635A]">
        <span>Directory Entry</span>
        <span>Code / CAS</span>
        <span>Form</span>
        <span>Storage Context</span>
        <span>Status</span>
        <span className="text-right">Verification</span>
      </div>

      <ul className="divide-y divide-[#E4EBE7]">
        {products.map(product => {
          const code = productCode(product);
          const outbound = resolveOutboundPharmacyLink(product);

          return (
            <li
              key={product.id}
              className="grid grid-cols-1 lg:grid-cols-[minmax(0,2.4fr)_1fr_1fr_1.1fr_1fr_auto] gap-2 lg:gap-3 px-4 py-3 items-center hover:bg-[#F7F9F8] transition-colors"
            >
              {/* Directory Entry */}
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onOpenDetails(product)}
                  className="text-left font-bold text-sm text-[#0E2A23] hover:underline underline-offset-4"
                >
                  {product.name}
                </button>
                <p className="text-[11px] text-[#4B635A] truncate">
                  {product.brand ? `${product.brand} · ` : ''}
                  <span className="inline-flex items-center gap-0.5">
                    <FileCheck2 className="w-3 h-3 text-[#1F8A5B]" aria-hidden="true" />
                    Reference Lot {product.batchNumber}
                  </span>
                  {isPrescriptionOnly(product) ? ' · ℞ Prescription Only' : ''}
                </p>
              </div>

              {/* Code */}
              <div className="text-[11px] lg:text-xs">
                <span className="lg:hidden text-[#4B635A] font-semibold">{code.label}: </span>
                <span className="font-mono text-[#0E2A23]">{code.value}</span>
              </div>

              {/* Form */}
              <div className="text-[11px] lg:text-xs text-[#3F574D] truncate">
                <span className="lg:hidden text-[#4B635A] font-semibold">Form: </span>
                {product.format || '—'}
              </div>

              {/* Storage */}
              <div className="text-[11px] lg:text-xs text-[#3F574D] flex items-start gap-1 min-w-0">
                <Thermometer className="w-3 h-3 mt-0.5 shrink-0 text-[#4B635A]" aria-hidden="true" />
                <span className="truncate">{storageNote(product)}</span>
              </div>

              {/* Directory Status */}
              <div className="text-[11px] lg:text-xs text-[#3F574D] font-semibold">
                {isPrescriptionOnly(product) ? 'Rx · Directory Only' : 'Reference · No Cart'}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between lg:justify-end gap-2 pt-1 lg:pt-0">
                <button
                  type="button"
                  onClick={() => onOpenDetails(product)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[#CBD5CF] text-[#0E2A23] hover:bg-white whitespace-nowrap"
                >
                  Details
                </button>
                <a
                  href={outbound.url}
                  target="_blank"
                  rel={outbound.rel}
                  onClick={() =>
                    trackOutboundDirectoryClick({
                      destinationUrl: outbound.url,
                      label: outbound.label,
                      sourceName: outbound.sourceName,
                      listingSlug: product.slug,
                      listingCategory: product.category,
                      isSponsored: outbound.isSponsored,
                      isOfficialRegulator: outbound.isOfficialRegulator,
                    })
                  }
                  aria-label={`Verify licensed pharmacy status for ${product.name}`}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#0E2A23] text-white hover:bg-[#12352C] inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Verify DDA</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
