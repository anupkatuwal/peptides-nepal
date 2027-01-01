import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import { isPrescriptionOnly, rxNotice } from '../lib/prescription';
import { resolveOutboundPharmacyLink } from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';
import { FakeUglWarning } from './FakeUglWarning';
import {
  X,
  ShieldCheck,
  Scale,
  ArrowUpRight,
  FlaskConical,
  Package,
  ExternalLink,
} from 'lucide-react';

export const ProductQuickViewModal: React.FC = () => {
  const {
    products,
    isApprovedMember,
    quickViewSlug,
    setQuickViewSlug,
    navigateTo,
    compareSlugs,
    toggleCompare,
  } = useStore();

  const product = isApprovedMember && quickViewSlug ? products.find(p => p.slug === quickViewSlug) || null : null;
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    if (product) {
      setCompareNotice('');
    }
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickViewSlug(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, setQuickViewSlug]);

  if (!isApprovedMember || !product) return null;

  const brandImage = (product.image && !product.image.includes('unsplash'))
    ? product.image
    : getBrandImage(product.brand, product.name, product.category);

  const isCompared = compareSlugs.includes(product.slug);
  const outbound = resolveOutboundPharmacyLink(product);

  const handleCompare = () => {
    const res = toggleCompare(product.slug);
    if (res.limitReached) {
      setCompareNotice('Compare tray holds up to 3 items. Remove one to add this entry.');
    } else {
      setCompareNotice('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={() => setQuickViewSlug(null)}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFFFF] border border-[#E2DDD3] shadow-2xl text-[#16201B]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E2DDD3]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6E7B74] uppercase tracking-wider">
            <FlaskConical className="w-4 h-4 text-[#184B3C]" aria-hidden="true" />
            <span>Directory Quick View · {product.categoryLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuickViewSlug(null)}
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] text-[#4A5750] hover:text-[#16201B] hover:border-[#C9C2B5] flex items-center justify-center"
            aria-label="Close quick view"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Media */}
          <div className="md:col-span-5 space-y-3">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#FAF8F4] border border-[#E2DDD3]">
              <img
                src={brandImage}
                alt={product.name}
                width={480}
                height={360}
                decoding="async"
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#FAF8F4]/95 text-[#184B3C] border border-[#184B3C]/40">
                Informational Directory
              </span>
            </div>

            <div className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] p-3 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E7B74] block">Reference Lot</span>
              <span className="tabular-nums font-mono font-bold text-xs text-[#16201B] mt-0.5 block truncate">{product.batchNumber}</span>
            </div>
          </div>

          {/* Info */}
          <div className="md:col-span-7 flex flex-col space-y-4">
            <div>
              {product.brand && (
                <span className="text-xs font-bold uppercase tracking-wider text-[#184B3C]">{product.brand}</span>
              )}
              <h2 id="quick-view-title" className="text-2xl font-black text-[#16201B] leading-tight mt-0.5">
                {product.name}
              </h2>
              <p className="text-xs text-[#6E7B74] mt-1">{product.scientificName}</p>
            </div>

            {isPrescriptionOnly(product) && (
              <p role="note" className="text-xs text-[#991B1B] bg-[#EF4444]/10 border border-[#EF4444]/35 rounded-xl p-3">
                <strong>℞ </strong>{rxNotice(product)}
              </p>
            )}

            <p className="text-sm text-[#4A5750] leading-relaxed">{product.shortDesc}</p>

            {/* Spec summary row */}
            <dl className="grid grid-cols-2 gap-2.5 text-xs bg-[#FAF8F4] border border-[#E2DDD3] rounded-2xl p-3.5">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#6E7B74] flex items-center gap-1">
                  <Package className="w-3 h-3 text-[#184B3C]" aria-hidden="true" /> Unit / Format
                </dt>
                <dd className="font-semibold text-[#16201B] mt-0.5">{product.format || 'Lyophilized Vial'}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#6E7B74] flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#184B3C]" aria-hidden="true" /> Access Policy
                </dt>
                <dd className="font-semibold text-[#16201B] mt-0.5">Directory Only · No Cart</dd>
              </div>
            </dl>

            {/* Outbound Verification CTA */}
            <div className="pt-2 border-t border-[#E2DDD3] space-y-2.5">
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
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] transition-colors"
              >
                <span>{outbound.label}</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              <FakeUglWarning compact />
            </div>

            {compareNotice && (
              <p className="text-xs text-[#B45309] bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-lg px-3 py-2" role="status">
                {compareNotice}
              </p>
            )}

            {/* Secondary Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleCompare}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  isCompared
                    ? 'bg-[#184B3C]/15 text-[#184B3C] border-[#184B3C]/50'
                    : 'bg-[#F3F0EA] text-[#4A5750] border-[#E2DDD3] hover:border-[#C9C2B5] hover:text-[#16201B]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isCompared ? 'In Compare Tray' : 'Compare Specs'}</span>
              </button>

              <a
                href={`/products/${product.slug}/`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  setQuickViewSlug(null);
                  navigateTo('product-detail', { slug: product.slug });
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#184B3C] hover:underline underline-offset-4 px-2 py-2"
              >
                <span>Open full directory entry</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Compliance strip */}
        <div className="px-5 py-3 bg-[#FAF8F4] border-t border-[#E2DDD3] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E7B74]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />
            Informational Pharmacy Directory · DDA, FDA &amp; WHO Public Guidance
          </span>
          <span>No Direct Checkout for Rx or Peptides</span>
        </div>
      </div>
    </div>
  );
};
