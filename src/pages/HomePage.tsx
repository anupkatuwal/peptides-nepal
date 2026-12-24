import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { COAModal } from '../components/COAModal';
import { BatchCOA } from '../types';
import { SequenceSpeller, KindKey, StatusChip } from '../components/design';
import {
  Search,
  ShieldCheck,
  Truck,
  Wallet,
  BadgeCheck,
  ArrowRight,
  RefreshCw,
  FlaskConical,
  X,
} from 'lucide-react';

type IgPost = { id: string; url: string; date: string; caption: string; images: string[] };

const INSTAGRAM = 'https://www.instagram.com/peptidesnepal/';

const QUICK_CATEGORIES = [
  { id: 'all', label: 'All Products' },
  { id: 'recovery', label: 'BPC-157 & Recovery' },
  { id: 'hgh', label: 'HGH Somatropin' },
  { id: 'metabolic', label: 'Metabolic / GLP-1' },
  { id: 'secretagogues', label: 'GHRP & CJC/Ipam' },
  { id: 'longevity', label: 'Longevity & Skin' },
  { id: 'supplies', label: 'Sterile Supplies' },
] as const;

function firstLine(caption: string) {
  return caption.split('\n')[0].replace(/\s*[\p{Extended_Pictographic}‍️]+\s*$/u, '').trim();
}

function shortDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

