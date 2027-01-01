import React, { useState, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { COAModal } from '../components/COAModal';
import { DirectoryDisclaimer } from '../components/DirectoryDisclaimer';
import { FakeUglWarning } from '../components/FakeUglWarning';
import { AskUsNote } from '../components/AskUsNote';
import { MemberApprovalGate } from '../components/MemberApprovalGate';
import { BreadcrumbJsonLd, ProductJsonLd } from '../components/JsonLd';
import { useDocumentMeta } from '../lib/seo';
import { isPrescriptionOnly, rxNotice } from '../lib/prescription';
import {
  DIRECTORY_TITLE,
  MEDICAL_REVIEW_METADATA,
  OFFICIAL_VERIFICATION_LINKS,
  resolveOutboundPharmacyLink,
} from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';
import { getProductGallery } from '../assets/productImages';
import { 
  ArrowLeft, 
  ShieldCheck, 
  ThermometerSnowflake, 
  AlertTriangle,
  Award,
  CheckCircle2,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  X
} from 'lucide-react';

export const ProductDetailPage: React.FC = () => {
  const { isApprovedMember, products } = useStore();

  useDocumentMeta(
    {
      title: 'Members-Only Access Required | Peptides Nepal',
      description: 'Register on Peptides Nepal and await owner approval to view product listings and photos.',
      canonicalPath: '/shop/',
      noindex: true,
    },
    !isApprovedMember
  );

  if (!isApprovedMember) {
    return (
      <MemberApprovalGate
        title="Members-Only Product Details"
        subtitle="Product pages, photos, and specifications are hidden from public visitors. Register on this website and wait for owner approval to view them."
      />
    );
  }

  if (products.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-6" aria-busy="true" aria-label="Loading product details">
        <div className="h-8 w-64 rounded-xl skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="aspect-4/3 rounded-3xl skeleton" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded-xl skeleton" />
            <div className="h-24 rounded-2xl skeleton" />
          </div>
        </div>
      </div>
    );
  }

  return <ApprovedProductDetailPage />;
};

