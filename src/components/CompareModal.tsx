import React, { useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import { isPrescriptionOnly } from '../lib/prescription';
import { X, Scale, ShoppingBag, Trash2, ShieldCheck, ArrowUpRight } from 'lucide-react';

export const CompareModal: React.FC = () => {
  const {
    products,
    compareSlugs,
    isCompareOpen,
    setIsCompareOpen,
    removeFromCompare,
    clearCompare,
    addToCart,
    navigateTo,
  } = useStore();

  useEffect(() => {
    if (!isCompareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCompareOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCompareOpen, setIsCompareOpen]);

  if (!isCompareOpen) return null;

  const items = compareSlugs
    .map(slug => products.find(p => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const nprOf = (p: (typeof items)[number]) => p.priceNpr || Math.round(p.priceInr * 1.6);
  const lowestNpr = items.length > 1 ? Math.min(...items.map(nprOf)) : null;
  const highestPurity = items.length > 1 ? Math.max(...items.map(p => p.purityPercent)) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={() => setIsCompareOpen(false)}
    >
      <div
        className="w-full sm:max-w-5xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#FFFFFF] border border-[#E2DDD3] shadow-2xl text-[#16201B] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#F3F0EA] border-b border-[#E2DDD3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-[#184B3C]" />
            <div>
              <h2 id="compare-modal-title" className="text-base sm:text-lg font-black text-[#16201B]">
                Side-by-Side Comparison ({items.length}/3)
              </h2>
              <p className="text-xs text-[#6E7B74]">Compare NPR pricing, HPLC purity, format, and stock status</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#991B1B] hover:bg-[#EF4444]/15 transition-colors"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCompareOpen(false)}
              className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] text-[#4A5750] hover:text-[#16201B] flex items-center justify-center"
              aria-label="Close comparison"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-5">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm font-bold text-[#16201B]">No products selected for comparison.</p>
              <p className="text-xs text-[#6E7B74]">Tap &ldquo;Compare&rdquo; on up to 3 catalog cards to inspect specs side-by-side.</p>
              <button
                type="button"
                onClick={() => { setIsCompareOpen(false); navigateTo('shop'); }}
                className="px-4 py-2.5 rounded-xl bg-[#184B3C] text-[#FFFFFF] text-xs font-black"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2DDD3]">
                    <th className="w-36 py-3 pr-3 text-[11px] font-bold uppercase tracking-wider text-[#6E7B74] align-top">
                      Specification
                    </th>
                    {items.map(p => {
                      const img = (p.image && !p.image.includes('unsplash'))
                        ? p.image
                        : getBrandImage(p.brand, p.name, p.category);
                      return (
                        <th key={p.slug} className="py-3 px-3 align-top min-w-[180px]">
                          <div className="space-y-2.5">
                            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#FAF8F4] border border-[#E2DDD3]">
                              <img src={img} alt={p.name} width={240} height={180} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => removeFromCompare(p.slug)}
                                className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#FAF8F4]/85 text-[#4A5750] hover:text-[#991B1B] border border-[#E2DDD3]"
                                aria-label={`Remove ${p.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div>
                              {p.brand && <span className="text-[10px] font-bold uppercase tracking-wider text-[#184B3C] block">{p.brand}</span>}
                              <span className="text-sm font-black text-[#16201B] leading-snug block">{p.name}</span>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE6DD]">
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Price (NPR)</td>
                    {items.map(p => {
                      const price = nprOf(p);
                      const isBest = lowestNpr !== null && price === lowestNpr;
                      return (
                        <td key={p.slug} className="py-3 px-3">
                          <span className={`tabular-nums text-base font-black block ${isBest ? 'text-[#184B3C]' : 'text-[#16201B]'}`}>
                            रू {price.toLocaleString()}
                          </span>
                          <span className="tabular-nums text-[11px] text-[#6E7B74]">₹{p.priceInr.toLocaleString()} INR</span>
                          {isBest && <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#184B3C]/15 text-[#184B3C]">Lowest</span>}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">HPLC Purity</td>
                    {items.map(p => {
                      const isBest = highestPurity !== null && p.purityPercent === highestPurity;
                      return (
                        <td key={p.slug} className="py-3 px-3">
                          <span className={`tabular-nums font-bold inline-flex items-center gap-1 ${isBest ? 'text-[#184B3C]' : 'text-[#16201B]'}`}>
                            <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" />
                            {p.purityPercent}%
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Batch / COA</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-3 px-3 font-mono text-[#4A5750] tabular-nums">{p.batchNumber}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Category</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-3 px-3 text-[#4A5750]">{p.categoryLabel}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Unit / Format</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-3 px-3 text-[#16201B] font-semibold">{p.format || 'Lyophilized Vial'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Options / Size</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-3 px-3 text-[#4A5750] tabular-nums">
                        {p.vialOptions.map(o => o.label).join(' · ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Availability</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-md font-bold ${p.inStock ? 'bg-[#10B981]/15 text-[#184B3C]' : 'bg-[#EF4444]/15 text-[#991B1B]'}`}>
                          {p.inStock ? 'In Stock' : 'Out of Stock'}
                        </span>
                        {isPrescriptionOnly(p) && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#EF4444]/15 text-[#991B1B] font-bold">℞ Rx</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-bold text-[#6E7B74]">Nepal Dispatch</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-3 px-3 text-[#4A5750] tabular-nums">{p.deliveryTimeline || '10–15 working days'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-4 pr-3 font-bold text-[#6E7B74]">Action</td>
                    {items.map(p => (
                      <td key={p.slug} className="py-4 px-3 space-y-2">
                        <button
                          type="button"
                          disabled={!p.inStock}
                          onClick={() => {
                            addToCart(p, p.defaultVialMg, 1);
                            setIsCompareOpen(false);
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-[#184B3C] hover:bg-[#11382D] disabled:bg-[#EAE6DD] disabled:text-[#6E7B74] text-[#FFFFFF] font-black flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCompareOpen(false);
                            navigateTo('product-detail', { slug: p.slug });
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] hover:border-[#184B3C] text-[#4A5750] hover:text-[#16201B] font-semibold flex items-center justify-center gap-1 transition-colors"
                        >
                          <span>Full Specs</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
