import React, { useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import { ShoppingBag, Check, Eye, Scale, ShieldCheck, MessageCircle } from 'lucide-react';
import { isPrescriptionOnly, RX_SHORT } from '../lib/prescription';
import { productCode, stockLabel, stockLevel, storageNote } from '../lib/catalogGroups';
import { ASK_PRICE_LABEL, PRICE_NOTE_SHORT, askPriceUrl } from '../lib/storePolicy';

interface ProductCardProps {
  product: Product;
  /** When given, the card shows a "Details" button that opens the quick-look drawer. */
  onOpenDetails?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    addToCart,
    navigateTo,
    setQuickViewSlug,
    compareSlugs,
    toggleCompare,
  } = useStore();
  const [selectedVialMg, setSelectedVialMg] = useState<number>(product.defaultVialMg);
  const [isAdded, setIsAdded] = useState(false);
  const [compareLimitHit, setCompareLimitHit] = useState(false);

  const brandImage = (product.image && !product.image.includes('unsplash'))
    ? product.image
    : getBrandImage(product.brand, product.name, product.category);

  const selectedOption = product.vialOptions.find(o => o.mg === selectedVialMg) || product.vialOptions[0];
  const priceInr = selectedOption ? selectedOption.priceInr : product.priceInr;
  const originalPriceInr = selectedOption?.originalPriceInr || product.originalPriceInr;
  const priceNpr = selectedOption?.priceNpr || (product.priceNpr || Math.round(priceInr * 1.6));
  const originalPriceNpr = originalPriceInr ? Math.round(originalPriceInr * 1.6) : undefined;
  const isCompared = compareSlugs.includes(product.slug);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product.inStock) return;
    if (product.priceOnRequest) {
      window.open(askPriceUrl(product.name), '_blank', 'noopener,noreferrer');
      return;
    }
    addToCart(product, selectedVialMg, 1);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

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

        {/* Top-left Stock & Offer Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-bold backdrop-blur-sm ${
              product.inStock
                ? 'bg-[#FAF8F4]/90 text-[#184B3C] border border-[#184B3C]/40'
                : 'bg-[#FAF8F4]/90 text-[#991B1B] border border-[#EF4444]/40'
            }`}
          >
            {product.inStock ? 'In Stock' : 'Out of Stock'}
          </span>
          {product.activeOffer && (
            <span className="px-2 py-0.5 rounded-md bg-[#F59E0B] text-[#FAF8F4] text-[11px] font-black">
              {product.activeOffer}
            </span>
          )}
        </div>

        {/* Top-right Compare & Quick View Triggers */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCompare}
            aria-pressed={isCompared}
            aria-label={isCompared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
            title={isCompared ? 'Remove from compare' : 'Compare (up to 3)'}
            className={`min-w-[34px] min-h-[34px] px-2 rounded-lg text-[11px] font-bold backdrop-blur-sm border inline-flex items-center gap-1 transition-colors ${
              isCompared
                ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                : 'bg-[#FAF8F4]/85 text-[#16201B] border-[#E2DDD3] hover:border-[#184B3C]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleQuickView}
            aria-label={`Quick view ${product.name}`}
            title="Quick view"
            className="min-w-[34px] min-h-[34px] px-2 rounded-lg bg-[#FAF8F4]/85 text-[#16201B] border border-[#E2DDD3] hover:border-[#184B3C] hover:text-[#184B3C] backdrop-blur-sm inline-flex items-center justify-center transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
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
          {/* Real crawlable link for middle-click, sharing, and search engines */}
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

        {/* Standardized Spec Rows (Concentration/Dosage, Unit Size, COA/Lab Status) */}
        <dl className="mt-3 rounded-xl bg-[#FAF8F4] border border-[#EAE6DD] divide-y divide-[#EAE6DD] text-xs">
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <dt className="text-[#6E7B74]">Dosage / Option</dt>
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
              <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" /> COA / Purity
            </dt>
            <dd className="font-bold text-[#184B3C] tabular-nums text-right truncate">
              {product.purityPercent}% · <span className="font-mono text-[#4A5750] font-normal">{product.batchNumber}</span>
            </dd>
          </div>
        </dl>

        {/* Option Switcher when multiple vial sizes exist */}
        {product.vialOptions.length > 1 && (
          <div
            className="mt-3 flex gap-1.5 flex-wrap"
            onClick={(e) => e.stopPropagation()}
            role="group"
            aria-label="Choose concentration"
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

        {/* Price + Single Primary Action Button */}
        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <div>
            {product.priceOnRequest ? (
              <span className="text-xl font-black text-[#16201B]">{ASK_PRICE_LABEL}</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="tabular-nums text-xl font-black text-[#16201B]">
                  रू {priceNpr.toLocaleString()}
                </span>
                {originalPriceNpr && (
                  <span className="tabular-nums text-xs text-[#6E7B74] line-through">
                    रू {originalPriceNpr.toLocaleString()}
                  </span>
                )}
              </div>
            )}
            <span className="text-[11px] text-[#6E7B74] block">{PRICE_NOTE_SHORT}</span>
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAddToCart}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition-colors shrink-0 ${
              !product.inStock
                ? 'bg-[#EAE6DD] text-[#6E7B74] cursor-not-allowed'
                : isAdded
                ? 'bg-[#10B981] text-[#FFFFFF]'
                : 'bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF]'
            }`}
          >
            {product.priceOnRequest ? (
              <><MessageCircle className="w-4 h-4" /> {ASK_PRICE_LABEL}</>
            ) : isAdded ? (
              <><Check className="w-4 h-4" /> Added</>
            ) : !product.inStock ? (
              <span>Out of Stock</span>
            ) : (
              <><ShoppingBag className="w-4 h-4" /> Add to Cart</>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
