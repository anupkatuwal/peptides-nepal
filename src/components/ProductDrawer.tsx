import React, { useEffect, useRef } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import {
  X,
  Thermometer,
  FileCheck2,
  Hash,
  FlaskConical,
  ExternalLink,
} from 'lucide-react';
import { isPrescriptionOnly, rxNotice } from '../lib/prescription';
import { productCode, storageTemp } from '../lib/catalogGroups';
import { resolveOutboundPharmacyLink } from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';
import { DirectoryDisclaimer } from './DirectoryDisclaimer';
import { FakeUglWarning } from './FakeUglWarning';

interface ProductDrawerProps {
  product: Product | null;
  onClose: () => void;
}

/**
 * Slide-over panel showing reference metadata, storage context, and outbound
 * DDA/licensed pharmacy verification links (no direct cart/checkout).
 */
export const ProductDrawer: React.FC<ProductDrawerProps> = ({ product, onClose }) => {
  const { navigateTo, isApprovedMember } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (product && isApprovedMember) {
      closeRef.current?.focus();
    }
  }, [product, isApprovedMember]);

  // Escape closes, and the page behind does not scroll while the panel is open.
  useEffect(() => {
    if (!product || !isApprovedMember) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [product, isApprovedMember, onClose]);

  if (!isApprovedMember || !product) return null;

  const code = productCode(product);
  const outbound = resolveOutboundPharmacyLink(product);
  const image =
    product.image && !product.image.includes('unsplash')
      ? product.image
      : getBrandImage(product.brand, product.name, product.category);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} directory details`}
        className="relative w-full sm:max-w-md bg-white h-full overflow-y-auto shadow-2xl border-l border-[#CBD5CF] flex flex-col"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#CBD5CF] px-5 py-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#4B635A]">
              {product.brand ? `${product.brand} · ` : ''}
              {product.categoryLabel}
            </p>
            <h2 className="font-black text-[#0E2A23] text-lg leading-snug truncate">
              {product.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="w-9 h-9 shrink-0 rounded-full border border-[#CBD5CF] flex items-center justify-center text-[#0E2A23] hover:bg-[#F2F5F3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 flex-1">
          <DirectoryDisclaimer compact />

          <img
            src={image}
            alt={product.name}
            width={640}
            height={480}
            loading="lazy"
            decoding="async"
            className="w-full aspect-[4/3] object-cover rounded-2xl border border-[#E4EBE7] bg-[#F7F9F8]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#9FD0B7] bg-[#E3F2EA] text-[#14603F]">
              Informational Directory Only
            </span>
            {product.format && (
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#CBD5CF] bg-[#F2F5F3] text-[#0E2A23]">
                {product.format}
              </span>
            )}
          </div>

          <p className="text-sm text-[#3F574D] leading-relaxed">{product.shortDesc}</p>

          {/* Identification */}
          <section className="rounded-2xl border border-[#CBD5CF] divide-y divide-[#E4EBE7] overflow-hidden">
            <Row icon={<Hash className="w-4 h-4" />} label="Reference Lot" value={product.batchNumber} mono />
            {product.casNumber && (
              <Row icon={<FlaskConical className="w-4 h-4" />} label="CAS number" value={product.casNumber} mono />
            )}
            {code.label === 'Batch' && !product.casNumber && (
              <Row
                icon={<FlaskConical className="w-4 h-4" />}
                label="CAS number"
                value="Not published for this listing"
              />
            )}
            {product.molecularFormula && (
              <Row label="Molecular formula" value={product.molecularFormula} mono />
            )}
            {product.molecularWeight && <Row label="Molecular weight" value={product.molecularWeight} />}
            {product.scientificName && <Row label="Scientific name" value={product.scientificName} />}
          </section>

          {/* Storage */}
          <section className="rounded-2xl border border-[#CBD5CF] overflow-hidden">
            <h3 className="px-4 py-2.5 bg-[#F7F9F8] border-b border-[#E4EBE7] text-xs font-black uppercase tracking-wider text-[#0E2A23] flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5" /> Storage Context
            </h3>
            <div className="divide-y divide-[#E4EBE7]">
              <Row label="Storage temperature" value={storageTemp(product)} strong />
              <Row label="Reference notes" value={product.storageInstructions || 'Keep sealed, away from light.'} />
            </div>
          </section>

          {isPrescriptionOnly(product) && (
            <p className="text-xs text-[#C2362B] border border-[#C2362B] rounded-xl p-3 leading-relaxed">
              <strong>℞</strong> {rxNotice(product)}
            </p>
          )}

          <FakeUglWarning compact />

          {product.coaUrl && (
            <a
              href={product.coaUrl}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E2A23] underline underline-offset-4"
            >
              <FileCheck2 className="w-3.5 h-3.5" /> View analytical reference for lot {product.batchNumber}
            </a>
          )}
        </div>

        {/* Footer: full directory entry + outbound verification */}
        <div className="sticky bottom-0 bg-white border-t border-[#CBD5CF] p-5 space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigateTo('product-detail', { slug: product.slug });
              }}
              className="flex-1 px-3 py-2.5 rounded-lg text-xs font-bold border border-[#CBD5CF] text-[#0E2A23] hover:bg-[#F2F5F3] inline-flex items-center justify-center gap-1"
            >
              Full Directory Entry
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
              className="flex-1 px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 bg-[#0E2A23] text-white hover:bg-[#12352C] transition-colors"
            >
              <span>Verify DDA</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
          <p className="text-[10px] text-[#6E7B74] text-center">
            No direct checkout · Outbound links carry rel=&quot;{outbound.rel}&quot;
          </p>
        </div>
      </aside>
    </div>
  );
};

const Row: React.FC<{
  label: string;
  value: string;
  icon?: React.ReactNode;
  mono?: boolean;
  strong?: boolean;
}> = ({ label, value, icon, mono, strong }) => (
  <div className="px-4 py-2.5 flex items-start justify-between gap-4 text-xs">
    <span className="text-[#4B635A] font-semibold whitespace-nowrap flex items-center gap-1.5">
      {icon}
      {label}
    </span>
    <span
      className={`text-right text-[#0E2A23] ${mono ? 'font-mono' : ''} ${
        strong ? 'font-black' : 'font-medium'
      }`}
    >
      {value}
    </span>
  </div>
);
