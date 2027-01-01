import React, { useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import { Eye, Scale, ShieldCheck, ExternalLink, Info } from 'lucide-react';
import { isPrescriptionOnly, RX_SHORT } from '../lib/prescription';
import { resolveOutboundPharmacyLink } from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';

interface ProductCardProps {
  product: Product;
  /** When given, the card shows a "Details" button that opens the quick-look drawer. */
  onOpenDetails?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    navigateTo,
    setQuickViewSlug,
    compareSlugs,
    toggleCompare,
  } = useStore();
  const [selectedVialMg, setSelectedVialMg] = useState<number>(product.defaultVialMg);
  const [compareLimitHit, setCompareLimitHit] = useState(false);

  const brandImage = (product.image && !product.image.includes('unsplash'))
    ? product.image
    : getBrandImage(product.brand, product.name, product.category);

  const selectedOption = product.vialOptions.find(o => o.mg === selectedVialMg) || product.vialOptions[0];
  const isCompared = compareSlugs.includes(product.slug);
  const outbound = resolveOutboundPharmacyLink(product);

  const handleQuickView = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickViewSlug(product.slug);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = toggleCompare(product.slug);
    if (res.limitReached) {
      setCompareLimitHit(true);
      setTimeout(() => setCompareLimitHit(false), 2200);
    }
  };

  const handleCardClick = () => {
    navigateTo('product-detail', { slug: product.slug });
  };

  const altText = product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase())
    ? `${product.brand} ${product.name}`
    : product.name;

  return (
    <article
      onClick={handleCardClick}
      className="group bg-[#FFFFFF] rounded-2xl border border-[#E2DDD3] hover:border-[#184B3C]/60 overflow-hidden transition-all flex flex-col cursor-pointer shadow-sm"
    >
      {/* Media + Status Badges + Quick Actions */}
      <div className="relative aspect-[4/3] bg-[#FAF8F4] border-b border-[#E2DDD3] overflow-hidden">
        <img
          src={brandImage}
          alt={altText}
          width={480}
          height={360}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getBrandImage(product.brand, product.name, product.category);
          }}
        />

        {/* Top-left Informational Directory Badge */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold backdrop-blur-sm bg-[#FAF8F4]/95 text-[#184B3C] border border-[#184B3C]/40">
            Directory Reference
          </span>
        </div>

        {/* Top-right Compare & Quick View Triggers */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCompare}
            aria-pressed={isCompared}
            aria-label={isCompared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
            className={`min-w-[34px] min-h-[34px] px-2 rounded-lg text-[11px] font-bold backdrop-blur-sm border inline-flex items-center gap-1 transition-colors ${
              isCompared
                ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                : 'bg-[#FAF8F4]/85 text-[#16201B] border-[#E2DDD3] hover:border-[#184B3C]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleQuickView}
            aria-label={`Quick view ${product.name}`}
            className="min-w-[34px] min-h-[34px] px-2 rounded-lg bg-[#FAF8F4]/85 text-[#16201B] border border-[#E2DDD3] hover:border-[#184B3C] hover:text-[#184B3C] backdrop-blur-sm inline-flex items-center justify-center transition-colors"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[#6E7B74]">
          <span className="truncate">{product.brand || product.categoryLabel}</span>
          {isPrescriptionOnly(product) && (
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#EF4444]/15 text-[#991B1B] border border-[#EF4444]/35 text-[10px] font-bold">
              ℞ {RX_SHORT}
            </span>
          )}
        </div>

        <h3 className="mt-1 font-black text-base sm:text-lg text-[#16201B] leading-snug group-hover:text-[#184B3C] transition-colors">
          <a
            href={`/products/${product.slug}/`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                e.stopPropagation();
                return;
              }
              e.preventDefault();
            }}
          >
            {product.name}
          </a>
        </h3>

        {/* Standardized Spec Rows */}
        <dl className="mt-3 rounded-xl bg-[#FAF8F4] border border-[#EAE6DD] divide-y divide-[#EAE6DD] text-xs">
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <dt className="text-[#6E7B74]">Reference Spec</dt>
            <dd className="font-bold text-[#16201B] tabular-nums text-right truncate">
              {selectedOption?.label || `${product.defaultVialMg} mg`}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <dt className="text-[#6E7B74]">Unit / Format</dt>
            <dd className="font-semibold text-[#4A5750] text-right truncate">
              {product.format || 'Lyophilized Vial'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <dt className="text-[#6E7B74] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" /> Reference Lot
            </dt>
            <dd className="font-mono text-[#4A5750] text-right truncate">
              {product.batchNumber}
            </dd>
          </div>
        </dl>

        {/* Option Switcher when multiple specs exist */}
        {product.vialOptions.length > 1 && (
          <div
            className="mt-3 flex gap-1.5 flex-wrap"
            onClick={(e) => e.stopPropagation()}
            role="group"
            aria-label="Inspect reference strength"
          >
            {product.vialOptions.map((opt) => (
              <button
                key={opt.mg}
                type="button"
                onClick={() => setSelectedVialMg(opt.mg)}
                aria-pressed={selectedVialMg === opt.mg}
                className={`px-2.5 py-1 text-xs rounded-lg border font-bold tabular-nums transition-colors ${
                  selectedVialMg === opt.mg
                    ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                    : 'bg-[#F3F0EA] text-[#4A5750] border-[#E2DDD3] hover:border-[#184B3C]'
                }`}
              >
                {opt.mg} mg
              </button>
            ))}
          </div>
        )}

        {compareLimitHit && (
          <p className="mt-2 text-[11px] text-[#B45309] bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-lg px-2.5 py-1.5" role="status">
            Compare tray holds max 3 items.
          </p>
        )}

        {/* Directory-Only Notice + Outbound Verification CTA (No Cart / No Checkout) */}
        <div className="mt-auto pt-4 space-y-2">
          <p className="text-[11px] text-[#6E7B74] flex items-center gap-1">
            <Info className="w-3 h-3 text-[#184B3C] shrink-0" aria-hidden="true" />
            <span>Informational listing only · No direct checkout</span>
          </p>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <a
              href={`/products/${product.slug}/`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigateTo('product-detail', { slug: product.slug });
              }}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] text-xs font-bold inline-flex items-center justify-center transition-colors"
            >
              Safety &amp; Info
            </a>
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
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-black inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <span>Verify DDA</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};
