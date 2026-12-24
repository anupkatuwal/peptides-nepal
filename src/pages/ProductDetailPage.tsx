import React, { useState, useMemo } from 'react';
import { ASK_PRICE_LABEL, DELIVERY_WINDOW, PRICE_NOTE, askPriceUrl } from '../lib/storePolicy';
import { useStore } from '../context/StoreContext';
import { COAModal } from '../components/COAModal';
import { CatalogPricingNote } from '../components/CatalogPricingNote';
import { BreadcrumbJsonLd, ProductJsonLd } from '../components/JsonLd';
import { useDocumentMeta } from '../lib/seo';
import { isPrescriptionOnly, rxNotice } from '../lib/prescription';
import { BatchCOA } from '../types';
import { getBrandImage, getProductGallery, ProductGalleryItem } from '../assets/productImages';
import { 
  ArrowLeft, 
  ShieldCheck, 
  ShoppingBag, 
  Check, 
  FileText, 
  ThermometerSnowflake, 
  HelpCircle, 
  AlertTriangle,
  Award,
  Share2,
  CheckCircle2,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X
} from 'lucide-react';

export const ProductDetailPage: React.FC = () => {
  const { 
    products, 
    selectedProductSlug, 
    addToCart, 
    navigateTo, 
    getCOAByBatch,
    setIsCartOpen 
  } = useStore();

  const product = products.find(p => p.slug === selectedProductSlug) || products[0];

  const [selectedVialMg, setSelectedVialMg] = useState<number>(product.defaultVialMg);
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdded, setIsAdded] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'reconstitution' | 'chemical' | 'coa'>('overview');
  const [coaModalOpen, setCoaModalOpen] = useState(false);

  // High-fidelity Multi-angle Gallery State
  const galleryItems = useMemo(() => {
    return product ? getProductGallery(product) : [];
  }, [product]);

  const [activeAngleIndex, setActiveAngleIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const activePhoto = galleryItems[activeAngleIndex] || galleryItems[0];

  const selectedOption = product.vialOptions.find(o => o.mg === selectedVialMg) || product.vialOptions[0];
  const priceInr = selectedOption ? selectedOption.priceInr : product.priceInr;
  const originalPriceInr = selectedOption?.originalPriceInr || product.originalPriceInr;
  const priceNpr = selectedOption?.priceNpr || (product.priceNpr || Math.round(priceInr * 1.6));
  const originalPriceNpr = selectedOption?.originalPriceNpr || (product.originalPriceNpr || (originalPriceInr ? Math.round(originalPriceInr * 1.6) : undefined));
  const coa = getCOAByBatch(product.batchNumber);

  // Sync tab title, canonical, OG/Twitter tags to the active product and rendered NPR price.
  useDocumentMeta({
    title: `${product.name} in Nepal: रू ${priceNpr.toLocaleString('en-IN')} | Peptides Nepal`,
    description: `${product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase()) ? `${product.brand} ` : ''}${product.name} — रू ${priceNpr.toLocaleString('en-IN')} NPR. ${product.purityPercent}% HPLC purity, batch ${product.batchNumber}. Cold-chain delivery across Kathmandu Valley, Pokhara & Nepal (10–15 working days).`.slice(0, 160),
    canonicalPath: `/products/${product.slug}/`,
    image: product.image && product.image.startsWith('/assets/products/') ? product.image : undefined,
    ogType: 'product',
  });

  const handleAddToCart = () => {
    addToCart(product, selectedVialMg, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleBuyNow = () => {
    addToCart(product, selectedVialMg, quantity);
    setIsCartOpen(false);
    navigateTo('checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <ProductJsonLd
        product={product}
        renderedPriceNpr={priceNpr}
        selectedOptionLabel={selectedOption?.label}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Peptides Nepal', path: '/' },
          { name: 'Shop', path: '/shop/' },
          { name: product.name, path: `/products/${product.slug}/` },
        ]}
      />
      
      {/* Back button & Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#B4C7BE]">
        <a
          href="/shop/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            navigateTo('shop');
          }}
          className="hover:text-[#F2F7F4] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Shop</span>
        </a>
        <span>/</span>
        <span className="text-[#F2F7F4]">{product.categoryLabel}</span>
        {product.brand && (
          <>
            <span>/</span>
            <span className="text-[#F2F7F4] font-medium">{product.brand}</span>
          </>
        )}
        <span>/</span>
        <span className="text-[#F2F7F4] font-bold">{product.name}</span>
      </nav>

      {/* Main Product Info Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Gallery & Multi-Angle Visual Showcase */}
        <div className="lg:col-span-6 space-y-4">
          
          {/* Main Visual Viewport */}
          <div className="aspect-4/3 bg-[#111815] rounded-3xl border border-[#273831] overflow-hidden relative shadow-sm group">
            <img
              src={activePhoto.url}
              alt={`${product.name} - ${activePhoto.title}`}
              width={800}
              height={600}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover transition-all duration-300"
            />

            {/* Badges Overlay */}
            <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A1F19]/90 backdrop-blur-xs text-[#E3A81B] text-xs font-black shadow-md">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{product.purityPercent}% HPLC Verified</span>
              </span>
              {product.brand && (
                <span className="inline-block px-3 py-1 rounded-full bg-[#34D399] text-[#04150F] text-xs font-bold shadow-md">
                  Brand: {product.brand}
                </span>
              )}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#111815]/95 backdrop-blur-xs text-[#F2F7F4] text-[11px] font-mono font-bold shadow-xs">
                Lot: {product.batchNumber}
              </span>
            </div>

            {/* Angle Indicator Top-Right */}
            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#111815]/95 backdrop-blur-xs text-[#F2F7F4] text-[11px] font-bold shadow-xs border border-[#273831]">
                {activePhoto.badge}
              </span>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="w-8 h-8 rounded-full bg-[#111815]/90 hover:bg-[#111815] text-[#F2F7F4] flex items-center justify-center shadow-md hover:scale-105 transition-all"
                title="Expand Fullscreen Studio View"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Previous / Next Arrow Controls */}
            <button
              type="button"
              onClick={() => setActiveAngleIndex((prev) => (prev > 0 ? prev - 1 : galleryItems.length - 1))}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#111815]/85 hover:bg-[#111815] text-[#F2F7F4] flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10"
              title="Previous Angle"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveAngleIndex((prev) => (prev < galleryItems.length - 1 ? prev + 1 : 0))}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#111815]/85 hover:bg-[#111815] text-[#F2F7F4] flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10"
              title="Next Angle"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Multi-Angle Thumbnail Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#B4C7BE] px-1">
              <span>Studio Angles &amp; Quality Inspection</span>
              <span>{activeAngleIndex + 1} of {galleryItems.length} Views</span>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {galleryItems.map((item, idx) => {
                const isActive = activeAngleIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveAngleIndex(idx)}
                    className={`relative rounded-2xl overflow-hidden border-2 text-left transition-all p-1 bg-[#111815] ${
                      isActive 
                        ? 'border-[#34D399] ring-2 ring-[#0E2A23]/30 shadow-md scale-[1.02]' 
                        : 'border-[#273831] hover:border-[#6F877C] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-4/3 rounded-xl overflow-hidden bg-[#090D0B]">
                      <img 
                        src={item.url} 
                        alt={`${product.name} - ${item.title}`} 
                        width={160}
                        height={120}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <div className="mt-1 px-1">
                      <span className={`block text-[10px] font-bold truncate ${isActive ? 'text-[#F2F7F4]' : 'text-[#B4C7BE]'}`}>
                        {item.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Angle Description Caption */}
            <div className="p-3 bg-[#0D1310] rounded-2xl border border-[#273831] text-xs text-[#B4C7BE] flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
              <div>
                <strong className="font-bold text-[#F2F7F4] block">{activePhoto.title}:</strong>
                <span className="leading-relaxed">{activePhoto.caption}</span>
              </div>
            </div>
          </div>

          {/* Lightbox Modal */}
          {isLightboxOpen && (
            <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
              <div className="relative max-w-4xl w-full bg-[#111815] rounded-3xl overflow-hidden shadow-2xl border border-[#273831]">
                {/* Modal Header */}
                <div className="p-4 px-6 border-b border-[#273831] flex items-center justify-between bg-[#0D1310]">
                  <div>
                    <h2 className="font-black text-[#F2F7F4] text-base">{product.name}</h2>
                    <p className="text-xs text-[#B4C7BE]">{activePhoto.title} · {activePhoto.badge}</p>
                  </div>
                  <button
                    onClick={() => setIsLightboxOpen(false)}
                    className="w-9 h-9 rounded-full bg-[#111815] border border-[#273831] flex items-center justify-center text-[#F2F7F4] hover:bg-[#1C2823]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Main View */}
                <div className="p-4 sm:p-8 bg-neutral-900 flex items-center justify-center relative min-h-[400px]">
                  <img
                    src={activePhoto.url}
                    alt={`${product.name} - ${activePhoto.title}`}
                    width={960}
                    height={720}
                    decoding="async"
                    className="max-h-[70vh] w-auto max-w-full object-contain rounded-xl shadow-lg"
                  />
                  <button
                    onClick={() => setActiveAngleIndex((prev) => (prev > 0 ? prev - 1 : galleryItems.length - 1))}
                    className="absolute left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#111815]/85 hover:bg-[#111815] text-[#F2F7F4] flex items-center justify-center shadow-lg"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    onClick={() => setActiveAngleIndex((prev) => (prev < galleryItems.length - 1 ? prev + 1 : 0))}
                    className="absolute right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#111815]/85 hover:bg-[#111815] text-[#F2F7F4] flex items-center justify-center shadow-lg"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </div>

                {/* Modal Thumbnails */}
                <div className="p-4 bg-[#0D1310] border-t border-[#273831] flex items-center justify-center gap-3 overflow-x-auto">
                  {galleryItems.map((item, idx) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveAngleIndex(idx)}
                      className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                        activeAngleIndex === idx ? 'border-[#34D399] scale-105 shadow-sm' : 'border-[#395147] opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={item.url} alt={`${product.name} - ${item.title}`} width={64} height={48} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Highlights Box */}
          <div className="bg-[#0D1310] rounded-2xl p-5 border border-[#273831] space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#F2F7F4] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#34D399]" />
              <span>Delhi &amp; Mumbai Partner Quality Verification</span>
            </h2>
            <ul className="space-y-1.5 text-xs text-[#B4C7BE]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
                <span>Sourced from Delhi & Mumbai Peptides Partner Companies (Nepal Exclusive Partner)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
                <span>Prices in Nepali rupees (रू NPR) · Verifiable batch testing</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
                <span>Delivery Timeline: Minimum 10 days, usually within 14 days across Nepal (Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, Pokhara)</span>
              </li>
              {product.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Info & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-[#B4C7BE] uppercase tracking-wider">
                {product.categoryLabel}
              </span>
              {product.brand && (
                <span className="text-xs font-bold text-white bg-[#3F574D] px-2 py-0.5 rounded-full">
                  {product.brand}
                </span>
              )}
              {product.format && (
                <span className="text-xs font-semibold text-[#F2F7F4] bg-[#090D0B] border border-[#273831] px-2 py-0.5 rounded-full">
                  {product.format}
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[#F2F7F4] tracking-tight mt-1">
              {product.name}
            </h1>
            <p className="text-xs text-[#B4C7BE] font-medium mt-1">
              {product.scientificName}
            </p>
            {isPrescriptionOnly(product) && (
              <p role="note" className="mt-3 text-sm text-[#FCA5A5] bg-[#EF4444]/12 border border-[#EF4444]/45 rounded-xl p-3">
                <strong>℞ </strong>{rxNotice(product)}
              </p>
            )}
          </div>

          {/* Pricing in NPR, with the INR price it is fixed from */}
          <div className="bg-[#111815] p-4 rounded-2xl border border-[#273831] flex items-baseline justify-between">
            <div>
              <span className="text-xs text-[#B4C7BE] block font-bold">
                {product.priceOnRequest ? 'Price on request' : 'Price in Nepali rupees (NPR)'}
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                {product.priceOnRequest ? (
                  <span className="text-3xl font-black text-[#F2F7F4]">{ASK_PRICE_LABEL}</span>
                ) : (
                  <>
                    <span className="text-3xl font-black text-[#F2F7F4]">
                      रू {priceNpr.toLocaleString()}
                    </span>
                    {originalPriceInr && (
                      <span className="text-sm text-[#849D92] line-through">
                        रू {Math.round(originalPriceInr * 1.6).toLocaleString()}
                      </span>
                    )}
                  </>
                )}
              </div>
              <span className="text-[11px] text-[#849D92] block mt-1">{PRICE_NOTE}</span>
              <a
                href={askPriceUrl(product.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-colors"
              >
                {ASK_PRICE_LABEL} on WhatsApp
              </a>
            </div>

            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#34D399] bg-[#10B981]/12 px-3 py-1 rounded-full border border-[#34D399]/35">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Delhi & Mumbai Partner Sourced
              </span>
              <p className="text-[11px] font-semibold text-[#C2362B] mt-1">Nepal Delivery: {DELIVERY_WINDOW}</p>
            </div>
          </div>

          <CatalogPricingNote compact />

          {/* Vial / Package Selector */}
          {product.vialOptions.length > 1 && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#F2F7F4]">
                Select Option:
              </label>
              <div className="grid grid-cols-2 gap-3">
                {product.vialOptions.map((opt) => (
                  <button
                    key={opt.mg}
                    onClick={() => setSelectedVialMg(opt.mg)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selectedVialMg === opt.mg
                        ? 'border-[#34D399] bg-[#16201C] shadow-xs'
                        : 'border-[#273831] bg-[#111815] hover:bg-[#090D0B]'
                    }`}
                  >
                    <span className="font-bold text-sm text-[#F2F7F4] block">
                      {opt.label}
                    </span>
                    <span className="text-xs font-semibold text-[#B4C7BE] mt-0.5 block">
                      रू {Math.round(opt.priceInr * 1.6).toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity and Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-[#273831] bg-[#111815] rounded-xl">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3.5 py-2.5 text-[#F2F7F4] hover:bg-[#090D0B] rounded-l-xl font-bold"
                >
                  -
                </button>
                <span className="px-4 py-2 text-sm font-bold text-[#F2F7F4] text-center w-12">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3.5 py-2.5 text-[#F2F7F4] hover:bg-[#090D0B] rounded-r-xl font-bold"
                >
                  +
                </button>
              </div>

              {product.priceOnRequest ? (
                <a
                  href={askPriceUrl(product.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 bg-[#0E2A23] text-white hover:bg-[#10241E]"
                >
                  <span>{ASK_PRICE_LABEL} on WhatsApp</span>
                </a>
              ) : (
              <button
                onClick={handleAddToCart}
                className={`flex-1 py-3.5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 active:scale-98 ${
                  isAdded
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#34D399] text-[#04150F] hover:bg-[#24B883]'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart (रू {(priceNpr * quantity).toLocaleString()})</span>
                  </>
                )}
              </button>
              )}
            </div>

            {!product.priceOnRequest && (
              <button
                onClick={handleBuyNow}
                className="w-full min-h-[46px] py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#090D0B] font-black text-sm shadow-sm transition-colors text-center tabular-nums"
              >
                Express Checkout (रू {(priceNpr * quantity).toLocaleString()}) →
              </button>
            )}
          </div>

          {/* Batch COA Quick Action */}
          {coa && (
            <div className="bg-[#16201C] rounded-2xl p-4 border border-[#273831] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[#F2F7F4]">
                  Analytical Report: {coa.batchNumber}
                </p>
                <p className="text-[11px] text-[#B4C7BE]">
                  {coa.purityPercent}% Purity · Verified {coa.testDate}
                </p>
              </div>
              <button
                onClick={() => setCoaModalOpen(true)}
                className="px-3 py-1.5 bg-[#111815] text-[#F2F7F4] text-xs font-bold rounded-lg border border-[#395147] hover:bg-[#090D0B]"
              >
                View Certificate (COA)
              </button>
            </div>
          )}

          {/* Brand One-Time Verification & Unboxing Video Policy */}
          <div className="bg-[#0D1310] border border-[#395147] rounded-2xl p-4 space-y-2 text-xs text-[#B4C7BE]">
            <div className="flex items-center gap-1.5 font-bold text-[#F2F7F4]">
              <ShieldCheck className="w-4 h-4 text-[#34D399] shrink-0" />
              <span>Brand-Specific One-Time Verification &amp; Unboxing Video</span>
            </div>
            <p className="text-[11px] text-[#B4C7BE] leading-relaxed">
              Every genuine box features a <strong>one-time scratch-off security code</strong> to verify directly on the brand's official website (e.g. <em>Enhanced Pharmaceuticals</em>). Codes can only be redeemed once.
            </p>
            <div className="bg-[#F59E0B]/10 border border-[#F59E0B]/35 p-2.5 rounded-xl text-[10px] text-[#FDE68A] space-y-1">
              <p>
                📹 <strong>Unboxing Video Requirement:</strong> We strongly recommend taking an uncut video of opening your delivery package and verifying the code. While our high-end supplies are 100% accurately dosed and a defect has never occurred, this video serves as proof to claim your money back if needed.
              </p>
              <p className="text-[#FBBF24] italic">
                *Make your informed decision before purchasing. We are not responsible for your purchase or what you do with it.
              </p>
            </div>
          </div>

          {/* Quick Notice */}
          <div className="text-[11px] text-[#B4C7BE] flex items-start gap-2 bg-[#111815]/80 p-3 rounded-xl border border-[#273831]">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-none mt-0.5" />
            <p>
              Research &amp; educational standard. Follow sterile handling, proper reconstitution with Bacteriostatic Water, and cold chain storage.
            </p>
          </div>
        </div>

      </div>

      {/* ── Tabs for Detailed Specifications ── */}
      <div className="bg-[#111815] rounded-3xl border border-[#273831] overflow-hidden shadow-xs">
        
        {/* Tab Headers */}
        <div className="flex border-b border-[#273831] bg-[#0D1310] overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview & Science' },
            { id: 'reconstitution', label: 'Reconstitution & Storage' },
            { id: 'chemical', label: 'Chemical Data & Sequence' },
            { id: 'coa', label: 'Batch Analytical Report' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-3.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-[#34D399] text-[#F2F7F4] bg-[#111815]'
                  : 'border-transparent text-[#849D92] hover:text-[#F2F7F4]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Body */}
        <div className="p-6 sm:p-8 text-sm leading-relaxed text-[#F2F7F4]">
          
          {activeTab === 'overview' && (
            <div className="space-y-4 max-w-3xl">
              <h2 className="text-lg font-bold text-[#F2F7F4]">
                Preclinical Background &amp; Mechanisms
              </h2>
              <p className="text-[#B4C7BE] leading-relaxed">
                {product.description}
              </p>

              <div className="bg-[#090D0B] p-4 rounded-xl border border-[#273831] space-y-2 mt-4">
                <h3 className="font-bold text-xs text-[#F2F7F4] uppercase tracking-wide">
                  Clinical Dosage Context in Academic Trials
                </h3>
                <p className="text-xs text-[#B4C7BE]">
                  {product.dosageExample}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'reconstitution' && (
            <div className="space-y-6 max-w-3xl">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-[#F2F7F4]">
                  How to Reconstitute Lyophilized Peptides
                </h2>
                <p className="text-xs text-[#B4C7BE]">
                  Recommended diluent: <strong className="text-[#F2F7F4]">Bacteriostatic Water (0.9% Benzyl Alcohol)</strong>.
                </p>
              </div>

              <div className="bg-[#090D0B] p-5 rounded-2xl border border-[#273831] space-y-3 text-xs text-[#B4C7BE]">
                <h3 className="font-bold text-sm text-[#F2F7F4]">Step-by-Step Sterile Mixing Guide:</h3>
                <ol className="list-decimal list-inside space-y-2">
                  <li>Disinfect rubber stoppers of both vials with 70% isopropyl alcohol prep pads.</li>
                  <li>Using a sterile syringe, draw {product.reconstitutionWaterMl || 2.0} ml of Bacteriostatic Water.</li>
                  <li>Invert the peptide vial and introduce the needle at a 45-degree angle.</li>
                  <li>Slowly trickle the water down the interior glass wall. Do not inject directly onto the lyophilized cake.</li>
                  <li>Gently swirl the vial between your palms. Do NOT shake vigorously, as mechanical agitation can denature fragile peptide bonds.</li>
                  <li>Inspect for a completely clear, residue-free solution before refrigeration.</li>
                </ol>
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-sm text-[#F2F7F4] flex items-center gap-2">
                  <ThermometerSnowflake className="w-4 h-4 text-blue-600" />
                  <span>Storage &amp; Temperature Control</span>
                </h3>
                <p className="text-xs text-[#B4C7BE] leading-relaxed">
                  {product.storageInstructions}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'chemical' && (
            <div className="space-y-4 max-w-3xl">
              <h2 className="text-lg font-bold text-[#F2F7F4]">
                Biochemical &amp; Structural Data
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {product.casNumber && (
                  <div className="bg-[#090D0B] p-3 rounded-xl border border-[#273831]">
                    <span className="text-[#849D92] block font-mono text-[10px] uppercase">CAS Registry Number</span>
                    <span className="font-bold text-[#F2F7F4] font-mono text-sm">{product.casNumber}</span>
                  </div>
                )}
                {product.molecularFormula && (
                  <div className="bg-[#090D0B] p-3 rounded-xl border border-[#273831]">
                    <span className="text-[#849D92] block font-mono text-[10px] uppercase">Molecular Formula</span>
                    <span className="font-bold text-[#F2F7F4] font-mono">{product.molecularFormula}</span>
                  </div>
                )}
                {product.molecularWeight && (
                  <div className="bg-[#090D0B] p-3 rounded-xl border border-[#273831]">
                    <span className="text-[#849D92] block font-mono text-[10px] uppercase">Molecular Mass</span>
                    <span className="font-bold text-[#F2F7F4] font-mono">{product.molecularWeight}</span>
                  </div>
                )}
                <div className="bg-[#090D0B] p-3 rounded-xl border border-[#273831]">
                  <span className="text-[#849D92] block font-mono text-[10px] uppercase">Current Batch</span>
                  <span className="font-bold text-[#F2F7F4] font-mono">{product.batchNumber}</span>
                </div>
              </div>

              {product.sequence && (
                <div className="bg-[#090D0B] p-4 rounded-xl border border-[#273831] space-y-1">
                  <span className="text-[10px] text-[#849D92] font-bold uppercase tracking-wider block">
                    Amino Acid Sequence:
                  </span>
                  <code className="text-xs text-[#F2F7F4] font-mono break-all block">
                    {product.sequence}
                  </code>
                </div>
              )}
            </div>
          )}

          {activeTab === 'coa' && coa && (
            <div className="space-y-4 max-w-3xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#F2F7F4]">
                    Batch Certificate of Analysis: {coa.batchNumber}
                  </h2>
                  <p className="text-xs text-[#849D92]">
                    Tested by {coa.testingLab} on {coa.testDate}
                  </p>
                </div>
                <button
                  onClick={() => setCoaModalOpen(true)}
                  className="px-4 py-2 bg-[#34D399] text-[#04150F] text-xs font-bold rounded-xl"
                >
                  Inspect Full Certificate
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#090D0B] p-4 rounded-2xl border border-[#273831]">
                <div>
                  <span className="text-[#849D92] block text-[10px]">HPLC Purity</span>
                  <span className="text-[#34D399] font-black text-base">{coa.purityPercent}%</span>
                </div>
                <div>
                  <span className="text-[#849D92] block text-[10px]">Heavy Metals</span>
                  <span className="text-[#F2F7F4] font-bold">{coa.heavyMetals}</span>
                </div>
                <div>
                  <span className="text-[#849D92] block text-[10px]">Endotoxins</span>
                  <span className="text-[#F2F7F4] font-bold">{coa.endotoxinLevel}</span>
                </div>
                <div>
                  <span className="text-[#849D92] block text-[10px]">Mass Confirmed</span>
                  <span className="text-[#F2F7F4] font-bold">{coa.molecularMassFound}</span>
                </div>
              </div>

              <p className="text-xs text-[#B4C7BE] italic">
                Notes: {coa.notes}
              </p>
            </div>
          )}

        </div>
      </div>

      {/* Certificate Modal */}
      {coaModalOpen && coa && (
        <COAModal coa={coa} onClose={() => setCoaModalOpen(false)} />
      )}

    </div>
  );
};
