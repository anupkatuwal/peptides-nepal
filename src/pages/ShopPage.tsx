import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { CatalogPricingNote } from '../components/CatalogPricingNote';
import { BreadcrumbJsonLd, CollectionPageJsonLd } from '../components/JsonLd';
import { Product } from '../types';
import { CatalogTable } from '../components/CatalogTable';
import { ProductDrawer } from '../components/ProductDrawer';
import { GUARANTEES } from '../lib/storePolicy';
import {
  CATALOG_GROUPS,
  CatalogGroupId,
  groupCounts,
  inGroup,
  matchesQuery,
  searchTokensFor,
} from '../lib/catalogGroups';
import {
  Truck,
  Tag,
  AlertTriangle,
  X,
  SlidersHorizontal,
  Scale,
  RotateCcw,
  LayoutGrid,
  Rows3,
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
  { id: 'all', label: 'Any NPR Price', min: '', max: '' },
  { id: 'under-15k', label: 'Under रू 15,000', min: '', max: '15000' },
  { id: '15k-35k', label: 'रू 15,000 – 35,000', min: '15000', max: '35000' },
  { id: '35k-plus', label: 'रू 35,000+', min: '35000', max: '' },
] as const;

export const ShopPage: React.FC = () => {
  const {
    products,
    initialShopCategory,
    setInitialShopCategory,
    initialShopQuery,
    setInitialShopQuery,
    compareSlugs,
    setIsCompareOpen,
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
      { id: 'all', label: 'All Items', count: products.length },
      { id: 'recovery', label: 'BPC-157 & Recovery', count: products.filter(p => p.category === 'recovery').length },
      { id: 'hgh', label: 'HGH Somatropin', count: products.filter(p => p.category === 'hgh').length },
      { id: 'metabolic', label: 'Metabolic & GLP-1', count: products.filter(p => p.category === 'metabolic').length },
      { id: 'secretagogues', label: 'GHRP & CJC/Ipam', count: products.filter(p => p.category === 'secretagogues').length },
      { id: 'longevity', label: 'Longevity & Skin', count: products.filter(p => p.category === 'longevity').length },
      { id: 'supplies', label: 'Supplies', count: products.filter(p => p.category === 'supplies').length },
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
    activeChips.push({ key: 'stock', label: 'In Stock Only', clear: () => setInStockOnly(false) });
  }
  if (minPriceNpr.trim() || maxPriceNpr.trim()) {
    const minLabel = minPriceNpr.trim() ? `रू ${Number(minPriceNpr).toLocaleString()}` : 'रू 0';
    const maxLabel = maxPriceNpr.trim() ? `रू ${Number(maxPriceNpr).toLocaleString()}` : 'Any';
    activeChips.push({
      key: 'price',
      label: `Price: ${minLabel} – ${maxLabel}`,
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
          { name: 'Shop', path: '/shop/' },
        ]}
      />
      <CollectionPageJsonLd
        id="shop-collection"
        name="Peptides Nepal Shop Catalog"
        description="HPLC-verified peptides, HGH kits, and sterile supplies with transparent NPR pricing and cold-chain delivery across Nepal — Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara."
        path="/shop/"
        items={collectionItems}
      />

      {/* Page Header */}
      <header className="pb-5 border-b border-[#273831] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#34D399]">Verified Nepal Catalog</span>
          <h1 className="mt-1 text-3xl sm:text-5xl font-black text-[#F2F7F4] leading-[1.04]">
            Shop Peptides in Nepal
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#B4C7BE] max-w-[66ch]">
            Every batch carries a verifiable HPLC purity test. Transparent NPR pricing (pegged 1:1.60 INR) with cold-chain dispatch across Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara in 10–15 working days.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {compareSlugs.length > 0 && (
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#16201C] border border-[#34D399]/50 text-[#34D399] text-xs font-black"
            >
              <Scale className="w-4 h-4" />
              <span className="tabular-nums">Compare ({compareSlugs.length}/3)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(v => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111815] border border-[#273831] text-xs font-bold text-[#F2F7F4]"
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal className="w-4 h-4 text-[#34D399]" />
            <span>Filters{activeChips.length ? ` (${activeChips.length})` : ''}</span>
          </button>
        </div>
      </header>

      <CatalogPricingNote />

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
                    ? 'bg-[#34D399] border-[#34D399] text-[#04150F]'
                    : 'bg-[#111815] border-[#273831] text-[#B4C7BE] hover:text-[#F2F7F4] hover:border-[#34D399]'
                }`}
              >
                {group.label}
                <span className="ml-1.5 tabular-nums opacity-70">{counts[group.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="inline-flex rounded-xl border border-[#273831] bg-[#111815] p-1" role="group" aria-label="Catalogue layout">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'grid' ? 'bg-[#34D399] text-[#04150F]' : 'text-[#849D92] hover:text-[#F2F7F4]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              viewMode === 'table' ? 'bg-[#34D399] text-[#04150F]' : 'text-[#849D92] hover:text-[#F2F7F4]'
            }`}
          >
            <Rows3 className="w-3.5 h-3.5" /> Table
          </button>
        </div>
      </section>

      {/* Multi-Facet Filter Panel */}
      <section aria-label="Catalog filters" className="rounded-2xl bg-[#111815] border border-[#273831] p-4 sm:p-5 space-y-4">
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
            <label className="inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl bg-[#090D0B] border border-[#273831] text-xs font-bold text-[#F2F7F4] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded accent-[#34D399]"
              />
              <span>In Stock Only</span>
            </label>

            <div className="flex items-center gap-2 text-xs text-[#849D92]">
              <label htmlFor="shop-sort" className="font-bold">Sort:</label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="min-h-[42px] px-3 py-2 bg-[#090D0B] border border-[#273831] rounded-xl text-xs font-bold text-[#F2F7F4] focus:outline-none focus:border-[#34D399]"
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
                  ? 'bg-[#34D399] text-[#04150F] border-[#34D399]'
                  : 'bg-[#090D0B] text-[#B4C7BE] border-[#273831] hover:border-[#395147] hover:text-[#F2F7F4]'
              }`}
            >
              {cat.label} ({cat.count})
            </button>
          ))}
        </div>

        {/* Secondary Facets: Form, Brand, Price Range (always open on desktop, toggleable on mobile) */}
        <div className={`${mobileFiltersOpen ? 'grid' : 'hidden lg:grid'} grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#1C2823]`}>
          {/* Compound / Form */}
          <div className="space-y-1.5">
            <label htmlFor="filter-form" className="text-[11px] font-bold uppercase tracking-wider text-[#849D92] block">
              Compound / Form
            </label>
            <select
              id="filter-form"
              value={selectedForm}
              onChange={(e) => setSelectedForm(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#090D0B] border border-[#273831] text-xs font-semibold text-[#F2F7F4] focus:outline-none focus:border-[#34D399]"
            >
              {FORM_OPTIONS.map(f => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </div>

          {/* Brand */}
          <div className="space-y-1.5">
            <label htmlFor="filter-brand" className="text-[11px] font-bold uppercase tracking-wider text-[#849D92] flex items-center gap-1">
              <Tag className="w-3 h-3 text-[#34D399]" /> Manufacturer / Brand
            </label>
            <select
              id="filter-brand"
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#090D0B] border border-[#273831] text-xs font-semibold text-[#F2F7F4] focus:outline-none focus:border-[#34D399]"
            >
              {brands.map(b => (
                <option key={b} value={b}>{b === 'all' ? 'All Brands' : b}</option>
              ))}
            </select>
          </div>

          {/* NPR Price Range */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#849D92] block">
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
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#090D0B] border border-[#273831] text-xs font-semibold text-[#F2F7F4] tabular-nums placeholder:text-[#849D92] focus:outline-none focus:border-[#34D399]"
              />
              <span className="text-[#849D92] text-xs">–</span>
              <input
                type="number"
                min={0}
                step={500}
                value={maxPriceNpr}
                onChange={(e) => setMaxPriceNpr(e.target.value)}
                placeholder="Max रू"
                aria-label="Maximum price in NPR"
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#090D0B] border border-[#273831] text-xs font-semibold text-[#F2F7F4] tabular-nums placeholder:text-[#849D92] focus:outline-none focus:border-[#34D399]"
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
                        ? 'bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/40'
                        : 'bg-[#16201C] text-[#849D92] hover:text-[#F2F7F4] border border-[#273831]'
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
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#1C2823]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#849D92]">Active:</span>
            {activeChips.map(chip => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-[#34D399]/12 border border-[#34D399]/35 text-xs font-bold text-[#34D399]"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.clear}
                  className="p-0.5 rounded hover:bg-[#34D399]/20"
                  aria-label={`Remove ${chip.label}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-[#FCA5A5] hover:bg-[#EF4444]/15 transition-colors ml-auto"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear all</span>
            </button>
          </div>
        )}
      </section>

      {/* Compact Cold-Chain & Unlisted Sourcing Strip */}
      <div className="rounded-2xl bg-[#111815] border border-[#273831] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <p className="font-bold text-[#F2F7F4]">
              100% Upfront Payment (No COD) · Flat <span className="tabular-nums text-[#34D399]">रू 7,200</span> Cold-Chain Shipping
            </p>
            <p className="text-[#849D92] leading-relaxed">
              Delhi &amp; Mumbai partner sourced, 10–15 working days across Nepal. Need an unlisted peptide or compound? Sales-only WhatsApp enquiries welcome.
            </p>
          </div>
        </div>
        <a
          href="https://wa.me/9779808318864?text=Namaste!%20I%20have%20a%20specific%20sales%20enquiry%20%2F%20unlisted%20peptide%20sourcing%20request."
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 rounded-xl bg-[#16201C] border border-[#34D399]/40 hover:bg-[#34D399] hover:text-[#04150F] text-[#34D399] font-bold whitespace-nowrap self-start lg:self-center transition-colors shrink-0"
        >
          Ask for Unlisted Items (+977 9808318864)
        </a>
      </div>

      {/* What the store guarantees */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {GUARANTEES.map((g) => (
          <div key={g.id} className="bg-white rounded-2xl border border-[#CBD5CF] p-4 space-y-1.5">
            <h3 className="font-black text-[13px] text-[#0E2A23] leading-snug">{g.title}</h3>
            <p className="text-[11px] text-[#4B635A] leading-relaxed">{g.text}</p>
          </div>
        ))}
      </div>

      {/* Results Count Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#849D92]">
        <h2 className="text-xs font-bold text-[#B4C7BE]">
          Showing <strong className="text-[#F2F7F4] tabular-nums">{sortedProducts.length}</strong> of{' '}
          <span className="tabular-nums">{products.length}</span> verified products
        </h2>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#B4C7BE]">
          <Truck className="w-3.5 h-3.5 text-[#34D399]" />
          Delhi &amp; Mumbai Partner Cold-Chain: 10–15 Working Days Across Nepal
        </span>
      </div>

      {/* Products Grid or Empty State */}
      {sortedProducts.length === 0 ? (
        <div className="bg-[#111815] rounded-3xl p-12 text-center border border-[#273831] space-y-3">
          <p className="text-lg font-black text-[#F2F7F4]">No products match your current filters</p>
          <p className="text-xs text-[#849D92] max-w-md mx-auto">
            Try widening your NPR price range, clearing search terms, or resetting all filters.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] text-xs font-black mt-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear all filters</span>
          </button>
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

      {/* Nepal delivery and Delhi & Mumbai partner sourcing notice */}
      <section aria-labelledby="nepal-delivery-heading" className="bg-[#111815] rounded-2xl p-6 border border-[#273831] space-y-4 text-xs">
        <h2 id="nepal-delivery-heading" className="text-sm font-black text-[#F2F7F4]">
          Nepal Bhari Cold-Chain Delivery — Kathmandu Valley &amp; Pokhara
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1">
            <h3 className="font-bold text-[#34D399]">Delhi &amp; Mumbai Partner Sourcing</h3>
            <p className="text-[#B4C7BE] leading-relaxed">
              Sourced through our exclusive Nepal partnership with premier Delhi and Mumbai peptide suppliers, with verifiable HPLC batch testing.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-[#34D399]">10–15 Working Days Across Nepal</h3>
            <p className="text-[#B4C7BE] leading-relaxed">
              Insulated cold-chain dispatch to Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, Pokhara, and major cities across Nepal (10–15 working days bhitra safe delivery).
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-[#34D399]">NPR Pricing &amp; eSewa / Khalti</h3>
            <p className="text-[#B4C7BE] leading-relaxed">
              Prices are shown in Nepali rupees (रू NPR, 1:1.60 INR peg). eSewa, Khalti, Fonepay, ra bank transfer bata surakshit upfront payment.
            </p>
          </div>
        </div>
      </section>

      <ProductDrawer product={drawerProduct} onClose={() => setDrawerProduct(null)} />
    </div>
  );
};
