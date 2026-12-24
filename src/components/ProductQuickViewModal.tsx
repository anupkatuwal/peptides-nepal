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
        className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#111815] border border-[#273831] shadow-2xl text-[#F2F7F4]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#111815]/95 backdrop-blur-md border-b border-[#273831]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#849D92] uppercase tracking-wider">
            <FlaskConical className="w-4 h-4 text-[#34D399]" />
            <span>Quick View · {product.categoryLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => setQuickViewSlug(null)}
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#16201C] border border-[#273831] text-[#B4C7BE] hover:text-[#F2F7F4] hover:border-[#395147] flex items-center justify-center"
            aria-label="Close quick view"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Media */}
          <div className="md:col-span-5 space-y-3">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#090D0B] border border-[#273831]">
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
                    ? 'bg-[#090D0B]/90 text-[#34D399] border border-[#34D399]/40'
                    : 'bg-[#090D0B]/90 text-[#FCA5A5] border border-[#EF4444]/40'
                }`}
              >
                {product.inStock ? 'In Stock' : 'Out of Stock'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-[#090D0B] border border-[#273831] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#849D92] block">HPLC Purity</span>
                <span className="tabular-nums font-black text-sm text-[#34D399] mt-0.5 block">{product.purityPercent}% Verified</span>
              </div>
              <div className="rounded-xl bg-[#090D0B] border border-[#273831] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#849D92] block">Batch / COA</span>
                <span className="tabular-nums font-mono font-bold text-xs text-[#F2F7F4] mt-0.5 block truncate">{product.batchNumber}</span>
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="md:col-span-7 flex flex-col space-y-4">
            <div>
              {product.brand && (
                <span className="text-xs font-bold uppercase tracking-wider text-[#34D399]">{product.brand}</span>
              )}
              <h2 id="quick-view-title" className="text-2xl font-black text-[#F2F7F4] leading-tight mt-0.5">
                {product.name}
              </h2>
              <p className="text-xs text-[#849D92] mt-1">{product.scientificName}</p>
            </div>

            {isPrescriptionOnly(product) && (
              <p role="note" className="text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/35 rounded-xl p-3">
                <strong>℞ </strong>{rxNotice(product)}
              </p>
            )}

            <p className="text-sm text-[#B4C7BE] leading-relaxed">{product.shortDesc}</p>

            {/* Spec summary row */}
            <dl className="grid grid-cols-2 gap-2.5 text-xs bg-[#090D0B] border border-[#273831] rounded-2xl p-3.5">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#849D92] flex items-center gap-1">
                  <Package className="w-3 h-3 text-[#34D399]" /> Unit / Format
                </dt>
                <dd className="font-semibold text-[#F2F7F4] mt-0.5">{product.format || 'Lyophilized Vial'}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#849D92] flex items-center gap-1">
                  <Truck className="w-3 h-3 text-[#34D399]" /> Nepal Dispatch
                </dt>
                <dd className="font-semibold text-[#F2F7F4] mt-0.5 tabular-nums">{product.deliveryTimeline || '10–15 working days'}</dd>
              </div>
            </dl>

            {/* Vial / Dosage Selector */}
            {product.vialOptions.length > 1 && (
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#849D92] block">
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
                          ? 'bg-[#34D399] text-[#04150F] border-[#34D399]'
                          : 'bg-[#16201C] text-[#F2F7F4] border-[#273831] hover:border-[#34D399]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Price & Primary CTA */}
            <div className="pt-2 border-t border-[#273831] flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#849D92] block">NPR Price (1:1.60 INR)</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="tabular-nums text-2xl font-black text-[#F2F7F4]">
                    रू {priceNpr.toLocaleString()}
                  </span>
                  {originalPriceNpr && (
                    <span className="tabular-nums text-sm text-[#849D92] line-through">
                      रू {originalPriceNpr.toLocaleString()}
                    </span>
                  )}
                </div>
                <span className="tabular-nums text-xs text-[#849D92]">₹{priceInr.toLocaleString()} INR</span>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAdd}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                  !product.inStock
                    ? 'bg-[#1C2823] text-[#849D92] cursor-not-allowed'
                    : isAdded
                    ? 'bg-[#10B981] text-[#04150F]'
                    : 'bg-[#34D399] hover:bg-[#24B883] text-[#04150F]'
                }`}
              >
                {isAdded ? <><Check className="w-4 h-4" /> Added to Cart</> : <><ShoppingBag className="w-4 h-4" /> Add to Cart</>}
              </button>
            </div>

            {compareNotice && (
              <p className="text-xs text-[#FBBF24] bg-[#F59E0B]/10 border border-[#F59E0B]/30 rounded-lg px-3 py-2" role="status">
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
                    ? 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/50'
                    : 'bg-[#16201C] text-[#B4C7BE] border-[#273831] hover:border-[#395147] hover:text-[#F2F7F4]'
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
                className="inline-flex items-center gap-1 text-xs font-bold text-[#34D399] hover:underline underline-offset-4 px-2 py-2"
              >
                <span>Open full specs &amp; COA</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Trust strip */}
        <div className="px-5 py-3 bg-[#090D0B] border-t border-[#273831] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#849D92]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
            Scratch-off brand code + independent batch COA
          </span>
          <span>eSewa · Khalti · Bank Transfer (100% Upfront)</span>
        </div>
      </div>
    </div>
  );
};
