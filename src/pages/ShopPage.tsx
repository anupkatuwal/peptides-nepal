import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { DirectoryDisclaimer } from '../components/DirectoryDisclaimer';
import { FakeUglWarning } from '../components/FakeUglWarning';
import { LegalWellnessSection } from '../components/LegalWellnessSection';
import { AskUsNote } from '../components/AskUsNote';
import { MemberApprovalGate } from '../components/MemberApprovalGate';
import {
  BreadcrumbJsonLd,
  CollectionPageJsonLd,
  FaqPageJsonLd,
  MedicalWebPageJsonLd,
} from '../components/JsonLd';
import { Product } from '../types';
import { CatalogTable } from '../components/CatalogTable';
import { ProductDrawer } from '../components/ProductDrawer';
import {
  DIRECTORY_FAQS,
  DIRECTORY_TITLE,
  MEDICAL_REVIEW_METADATA,
  OFFICIAL_VERIFICATION_LINKS,
  resolveOutboundPharmacyLink,
} from '../lib/directoryConfig';
import { trackOutboundDirectoryClick } from '../lib/analytics';
import {
  CATALOG_GROUPS,
  CatalogGroupId,
  groupCounts,
  inGroup,
  matchesQuery,
  searchTokensFor,
} from '../lib/catalogGroups';
import {
  Tag,
  X,
  SlidersHorizontal,
  Scale,
  RotateCcw,
  LayoutGrid,
  Rows3,
  ExternalLink,
  ShieldCheck,
  MapPin,
} from 'lucide-react';

function readInitialSearchQuery(): string {
  try {
    const fromSearch = new URLSearchParams(window.location.search).get('q');
    if (fromSearch) return fromSearch;
    const hashQuery = window.location.hash.split('?')[1];
    if (hashQuery) return new URLSearchParams(hashQuery).get('q') || '';
  } catch {
    // ignore
  }
  return '';
}

function classifyForm(format?: string, category?: string): string {
  const f = (format || '').toLowerCase();
  if (category === 'supplies' || f.includes('water') || f.includes('supply') || f.includes('syringe')) return 'supplies';
  if (f.includes('kit') || f.includes('10') || f.includes('iu') || f.includes('box')) return 'kit';
  if (f.includes('oral') || f.includes('capsule') || f.includes('tablet')) return 'oral';
  if (f.includes('blend') || f.includes('combo') || f.includes('+')) return 'blend';
  return 'vial';
}

const FORM_OPTIONS = [
  { id: 'all', label: 'All Forms' },
  { id: 'vial', label: 'Lyophilized Vial' },
  { id: 'kit', label: 'Multi-Vial / HGH Kit' },
  { id: 'blend', label: 'Peptide Blend' },
  { id: 'oral', label: 'Oral Capsules' },
  { id: 'supplies', label: 'Sterile Supplies' },
] as const;

const PRICE_PRESETS = [
  { id: 'all', label: 'Any Reference Range', min: '', max: '' },
  { id: 'under-15k', label: 'Under रू 15,000', min: '', max: '15000' },
  { id: '15k-35k', label: 'रू 15,000 – 35,000', min: '15000', max: '35000' },
  { id: '35k-plus', label: 'रू 35,000+', min: '35000', max: '' },
] as const;

export const ShopPage: React.FC = () => {
  const { isApprovedMember } = useStore();
  if (!isApprovedMember) {
    return <MemberApprovalGate />;
  }
  return <ApprovedShopPage />;
};

