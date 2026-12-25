import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import { isPrescriptionOnly, rxNotice } from '../lib/prescription';
import {
  X,
  ShoppingBag,
  Check,
  ShieldCheck,
  Scale,
  ArrowUpRight,
  Truck,
  FlaskConical,
  Package,
} from 'lucide-react';

export const ProductQuickViewModal: React.FC = () => {
  const {
    products,
    quickViewSlug,
    setQuickViewSlug,
    addToCart,
    navigateTo,
    compareSlugs,
    toggleCompare,
  } = useStore();

  const product = quickViewSlug ? products.find(p => p.slug === quickViewSlug) || null : null;
  const [selectedVialMg, setSelectedVialMg] = useState<number>(product?.defaultVialMg ?? 5);
  const [isAdded, setIsAdded] = useState(false);
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedVialMg(product.defaultVialMg);
      setIsAdded(false);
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

  if (!product) return null;

  const brandImage = (product.image && !product.image.includes('unsplash'))
    ? product.image
    : getBrandImage(product.brand, product.name, product.category);

  const selectedOption = product.vialOptions.find(o => o.mg === selectedVialMg) || product.vialOptions[0];
  const priceInr = selectedOption ? selectedOption.priceInr : product.priceInr;
  const originalPriceInr = selectedOption?.originalPriceInr || product.originalPriceInr;
  const priceNpr = selectedOption?.priceNpr || (product.priceNpr || Math.round(priceInr * 1.6));
  const originalPriceNpr = originalPriceInr ? Math.round(originalPriceInr * 1.6) : undefined;
  const isCompared = compareSlugs.includes(product.slug);

  const handleAdd = () => {
    addToCart(product, selectedVialMg, 1);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1600);
  };

  const handleCompare = () => {
    const res = toggleCompare(product.slug);
    if (res.limitReached) {
      setCompareNotice('Compare tray holds up to 3 items. Remove one to add this product.');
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
            <FlaskConical className="w-4 h-4 text-[#184B3C]" />
            <span>Quick View · {product.categoryLabel}</span>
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
              <span
                className={`absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                  product.inStock
                    ? 'bg-[#FAF8F4]/90 text-[#184B3C] border border-[#184B3C]/40'
                    : 'bg-[#FAF8F4]/90 text-[#991B1B] border border-[#EF4444]/40'
                }`}
              >
                {product.inStock ? 'In Stock' : 'Out of Stock'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E7B74] block">HPLC Purity</span>
                <span className="tabular-nums font-black text-sm text-[#184B3C] mt-0.5 block">{product.purityPercent}% Verified</span>
              </div>
              <div className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E7B74] block">Batch / COA</span>
                <span className="tabular-nums font-mono font-bold text-xs text-[#16201B] mt-0.5 block truncate">{product.batchNumber}</span>
              </div>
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
                  <Package className="w-3 h-3 text-[#184B3C]" /> Unit / Format
                </dt>
                <dd className="font-semibold text-[#16201B] mt-0.5">{product.format || 'Lyophilized Vial'}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#6E7B74] flex items-center gap-1">
                  <Truck className="w-3 h-3 text-[#184B3C]" /> Nepal Dispatch
                </dt>
                <dd className="font-semibold text-[#16201B] mt-0.5 tabular-nums">{product.deliveryTimeline || '10–15 working days'}</dd>
              </div>
            </dl>

            {/* Vial / Dosage Selector */}
            {product.vialOptions.length > 1 && (
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6E7B74] block">
                  Concentration / Option
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.vialOptions.map((opt) => (
                    <button
                      key={opt.mg}
                      type="button"
                      onClick={() => setSelectedVialMg(opt.mg)}
                      aria-pressed={selectedVialMg === opt.mg}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors tabular-nums ${
                        selectedVialMg === opt.mg
                          ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                          : 'bg-[#F3F0EA] text-[#16201B] border-[#E2DDD3] hover:border-[#184B3C]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Price & Primary CTA */}
            <div className="pt-2 border-t border-[#E2DDD3] flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E7B74] block">NPR Price (1:1.60 INR)</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="tabular-nums text-2xl font-black text-[#16201B]">
                    रू {priceNpr.toLocaleString()}
                  </span>
                  {originalPriceNpr && (
                    <span className="tabular-nums text-sm text-[#6E7B74] line-through">
                      रू {originalPriceNpr.toLocaleString()}
                    </span>
                  )}
                </div>
                <span className="tabular-nums text-xs text-[#6E7B74]">₹{priceInr.toLocaleString()} INR</span>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAdd}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                  !product.inStock
                    ? 'bg-[#EAE6DD] text-[#6E7B74] cursor-not-allowed'
                    : isAdded
                    ? 'bg-[#10B981] text-[#FFFFFF]'
                    : 'bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF]'
                }`}
              >
                {isAdded ? <><Check className="w-4 h-4" /> Added to Cart</> : <><ShoppingBag className="w-4 h-4" /> Add to Cart</>}
              </button>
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
                <Scale className="w-3.5 h-3.5" />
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
                <span>Open full specs &amp; COA</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Trust strip */}
        <div className="px-5 py-3 bg-[#FAF8F4] border-t border-[#E2DDD3] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E7B74]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" />
            Scratch-off brand code + independent batch COA
          </span>
          <span>eSewa · Khalti · Bank Transfer (100% Upfront)</span>
        </div>
      </div>
    </div>
  );
};
