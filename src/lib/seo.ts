import { useEffect } from 'react';

export const DEFAULT_SITE_URL = 'https://anabolicsnepal.store';

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL
).replace(/\/+$/, '');

export const SITE_NAME = 'Peptides Nepal';
export const ORG_ID = `${SITE_URL}/#org`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const AUTHOR_ID = `${SITE_URL}/about/#editorial-team`;
export const INSTAGRAM_URL = 'https://www.instagram.com/peptidesnepal/';
export const CONTACT_PHONE = '+977-9808318864';
export const CONTACT_EMAIL = 'peptidesnepal2026@gmail.com';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const NEPAL_SERVICE_AREAS = [
  'Nepal',
  'Kathmandu',
  'Lalitpur',
  'Bhaktapur',
  'Madhyapur Thimi',
  'Pokhara',
] as const;

/** Build an absolute canonical URL on SITE_URL with no fragments or query strings. */
export function canonicalUrl(path: string): string {
  const clean = (path || '/').split('#')[0].split('?')[0];
  if (!clean || clean === '/') return `${SITE_URL}/`;
  const withLead = clean.startsWith('/') ? clean : `/${clean}`;
  return `${SITE_URL}${withLead}`;
}

/** Resolve a local image path to an absolute URL on SITE_URL. */
export function absoluteAssetUrl(pathOrUrl?: string): string {
  if (!pathOrUrl) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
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
    title: 'Peptides Nepal | Lab-Verified Peptides & Evidence Guides in Nepal',
    description:
      'Plain-language peptide science and HPLC batch-verified supply across Nepal — Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara. Transparent NPR pricing with eSewa & Khalti.',
    canonicalPath: '/',
    ogType: 'website',
  },
  shop: {
    title: 'Shop Peptides in Nepal (Kathmandu, Lalitpur, Pokhara) | Peptides Nepal',
    description:
      'Browse HPLC-tested research peptides, HGH, and sterile supplies in Nepali rupees (NPR). Cold-chain delivery across Nepal including Kathmandu Valley, Madhyapur Thimi, and Pokhara.',
    canonicalPath: '/shop/',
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
    title: 'Batch HPLC Lab Results & COA Verification | Peptides Nepal',
    description:
      'Look up independent HPLC purity and mass spectrometry Certificates of Analysis (COAs) by batch number for peptides supplied across Nepal.',
    canonicalPath: '/',
    ogType: 'website',
  },
  calculator: {
    title: 'Peptide Reconstitution & Dosage Calculator | Peptides Nepal',
    description:
      'Reference peptide reconstitution calculator for bacteriostatic water dilution and U-100 syringe unit conversions. Educational reference tool.',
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
    title: 'Contact & Nepal Sales Desk (Kathmandu Dispatch) | Peptides Nepal',
    description:
      'Contact Peptides Nepal for verified orders, unlisted peptide sourcing, eSewa/Khalti payment support, and delivery across Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara.',
    canonicalPath: '/',
    ogType: 'website',
  },
  checkout: {
    title: 'Checkout | Peptides Nepal',
    description: 'Complete your order with eSewa, Khalti, or bank transfer.',
    canonicalPath: '/',
    noindex: true,
  },
  'order-confirmation': {
    title: 'Order Confirmation | Peptides Nepal',
    description: 'Your Peptides Nepal order confirmation and tracking summary.',
    canonicalPath: '/',
    noindex: true,
  },
  account: {
    title: 'Your Account & Orders | Peptides Nepal',
    description: 'Manage your Peptides Nepal profile and track orders.',
    canonicalPath: '/',
    noindex: true,
  },
  admin: {
    title: 'Admin Dashboard | Peptides Nepal',
    description: 'Peptides Nepal store administration.',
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