const ApprovedShopPage: React.FC = () => {
  const {
    products,
    initialShopCategory,
    setInitialShopCategory,
    initialShopQuery,
    setInitialShopQuery,
    compareSlugs,
    setIsCompareOpen,
    navigateTo,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(initialShopCategory || 'all');
  const [selectedForm, setSelectedForm] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>(() => initialShopQuery || readInitialSearchQuery());
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'purity'>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minPriceNpr, setMinPriceNpr] = useState<string>('');
  const [maxPriceNpr, setMaxPriceNpr] = useState<string>('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<CatalogGroupId>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [drawerProduct, setDrawerProduct] = useState<Product | null>(null);

  const primaryOutbound = useMemo(() => resolveOutboundPharmacyLink(), []);

  // Sync handoffs when navigating from HomePage quick category pills or instant search
  useEffect(() => {
    if (initialShopCategory && initialShopCategory !== 'all') {
      setSelectedCategory(initialShopCategory);
      setInitialShopCategory('all');
    }
  }, [initialShopCategory, setInitialShopCategory]);

  useEffect(() => {
    if (initialShopQuery) {
      setSearchQuery(initialShopQuery);
      setInitialShopQuery('');
    }
  }, [initialShopQuery, setInitialShopQuery]);

  const nprOf = (p: (typeof products)[number]) => p.priceNpr || Math.round(p.priceInr * 1.6);

  const brands = useMemo(
    () => ['all', ...(Array.from(new Set(products.map(p => p.brand).filter(Boolean))) as string[])],
    [products]
  );

  const categories = useMemo(
    () => [
      { id: 'all', label: 'All Directory Entries', count: products.length },
      { id: 'recovery', label: 'BPC-157 & Recovery', count: products.filter(p => p.category === 'recovery').length },
      { id: 'hgh', label: 'HGH Somatropin', count: products.filter(p => p.category === 'hgh').length },
      { id: 'metabolic', label: 'Metabolic & GLP-1', count: products.filter(p => p.category === 'metabolic').length },
      { id: 'secretagogues', label: 'GHRP & CJC/Ipam', count: products.filter(p => p.category === 'secretagogues').length },
      { id: 'longevity', label: 'Longevity & Skin', count: products.filter(p => p.category === 'longevity').length },
      { id: 'supplies', label: 'Sterile Supplies', count: products.filter(p => p.category === 'supplies').length },
    ],
    [products]
  );

  const searchIndex = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of products) map.set(p.id, searchTokensFor(p));
    return map;
  }, [products]);

  const preGroupProducts = useMemo(() => {
    const minN = minPriceNpr.trim() ? Number(minPriceNpr) : null;
    const maxN = maxPriceNpr.trim() ? Number(maxPriceNpr) : null;

    return products.filter(product => {
      if (selectedCategory !== 'all' && product.category !== selectedCategory) return false;
      if (selectedForm !== 'all' && classifyForm(product.format, product.category) !== selectedForm) return false;
      if (selectedBrand !== 'all' && product.brand !== selectedBrand) return false;
      if (inStockOnly && !product.inStock) return false;

      const price = nprOf(product);
      if (minN !== null && !Number.isNaN(minN) && price < minN) return false;
      if (maxN !== null && !Number.isNaN(maxN) && price > maxN) return false;

      return matchesQuery(product, searchQuery, searchIndex.get(product.id));
    });
  }, [products, searchIndex, selectedCategory, selectedForm, selectedBrand, inStockOnly, minPriceNpr, maxPriceNpr, searchQuery]);

  const counts = useMemo(() => groupCounts(preGroupProducts), [preGroupProducts]);
  const filteredProducts = useMemo(
    () => preGroupProducts.filter(product => inGroup(product, selectedGroup)),
    [preGroupProducts, selectedGroup],
  );

  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      if (sortBy === 'price-asc') return nprOf(a) - nprOf(b);
      if (sortBy === 'price-desc') return nprOf(b) - nprOf(a);
      if (sortBy === 'purity') return b.purityPercent - a.purityPercent;
      return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
    });
  }, [filteredProducts, sortBy]);

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (selectedCategory !== 'all') {
    const c = categories.find(x => x.id === selectedCategory);
    activeChips.push({ key: 'cat', label: `Category: ${c?.label || selectedCategory}`, clear: () => setSelectedCategory('all') });
  }
  if (selectedForm !== 'all') {
    const f = FORM_OPTIONS.find(x => x.id === selectedForm);
    activeChips.push({ key: 'form', label: `Form: ${f?.label || selectedForm}`, clear: () => setSelectedForm('all') });
  }
  if (selectedBrand !== 'all') {
    activeChips.push({ key: 'brand', label: `Brand: ${selectedBrand}`, clear: () => setSelectedBrand('all') });
  }
  if (inStockOnly) {
    activeChips.push({ key: 'stock', label: 'Reference Listed Only', clear: () => setInStockOnly(false) });
  }
  if (minPriceNpr.trim() || maxPriceNpr.trim()) {
    const minLabel = minPriceNpr.trim() ? `रू ${Number(minPriceNpr).toLocaleString()}` : 'रू 0';
    const maxLabel = maxPriceNpr.trim() ? `रू ${Number(maxPriceNpr).toLocaleString()}` : 'Any';
    activeChips.push({
      key: 'price',
      label: `Reference Range: ${minLabel} – ${maxLabel}`,
      clear: () => { setMinPriceNpr(''); setMaxPriceNpr(''); },
    });
  }
  if (searchQuery.trim()) {
    activeChips.push({ key: 'q', label: `Search: "${searchQuery.trim()}"`, clear: () => setSearchQuery('') });
  }

  const clearAllFilters = () => {
    setSelectedCategory('all');
    setSelectedForm('all');
    setSelectedBrand('all');
    setInStockOnly(false);
    setMinPriceNpr('');
    setMaxPriceNpr('');
    setSearchQuery('');
    setSortBy('popular');
  };

  const collectionItems = useMemo(
    () => sortedProducts.map((p) => ({
      name: p.name,
      path: `/products/${p.slug}/`,
      description: p.shortDesc,
    })),
    [sortedProducts]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-6">
      <BreadcrumbJsonLd
        items={[
          { name: 'Peptides Nepal', path: '/' },
          { name: DIRECTORY_TITLE, path: '/shop/' },
        ]}
      />
      <CollectionPageJsonLd
        id="shop-collection"
        name="Informational Pharmacy Directory for Nepal"
        description="Informational Pharmacy Directory with DDA, FDA, and WHO public guidance, counterfeit/UGL warnings, and separated legal wellness supplements. No direct checkout for prescription medications or peptides."
        path="/shop/"
        items={collectionItems}
      />
      <MedicalWebPageJsonLd
        id="directory-medical-page"
        path="/shop/"
        headline="Informational Pharmacy Directory for Nepal"
        description="Informational reference directory covering regulatory status, counterfeit/UGL risks, and licensed pharmacy verification guidance aligned with Nepal DDA, FDA, and WHO."
        aboutName="Pharmacy Verification and Peptide Safety in Nepal"
      />
      <FaqPageJsonLd id="directory-faq" path="/shop/" faqs={DIRECTORY_FAQS} />

      {/* Page Header */}
      <header className="pb-5 border-b border-[#E2DDD3] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#184B3C]">
            Informational Outbound Directory Only · No Direct Checkout
          </span>
          <h1 className="mt-1 text-3xl sm:text-5xl font-black text-[#16201B] leading-[1.04]">
            {DIRECTORY_TITLE}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#4A5750] max-w-[68ch]">
            Educational compound reference and outbound pharmacy verification directory for readers in Nepal. We do not sell, dispense, or process direct cart orders for prescription medications, peptides, or controlled substances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="#wellness-supplements"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#E3F2EA] border border-[#9FD0B7] text-[#14603F] text-xs font-bold hover:bg-[#D4ECDF] transition-colors"
          >
            <span>Legal Wellness Supplements ↓</span>
          </a>
          {compareSlugs.length > 0 && (
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#184B3C]/50 text-[#184B3C] text-xs font-black"
            >
              <Scale className="w-4 h-4" />
              <span className="tabular-nums">Compare ({compareSlugs.length}/3)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(v => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2DDD3] text-xs font-bold text-[#16201B]"
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal className="w-4 h-4 text-[#184B3C]" />
            <span>Filters{activeChips.length ? ` (${activeChips.length})` : ''}</span>
          </button>
        </div>
      </header>

      {/* Persistent DDA / FDA / WHO Compliance Disclaimer */}
      <DirectoryDisclaimer />

      {/* Catalogue groups and layout toggle */}
      <section aria-label="Catalogue groups" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATALOG_GROUPS.map((group) => {
            const active = selectedGroup === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroup(group.id)}
                aria-pressed={active}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#184B3C] border-[#184B3C] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] border-[#E2DDD3] text-[#4A5750] hover:text-[#16201B] hover:border-[#184B3C]'
                }`}
              >
                {group.label}
                <span className="ml-1.5 tabular-nums opacity-70">{counts[group.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="inline-flex rounded-xl border border-[#E2DDD3] bg-[#FFFFFF] p-1" role="group" aria-label="Catalogue layout">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'grid' ? 'bg-[#184B3C] text-[#FFFFFF]' : 'text-[#6E7B74] hover:text-[#16201B]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'table' ? 'bg-[#184B3C] text-[#FFFFFF]' : 'text-[#6E7B74] hover:text-[#16201B]'
            }`}
          >
            <Rows3 className="w-3.5 h-3.5" /> Table
          </button>
        </div>
      </section>

      {/* Multi-Facet Filter Panel */}
      <section aria-label="Catalog filters" className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 sm:p-5 space-y-4">
        {/* Top Row: Search + Sort */}
        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
          <div className="flex-1">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              totalResults={sortedProducts.length}
              onClear={() => setSearchQuery('')}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 lg:pt-0.5">
            <label className="inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] text-xs font-bold text-[#16201B] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded accent-[#184B3C]"
              />
              <span>In Stock Only</span>
            </label>

            <div className="flex items-center gap-2 text-xs text-[#6E7B74]">
              <label htmlFor="shop-sort" className="font-bold">Sort:</label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="min-h-[42px] px-3 py-2 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-xs font-bold text-[#16201B] focus:outline-none focus:border-[#184B3C]"
              >
                <option value="popular">Most Popular</option>
                <option value="price-asc">Price (NPR): Low to High</option>
                <option value="price-desc">Price (NPR): High to Low</option>
                <option value="purity">HPLC Purity (Highest)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Filter by category">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors tabular-nums ${
                selectedCategory === cat.id
                  ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                  : 'bg-[#FAF8F4] text-[#4A5750] border-[#E2DDD3] hover:border-[#C9C2B5] hover:text-[#16201B]'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>

        {/* Secondary Facets: Form, Brand, Price Range (always open on desktop, toggleable on mobile) */}
        <div className={`${mobileFiltersOpen ? 'grid' : 'hidden lg:grid'} grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#EAE6DD]`}>
          {/* Compound / Form */}
          <div className="space-y-1.5">
            <label htmlFor="filter-form" className="text-[11px] font-bold uppercase tracking-wider text-[#6E7B74] block">
              Compound / Form
            </label>
            <select
              id="filter-form"
              value={selectedForm}
              onChange={(e) => setSelectedForm(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] text-xs font-semibold text-[#16201B] focus:outline-none focus:border-[#184B3C]"
            >
              {FORM_OPTIONS.map(f => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </div>

          {/* Brand */}
          <div className="space-y-1.5">
            <label htmlFor="filter-brand" className="text-[11px] font-bold uppercase tracking-wider text-[#6E7B74] flex items-center gap-1">
              <Tag className="w-3 h-3 text-[#184B3C]" /> Manufacturer / Brand
            </label>
            <select
              id="filter-brand"
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] text-xs font-semibold text-[#16201B] focus:outline-none focus:border-[#184B3C]"
            >
              {brands.map(b => (
                <option key={b} value={b}>{b === 'all' ? 'All Brands' : b}</option>
              ))}
            </select>
          </div>

          {/* NPR Price Range */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E7B74] block">
              Price Range (NPR)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={500}
                value={minPriceNpr}
                onChange={(e) => setMinPriceNpr(e.target.value)}
                placeholder="Min रू"
                aria-label="Minimum price in NPR"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] text-xs font-semibold text-[#16201B] tabular-nums placeholder:text-[#6E7B74] focus:outline-none focus:border-[#184B3C]"
              />
              <span className="text-[#6E7B74] text-xs">–</span>
              <input
                type="number"
                min={0}
                step={500}
                value={maxPriceNpr}
                onChange={(e) => setMaxPriceNpr(e.target.value)}
                placeholder="Max रू"
                aria-label="Maximum price in NPR"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] text-xs font-semibold text-[#16201B] tabular-nums placeholder:text-[#6E7B74] focus:outline-none focus:border-[#184B3C]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRICE_PRESETS.map(pr => {
                const isActive = minPriceNpr === pr.min && maxPriceNpr === pr.max;
                return (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => { setMinPriceNpr(pr.min); setMaxPriceNpr(pr.max); }}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold tabular-nums transition-colors ${
                      isActive
                        ? 'bg-[#184B3C]/20 text-[#184B3C] border border-[#184B3C]/40'
                        : 'bg-[#F3F0EA] text-[#6E7B74] hover:text-[#16201B] border border-[#E2DDD3]'
                    }`}
                  >
                    {pr.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Filter Chips + One-Tap Clear All */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EAE6DD]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E7B74]">Active:</span>
            {activeChips.map(chip => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#184B3C]/12 border border-[#184B3C]/35 text-xs font-bold text-[#184B3C]"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.clear}
                  className="p-0.5 rounded hover:bg-[#184B3C]/20"
                  aria-label={`Remove ${chip.label}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-[#991B1B] hover:bg-[#EF4444]/15 transition-colors ml-auto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear all</span>
            </button>
          </div>
        )}
      </section>

      {/* Outbound Licensed Pharmacy & Regulatory Verification Strip */}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#184B3C]/12 text-[#184B3C] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="font-black text-[#16201B]">
              Outbound Licensed Pharmacy &amp; DDA Verification Only (No Direct Sales)
            </p>
            <p className="text-[#4A5750] leading-relaxed max-w-2xl">
              {primaryOutbound.verificationNote}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={primaryOutbound.url}
            target="_blank"
            rel={primaryOutbound.rel}
            onClick={() =>
              trackOutboundDirectoryClick({
                destinationUrl: primaryOutbound.url,
                label: primaryOutbound.label,
                sourceName: primaryOutbound.sourceName,
                listingCategory: 'directory_primary',
                isSponsored: primaryOutbound.isSponsored,
                isOfficialRegulator: primaryOutbound.isOfficialRegulator,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-bold whitespace-nowrap transition-colors"
          >
            <span>{primaryOutbound.label}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
          <a
            href="/locations/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigateTo('locations');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] font-bold whitespace-nowrap transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />
            <span>Nepal City Guides</span>
          </a>
        </div>
      </div>

      {/* Prominent Fake-UGL Warning Block Adjacent to Outbound Links */}
      <FakeUglWarning />

      {/* Results Count Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7B74]">
        <h2 className="text-xs font-bold text-[#4A5750]">
          Showing <strong className="text-[#16201B] tabular-nums">{sortedProducts.length}</strong> of{' '}
          <span className="tabular-nums">{products.length}</span> informational directory entries
        </h2>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#4A5750]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />
          Informational Reference Only · No Cart or Direct Checkout for Rx / Peptides
        </span>
      </div>

      {/* Directory Entries Grid or Table */}
      {sortedProducts.length === 0 ? (
        <div className="bg-[#FFFFFF] rounded-3xl p-8 sm:p-12 text-center border border-[#E2DDD3] space-y-4">
          <p className="text-lg font-black text-[#16201B]">No directory entries match your current filters</p>
          <p className="text-xs text-[#6E7B74] max-w-md mx-auto">
            Try widening your search terms, resetting filters, or message us on WhatsApp, Instagram, Facebook, or TikTok and we&rsquo;ll look it up for you.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-black mt-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear all filters</span>
          </button>
          <div className="pt-4 text-left max-w-3xl mx-auto">
            <AskUsNote contextLabel="directory_empty_search" />
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <CatalogTable products={sortedProducts} onOpenDetails={setDrawerProduct} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedProducts.map((product) => (
            <ProductCard key={product.id} product={product} onOpenDetails={setDrawerProduct} />
          ))}
        </div>
      )}

      {/* Can't find something? Just ask via WhatsApp, Instagram, Facebook, or TikTok */}
      <AskUsNote contextLabel="directory_page" />

      {/* Directory FAQs (native accessible <details> synced with FAQPage JSON-LD) */}
      <section aria-labelledby="directory-faq-heading" className="bg-[#FFFFFF] rounded-2xl p-6 border border-[#E2DDD3] space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#184B3C]">Directory Governance &amp; Safety</span>
          <h2 id="directory-faq-heading" className="mt-1 text-lg sm:text-xl font-black text-[#16201B]">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="divide-y divide-[#EAE6DD]">
          {DIRECTORY_FAQS.map((faq) => (
            <details key={faq.q} className="py-3 group" open>
              <summary className="text-sm font-bold text-[#16201B] cursor-pointer list-item">
                {faq.q}
              </summary>
              <p className="mt-2 text-xs sm:text-sm text-[#4A5750] leading-relaxed">{faq.a}</p>
            </details>
          ))}
        </div>
        <div className="pt-3 border-t border-[#EAE6DD] text-[11px] text-[#6E7B74] space-y-1">
          <p>
            <strong className="text-[#16201B]">Medical Review Status:</strong> {MEDICAL_REVIEW_METADATA.reviewerPlaceholder}
          </p>
          <p>
            <strong className="text-[#16201B]">Regulatory Citations:</strong>{' '}
            {OFFICIAL_VERIFICATION_LINKS.map((l, idx) => (
              <React.Fragment key={l.url}>
                {idx > 0 ? ' · ' : ''}
                <a
                  href={l.url}
                  target="_blank"
                  rel={l.rel}
                  onClick={() =>
                    trackOutboundDirectoryClick({
                      destinationUrl: l.url,
                      label: l.label,
                      sourceName: l.sourceName,
                      listingCategory: 'directory_citation',
                      isOfficialRegulator: true,
                    })
                  }
                  className="text-[#184B3C] underline underline-offset-2"
                >
                  {l.sourceName}
                </a>
              </React.Fragment>
            ))}
          </p>
        </div>
      </section>

      {/* Clearly Separated Legal Wellness Supplements Section */}
      <LegalWellnessSection />

      <ProductDrawer product={drawerProduct} onClose={() => setDrawerProduct(null)} />
    </div>
  );
};