export const HomePage: React.FC = () => {
  const { products, guides, quizQuestions, getCOAByBatch, navigateTo } = useStore();

  // Hero instant search
  const [heroQuery, setHeroQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const instantMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.scientificName || '').toLowerCase().includes(q) ||
        p.batchNumber.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [heroQuery, products]);

  const submitHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo('shop', { category: 'all', query: heroQuery.trim() });
  };

  // Latest Instagram posts with skeleton + error recovery state
  const [posts, setPosts] = useState<IgPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState(false);

  const loadPosts = () => {
    setPostsLoading(true);
    setPostsError(false);
    fetch('/data/posts.json')
      .then(r => {
        if (!r.ok) throw new Error('Feed unavailable');
        return r.json();
      })
      .then((list: IgPost[]) => {
        if (Array.isArray(list)) {
          setPosts([...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3));
        }
      })
      .catch(() => setPostsError(true))
      .finally(() => setPostsLoading(false));
  };

  useEffect(() => {
    loadPosts();
  }, []);

  // One quiz question, answered right here.
  const q = quizQuestions[0];
  const [guess, setGuess] = useState<'myth' | 'fact' | null>(null);

  // Lab result lookup.
  const [batch, setBatch] = useState('');
  const [batchError, setBatchError] = useState('');
  const [openCOA, setOpenCOA] = useState<BatchCOA | null>(null);
  const lookUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch.trim()) return;
    const found = getCOAByBatch(batch.trim());
    if (found) {
      setBatchError('');
      setOpenCOA(found);
    } else {
      setBatchError(`No lab result for "${batch.trim()}". Check the batch code printed on the box, e.g. PN-2026-BPC157.`);
    }
  };

  const featured = products.filter(p => p.inStock !== false).slice(0, 6);

  return (
    <div className="pb-12">
      {/* ── Above-the-Fold Hero: Value Prop + Instant Search + Category Pills + Trust Bar ── */}
      <section className="relative border-b border-[#273831] bg-gradient-to-b from-[#0E1613] via-[#0A100D] to-[#090D0B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10 sm:pb-14">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#34D399]/10 border border-[#34D399]/30 text-[#34D399] text-xs font-bold tracking-wide uppercase">
              <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
              <span>HPLC Batch-Verified · Nepal Cold-Chain Supply</span>
            </div>

            <h1 className="mt-4 text-3xl sm:text-5xl lg:text-[56px] font-black text-[#F2F7F4] leading-[1.04] tracking-tight">
              Lab-verified peptides &amp; plain-language science for Nepal.
            </h1>

            <p className="prose-serif mt-4 text-base sm:text-lg text-[#B4C7BE] max-w-[60ch]">
              Transparent NPR pricing, batch-verifiable HPLC purity certificates, and PubMed-cited guides.
              Cold-chain dispatch across Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara in 10–14 days.
            </p>
          </div>

          {/* Instant Search Bar */}
          <form onSubmit={submitHeroSearch} className="mt-7 max-w-2xl relative">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#34D399] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={heroQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search BPC-157, Retatrutide, HGH, GHRP-6, Semaglutide, or batch code..."
                  aria-label="Instant product search"
                  className="w-full min-h-[48px] pl-11 pr-10 py-3 rounded-xl bg-[#111815] border border-[#273831] text-sm text-[#F2F7F4] placeholder:text-[#849D92] focus:outline-none focus:border-[#34D399] focus:ring-2 focus:ring-[#34D399]/20"
                />
                {heroQuery && (
                  <button
                    type="button"
                    onClick={() => setHeroQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#849D92] hover:text-[#F2F7F4]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="min-h-[48px] px-6 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-black text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0"
              >
                <span>Search Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Instant Search Dropdown */}
            {searchFocused && instantMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-2xl bg-[#111815] border border-[#395147] shadow-2xl overflow-hidden divide-y divide-[#1C2823]">
                {instantMatches.map(p => {
                  const npr = p.priceNpr || Math.round(p.priceInr * 1.6);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => navigateTo('product-detail', { slug: p.slug })}
                      className="w-full px-4 py-3 text-left hover:bg-[#16201C] flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#F2F7F4] block truncate">{p.name}</span>
                        <span className="text-xs text-[#849D92] block truncate">
                          {p.brand ? `${p.brand} · ` : ''}{p.purityPercent}% HPLC · Lot {p.batchNumber}
                        </span>
                      </div>
                      <span className="tabular-nums text-sm font-black text-[#34D399] shrink-0">
                        रू {npr.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="submit"
                  className="w-full px-4 py-2.5 text-xs font-bold text-[#34D399] bg-[#0D1310] hover:bg-[#16201C] text-center"
                >
                  View all matches for &ldquo;{heroQuery.trim()}&rdquo; in Shop →
                </button>
              </div>
            )}
          </form>

          {/* Quick Category Pills */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="Quick category shortcuts">
            {QUICK_CATEGORIES.map((cat) => (
              <a
                key={cat.id}
                href="/shop/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateTo('shop', { category: cat.id, query: '' });
                }}
                className="px-3.5 py-2 rounded-xl bg-[#111815] hover:bg-[#16201C] border border-[#273831] hover:border-[#34D399] text-xs font-bold text-[#B4C7BE] hover:text-[#F2F7F4] whitespace-nowrap transition-colors"
              >
                {cat.label}
              </a>
            ))}
          </div>

          {/* Visible Trust Indicators Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#111815] border border-[#273831] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#34D399]/12 text-[#34D399] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-[#F2F7F4] uppercase tracking-wide">Batch / COA Verified</p>
                <p className="text-xs text-[#849D92] mt-0.5 tabular-nums">≥99% HPLC purity reports + scratch-off authenticity codes.</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111815] border border-[#273831] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#34D399]/12 text-[#34D399] flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-[#F2F7F4] uppercase tracking-wide">Transparent NPR Pricing</p>
                <p className="text-xs text-[#849D92] mt-0.5 tabular-nums">Pegged 1:1.60 INR · eSewa, Khalti, Fonepay &amp; Bank.</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111815] border border-[#273831] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/12 text-[#F59E0B] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-[#F2F7F4] uppercase tracking-wide">Nepal Cold-Chain (10–14d)</p>
                <p className="text-xs text-[#849D92] mt-0.5">Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi &amp; Pokhara.</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111815] border border-[#273831] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#60A5FA]/12 text-[#60A5FA] flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-black text-[#F2F7F4] uppercase tracking-wide">PubMed &amp; WADA Cited</p>
                <p className="text-xs text-[#849D92] mt-0.5">Plain-language DDA &amp; anti-doping status on every guide.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured Verified Catalog ── */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#34D399]">Lab-Tested Catalog</span>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black text-[#F2F7F4] leading-tight">
                Featured supply across Nepal
              </h2>
              <p className="mt-2 text-sm text-[#B4C7BE] max-w-[62ch]">
                Compare specs side-by-side, inspect Quick View without losing scroll position, or browse all{' '}
                <span className="tabular-nums font-bold text-[#F2F7F4]">{products.length}</span> verified listings.
              </p>
            </div>
            <a
              href="/shop/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigateTo('shop', { category: 'all', query: '' });
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#16201C] border border-[#395147] hover:border-[#34D399] text-[#F2F7F4] hover:text-[#34D399] font-bold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <span>See all {products.length} products</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* ── Evidence Board + Interactive Amino Sequence ── */}
      <section className="border-y border-[#273831] bg-[#0D1310]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-10 lg:gap-14">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#34D399]">Evidence &amp; Regulation</span>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black text-[#F2F7F4] leading-tight">
                Where each peptide stands
              </h2>
              <p className="prose-serif mt-3 text-base text-[#B4C7BE]">
                One question decides most of what you should believe: has it been approved for people, is it still in trials,
                or has it only been studied in labs and animals?
              </p>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex gap-3 items-start"><dt><StatusChip status="Approved" /></dt><dd className="text-[#B4C7BE] pt-0.5">Licensed medicine, prescribed by a doctor.</dd></div>
                <div className="flex gap-3 items-start"><dt><StatusChip status="In trials" /></dt><dd className="text-[#B4C7BE] pt-0.5">Being tested in people. Not approved yet.</dd></div>
                <div className="flex gap-3 items-start"><dt><StatusChip status="Not approved" /></dt><dd className="text-[#B4C7BE] pt-0.5">Lab and animal studies only.</dd></div>
              </dl>
              <div className="mt-6">
                <a
                  href="/guides/"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateTo('guides');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16201C] border border-[#395147] hover:border-[#34D399] text-xs font-bold text-[#F2F7F4] hover:text-[#34D399] transition-colors"
                >
                  <span>Read all evidence guides</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <ul className="border-t border-[#273831] min-w-0">
              {guides.map(g => (
                <li key={g.id} className="border-b border-[#273831]">
                  <a
                    href={`/guides/${g.slug || g.id}/`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      navigateTo('guides', { id: g.id });
                    }}
                    className="w-full text-left py-4 flex items-center gap-4 group hover:bg-[#111815] px-3 -mx-3 rounded-xl transition-colors"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-base sm:text-lg font-bold text-[#F2F7F4] group-hover:text-[#34D399] transition-colors">{g.name}</span>
                      <span className="block text-xs text-[#849D92] truncate mt-0.5">{g.aka}</span>
                    </span>
                    <StatusChip status={g.status} label={g.badge} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Peptide Sequence Explorer */}
          <div className="rounded-2xl bg-[#111815] border border-[#273831] p-6 sm:p-8">
            <h3 className="text-lg font-black text-[#F2F7F4]">Interactive amino-acid sequence explorer</h3>
            <p className="text-xs text-[#849D92] mt-1 mb-5">Each tile represents one amino acid in the peptide chain. Tap any letter to inspect its chemical property.</p>
            <SequenceSpeller />
            <KindKey className="mt-5 pt-4 border-t border-[#1C2823]" />
          </div>
        </div>
      </section>

      {/* ── Quick Tools: Myth Quiz + Batch COA Lookup ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 grid lg:grid-cols-2 gap-6">
        {q && (
          <div className="rounded-2xl bg-[#111815] border border-[#273831] p-6 sm:p-8 flex flex-col">
            <span className="text-xs font-bold uppercase tracking-widest text-[#F59E0B]">Evidence Check</span>
            <h2 className="mt-1 text-2xl font-black text-[#F2F7F4]">Myth or fact?</h2>
            <p className="prose-serif mt-4 text-lg text-[#F2F7F4]">&ldquo;{q.statement}&rdquo;</p>
            <div className="mt-6 flex gap-3">
              {(['myth', 'fact'] as const).map(choice => (
                <button
                  key={choice}
                  onClick={() => setGuess(choice)}
                  aria-pressed={guess === choice}
                  className={`flex-1 min-h-[44px] py-2.5 rounded-xl border font-bold text-sm capitalize transition-colors ${
                    guess === choice
                      ? 'bg-[#34D399] text-[#04150F] border-[#34D399]'
                      : 'bg-[#16201C] border-[#273831] text-[#F2F7F4] hover:border-[#34D399]'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
            {guess && (
              <div className="mt-5 text-sm rounded-xl bg-[#090D0B] border border-[#273831] p-4" aria-live="polite">
                <p className={`font-bold ${guess === q.answer ? 'text-[#34D399]' : 'text-[#FCA5A5]'}`}>
                  {guess === q.answer ? 'Correct.' : 'Not quite.'} It&rsquo;s a {q.answer}.
                </p>
                <p className="mt-1 text-[#B4C7BE] text-xs leading-relaxed">{q.explanation}</p>
              </div>
            )}
            <a
              href="/myth-or-fact/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigateTo('quiz');
              }}
              className="mt-auto pt-6 self-start text-sm font-bold text-[#34D399] hover:underline underline-offset-4"
            >
              Try all {quizQuestions.length} questions →
            </a>
          </div>
        )}

        <div className="rounded-2xl bg-[#111815] border border-[#273831] p-6 sm:p-8 flex flex-col">
          <span className="text-xs font-bold uppercase tracking-widest text-[#34D399]">COA Verification</span>
          <h2 className="mt-1 text-2xl font-black text-[#F2F7F4]">Check a lab result</h2>
          <p className="mt-3 text-sm text-[#B4C7BE] max-w-[46ch]">
            Every box carries a batch code. Enter it to verify HPLC purity and view the analytical certificate.
          </p>
          <form onSubmit={lookUp} className="mt-6 flex flex-col sm:flex-row gap-3">
            <label className="sr-only" htmlFor="batch-code">Batch code</label>
            <input
              id="batch-code"
              value={batch}
              onChange={e => setBatch(e.target.value)}
              placeholder="e.g. PN-2026-BPC157"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#273831] bg-[#090D0B] text-sm font-mono text-[#F2F7F4] placeholder:text-[#849D92] focus:outline-none focus:border-[#34D399]"
            />
            <button type="submit" className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-black text-sm transition-colors">
              Show result
            </button>
          </form>
          {batchError && <p className="mt-3 text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl px-3 py-2" role="alert">{batchError}</p>}
          <button onClick={() => navigateTo('lab-results')} className="mt-auto pt-6 self-start text-sm font-bold text-[#34D399] hover:underline underline-offset-4">
            See all lab results →
          </button>
        </div>
      </section>

      {/* ── Instagram Research Feed (with Skeleton Loader + Error Recovery) ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        <div className="rounded-3xl bg-[#111815] border border-[#273831] p-6 sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#34D399]">@peptidesnepal</span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-black text-[#F2F7F4] leading-tight">Latest research posts</h2>
              <p className="mt-1.5 text-sm text-[#B4C7BE] max-w-[52ch]">A new science breakdown every other day, with sources cited in the first comment.</p>
            </div>
            <div className="flex items-center gap-2.5">
              <a
                href="/posts/"
                className="px-4 py-2.5 rounded-xl bg-[#16201C] border border-[#273831] hover:border-[#34D399] text-[#F2F7F4] font-bold text-xs transition-colors"
              >
                All posts archive
              </a>
              <a
                href={INSTAGRAM}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#34D399] hover:bg-[#24B883] text-[#04150F] font-black text-xs transition-colors"
              >
                Follow Instagram
              </a>
            </div>
          </div>

          {postsLoading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-3" aria-busy="true" aria-label="Loading latest Instagram research posts">
              {[0, 1, 2].map(i => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[4/5] rounded-2xl skeleton" />
                  <div className="h-3 w-20 rounded skeleton" />
                  <div className="h-4 w-5/6 rounded skeleton" />
                </div>
              ))}
            </div>
          ) : postsError ? (
            <div className="mt-8 rounded-2xl bg-[#090D0B] border border-[#273831] p-6 text-center space-y-3" role="alert">
              <p className="text-sm font-bold text-[#F2F7F4]">Could not load the latest Instagram posts.</p>
              <p className="text-xs text-[#849D92]">You can retry loading the feed or view the static archive directly.</p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={loadPosts}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#34D399] text-[#04150F] text-xs font-black"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
                <a href="/posts/" className="px-4 py-2 rounded-xl bg-[#16201C] border border-[#273831] text-xs font-bold text-[#F2F7F4]">
                  Open /posts/ Archive
                </a>
              </div>
            </div>
          ) : posts.length > 0 ? (
            <ul className="mt-8 grid gap-6 sm:grid-cols-3">
              {posts.map(p => (
                <li key={p.id}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="block group">
                    <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-[#090D0B] border border-[#273831]">
                      {p.images?.[0] && (
                        <img
                          src={p.images[0]}
                          alt={firstLine(p.caption) || 'Peptides Nepal research post'}
                          width={400}
                          height={500}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                      )}
                    </div>
                    <p className="mt-3 text-xs text-[#849D92] tabular-nums">{shortDate(p.date)}</p>
                    <p className="mt-1 text-sm font-bold text-[#F2F7F4] leading-snug group-hover:text-[#34D399] transition-colors">{firstLine(p.caption)}</p>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {openCOA && <COAModal coa={openCOA} onClose={() => setOpenCOA(null)} />}
    </div>
  );
};
