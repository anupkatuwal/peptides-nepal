import React, { useMemo, useState } from 'react';
import {
  MapPin,
  ThermometerSnowflake,
  ShieldCheck,
  Activity,
  ExternalLink,
  Share2,
  Copy,
  Check,
  BookOpen,
} from 'lucide-react';
import { NEPAL_CITY_TIERS, NEPAL_LOCATIONS, type CityTier } from '../lib/locations';
import {
  MEDICAL_REVIEW_METADATA,
  OFFICIAL_VERIFICATION_LINKS,
  resolveOutboundPharmacyLink,
} from '../lib/directoryConfig';
import {
  SOCIAL_PROFILES,
  SOCIAL_UTM_PRESETS,
  buildSocialUtmUrl,
  type SocialPlatform,
} from '../lib/socialUtm';
import { trackOutboundDirectoryClick } from '../lib/analytics';
import { DirectoryDisclaimer } from '../components/DirectoryDisclaimer';
import { FakeUglWarning } from '../components/FakeUglWarning';
import { AskUsNote } from '../components/AskUsNote';
import {
  BreadcrumbJsonLd,
  FaqPageJsonLd,
  MedicalWebPageJsonLd,
} from '../components/JsonLd';

export const LocationsPage: React.FC = () => {
  const [selectedTier, setSelectedTier] = useState<'all' | CityTier>('all');
  const [utmCitySlug, setUtmCitySlug] = useState<string>('kathmandu');
  const [utmPlatform, setUtmPlatform] = useState<SocialPlatform>('instagram');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const primaryOutbound = useMemo(() => resolveOutboundPharmacyLink(), []);

  const visibleLocations = useMemo(
    () =>
      selectedTier === 'all'
        ? NEPAL_LOCATIONS
        : NEPAL_LOCATIONS.filter((loc) => loc.tier === selectedTier),
    [selectedTier]
  );

  const allFaqs = useMemo(
    () => NEPAL_LOCATIONS.map((loc) => loc.localFaq),
    []
  );

  const generatedCityUtmUrl = useMemo(
    () =>
      buildSocialUtmUrl({
        path: `/locations/#${utmCitySlug}`,
        source: utmPlatform,
        campaign: utmCitySlug,
      }),
    [utmCitySlug, utmPlatform]
  );

  const handleCopy = (url: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => undefined);
    }
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl((cur) => (cur === url ? null : cur)), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-8">
      <BreadcrumbJsonLd
        items={[
          { name: 'Peptides Nepal', path: '/' },
          { name: 'Nepal Locations Hub', path: '/locations/' },
        ]}
      />
      <MedicalWebPageJsonLd
        id="locations-medical-page"
        path="/locations/"
        headline="Nepal City Guides: Licensed Pharmacy Verification & Harm Reduction (Tier 1–3 Cities)"
        description="Localized climate/storage realities, DDA pharmacy verification checklists, bloodwork context, and harm-reduction FAQs across 17 major Nepal cities."
        aboutName="Healthcare Pharmacy Verification and Harm Reduction Across Nepal"
      />
      <FaqPageJsonLd id="locations-faq" path="/locations/" faqs={allFaqs} />

      {/* Header */}
      <header className="pb-6 border-b border-[#E2DDD3] space-y-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#184B3C]">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          Localized Harm-Reduction &amp; Pharmacy Verification Hub
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-[#16201B] leading-[1.04]">
          Nepal Cities Hub (Tier 1–3)
        </h1>
        <p className="text-sm sm:text-base text-[#4A5750] max-w-[70ch]">
          Unique, city-specific pharmacy verification guidance, regional climate/cold-chain storage realities,
          diagnostic bloodwork access, and harm-reduction FAQs across 17 Nepali municipalities—from Kathmandu Valley
          to Pokhara, Chitwan, and Terai border corridors.
        </p>

        {/* Quick City Jump Strip */}
        <nav aria-label="Jump to city section" className="flex flex-wrap gap-1.5 pt-2">
          {NEPAL_LOCATIONS.map((loc) => (
            <a
              key={loc.slug}
              href={`#${loc.slug}`}
              className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] hover:border-[#184B3C] text-[11px] font-semibold text-[#4A5750] hover:text-[#184B3C] transition-colors"
            >
              {loc.alternateName ? `${loc.name} (${loc.alternateName})` : loc.name}
            </a>
          ))}
        </nav>
      </header>

      {/* Persistent Directory Disclaimer */}
      <DirectoryDisclaimer />

      {/* Tier Overview + Filter Controls */}
      <section aria-label="Filter by Nepal city tier" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="City tiers">
          <button
            type="button"
            onClick={() => setSelectedTier('all')}
            aria-pressed={selectedTier === 'all'}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors ${
              selectedTier === 'all'
                ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                : 'bg-[#FFFFFF] text-[#4A5750] border-[#E2DDD3] hover:border-[#184B3C]'
            }`}
          >
            All 17 Cities
          </button>
          {NEPAL_CITY_TIERS.map((t) => (
            <button
              key={t.tier}
              type="button"
              onClick={() => setSelectedTier(t.tier)}
              aria-pressed={selectedTier === t.tier}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors ${
                selectedTier === t.tier
                  ? 'bg-[#184B3C] text-[#FFFFFF] border-[#184B3C]'
                  : 'bg-[#FFFFFF] text-[#4A5750] border-[#E2DDD3] hover:border-[#184B3C]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {NEPAL_CITY_TIERS.map((tierInfo) => (
            <div
              key={tierInfo.tier}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 space-y-1.5"
            >
              <h2 className="text-xs font-black uppercase tracking-wider text-[#184B3C]">
                {tierInfo.label}
              </h2>
              <p className="text-xs text-[#4A5750] leading-relaxed">{tierInfo.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Outbound Verification Strip + Fake-UGL Warning */}
      <div className="space-y-4">
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-black text-[#16201B]">
              Verify Licensed Nepal Pharmacies Before Acting
            </h2>
            <p className="text-xs text-[#4A5750] max-w-2xl">
              {primaryOutbound.verificationNote}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {OFFICIAL_VERIFICATION_LINKS.map((link) => (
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
                    listingCategory: 'locations_verification',
                    isSponsored: link.isSponsored,
                    isOfficialRegulator: link.isOfficialRegulator,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-bold transition-colors"
              >
                <span>{link.sourceName}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <FakeUglWarning />
      </div>

      {/* City-by-City Cards */}
      <section aria-label="Localized city guidance" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleLocations.map((loc) => (
          <article
            key={loc.slug}
            id={loc.slug}
            className="scroll-mt-24 rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EAE6DD] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#184B3C]">
                  Tier {loc.tier} · {loc.province}
                </span>
                <h2 className="text-xl font-black text-[#16201B]">
                  {loc.alternateName ? `${loc.name} (${loc.alternateName})` : loc.name}
                </h2>
              </div>
              <a
                href={primaryOutbound.url}
                target="_blank"
                rel={primaryOutbound.rel}
                onClick={() =>
                  trackOutboundDirectoryClick({
                    destinationUrl: primaryOutbound.url,
                    label: `DDA Verification — ${loc.name}`,
                    sourceName: primaryOutbound.sourceName,
                    listingSlug: `location-${loc.slug}`,
                    listingCategory: 'location_city',
                    isSponsored: primaryOutbound.isSponsored,
                    isOfficialRegulator: primaryOutbound.isOfficialRegulator,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F3F0EA] border border-[#CBD5CF] hover:border-[#184B3C] text-[11px] font-bold text-[#184B3C]"
              >
                <span>Verify DDA</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            <dl className="space-y-3 text-xs text-[#4A5750]">
              <div className="space-y-1">
                <dt className="font-bold text-[#16201B] flex items-center gap-1.5">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />
                  Climate &amp; Storage Reality
                </dt>
                <dd className="leading-relaxed">{loc.climateNote}</dd>
              </div>
              <div className="space-y-1">
                <dt className="font-bold text-[#16201B] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />
                  Licensed Pharmacy Verification
                </dt>
                <dd className="leading-relaxed">{loc.pharmacyGuidance}</dd>
              </div>
              <div className="space-y-1">
                <dt className="font-bold text-[#16201B] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#C2362B]" aria-hidden="true" />
                  Harm-Reduction &amp; Bloodwork Context
                </dt>
                <dd className="leading-relaxed">
                  {loc.harmReductionNote} {loc.bloodworkContext}
                </dd>
              </div>
            </dl>

            <details className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] px-3.5 py-2.5 text-xs" open>
              <summary className="font-bold text-[#16201B] cursor-pointer">
                {loc.localFaq.q}
              </summary>
              <p className="mt-1.5 text-[#4A5750] leading-relaxed">{loc.localFaq.a}</p>
            </details>
          </article>
        ))}
      </section>

      {/* Can't find something? Just ask */}
      <AskUsNote contextLabel="locations_hub" />

      {/* Social Entity Links & UTM Routing Helper */}
      <section aria-labelledby="social-utm-heading" className="rounded-2xl bg-[#FFFFFF] border border-[#E2DDD3] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#184B3C]">
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Official Social Channels &amp; UTM Attribution Routing
            </span>
            <h2 id="social-utm-heading" className="mt-1 text-xl font-black text-[#16201B]">
              Connect with Peptides Nepal &amp; Generate City UTM Links
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.values(SOCIAL_PROFILES).map((profile) => (
              <a
                key={profile.id}
                href={profile.url}
                target="_blank"
                rel="me noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#F3F0EA] border border-[#CBD5CF] hover:border-[#184B3C] text-xs font-bold text-[#16201B] hover:text-[#184B3C] inline-flex items-center gap-1"
              >
                <span>{profile.label}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Interactive City UTM Builder */}
        <div className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 block">
              <span className="font-bold text-[#16201B] block">Social Platform (utm_source)</span>
              <select
                value={utmPlatform}
                onChange={(e) => setUtmPlatform(e.target.value as SocialPlatform)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] font-semibold text-[#16201B]"
              >
                <option value="instagram">Instagram — Peptides Nepal</option>
                <option value="facebook">Facebook — Peptides Nepal</option>
                <option value="tiktok">TikTok — Peptides Anabolic Nepal</option>
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="font-bold text-[#16201B] block">Target City (utm_campaign)</span>
              <select
                value={utmCitySlug}
                onChange={(e) => setUtmCitySlug(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] font-semibold text-[#16201B]"
              >
                {NEPAL_LOCATIONS.map((loc) => (
                  <option key={loc.slug} value={loc.slug}>
                    Tier {loc.tier} — {loc.alternateName ? `${loc.name} (${loc.alternateName})` : loc.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DDD3] text-[11px] font-mono text-[#16201B] break-all">
              {generatedCityUtmUrl}
            </code>
            <button
              type="button"
              onClick={() => handleCopy(generatedCityUtmUrl)}
              className="px-3.5 py-2 rounded-lg bg-[#184B3C] hover:bg-[#11382D] text-[#FFFFFF] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              {copiedUrl === generatedCityUtmUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUrl === generatedCityUtmUrl ? 'Copied' : 'Copy UTM URL'}</span>
            </button>
          </div>
        </div>

        {/* Educational Guide Presets */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {SOCIAL_UTM_PRESETS.map((preset) => (
            <div key={preset.id} className="rounded-xl bg-[#FAF8F4] border border-[#E2DDD3] p-3.5 space-y-2">
              <p className="font-bold text-[#16201B] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#184B3C]" aria-hidden="true" />
                <span>{preset.title}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(['instagram', 'facebook', 'tiktok'] as const).map((plat) => (
                  <a
                    key={plat}
                    href={preset.links[plat]}
                    className="px-2 py-1 rounded-md bg-[#FFFFFF] border border-[#CBD5CF] hover:border-[#184B3C] text-[11px] font-semibold text-[#184B3C] capitalize"
                  >
                    {plat}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[#6E7B74] pt-2 border-t border-[#EAE6DD]">
          <strong className="text-[#16201B]">Medical Review Placeholder:</strong> {MEDICAL_REVIEW_METADATA.reviewerPlaceholder}
        </p>
      </section>
    </div>
  );
};
