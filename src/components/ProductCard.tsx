import React, { useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import { ShoppingBag, Check, Thermometer, FileCheck2, MessageCircle } from 'lucide-react';
import { isPrescriptionOnly, RX_SHORT } from '../lib/prescription';
import { productCode, stockLabel, stockLevel, storageNote } from '../lib/catalogGroups';
import { ASK_PRICE_LABEL, PRICE_NOTE_SHORT, askPriceUrl } from '../lib/storePolicy';

interface ProductCardProps {
  product: Product;
  /** When given, the card shows a "Details" button that opens the quick-look drawer. */
  onOpenDetails?: (product: Product) => void;
}

const STOCK_STYLES: Record<string, string> = {
  in: 'bg-[#E3F2EA] text-[#14603F] border-[#9FD0B7]',
  low: 'bg-amber-50 text-amber-900 border-amber-300',
  out: 'bg-[#F2F5F3] text-[#6F877C] border-[#CBD5CF]',
};

export const ProductCard: React.FC<ProductCardProps> = ({ product, onOpenDetails }) => {
  const { addToCart, navigateTo } = useStore();
  const [selectedVialMg, setSelectedVialMg] = useState<number>(product.defaultVialMg);
  const [isAdded, setIsAdded] = useState(false);

  const brandImage = (product.image && !product.image.includes('unsplash'))
    ? product.image
    : getBrandImage(product.brand, product.name, product.category);

  const selectedOption = product.vialOptions.find(o => o.mg === selectedVialMg) || product.vialOptions[0];
  const priceInr = selectedOption ? selectedOption.priceInr : product.priceInr;
  const originalPriceInr = selectedOption?.originalPriceInr || product.originalPriceInr;
  const priceNpr = selectedOption?.priceNpr || (product.priceNpr || Math.round(priceInr * 1.6));
  const originalPriceNpr = selectedOption?.originalPriceNpr || (product.originalPriceNpr || (originalPriceInr ? Math.round(originalPriceInr * 1.6) : undefined));

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, selectedVialMg, 1);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  const handleCardClick = () => {
    navigateTo('product-detail', { slug: product.slug });
  };

  const code = productCode(product);
  const level = stockLevel(product);

  return (
    <article
      onClick={handleCardClick}
      className="group bg-white rounded-xl border border-[#CBD5CF] overflow-hidden hover:border-[#0E2A23] transition-colors flex flex-col cursor-pointer"
    >
      <div className="relative aspect-[4/3] bg-[#F7F9F8] border-b border-[#E4EBE7] overflow-hidden">
        <img
          src={brandImage}
          alt={`${product.brand ? product.brand + ' ' : ''}${product.name}`}
          className="w-full h-full object-cover"
          width={600}
          height={450}
          loading="lazy"
          decoding="async"
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getBrandImage(product.brand, product.name, product.category);
          }}
        />
        {product.activeOffer && (
          <span className="absolute top-3 left-3 px-2 py-1 rounded-md bg-[#C2362B] text-white text-xs font-semibold">
            {product.activeOffer}
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <p className="text-[13px] text-[#4B635A]">
          {product.brand ? `${product.brand}, ` : ''}{product.categoryLabel.toLowerCase()}
        </p>
        <h3 className="mt-1 font-bold text-lg text-[#0E2A23] leading-snug group-hover:underline underline-offset-4">
          {/* A real link so the product can be opened in a new tab, shared, and crawled.
              A plain click is left to the card's own handler. */}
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
        {isPrescriptionOnly(product) && (
          <p className="mt-2 inline-flex self-start items-center gap-1 px-2 py-0.5 rounded-md border border-[#C2362B] text-[#C2362B] text-xs font-bold">
            ℞ {RX_SHORT}
          </p>
        )}
        <p className="mt-2 text-sm text-[#3F574D] line-clamp-2">{product.shortDesc}</p>

        {/* Spec strip: code/CAS, form, purity + COA, storage, stock */}
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md border border-[#CBD5CF] bg-[#F2F5F3] text-[11px] font-mono text-[#0E2A23]">
              {code.label} {code.value}
            </span>
            {product.format && (
              <span className="px-2 py-0.5 rounded-md border border-[#CBD5CF] bg-[#F2F5F3] text-[11px] font-semibold text-[#3F574D]">
                {product.format}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md border border-[#9FD0B7] bg-[#E3F2EA] text-[11px] font-bold text-[#14603F] inline-flex items-center gap-1">
              <FileCheck2 className="w-3 h-3" />
              {product.purityPercent}% HPLC{product.coaUrl ? ' · COA' : ''}
            </span>
          </div>

          <p className="text-[12px] text-[#4B635A] flex items-start gap-1.5">
            <Thermometer className="w-3.5 h-3.5 shrink-0 mt-px text-[#4B635A]" />
            <span className="line-clamp-2">{storageNote(product)}</span>
          </p>

          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${STOCK_STYLES[level]}`}
            >
              {stockLabel(product)}
            </span>
            {onOpenDetails && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDetails(product);
                }}
                className="text-[11px] font-bold text-[#0E2A23] underline underline-offset-4 hover:text-[#12352C]"
              >
                Details
              </button>
            )}
          </div>
        </div>

        {product.vialOptions.length > 1 && (
          <div className="mt-4 flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()} role="group" aria-label="Choose a size">
            {product.vialOptions.map((opt) => (
              <button
                key={opt.mg}
                onClick={() => setSelectedVialMg(opt.mg)}
                aria-pressed={selectedVialMg === opt.mg}
                className={`px-3 py-1.5 text-sm rounded-md border transition-colors ${
                  selectedVialMg === opt.mg
                    ? 'bg-[#0E2A23] text-white border-[#0E2A23] font-semibold'
                    : 'bg-white text-[#0E2A23] border-[#CBD5CF] hover:border-[#0E2A23]'
                }`}
              >
                {opt.mg} mg
              </button>
            ))}
          </div>
        )}

        <div className="mt-auto pt-5 flex items-end justify-between gap-3">
          <div>
            {product.priceOnRequest ? (
              <span className="text-lg font-extrabold text-[#0E2A23]">{ASK_PRICE_LABEL}</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-[#0E2A23]">रू {priceNpr.toLocaleString()}</span>
                {originalPriceInr && (
                  <span className="text-sm text-[#6F877C] line-through">रू {Math.round(originalPriceInr * 1.6).toLocaleString()}</span>
                )}
              </div>
            )}
            <span className="block text-[11px] text-[#6F877C] mt-0.5">{PRICE_NOTE_SHORT}</span>
          </div>
          {product.priceOnRequest ? (
            <a
              href={askPriceUrl(product.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 bg-[#0E2A23] text-white hover:bg-[#12352C] transition-colors"
            >
              <MessageCircle className="w-4 h-4" /> {ASK_PRICE_LABEL}
            </a>
          ) : (
          <button
            onClick={handleAddToCart}
            disabled={level === 'out'}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors ${
              level === 'out'
                ? 'bg-[#E4EBE7] text-[#6F877C] cursor-not-allowed'
                : isAdded
                  ? 'bg-[#1F8A5B] text-white'
                  : 'bg-[#0E2A23] text-white hover:bg-[#12352C]'
            }`}
          >
            {level === 'out' ? <>Out of stock</> : isAdded ? <><Check className="w-4 h-4" /> Added</> : <><ShoppingBag className="w-4 h-4" /> Add to cart</>}
          </button>
          )}
        </div>
      </div>
    </article>
  );
};
