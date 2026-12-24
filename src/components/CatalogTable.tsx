import React from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ShoppingBag, Thermometer, FileCheck2, MessageCircle } from 'lucide-react';
import { ASK_PRICE_LABEL, askPriceUrl } from '../lib/storePolicy';
import { isPrescriptionOnly } from '../lib/prescription';
import { productCode, stockLabel, stockLevel, storageNote } from '../lib/catalogGroups';

interface CatalogTableProps {
  products: Product[];
  onOpenDetails: (product: Product) => void;
}

const DOT: Record<string, string> = {
  in: 'bg-[#1F8A5B]',
  low: 'bg-amber-500',
  out: 'bg-[#9FB2A8]',
};

/**
 * Dense comparison view of the same catalogue the grid shows. On narrow screens
 * it falls back to stacked rows, so it stays readable without a sideways scroll.
 */
export const CatalogTable: React.FC<CatalogTableProps> = ({ products, onOpenDetails }) => {
  const { addToCart } = useStore();

  return (
    <div className="bg-white rounded-2xl border border-[#CBD5CF] overflow-hidden">
      {/* Column headings: desktop only */}
      <div className="hidden lg:grid grid-cols-[minmax(0,2.4fr)_1fr_1fr_1.1fr_0.9fr_auto] gap-3 px-4 py-2.5 bg-[#F7F9F8] border-b border-[#CBD5CF] text-[11px] font-black uppercase tracking-wider text-[#4B635A]">
        <span>Product</span>
        <span>Code / CAS</span>
        <span>Form</span>
        <span>Storage</span>
        <span>Stock</span>
        <span className="text-right">Price</span>
      </div>

      <ul className="divide-y divide-[#E4EBE7]">
        {products.map(product => {
          const code = productCode(product);
          const level = stockLevel(product);
          const priceNpr = product.priceNpr ?? Math.round(product.priceInr * 1.6);

          return (
            <li
              key={product.id}
              className="grid grid-cols-1 lg:grid-cols-[minmax(0,2.4fr)_1fr_1fr_1.1fr_0.9fr_auto] gap-2 lg:gap-3 px-4 py-3 items-center hover:bg-[#F7F9F8] transition-colors"
            >
              {/* Product */}
              <div className="min-w-0">
                <button
                  onClick={() => onOpenDetails(product)}
                  className="text-left font-bold text-sm text-[#0E2A23] hover:underline underline-offset-4"
                >
                  {product.name}
                </button>
                <p className="text-[11px] text-[#4B635A] truncate">
                  {product.brand ? `${product.brand} · ` : ''}
                  <span className="inline-flex items-center gap-0.5">
                    <FileCheck2 className="w-3 h-3 text-[#1F8A5B]" />
                    {product.purityPercent}% HPLC
                  </span>
                  {product.coaUrl ? ' · COA on file' : ''}
                  {isPrescriptionOnly(product) ? ' · ℞' : ''}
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
                <Thermometer className="w-3 h-3 mt-0.5 shrink-0 text-[#4B635A]" />
                <span className="truncate" title={storageNote(product)}>
                  {storageNote(product)}
                </span>
              </div>

              {/* Stock */}
              <div className="text-[11px] lg:text-xs text-[#3F574D] flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${DOT[level]}`} />
                {stockLabel(product)}
              </div>

              {/* Price and actions */}
              <div className="flex items-center justify-between lg:justify-end gap-3 pt-1 lg:pt-0">
                <div className="text-right">
                  <div className="font-extrabold text-sm text-[#0E2A23] whitespace-nowrap">
                    {product.priceOnRequest ? ASK_PRICE_LABEL : `रू ${priceNpr.toLocaleString()}`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onOpenDetails(product)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[#CBD5CF] text-[#0E2A23] hover:bg-white whitespace-nowrap"
                  >
                    Details
                  </button>
                  {product.priceOnRequest ? (
                    <a
                      href={askPriceUrl(product.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ask for the price of ${product.name}`}
                      className="p-2 rounded-lg bg-[#0E2A23] text-white hover:bg-[#12352C]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                  <button
                    onClick={() => addToCart(product, product.defaultVialMg, 1)}
                    disabled={level === 'out'}
                    aria-label={`Add ${product.name} to cart`}
                    className={`p-2 rounded-lg ${
                      level === 'out'
                        ? 'bg-[#E4EBE7] text-[#9FB2A8] cursor-not-allowed'
                        : 'bg-[#0E2A23] text-white hover:bg-[#12352C]'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
