import React, { useEffect, useRef, useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { getBrandImage } from '../assets/productImages';
import {
  X,
  ShoppingBag,
  Check,
  Thermometer,
  Truck,
  FileCheck2,
  Hash,
  FlaskConical,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { isPrescriptionOnly, rxNotice } from '../lib/prescription';
import { productCode, stockLabel, stockLevel, storageTemp } from '../lib/catalogGroups';
import { ASK_PRICE_LABEL, DELIVERY_WINDOW, PAYMENT_SHORT, PRICE_NOTE_SHORT, SHIPPING_LABEL, askPriceUrl } from '../lib/storePolicy';

interface ProductDrawerProps {
  product: Product | null;
  onClose: () => void;
}

const STOCK_STYLES: Record<string, string> = {
  in: 'bg-[#E3F2EA] text-[#14603F] border-[#9FD0B7]',
  low: 'bg-amber-50 text-amber-900 border-amber-300',
  out: 'bg-[#F2F5F3] text-[#6F877C] border-[#CBD5CF]',
};

/**
 * Slide-over panel with the batch, storage and shipping detail that does not
 * fit on a card. The full product page (/products/<slug>/) stays the canonical,
 * crawlable view — this is the quick look from the shop grid or table.
 */
export const ProductDrawer: React.FC<ProductDrawerProps> = ({ product, onClose }) => {
  const { addToCart, navigateTo } = useStore();
  const [selectedVialMg, setSelectedVialMg] = useState<number>(product?.defaultVialMg ?? 0);
  const [isAdded, setIsAdded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (product) {
      setSelectedVialMg(product.defaultVialMg);
      setIsAdded(false);
      closeRef.current?.focus();
    }
  }, [product]);

  // Escape closes, and the page behind does not scroll while the panel is open.
  useEffect(() => {
    if (!product) return;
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
  }, [product, onClose]);

  if (!product) return null;

  const code = productCode(product);
  const level = stockLevel(product);
  const option =
    product.vialOptions.find(o => o.mg === selectedVialMg) || product.vialOptions[0];
  const priceInr = option ? option.priceInr : product.priceInr;
  const priceNpr = option?.priceNpr ?? product.priceNpr ?? Math.round(priceInr * 1.6);
  const image =
    product.image && !product.image.includes('unsplash')
      ? product.image
      : getBrandImage(product.brand, product.name, product.category);

  const handleAdd = () => {
    addToCart(product, selectedVialMg, 1);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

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
        aria-label={`${product.name} details`}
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
            onClick={onClose}
            aria-label="Close details"
            className="w-9 h-9 shrink-0 rounded-full border border-[#CBD5CF] flex items-center justify-center text-[#0E2A23] hover:bg-[#F2F5F3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 flex-1">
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
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${STOCK_STYLES[level]}`}
            >
              {stockLabel(product)}
            </span>
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[#9FD0B7] bg-[#E3F2EA] text-[#14603F] inline-flex items-center gap-1">
              <FileCheck2 className="w-3 h-3" />
              {product.purityPercent}% HPLC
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
            <Row icon={<Hash className="w-4 h-4" />} label="Batch ID" value={product.batchNumber} mono />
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
              <Thermometer className="w-3.5 h-3.5" /> Storage
            </h3>
            <div className="divide-y divide-[#E4EBE7]">
              <Row label="Storage temperature" value={storageTemp(product)} strong />
              <Row label="Instructions" value={product.storageInstructions || 'Keep sealed, away from light.'} />
              {product.reconstitutionWaterMl > 0 && (
                <Row
                  label="Reconstitution"
                  value={`${product.reconstitutionWaterMl} ml bacteriostatic water. ${product.reconstitutionInstructions ?? ''}`.trim()}
                />
              )}
            </div>
          </section>

          {/* Shipping */}
          <section className="rounded-2xl border border-[#CBD5CF] overflow-hidden">
            <h3 className="px-4 py-2.5 bg-[#F7F9F8] border-b border-[#E4EBE7] text-xs font-black uppercase tracking-wider text-[#0E2A23] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Shipping
            </h3>
            <div className="divide-y divide-[#E4EBE7]">
              <Row label="Transit time" value={DELIVERY_WINDOW} strong />
              <Row label="Shipping and handling" value={`${SHIPPING_LABEL} flat per order`} />
              <Row label="Payment" value={PAYMENT_SHORT} />
              <Row label="If delivered late" value="Full money-back guarantee" />
              <Row label="Authenticity" value="Manufacturer scratch code on the product" />
              <Row
                label="Cold chain"
                value={
                  storageTemp(product) === 'Room temperature'
                    ? 'Standard insulated packaging from the Delhi and Mumbai partners.'
                    : 'Temperature-controlled insulated carrier from the Delhi and Mumbai partners.'
                }
              />
              {product.sourcePartner && <Row label="Sourced via" value={product.sourcePartner} />}
            </div>
          </section>

          {isPrescriptionOnly(product) && (
            <p className="text-xs text-[#C2362B] border border-[#C2362B] rounded-xl p-3 leading-relaxed">
              <strong>℞</strong> {rxNotice(product)}
            </p>
          )}

          {product.coaUrl && (
            <a
              href={product.coaUrl}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E2A23] underline underline-offset-4"
            >
              <FileCheck2 className="w-3.5 h-3.5" /> View certificate of analysis for batch {product.batchNumber}
            </a>
          )}
        </div>

        {/* Footer: size, price, add to cart */}
        <div className="sticky bottom-0 bg-white border-t border-[#CBD5CF] p-5 space-y-3">
          {product.vialOptions.length > 1 && (
            <div className="flex gap-2 flex-wrap" role="group" aria-label="Choose a size">
              {product.vialOptions.map(opt => (
                <button
                  key={opt.mg}
                  onClick={() => setSelectedVialMg(opt.mg)}
                  aria-pressed={selectedVialMg === opt.mg}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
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

          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xl font-extrabold text-[#0E2A23]">
                {product.priceOnRequest ? ASK_PRICE_LABEL : `रू ${priceNpr.toLocaleString()}`}
              </div>
              <div className="text-[11px] text-[#6F877C] mt-0.5">{PRICE_NOTE_SHORT}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onClose();
                  navigateTo('product-detail', { slug: product.slug });
                }}
                className="px-3 py-2.5 rounded-lg text-xs font-semibold border border-[#CBD5CF] text-[#0E2A23] hover:bg-[#F2F5F3] inline-flex items-center gap-1"
              >
                Full page <ExternalLink className="w-3 h-3" />
              </button>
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
                onClick={handleAdd}
                disabled={level === 'out'}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors ${
                  level === 'out'
                    ? 'bg-[#E4EBE7] text-[#6F877C] cursor-not-allowed'
                    : isAdded
                      ? 'bg-[#1F8A5B] text-white'
                      : 'bg-[#0E2A23] text-white hover:bg-[#12352C]'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-4 h-4" /> Added
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" /> Add to cart
                  </>
                )}
              </button>
              )}
            </div>
          </div>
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
