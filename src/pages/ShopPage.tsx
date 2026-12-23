import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';

export const ShopPage: React.FC = () => {
  const { products } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'purity'>('popular');
  const [inStockOnly, setInStockOnly] = useState(false);

  // Extract unique brands
  const brands = ['all', ...Array.from(new Set(products.map(p => p.brand).filter(Boolean))) as string[]];

  // Filter products
  const filteredProducts = products.filter(product => {
    // Category
    if (selectedCategory !== 'all' && product.category !== selectedCategory) {
      return false;
    }
    // Brand
    if (selectedBrand !== 'all' && product.brand !== selectedBrand) {
      return false;
    }
    // In-stock
    if (inStockOnly && !product.inStock) {
      return false;
    }
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = product.name.toLowerCase().includes(q);
      const matchBrand = product.brand?.toLowerCase().includes(q);
      const matchSci = product.scientificName?.toLowerCase().includes(q);
      const matchBatch = product.batchNumber.toLowerCase().includes(q);
      const matchDesc = product.description.toLowerCase().includes(q);
      if (!matchName && !matchBrand && !matchSci && !matchBatch && !matchDesc) {
        return false;
      }
    }
    return true;
  });

  // Sort products by INR price
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-asc') return a.priceInr - b.priceInr;
    if (sortBy === 'price-desc') return b.priceInr - a.priceInr;
    if (sortBy === 'purity') return b.purityPercent - a.purityPercent;
    // default: popular
    return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
  });

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'secretagogues', label: 'GHRP & CJC/Ipam' },
    { id: 'recovery', label: 'BPC-157 & Recovery' },
    { id: 'hgh', label: 'HGH' },
    { id: 'metabolic', label: 'Metabolic' },
    { id: 'longevity', label: 'Longevity & Skin' },
    { id: 'supplies', label: 'Supplies' },
  ].map(c => ({ ...c, count: c.id === 'all' ? products.length : products.filter(p => p.category === c.id).length }));

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedBrand('all');
    setSearchQuery('');
    setInStockOnly(false);
  };

  const control = 'px-3 py-2.5 bg-white border border-[#CBD5CF] rounded-lg text-sm text-[#0E2A23] focus:outline-none focus:border-[#0E2A23]';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 space-y-8">
      <header className="pb-6 border-b border-[#CBD5CF]">
        <h1 className="text-4xl sm:text-5xl font-black text-[#0E2A23] leading-[1.05]">Shop</h1>
        <p className="mt-3 text-[17px] text-[#3F574D] max-w-[62ch]">
          Every batch has a purity test you can look up. Prices are in Nepali rupees, and delivery across Nepal takes 10 to 14 days.
        </p>
      </header>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#0E2A23] text-white'
                  : 'bg-white text-[#0E2A23] hover:bg-[#E4EBE7] border border-[#CBD5CF]'
              }`}
            >
              {cat.label} <span className="opacity-60 font-normal">{cat.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1 min-w-0">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search products"
              totalResults={sortedProducts.length}
              onClear={() => setSearchQuery('')}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="sr-only" htmlFor="shop-brand">Brand</label>
            <select id="shop-brand" value={selectedBrand} onChange={e => setSelectedBrand(e.target.value)} className={control}>
              {brands.map(b => (
                <option key={b} value={b}>{b === 'all' ? 'All brands' : b}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="shop-sort">Sort by</label>
            <select id="shop-sort" value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} className={control}>
              <option value="popular">Most popular</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="purity">Highest purity</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-[#0E2A23] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={e => setInStockOnly(e.target.checked)}
                className="w-4 h-4 accent-[#0E2A23]"
              />
              In stock
            </label>
          </div>
        </div>

        <p className="text-sm text-[#4B635A]">
          {sortedProducts.length} {sortedProducts.length === 1 ? 'product' : 'products'}
          {(searchQuery.trim() || selectedBrand !== 'all' || selectedCategory !== 'all' || inStockOnly) && (
            <button onClick={resetFilters} className="ml-3 font-semibold text-[#0E2A23] underline underline-offset-4">
              Clear filters
            </button>
          )}
        </p>
      </div>

      {/* Products */}
      {sortedProducts.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-[#CBD5CF] space-y-3">
          <p className="text-base font-bold text-[#0E2A23]">No products match these filters</p>
          <button onClick={resetFilters} className="px-5 py-2.5 rounded-lg bg-[#0E2A23] text-white text-sm font-semibold">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* How ordering works: one place for the policies */}
      <section className="rounded-xl bg-white border border-[#CBD5CF] p-6 sm:p-8">
        <h2 className="text-2xl font-extrabold text-[#0E2A23]">How ordering works</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 text-[15px]">
          <div>
            <dt className="font-bold text-[#0E2A23]">Full payment upfront</dt>
            <dd className="mt-1 text-[#3F574D]">Orders are placed only after complete payment. No cash on delivery.</dd>
          </div>
          <div>
            <dt className="font-bold text-[#0E2A23]">रू 7,200 flat shipping</dt>
            <dd className="mt-1 text-[#3F574D]">Per order (₹4,500), for temperature-controlled transit from our Delhi partner.</dd>
          </div>
          <div>
            <dt className="font-bold text-[#0E2A23]">10 to 14 days</dt>
            <dd className="mt-1 text-[#3F574D]">Delivery anywhere in Nepal. Prices are converted from Indian rupees at 1:1.60 and can change.</dd>
          </div>
          <div>
            <dt className="font-bold text-[#0E2A23]">Not listed?</dt>
            <dd className="mt-1 text-[#3F574D]">
              Not every peptide is on the site.{' '}
              <a
                href="https://wa.me/9779808318864?text=Namaste!%20I%20have%20a%20specific%20sales%20enquiry%20%2F%20unlisted%20peptide%20sourcing%20request."
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0E2A23] underline underline-offset-4"
              >
                Ask on WhatsApp
              </a>
              .
            </dd>
          </div>
        </dl>
        <p className="mt-6 pt-6 border-t border-[#E4EBE7] text-sm text-[#4B635A]">
          WhatsApp and phone are for orders, payment and sales questions only. For how a peptide works, read the guides here or on{' '}
          <a href="https://instagram.com/peptidesnepal" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            @peptidesnepal
          </a>
          .
        </p>
      </section>
    </div>
  );
};