const ApprovedProductDetailPage: React.FC = () => {
  const { 
    products, 
    selectedProductSlug, 
    navigateTo, 
    getCOAByBatch,
  } = useStore();

  const product = products.find(p => p.slug === selectedProductSlug) || products[0];

  const [selectedVialMg, setSelectedVialMg] = useState<number>(product.defaultVialMg);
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
  const coa = getCOAByBatch(product.batchNumber);
  const outbound = useMemo(() => resolveOutboundPharmacyLink(product), [product]);

  // Sync tab title, canonical, OG/Twitter tags to the active directory entry (noindex for members-only page).
  useDocumentMeta({
    title: `${product.name} — ${DIRECTORY_TITLE} | Peptides Nepal`,
    description: `${product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase()) ? `${product.brand} ` : ''}${product.name}: informational pharmacy directory entry, DDA/FDA/WHO regulatory verification guidance, and counterfeit/UGL risk warnings for Nepal.`.slice(0, 160),
    canonicalPath: `/products/${product.slug}/`,
    image: product.image && product.image.startsWith('/assets/products/') ? product.image : undefined,
    ogType: 'article',
    noindex: true,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <ProductJsonLd
        product={product}
        selectedOptionLabel={selectedOption?.label}
      />
      <BreadcrumbJsonLd
        items={[
          { name: 'Peptides Nepal', path: '/' },
          { name: DIRECTORY_TITLE, path: '/shop/' },
          { name: product.name, path: `/products/${product.slug}/` },
        ]}
      />
      
      {/* Back button & Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4A5750]">
        <a
          href="/shop/"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            navigateTo('shop');
          }}
          className="hover:text-[#16201B] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{DIRECTORY_TITLE}</span>
        </a>
        <span>/</span>
        <span className="text-[#16201B]">{product.categoryLabel}</span>
        {product.brand && (
          <>
            <span>/</span>
            <span className="text-[#16201B] font-medium">{product.brand}</span>
          </>
        )}
        <span>/</span>
        <span className="text-[#16201B] font-bold">{product.name}</span>
      </nav>

      {/* Persistent Informational Pharmacy Directory Disclaimer */}
      <DirectoryDisclaimer />

      {/* Main Product Info Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Gallery & Multi-Angle Visual Showcase */}
        <div className="lg:col-span-6 space-y-4">
          
          {/* Main Visual Viewport */}
          <div className="aspect-4/3 bg-[#FFFFFF] rounded-3xl border border-[#E2DDD3] overflow-hidden relative shadow-sm group">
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
                <span className="inline-block px-3 py-1 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs font-bold shadow-md">
                  Brand: {product.brand}
                </span>
              )}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFFFFF]/95 backdrop-blur-xs text-[#16201B] text-[11px] font-mono font-bold shadow-xs">
                Lot: {product.batchNumber}
              </span>
            </div>

            {/* Angle Indicator Top-Right */}
            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#FFFFFF]/95 backdrop-blur-xs text-[#16201B] text-[11px] font-bold shadow-xs border border-[#E2DDD3]">
                {activePhoto.badge}
              </span>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="w-8 h-8 rounded-full bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#16201B] flex items-center justify-center shadow-md hover:scale-105 transition-all"
                title="Expand Fullscreen Studio View"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Previous / Next Arrow Controls */}
            <button
              type="button"
              onClick={() => setActiveAngleIndex((prev) => (prev > 0 ? prev - 1 : galleryItems.length - 1))}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] text-[#16201B] flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10"
              title="Previous Angle"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveAngleIndex((prev) => (prev < galleryItems.length - 1 ? prev + 1 : 0))}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] text-[#16201B] flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10"
              title="Next Angle"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Multi-Angle Thumbnail Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#4A5750] px-1">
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
                    className={`relative rounded-2xl overflow-hidden border-2 text-left transition-all p-1 bg-[#FFFFFF] ${
                      isActive 
                        ? 'border-[#184B3C] ring-2 ring-[#0E2A23]/30 shadow-md scale-[1.02]' 
                        : 'border-[#E2DDD3] hover:border-[#8C8578] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-4/3 rounded-xl overflow-hidden bg-[#FAF8F4]">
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
                      <span className={`block text-[10px] font-bold truncate ${isActive ? 'text-[#16201B]' : 'text-[#4A5750]'}`}>
                        {item.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Angle Description Caption */}
            <div className="p-3 bg-[#F3F0EA] rounded-2xl border border-[#E2DDD3] text-xs text-[#4A5750] flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-600 flex-none mt-0.5" />
              <div>
                <strong className="font-bold text-[#16201B] block">{activePhoto.title}:</strong>
                <span className="leading-relaxed">{activePhoto.caption}</span>
              </div>
            </div>
          </div>

          {/* Lightbox Modal */}
          {isLightboxOpen && (
            <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200">
              <div className="relative max-w-4xl w-full bg-[#FFFFFF] rounded-3xl overflow-hidden shadow-2xl border border-[#E2DDD3]">
                {/* Modal Header */}
                <div className="p-4 px-6 border-b border-[#E2DDD3] flex items-center justify-between bg-[#F3F0EA]">
                  <div>
                    <h2 className="font-black text-[#16201B] text-base">{product.name}</h2>
                    <p className="text-xs text-[#4A5750]">{activePhoto.title} · {activePhoto.badge}</p>
                  </div>
                  <button
                    onClick={() => setIsLightboxOpen(false)}
                    className="w-9 h-9 rounded-full bg-[#FFFFFF] border border-[#E2DDD3] flex items-center justify-center text-[#16201B] hover:bg-[#EAE6DD]"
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
                    className="absolute left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] text-[#16201B] flex items-center justify-center shadow-lg"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    onClick={() => setActiveAngleIndex((prev) => (prev < galleryItems.length - 1 ? prev + 1 : 0))}
                    className="absolute right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FFFFFF]/85 hover:bg-[#FFFFFF] text-[#16201B] flex items-center justify-center shadow-lg"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </div>

                {/* Modal Thumbnails */}
                <div className="p-4 bg-[#F3F0EA] border-t border-[#E2DDD3] flex items-center justify-center gap-3 overflow-x-auto">
                  {galleryItems.map((item, idx) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveAngleIndex(idx)}
                      className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                        activeAngleIndex === idx ? 'border-[#184B3C] scale-105 shadow-sm' : 'border-[#C9C2B5] opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={item.url} alt={`${product.name} - ${item.title}`} width={64} height={48} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Regulatory & Reference Notes Box */}
          <div className="bg-[#F3F0EA] rounded-2xl p-5 border border-[#E2DDD3] space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#16201B] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#184B3C]" aria-hidden="true" />
              <span>Regulatory &amp; Reference Specifications</span>
            </h2>
            <ul className="space-y-1.5 text-xs text-[#4A5750]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" aria-hidden="true" />
                <span>Informational Pharmacy Directory entry only — no direct checkout or dispensing on this website.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" aria-hidden="true" />
                <span>Confirm active Nepal DDA registration and licensed pharmacy status before obtaining any prescription medicine.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-none mt-0.5" aria-hidden="true" />
                <span>Review our <a href="/guides/" className="text-[#184B3C] font-bold underline underline-offset-2">Evidence Guides</a> and <a href="/locations/" className="text-[#184B3C] font-bold underline underline-offset-2">Nepal City Guides</a> for WADA and clinical safety context.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Info & Outbound Verification Actions (No Cart / No Checkout) */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-[#4A5750] uppercase tracking-wider">
                {product.categoryLabel}
              </span>
              {product.brand && (
                <span className="text-xs font-bold text-white bg-[#3F574D] px-2 py-0.5 rounded-full">
                  {product.brand}
                </span>
              )}
              {product.format && (
                <span className="text-xs font-semibold text-[#16201B] bg-[#FAF8F4] border border-[#E2DDD3] px-2 py-0.5 rounded-full">
                  {product.format}
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[#16201B] tracking-tight mt-1">
              {product.name}
            </h1>
            <p className="text-xs text-[#4A5750] font-medium mt-1">
              {product.scientificName}
            </p>
            {isPrescriptionOnly(product) && (
              <p role="note" className="mt-3 text-sm text-[#991B1B] bg-[#EF4444]/12 border border-[#EF4444]/45 rounded-xl p-3">
                <strong>℞ </strong>{rxNotice(product)}
              </p>
            )}
          </div>

          {/* Reference Spec Selector (Informational Only) */}
          {product.vialOptions.length > 1 && (
            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#16201B]">
                Reference Formats / Strengths:
              </span>
              <div className="grid grid-cols-2 gap-3" role="group" aria-label="Reference strengths">
                {product.vialOptions.map((opt) => (
                  <button
                    key={opt.mg}
                    type="button"
                    onClick={() => setSelectedVialMg(opt.mg)}
                    aria-pressed={selectedVialMg === opt.mg}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selectedVialMg === opt.mg
                        ? 'border-[#184B3C] bg-[#F3F0EA] shadow-xs'
                        : 'border-[#E2DDD3] bg-[#FFFFFF] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <span className="font-bold text-sm text-[#16201B] block">
                      {opt.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#6E7B74] mt-0.5 block">
                      Reference listing only
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Outbound Licensed Pharmacy & DDA Verification Block (No Cart/Checkout) */}
          <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#E2DDD3] space-y-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#184B3C] block">
                Informational Directory Only · No Direct Checkout
              </span>
              <p className="text-xs text-[#4A5750] leading-relaxed">
                {outbound.verificationNote}
              </p>
            </div>

            <div className="space-y-2">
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
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>{outbound.label}</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <div className="flex flex-wrap gap-2 pt-1">
                {OFFICIAL_VERIFICATION_LINKS.slice(1).map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel={link.rel}
                    onClick={() =>
                      trackOutboundDirectoryClick({
                        destinationUrl: link.url,
                        label: link.label,
                        sourceName: link.sourceName,
                        listingSlug: product.slug,
                        listingCategory: 'regulatory_guidance',
                        isSponsored: link.isSponsored,
                        isOfficialRegulator: link.isOfficialRegulator,
                      })
                    }
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>{link.sourceName}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Visible Fake-UGL Warning Block Placed Directly Near Outbound Links */}
          <FakeUglWarning />

          {/* Can't find something? Just ask */}
          <AskUsNote compact contextLabel={`product_${product.slug}`} />

          {/* Batch COA Reference Quick Action */}
          {coa && (
            <div className="bg-[#F3F0EA] rounded-2xl p-4 border border-[#E2DDD3] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#16201B]">
                  Reference Analytical Record: {coa.batchNumber}
                </p>
                <p className="text-[11px] text-[#4A5750]">
                  Documented {coa.testDate} · Educational COA reference only
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCoaModalOpen(true)}
                className="px-3 py-1.5 bg-[#FFFFFF] text-[#16201B] text-xs font-bold rounded-lg border border-[#C9C2B5] hover:bg-[#FAF8F4] shrink-0"
              >
                Inspect Record
              </button>
            </div>
          )}

          {/* Medical Disclaimer & Reviewer Placeholder */}
          <div className="text-[11px] text-[#4A5750] flex items-start gap-2 bg-[#FFFFFF]/80 p-3.5 rounded-xl border border-[#E2DDD3] space-y-1">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-none mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p>{MEDICAL_REVIEW_METADATA.disclaimer}</p>
              <p className="text-[10px] text-[#6E7B74]">
                <strong>Clinical Reviewer:</strong> {MEDICAL_REVIEW_METADATA.reviewerPlaceholder}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* ── Tabs for Detailed Specifications ── */}
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E2DDD3] overflow-hidden shadow-xs">
        
        {/* Tab Headers */}
        <div className="flex border-b border-[#E2DDD3] bg-[#F3F0EA] overflow-x-auto">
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
                  ? 'border-[#184B3C] text-[#16201B] bg-[#FFFFFF]'
                  : 'border-transparent text-[#6E7B74] hover:text-[#16201B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Body */}
        <div className="p-6 sm:p-8 text-sm leading-relaxed text-[#16201B]">
          
          {activeTab === 'overview' && (
            <div className="space-y-4 max-w-3xl">
              <h2 className="text-lg font-bold text-[#16201B]">
                Preclinical Background &amp; Mechanisms
              </h2>
              <p className="text-[#4A5750] leading-relaxed">
                {product.description}
              </p>

              <div className="bg-[#FAF8F4] p-4 rounded-xl border border-[#E2DDD3] space-y-2 mt-4">
                <h3 className="font-bold text-xs text-[#16201B] uppercase tracking-wide">
                  Clinical Dosage Context in Academic Trials
                </h3>
                <p className="text-xs text-[#4A5750]">
                  {product.dosageExample}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'reconstitution' && (
            <div className="space-y-6 max-w-3xl">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-[#16201B]">
                  How to Reconstitute Lyophilized Peptides
                </h2>
                <p className="text-xs text-[#4A5750]">
                  Recommended diluent: <strong className="text-[#16201B]">Bacteriostatic Water (0.9% Benzyl Alcohol)</strong>.
                </p>
              </div>

              <div className="bg-[#FAF8F4] p-5 rounded-2xl border border-[#E2DDD3] space-y-3 text-xs text-[#4A5750]">
                <h3 className="font-bold text-sm text-[#16201B]">Step-by-Step Sterile Mixing Guide:</h3>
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
                <h3 className="font-bold text-sm text-[#16201B] flex items-center gap-2">
                  <ThermometerSnowflake className="w-4 h-4 text-blue-600" />
                  <span>Storage &amp; Temperature Control</span>
                </h3>
                <p className="text-xs text-[#4A5750] leading-relaxed">
                  {product.storageInstructions}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'chemical' && (
            <div className="space-y-4 max-w-3xl">
              <h2 className="text-lg font-bold text-[#16201B]">
                Biochemical &amp; Structural Data
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {product.casNumber && (
                  <div className="bg-[#FAF8F4] p-3 rounded-xl border border-[#E2DDD3]">
                    <span className="text-[#6E7B74] block font-mono text-[10px] uppercase">CAS Registry Number</span>
                    <span className="font-bold text-[#16201B] font-mono text-sm">{product.casNumber}</span>
                  </div>
                )}
                {product.molecularFormula && (
                  <div className="bg-[#FAF8F4] p-3 rounded-xl border border-[#E2DDD3]">
                    <span className="text-[#6E7B74] block font-mono text-[10px] uppercase">Molecular Formula</span>
                    <span className="font-bold text-[#16201B] font-mono">{product.molecularFormula}</span>
                  </div>
                )}
                {product.molecularWeight && (
                  <div className="bg-[#FAF8F4] p-3 rounded-xl border border-[#E2DDD3]">
                    <span className="text-[#6E7B74] block font-mono text-[10px] uppercase">Molecular Mass</span>
                    <span className="font-bold text-[#16201B] font-mono">{product.molecularWeight}</span>
                  </div>
                )}
                <div className="bg-[#FAF8F4] p-3 rounded-xl border border-[#E2DDD3]">
                  <span className="text-[#6E7B74] block font-mono text-[10px] uppercase">Current Batch</span>
                  <span className="font-bold text-[#16201B] font-mono">{product.batchNumber}</span>
                </div>
              </div>

              {product.sequence && (
                <div className="bg-[#FAF8F4] p-4 rounded-xl border border-[#E2DDD3] space-y-1">
                  <span className="text-[10px] text-[#6E7B74] font-bold uppercase tracking-wider block">
                    Amino Acid Sequence:
                  </span>
                  <code className="text-xs text-[#16201B] font-mono break-all block">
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
                  <h2 className="text-lg font-bold text-[#16201B]">
                    Batch Certificate of Analysis: {coa.batchNumber}
                  </h2>
                  <p className="text-xs text-[#6E7B74]">
                    Tested by {coa.testingLab} on {coa.testDate}
                  </p>
                </div>
                <button
                  onClick={() => setCoaModalOpen(true)}
                  className="px-4 py-2 bg-[#184B3C] text-[#FFFFFF] text-xs font-bold rounded-xl"
                >
                  Inspect Full Certificate
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#FAF8F4] p-4 rounded-2xl border border-[#E2DDD3]">
                <div>
                  <span className="text-[#6E7B74] block text-[10px]">HPLC Purity</span>
                  <span className="text-[#184B3C] font-black text-base">{coa.purityPercent}%</span>
                </div>
                <div>
                  <span className="text-[#6E7B74] block text-[10px]">Heavy Metals</span>
                  <span className="text-[#16201B] font-bold">{coa.heavyMetals}</span>
                </div>
                <div>
                  <span className="text-[#6E7B74] block text-[10px]">Endotoxins</span>
                  <span className="text-[#16201B] font-bold">{coa.endotoxinLevel}</span>
                </div>
                <div>
                  <span className="text-[#6E7B74] block text-[10px]">Mass Confirmed</span>
                  <span className="text-[#16201B] font-bold">{coa.molecularMassFound}</span>
                </div>
              </div>

              <p className="text-xs text-[#4A5750] italic">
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
