import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { COAModal } from '../components/COAModal';
import { DirectoryDisclaimer } from '../components/DirectoryDisclaimer';
import { AskUsNote } from '../components/AskUsNote';
import { BatchCOA } from '../types';
import { SequenceSpeller, KindKey, StatusChip } from '../components/design';
import { DIRECTORY_TITLE } from '../lib/directoryConfig';
import { SOCIAL_PROFILES } from '../lib/socialUtm';
import {
  Search,
  ShieldCheck,
  MapPin,
  ArrowRight,
  RefreshCw,
  FlaskConical,
  Lock,
  X,
} from 'lucide-react';

type IgPost = { id: string; url: string; date: string; caption: string; images: string[] };

const INSTAGRAM = SOCIAL_PROFILES.instagram.url;

const QUICK_CATEGORIES = [
  { id: 'all', label: 'All Directory Entries' },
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
  const { products, isApprovedMember, currentUser, approvalStatus, guides, quizQuestions, getCOAByBatch, navigateTo } = useStore();

  // Hero instant search (only active for owner-approved members)
  const [heroQuery, setHeroQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const instantMatches = useMemo(() => {
    if (!isApprovedMember) return [];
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
  }, [heroQuery, products, isApprovedMember]);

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
      setBatchError(`No reference record for "${batch.trim()}". Check the lot code printed on a reference record, e.g. PN-2026-BPC157.`);
    }
  };

  const featured = isApprovedMember ? products.filter(p => p.inStock !== false).slice(0, 6) : [];

  return (
    <div className="pb-12">
      {/* ── Above-the-Fold Hero: Editorial Value Prop + Member Access or Search ── */}
      <section className="border-b border-[#E2DDD3] bg-[#FAF8F4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#184B3C]">
              Kathmandu · Lalitpur · Bhaktapur · Pokhara · Nepal-Wide Education
            </p>

            <h1 className="mt-3 text-3xl sm:text-5xl lg:text-[54px] font-black text-[#16201B] leading-[1.05] tracking-tight">
              Peptide science &amp; Informational Pharmacy Directory for Nepal.
            </h1>

            <p className="prose-serif mt-4 text-base sm:text-lg text-[#4A5750] max-w-[60ch]">
              PubMed-cited evidence guides, steroid harm reduction, counterfeit/UGL warnings, and DDA/FDA/WHO-aligned pharmacy verification across 17 Nepal cities. Product listings and photos are private and unlocked only after owner-approved website registration.
            </p>
          </div>

          {isApprovedMember ? (
            <>
              {/* Instant Search Bar (Approved Members Only) */}
              <form onSubmit={submitHeroSearch} className="mt-7 max-w-2xl relative">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#184B3C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={heroQuery}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Search BPC-157, Retatrutide, HGH, Semaglutide, or reference lot..."
                      aria-label="Search Informational Pharmacy Directory"
                      className="w-full min-h-[48px] pl-11 pr-10 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2DDD3] text-sm text-[#16201B] placeholder:text-[#6E7B74] focus:outline-none focus:border-[#184B3C] focus:ring-2 focus:ring-[#184B3C]/20"
                    />
                    {heroQuery && (
                      <button
                        type="button"
                        onClick={() => setHeroQuery('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#6E7B74] hover:text-[#16201B]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="min-h-[48px] px-6 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0"
                  >
                    <span>Search Directory</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Instant Search Dropdown */}
                {searchFocused && instantMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-2xl bg-[#FFFFFF] border border-[#C9C2B5] shadow-2xl overflow-hidden divide-y divide-[#EAE6DD]">
                    {instantMatches.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onMouseDown={() => navigateTo('product-detail', { slug: p.slug })}
                        className="w-full px-4 py-3 text-left hover:bg-[#F3F0EA] flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-[#16201B] block truncate">{p.name}</span>
                          <span className="text-xs text-[#6E7B74] block truncate">
                            {p.brand ? `${p.brand} · ` : ''}{p.categoryLabel} · Lot {p.batchNumber}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-[#184B3C] shrink-0">
                          Directory →
                        </span>
                      </button>
                    ))}
                    <button
                      type="submit"
                      className="w-full px-4 py-2.5 text-xs font-bold text-[#184B3C] bg-[#F3F0EA] text-center"
                    >
                      View all matches for &ldquo;{heroQuery.trim()}&rdquo; in Directory →
                    </button>
                  </div>
                )}
              </form>

              {/* Quick Category Pills */}
              <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none" aria-label="Quick directory category shortcuts">
                {QUICK_CATEGORIES.map((cat) => (
                  <a
                    key={cat.id}
                    href="/shop/"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      navigateTo('shop', { category: cat.id, query: '' });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#F3F0EA] border border-[#E2DDD3] hover:border-[#184B3C] text-xs font-bold text-[#4A5750] hover:text-[#16201B] whitespace-nowrap transition-colors"
                  >
                    {cat.label}
                  </a>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('shop')}
                className="min-h-[48px] px-6 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-sm inline-flex items-center gap-2 transition-colors shadow-xs"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {!currentUser
                    ? 'Register for Members-Only Access'
                    : approvalStatus === 'rejected'
                    ? 'View Access Status'
                    : 'Check Registration Approval Status'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="/locations/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateTo('locations');
                }}
                className="min-h-[48px] px-5 rounded-xl bg-[#FFFFFF] hover:bg-[#F3F0EA] border border-[#C9C2B5] text-[#16201B] font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#184B3C]" />
                <span>Explore 17 Nepal Cities Hub</span>
              </a>
            </div>
          )}

          {/* Visible Compliance & Public Guidance Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#184B3C]/12 text-[#184B3C] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-black text-[#16201B] uppercase tracking-wide">DDA, FDA &amp; WHO Aligned</p>
                <p className="text-xs text-[#6E7B74] mt-0.5">Informational Pharmacy Directory only. No direct checkout for Rx drugs or peptides.</p>
              </div>
            </div>

            <a
              href="/locations/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigateTo('locations');
              }}
              className="rounded-2xl bg-[#FFFFFF] hover:border-[#184B3C] border border-[#E2DDD3] p-4 flex items-start gap-3 transition-colors"
            >
              <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/12 text-[#F59E0B] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-black text-[#16201B] uppercase tracking-wide">17 Nepal Cities Hub →</p>
                <p className="text-xs text-[#6E7B74] mt-0.5">Kathmandu, Lalitpur, Pokhara, Bharatpur, Biratnagar, Butwal, Birgunj &amp; Tier 3 cities.</p>
              </div>
            </a>

            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#1D4ED8]/12 text-[#1D4ED8] flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-black text-[#16201B] uppercase tracking-wide">PubMed &amp; WADA Cited</p>
                <p className="text-xs text-[#6E7B74] mt-0.5">Plain-language DDA, anti-doping, and fake-UGL harm-reduction guidance.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Members-Only Catalog Notice (Guests/Unapproved) OR Featured Entries (Approved Members) ── */}
      {isApprovedMember && featured.length > 0 ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-6">
          <DirectoryDisclaimer compact />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#184B3C]">{DIRECTORY_TITLE}</span>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black text-[#16201B] leading-tight">
                Featured directory reference entries
              </h2>
              <p className="mt-2 text-sm text-[#4A5750] max-w-[62ch]">
                Inspect compound specifications, regulatory context, and DDA verification links across{' '}
                <span className="tabular-nums font-bold text-[#16201B]">{products.length}</span> reference entries—plus clearly separated legal wellness supplements.
              </p>
            </div>
            <a
              href="/shop/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigateTo('shop', { category: 'all', query: '' });
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] hover:text-[#184B3C] font-bold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <span>Open {DIRECTORY_TITLE}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
          <AskUsNote contextLabel="home_featured" />
        </section>
      ) : (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-14 space-y-6">
          <DirectoryDisclaimer compact />
          <div className="rounded-3xl bg-[#0A1F19] text-[#F2F7F4] border border-[#184B3C] p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#184B3C] text-[#34D399] text-[11px] font-black uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" />
                <span>Private · Registration &amp; Owner Approval Required</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Product listings &amp; photos are for approved members only
              </h2>
              <p className="text-sm text-[#C7D6CE] leading-relaxed">
                To view products, pictures, and catalog listings, register an account on this website and wait for manual approval from the Peptides Nepal owner. Public educational guides, Nepal city resources, and our inquiry desk remain open to everyone.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo('shop')}
                className="min-h-[46px] px-6 py-3 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-[#062018] font-black text-sm inline-flex items-center gap-2 transition-colors"
              >
                <span>{currentUser ? 'Check Approval Status' : 'Register / Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="min-h-[46px] px-5 py-3 rounded-xl bg-[#162D25] hover:bg-[#1E3B31] border border-[#2C4F43] text-white font-bold text-sm transition-colors"
              >
                Ask Us a Question
              </button>
            </div>
          </div>
          <AskUsNote contextLabel="home_locked" />
        </section>
      )}

      {/* ── Evidence Board + Interactive Amino Sequence ── */}
      <section className="border-y border-[#E2DDD3] bg-[#F3F0EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-10 lg:gap-14">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#184B3C]">Evidence &amp; Regulation</span>
              <h2 className="mt-1 text-2xl sm:text-4xl font-black text-[#16201B] leading-tight">
                Where each peptide stands
              </h2>
              <p className="prose-serif mt-3 text-base text-[#4A5750]">
                One question decides most of what you should believe: has it been approved for people, is it still in trials,
                or has it only been studied in labs and animals?
              </p>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex gap-3 items-start"><dt><StatusChip status="Approved" /></dt><dd className="text-[#4A5750] pt-0.5">Licensed medicine, prescribed by a doctor.</dd></div>
                <div className="flex gap-3 items-start"><dt><StatusChip status="In trials" /></dt><dd className="text-[#4A5750] pt-0.5">Being tested in people. Not approved yet.</dd></div>
                <div className="flex gap-3 items-start"><dt><StatusChip status="Not approved" /></dt><dd className="text-[#4A5750] pt-0.5">Lab and animal studies only.</dd></div>
              </dl>
              <div className="mt-6">
                <a
                  href="/guides/"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateTo('guides');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-xs font-bold text-[#16201B] hover:text-[#184B3C] transition-colors"
                >
                  <span>Read all evidence guides</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <ul className="border-t border-[#E2DDD3] min-w-0">
              {guides.map(g => (
                <li key={g.id} className="border-b border-[#E2DDD3]">
                  <a
                    href={`/guides/${g.slug || g.id}/`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      navigateTo('guides', { id: g.id });
                    }}
                    className="w-full text-left py-4 flex items-center gap-4 group hover:bg-[#FFFFFF] px-3 -mx-3 rounded-xl transition-colors"
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block text-base sm:text-lg font-bold text-[#16201B] group-hover:text-[#184B3C] transition-colors">{g.name}</span>
                      <span className="block text-xs text-[#6E7B74] truncate mt-0.5">{g.aka}</span>
                    </span>
                    <StatusChip status={g.status} label={g.badge} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Peptide Sequence Explorer */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-6 sm:p-8">
            <h3 className="text-lg font-black text-[#16201B]">Interactive amino-acid sequence explorer</h3>
            <p className="text-xs text-[#6E7B74] mt-1 mb-5">Each tile represents one amino acid in the peptide chain. Tap any letter to inspect its chemical property.</p>
            <SequenceSpeller />
            <KindKey className="mt-5 pt-4 border-t border-[#EAE6DD]" />
          </div>
        </div>
      </section>

      {/* ── Quick Tools: Myth Quiz + Batch COA Lookup ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16 grid lg:grid-cols-2 gap-6">
        {q && (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-6 sm:p-8 flex flex-col">
            <span className="text-xs font-bold uppercase tracking-widest text-[#F59E0B]">Evidence Check</span>
            <h2 className="mt-1 text-2xl font-black text-[#16201B]">Myth or fact?</h2>
            <p className="prose-serif mt-4 text-lg text-[#16201B]">&ldquo;{q.statement}&rdquo;</p>
            <div className="mt-6 flex gap-3">
              {(['myth', 'fact'] as const).map(choice => (
                <button
                  key={choice}
                  onClick={() => setGuess(choice)}
                  aria-pressed={guess === choice}
                  className={`flex-1 min-h-[44px] py-2.5 rounded-xl border font-bold text-sm capitalize transition-colors ${
                    guess === choice
                      ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                      : 'bg-[#F3F0EA] border-[#E2DDD3] text-[#16201B] hover:border-[#184B3C]'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
            {guess && (
              <div className="mt-5 text-sm rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] p-4" aria-live="polite">
                <p className={`font-bold ${guess === q.answer ? 'text-[#184B3C]' : 'text-[#991B1B]'}`}>
                  {guess === q.answer ? 'Correct.' : 'Not quite.'} It&rsquo;s a {q.answer}.
                </p>
                <p className="mt-1 text-[#4A5750] text-xs leading-relaxed">{q.explanation}</p>
              </div>
            )}
            <a
              href="/myth-or-fact/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigateTo('quiz');
              }}
              className="mt-auto pt-6 self-start text-sm font-bold text-[#184B3C] hover:underline underline-offset-4"
            >
              Try all {quizQuestions.length} questions →
            </a>
          </div>
        )}

        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-6 sm:p-8 flex flex-col">
          <span className="text-xs font-bold uppercase tracking-widest text-[#184B3C]">COA Verification</span>
          <h2 className="mt-1 text-2xl font-black text-[#16201B]">Check a lab result</h2>
          <p className="mt-3 text-sm text-[#4A5750] max-w-[46ch]">
            Every box carries a batch code. Enter it to verify HPLC purity and view the analytical certificate.
          </p>
          <form onSubmit={lookUp} className="mt-6 flex flex-col sm:flex-row gap-3">
            <label className="sr-only" htmlFor="batch-code">Batch code</label>
            <input
              id="batch-code"
              value={batch}
              onChange={e => setBatch(e.target.value)}
              placeholder="e.g. PN-2026-BPC157"
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#FAF8F4] text-sm font-mono text-[#16201B] placeholder:text-[#6E7B74] focus:outline-none focus:border-[#184B3C]"
            />
            <button type="submit" className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-sm transition-colors">
              Show result
            </button>
          </form>
          {batchError && <p className="mt-3 text-xs text-[#991B1B] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl px-3 py-2" role="alert">{batchError}</p>}
          <button onClick={() => navigateTo('lab-results')} className="mt-auto pt-6 self-start text-sm font-bold text-[#184B3C] hover:underline underline-offset-4">
            See all lab results →
          </button>
        </div>
      </section>

      {/* ── Instagram Research Feed (with Skeleton Loader + Error Recovery) ── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E2DDD3] p-6 sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#184B3C]">@peptidesnepal</span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-black text-[#16201B] leading-tight">Latest research posts</h2>
              <p className="mt-1.5 text-sm text-[#4A5750] max-w-[52ch]">A new science breakdown every other day, with sources cited in the first comment.</p>
            </div>
            <div className="flex items-center gap-2.5">
              <a
                href="/posts/"
                className="px-4 py-2.5 rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] hover:border-[#184B3C] text-[#16201B] font-bold text-xs transition-colors"
              >
                All posts archive
              </a>
              <a
                href={INSTAGRAM}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] font-black text-xs transition-colors"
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
            <div className="mt-8 rounded-2xl bg-[#FAF8F4] border border-[#E2DDD3] p-6 text-center space-y-3" role="alert">
              <p className="text-sm font-bold text-[#16201B]">Could not load the latest Instagram posts.</p>
              <p className="text-xs text-[#6E7B74]">You can retry loading the feed or view the static archive directly.</p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={loadPosts}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#184B3C] text-[#FFFFFF] text-xs font-black"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
                <a href="/posts/" className="px-4 py-2 rounded-xl bg-[#F3F0EA] border border-[#E2DDD3] text-xs font-bold text-[#16201B]">
                  Open /posts/ Archive
                </a>
              </div>
            </div>
          ) : posts.length > 0 ? (
            <ul className="mt-8 grid gap-6 sm:grid-cols-3">
              {posts.map(p => (
                <li key={p.id}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="block group">
                    <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-[#FAF8F4] border border-[#E2DDD3]">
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
                    <p className="mt-3 text-xs text-[#6E7B74] tabular-nums">{shortDate(p.date)}</p>
                    <p className="mt-1 text-sm font-bold text-[#16201B] leading-snug group-hover:text-[#184B3C] transition-colors">{firstLine(p.caption)}</p>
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
