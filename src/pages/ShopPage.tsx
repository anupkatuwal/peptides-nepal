import React, { useMemo, useState } from 'react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { CatalogTable } from '../components/CatalogTable';
import { ProductDrawer } from '../components/ProductDrawer';
import { ASK_PRICE_LABEL, DELIVERY_WINDOW, GUARANTEES, SHIPPING_LABEL, askPriceUrl } from '../lib/storePolicy';
import {
  CATALOG_GROUPS,
  CatalogGroupId,
  groupCounts,
  inGroup,
  matchesQuery,
  searchTokensFor,
} from '../lib/catalogGroups';
import { 
  BRAND_IMAGES, 
  createBpc157PackshotSvg, 
  createSemaglutidePackshotSvg 
} from '../assets/productImages';
import { 
  Search, 
  SlidersHorizontal, 
  ShieldCheck, 
  Filter, 
  Truck, 
  Tag, 
  AlertTriangle, 
  MessageSquare, 
  Phone, 
  X,
  Eye,
  Layers,
  ChevronRight,
  Maximize2,
  LayoutGrid,
  Rows3,
  ChevronDown
} from 'lucide-react';

export const ShopPage: React.FC = () => {
  const { products, navigateTo } = useStore();
  const [selectedGroup, setSelectedGroup] = useState<CatalogGroupId>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [drawerProduct, setDrawerProduct] = useState<Product | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'purity'>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showVisualGallery, setShowVisualGallery] = useState(true);
  const [galleryModalImage, setGalleryModalImage] = useState<{ url: string; title: string; desc: string; badge: string } | null>(null);

  // Showcase Gallery Cards
  const showcaseCards = [
    {
      id: 'showcase-bpc',
      title: 'BPC-157 Healing Series',
      brand: 'Gold Bond Rado & Denik Pharma',
      image: createBpc157PackshotSvg('Gold Bond Rado'),
      badge: '≥99.7% HPLC Pure',
      tag: 'Cellular Repair',
      desc: 'Authentic sealed borosilicate vials with verified chromatographic test certificates and lot authentication.',
      categoryFilter: 'recovery',
      searchFilter: 'BPC'
    },
    {
      id: 'showcase-sema',
      title: 'Semaglutide & GLP-1 Series',
      brand: 'Sun Pharma & Metabolic Labs',
      image: createSemaglutidePackshotSvg('Sun Pharma'),
      badge: '2°C–8°C Cold Chain',
      tag: 'Metabolic & Retatrutide',
      desc: 'Pharmaceutical peptide formulation shipped in insulated thermal carriers directly from Delhi and Mumbai to Nepal.',
      categoryFilter: 'metabolic',
      searchFilter: 'Semaglutide'
    },
    {
      id: 'showcase-ghrp',
      title: 'Somatropin & GHRP Complete Kits',
      brand: 'Enhanced Pharma & Anabolic Monster',
      image: BRAND_IMAGES.ghrpKit,
      badge: '10-Vial Clinical Tray',
      tag: 'Growth Factor & HGH',
      desc: 'Complete 10-vial boxed sets with matching diluent ampoules, tamper-evident seals, and scratch-off QR verification.',
      categoryFilter: 'secretagogues',
      searchFilter: 'GHRP'
    },
    {
      id: 'showcase-supplies',
      title: 'Sterile Diluent & Essentials',
      brand: 'USP Grade Medical Tier',
      image: BRAND_IMAGES.supplies,
      badge: 'USP 0.9% Bac Water',
      tag: 'Preparation Kit',
      desc: '30ml sterile Bacteriostatic Water multi-dose vials, 31G U-100 precision syringes, and 70% IPA prep pads.',
      categoryFilter: 'supplies',
      searchFilter: 'Water'
    }
  ];

  // Extract unique brands
  const brands = ['all', ...Array.from(new Set(products.map(p => p.brand).filter(Boolean))) as string[]];

  // Search index covering names, aliases, codes, CAS numbers and batch IDs.
  // Built once per catalogue so typing stays cheap.
  const searchIndex = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of products) map.set(p.id, searchTokensFor(p));
    return map;
  }, [products]);

  // Counts for the group pills, measured after search and the other filters so
  // each pill shows how many results it would actually give.
  const preGroupProducts = useMemo(
    () =>
      products.filter(product => {
        if (selectedCategory !== 'all' && product.category !== selectedCategory) return false;
        if (selectedBrand !== 'all' && product.brand !== selectedBrand) return false;
        if (inStockOnly && !product.inStock) return false;
        return matchesQuery(product, searchQuery, searchIndex.get(product.id));
      }),
    [products, selectedCategory, selectedBrand, inStockOnly, searchQuery, searchIndex]
  );

  const counts = useMemo(() => groupCounts(preGroupProducts), [preGroupProducts]);

  const filteredProducts = preGroupProducts.filter(product => inGroup(product, selectedGroup));

  // Sort products by INR price
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-asc') return a.priceInr - b.priceInr;
    if (sortBy === 'price-desc') return b.priceInr - a.priceInr;
    if (sortBy === 'purity') return b.purityPercent - a.purityPercent;
    // default: popular
    return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 space-y-8">
      
      {/* Page Header */}
      <header className="pb-6 border-b border-[#CBD5CF]">
        <h1 className="text-4xl sm:text-5xl font-black text-[#0E2A23] leading-[1.05]">Shop</h1>
        <p className="mt-3 text-[17px] text-[#3F574D] max-w-[62ch]">
          Every batch has a purity test you can look up. Prices are in Nepali rupees (fixed from Indian rupee prices at 1:1.60), and delivery across Nepal takes 10 to 14 days.
        </p>
      </header>

      {/* Showcase Modal Lightbox */}
      {galleryModalImage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="relative max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#CBD5CF]">
            <div className="p-4 px-6 border-b border-[#CBD5CF] flex items-center justify-between bg-[#F7F9F8]">
              <div>
                <h3 className="font-black text-[#0E2A23] text-base">{galleryModalImage.title}</h3>
                <p className="text-xs text-[#4B635A]">{galleryModalImage.badge}</p>
              </div>
              <button
                onClick={() => setGalleryModalImage(null)}
                className="w-8 h-8 rounded-full bg-white border border-[#CBD5CF] flex items-center justify-center text-[#0E2A23] hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-neutral-900 flex items-center justify-center">
              <img
                src={galleryModalImage.url}
                alt={galleryModalImage.title}
                className="max-h-[60vh] w-auto max-w-full object-contain rounded-xl shadow-lg"
              />
            </div>
            <div className="p-4 px-6 bg-[#F7F9F8] text-xs text-[#4B635A] border-t border-[#CBD5CF]">
              {galleryModalImage.desc}
            </div>
          </div>
        </div>
      )}

      {/* Control Bar: Groups, Brands, Search, Sort & View */}
      <div className="space-y-4">
        {/* Group pills with live result counts, plus the grid/table toggle */}
        <div className="flex items-center gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none flex-1 min-w-0">
            {CATALOG_GROUPS.map((group) => {
              const count = counts[group.id];
              const isActive = selectedGroup === group.id;
              return (
                <button
                  key={group.id}
                  onClick={() => setSelectedGroup(group.id)}
                  aria-pressed={isActive}
                  title={count === 0 ? group.emptyNote : `${count} in ${group.label}`}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
                    isActive
                      ? 'bg-[#0E2A23] text-white border-[#0E2A23] shadow-xs'
                      : count === 0
                        ? 'bg-[#F7F9F8] text-[#8CA096] border-[#E4EBE7] hover:bg-[#F2F5F3]'
                        : 'bg-white text-[#0E2A23] border-[#CBD5CF] hover:bg-[#E4EBE7]'
                  }`}
                >
                  {group.label}
                  <span className={`ml-1.5 font-mono ${isActive ? 'text-white/70' : 'text-[#6F877C]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Grid / Table toggle */}
          <div
            className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-xl bg-[#F2F5F3] border border-[#CBD5CF] shrink-0"
            role="group"
            aria-label="Choose how the catalogue is shown"
          >
            {([
              { id: 'grid', label: 'Grid', Icon: LayoutGrid },
              { id: 'table', label: 'Table', Icon: Rows3 },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setViewMode(id)}
                aria-pressed={viewMode === id}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                  viewMode === id ? 'bg-[#0E2A23] text-white' : 'text-[#0E2A23] hover:bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Compact filter toggle: small screens only */}
        <div className="sm:hidden flex items-center gap-2">
          <button
            onClick={() => setFiltersOpen(o => !o)}
            aria-expanded={filtersOpen}
            className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#CBD5CF] text-xs font-bold text-[#0E2A23] flex items-center justify-between"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Search &amp; filters
              {(searchQuery.trim() || selectedBrand !== 'all' || inStockOnly) && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#0E2A23] text-white text-[10px]">on</span>
              )}
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[#F2F5F3] border border-[#CBD5CF] shrink-0">
            {([
              { id: 'grid', Icon: LayoutGrid, label: 'Grid view' },
              { id: 'table', Icon: Rows3, label: 'Table view' },
            ] as const).map(({ id, Icon, label }) => (
              <button
                key={id}
                onClick={() => setViewMode(id)}
                aria-label={label}
                aria-pressed={viewMode === id}
                className={`p-2 rounded-lg ${viewMode === id ? 'bg-[#0E2A23] text-white' : 'text-[#0E2A23]'}`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>

        {/* Brand Filter Pills */}
        <div className={`${filtersOpen ? 'flex' : 'hidden'} sm:flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs`}>
          <span className="font-bold text-[#4B635A] whitespace-nowrap flex items-center gap-1 pl-1">
            <Tag className="w-3.5 h-3.5" /> Brands:
          </span>
          {brands.map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBrand(b)}
              className={`px-3 py-1 rounded-lg font-semibold whitespace-nowrap transition-all ${
                selectedBrand === b
                  ? 'bg-[#3F574D] text-white font-bold'
                  : 'bg-[#F2F5F3] text-[#0E2A23] hover:bg-[#E4EBE7] border border-[#CBD5CF]'
              }`}
            >
              {b === 'all' ? 'All Brands' : b}
            </button>
          ))}
        </div>

        {/* Search, Sort & Toggle Row */}
        <div className={`${filtersOpen ? 'block' : 'hidden'} sm:block bg-white p-4 sm:p-5 rounded-2xl border border-[#CBD5CF] shadow-xs space-y-3.5`}>
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            {/* Search Bar Component */}
            <div className="flex-1 w-full">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search by name, alias, code, CAS or batch (e.g. BPC157, TB-500, reta, 137525-51-0, DEL-GB-HK9800)..."
                totalResults={sortedProducts.length}
                onClear={() => setSearchQuery('')}
              />
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end lg:self-start pt-1">
              {/* In-Stock Only checkbox */}
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0E2A23] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0E2A23] focus:ring-0 accent-[#0E2A23]"
                />
                <span>In-Stock Only</span>
              </label>

              {/* Sort Selector */}
              <div className="flex items-center gap-1.5 text-xs text-[#4B635A]">
                <span className="font-semibold">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-2 bg-[#F2F5F3] border border-[#CBD5CF] rounded-xl text-xs font-bold text-[#0E2A23] focus:outline-none"
                >
                  <option value="popular">Most Popular</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="purity">HPLC Purity (Highest)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Active Search Filter Banner */}
        {searchQuery.trim() && (
          <div className="bg-[#E4EBE7] border border-[#CBD5CF] px-4 py-2.5 rounded-xl flex items-center justify-between text-xs text-[#0E2A23]">
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-emerald-800" />
              <span>
                Matching name, alias, code, CAS or batch: <strong className="text-[#0A1F19]">"{searchQuery}"</strong> ({sortedProducts.length} {sortedProducts.length === 1 ? 'result' : 'results'} found)
              </span>
            </div>
            <button
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0E2A23] hover:text-[#0A1F19] bg-white px-2 py-0.5 rounded-md border border-[#CBD5CF] transition-colors"
            >
              <X className="w-3 h-3" /> Clear Filter
            </button>
          </div>
        )}
      </div>

      {/* Prominent Shipping Notice, Upfront Payment Policy & GHRP Update Banner */}
      <div className="bg-[#F7F9F8] border-2 border-[#CBD5CF] rounded-2xl p-5 space-y-3 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E4EBE7] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <span className="font-black text-[#0A1F19] block text-sm sm:text-base">
                Delhi & Mumbai Partner Sourced · Pre-booking in Advance Only (Strictly NO COD)
              </span>
              <span className="text-xs text-[#4B635A]">
                Orders are pre-booked with the supplier only after complete payment. Shipping &amp; Handling is flat <strong>{SHIPPING_LABEL}</strong> extra per order for temperature-controlled cold-chain transit across Nepal ({DELIVERY_WINDOW}).
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start md:self-center shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-[#0E2A23] text-white font-bold text-xs tracking-wide">
              {SHIPPING_LABEL} Shipping
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-red-100 text-red-800 font-bold text-xs">
              No COD · Pre-book only
            </span>
          </div>
        </div>

        {/* Dynamic Pricing, Unlisted Items & Chat Policy Strip */}
        <div className="bg-[#E4EBE7] rounded-xl p-4 border border-[#9FB2A8] space-y-2 text-xs text-[#10241E]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#0E2A23] text-white text-[10px] font-bold uppercase tracking-wider">
                  Live Sourcing Notice
                </span>
                <span className="font-black text-sm text-[#0A1F19]">
                  Always Ask for Today&rsquo;s Price &middot; Offers Change (Peptides &amp; AAs)
                </span>
              </div>
              <p className="text-[11px] text-[#1B4A3C] leading-relaxed">
                <strong>Every price on this page is a guide, not a quote.</strong> Synthesis batches, exchange rates and running offers all shift, so message us for the rate of the day before you pay &mdash; it may well be lower than the figure shown. Items marked <strong>&ldquo;{ASK_PRICE_LABEL}&rdquo;</strong> are in stock with no settled rate yet. Not all peptides, blends or Amino Acids (AAs) are listed here either, so ask for anything you do not see.
              </p>
            </div>
            <a
              href={askPriceUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-xs whitespace-nowrap self-start lg:self-center transition-all shadow-xs shrink-0 flex items-center gap-1.5"
            >
              <span>Ask for Price &amp; Offers (+977 9808318864)</span>
            </a>
          </div>

          <div className="pt-2 border-t border-[#CBD5CF] flex items-start gap-2 text-[11px] text-amber-900 bg-amber-50/80 p-2.5 rounded-lg border border-amber-200/80">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Strict Chat Policy:</strong> Direct WhatsApp and phone chats are <strong>strictly for sales enquiries, order placement, and payment QR</strong>. No spam or general information-only queries. Do your own research — read the extensive evidence guides, dosage calculators, and research summaries on this website and on our Instagram (<a href="https://instagram.com/peptidesnepal" target="_blank" rel="noopener noreferrer" className="font-bold underline text-amber-950">@peptidesnepal</a>) for information on various peptides and Amino Acids (AAs).
            </div>
          </div>
        </div>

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
      <div className="flex items-center justify-between gap-3 text-xs text-[#4B635A]">
        <span>
          Showing <strong>{sortedProducts.length}</strong> verified{' '}
          {selectedGroup === 'all'
            ? 'products'
            : `in ${CATALOG_GROUPS.find(g => g.id === selectedGroup)?.label}`}
        </span>
        <span className="hidden sm:flex items-center gap-1.5 font-semibold text-[#0E2A23]">
          <Truck className="w-3.5 h-3.5 text-[#C2362B]" />
          Delhi & Mumbai Transit to Nepal: {DELIVERY_WINDOW}
        </span>
      </div>

      {/* Catalogue: grid or table */}
      {sortedProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#CBD5CF] space-y-3">
          <p className="text-base font-bold text-[#0E2A23]">No products found matching your criteria</p>
          <p className="text-xs text-[#4B635A] max-w-[46ch] mx-auto">
            {CATALOG_GROUPS.find(g => g.id === selectedGroup)?.emptyNote}
          </p>
          <button
            onClick={() => {
              setSelectedGroup('all');
              setSelectedCategory('all');
              setSelectedBrand('all');
              setSearchQuery('');
              setInStockOnly(false);
            }}
            className="px-4 py-2 rounded-full bg-[#0E2A23] text-white text-xs font-bold mt-2"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <CatalogTable products={sortedProducts} onOpenDetails={setDrawerProduct} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedProducts.map((product) => (
            <ProductCard key={product.id} product={product} onOpenDetails={setDrawerProduct} />
          ))}
        </div>
      )}

      {/* Quick-look detail drawer */}
      <ProductDrawer product={drawerProduct} onClose={() => setDrawerProduct(null)} />

      {/* Nepal Delivery & Delhi & Mumbai Partner Sourcing Notice */}
      <div className="bg-[#E4EBE7] rounded-2xl p-6 border border-[#CBD5CF] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#0E2A23]">
        <div className="space-y-1">
          <strong className="block font-bold">Delhi & Mumbai Partner Sourcing:</strong>
          <p className="text-[#4B635A]">
            All peptide products are directly sourced through our exclusive Nepal partnership with premier Delhi and Mumbai peptides suppliers.
          </p>
        </div>
        <div className="space-y-1">
          <strong className="block font-bold">10 to 14 Days Nepal Transit:</strong>
          <p className="text-[#4B635A]">
            Orders take a minimum of 10 days and typically arrive within 14 days with verified cold-chain and insured delivery.
          </p>
        </div>
        <div className="space-y-1">
          <strong className="block font-bold">Fixed Indian Rupee Pricing:</strong>
          <p className="text-[#4B635A]">
            All prices are listed in Nepali rupees (रू), converted from our Indian supplier rates at a fixed 1:1.60. Active offers and discount codes are posted online here to ensure complete transparency.
          </p>
        </div>
      </div>

    </div>
  );
};
