import { useEffect } from 'react';
import { NEPAL_LOCATIONS } from './locations';
import { SOCIAL_PROFILES } from './socialUtm';

export const DEFAULT_SITE_URL = 'https://anabolicsnepal.store';

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL
).replace(/^http:\/\//i, 'https://').replace(/\/+$/, '');

export const SITE_NAME = 'Peptides Nepal';
export const ORG_ID = `${SITE_URL}/#org`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const AUTHOR_ID = `${SITE_URL}/about/#editorial-team`;
export const INSTAGRAM_URL = SOCIAL_PROFILES.instagram.url;
export const FACEBOOK_URL = SOCIAL_PROFILES.facebook.url;
export const TIKTOK_URL = SOCIAL_PROFILES.tiktok.url;
export const CONTACT_PHONE = '+977-9808318864';
export const CONTACT_EMAIL = 'peptidesnepal2026@gmail.com';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const NEPAL_SERVICE_AREAS = [
  'Nepal',
  ...NEPAL_LOCATIONS.map((loc) =>
    loc.alternateName ? `${loc.name} (${loc.alternateName})` : loc.name
  ),
] as const;

/** Build an absolute HTTPS canonical URL on SITE_URL with no fragments or query strings. */
export function canonicalUrl(path: string): string {
  const clean = (path || '/').split('#')[0].split('?')[0];
  if (!clean || clean === '/') return `${SITE_URL}/`;
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  const withSlash = withLead.endsWith('/') || /\.[a-z0-9]+$/i.test(withLead)
    ? withLead
    : `${withLead}/`;
  return `${SITE_URL}${withSlash}`;
}

/** Resolve a local image path to an absolute HTTPS URL on SITE_URL. */
export function absoluteAssetUrl(pathOrUrl?: string): string {
  if (!pathOrUrl) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl.replace(/^http:\/\//i, 'https://');
  if (pathOrUrl.startsWith('data:')) return DEFAULT_OG_IMAGE;
  const clean = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${clean}`;
}

export interface DocumentMeta {
  title: string;
  description: string;
  canonicalPath: string;
  image?: string;
  ogType?: 'website' | 'article' | 'product';
  noindex?: boolean;
}

export const VIEW_META: Record<string, DocumentMeta> = {
  home: {
    title: 'Peptides Nepal | Evidence Guides & Informational Pharmacy Directory',
    description:
      'Plain-language peptide science, steroid harm reduction, and an Informational Pharmacy Directory aligned with Nepal DDA, FDA, and WHO public guidance across Nepal.',
    canonicalPath: '/',
    ogType: 'website',
  },
  shop: {
    title: 'Informational Pharmacy Directory for Nepal | Peptides Nepal',
    description:
      'Informational Pharmacy Directory for Nepal with DDA, FDA, and WHO safety context, fake-UGL risk warnings, and separated legal wellness supplements. No direct checkout for prescription medications or peptides.',
    canonicalPath: '/shop/',
    ogType: 'website',
  },
  locations: {
    title: 'Nepal City Guides & Harm-Reduction Hub (Tier 1–3 Cities) | Peptides Nepal',
    description:
      'Localized pharmacy verification, climate/storage realities, bloodwork context, and harm-reduction FAQs across Kathmandu, Lalitpur, Pokhara, Bharatpur, Biratnagar, Butwal, Birgunj, and 17 Nepal cities.',
    canonicalPath: '/locations/',
    ogType: 'website',
  },
  guides: {
    title: 'Peptide Evidence Guides for Nepal: DDA & WADA Status | Peptides Nepal',
    description:
      'Evidence-backed guides to BPC-157, TB-500, semaglutide, tirzepatide, retatrutide, and GHK-Cu for readers in Nepal, with PubMed sources, DDA context, and WADA rules.',
    canonicalPath: '/guides/',
    ogType: 'website',
  },
  'guide-detail': {
    title: 'Peptide Evidence Guides for Nepal: DDA & WADA Status | Peptides Nepal',
    description:
      'Evidence-backed peptide guides with PubMed citations, Nepal DDA regulatory status, and WADA anti-doping rules.',
    canonicalPath: '/guides/',
    ogType: 'article',
  },
  'lab-results': {
    title: 'Reference Analytical Reports & Batch Literacy | Peptides Nepal',
    description:
      'Educational overview of HPLC purity, mass spectrometry reports, and counterfeit/UGL verification risks in Nepal.',
    canonicalPath: '/',
    ogType: 'website',
  },
  calculator: {
    title: 'Peptide Reconstitution Math Reference | Peptides Nepal',
    description:
      'Educational concentration and dilution math reference for understanding laboratory reconstitution terminology.',
    canonicalPath: '/',
    ogType: 'website',
  },
  quiz: {
    title: 'Peptide Myths and Facts Quiz | Peptides Nepal',
    description:
      'Test common gym and social media claims about peptides against published clinical research and anti-doping rules.',
    canonicalPath: '/myth-or-fact/',
    ogType: 'website',
  },
  contact: {
    title: 'Contact & Editorial Corrections Desk (Kathmandu, Nepal) | Peptides Nepal',
    description:
      'Contact Peptides Nepal for editorial corrections, DDA-licensed pharmacy verification inquiries, or harm-reduction resource updates across Nepal.',
    canonicalPath: '/',
    ogType: 'website',
  },
  checkout: {
    title: 'Direct Checkout Unavailable for Rx & Peptides | Peptides Nepal',
    description: 'Direct cart and checkout are disabled for prescription medications, peptides, and controlled substances.',
    canonicalPath: '/shop/',
    noindex: true,
  },
  'order-confirmation': {
    title: 'Order Reference | Peptides Nepal',
    description: 'Order confirmation reference summary.',
    canonicalPath: '/shop/',
    noindex: true,
  },
  account: {
    title: 'Your Account | Peptides Nepal',
    description: 'Manage your Peptides Nepal profile.',
    canonicalPath: '/',
    noindex: true,
  },
  admin: {
    title: 'Admin Dashboard | Peptides Nepal',
    description: 'Peptides Nepal directory administration.',
    canonicalPath: '/',
    noindex: true,
  },
};

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/** Sync document title, meta tags, canonical link, and robots directives for the active view. */
export function useDocumentMeta(meta: DocumentMeta, enabled: boolean = true) {
  useEffect(() => {
    if (!enabled) return;
    const url = canonicalUrl(meta.canonicalPath);
    const img = absoluteAssetUrl(meta.image);
    const ogType = meta.ogType || 'website';
    const robots = meta.noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large';

    document.title = meta.title;
    upsertCanonical(url);
    upsertMeta('meta[name="description"]', { name: 'description', content: meta.description });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: robots });

    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: meta.title });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: meta.description });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: img });

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: meta.title });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: meta.description });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: img });
  }, [enabled, meta.title, meta.description, meta.canonicalPath, meta.image, meta.ogType, meta.noindex]);
}
