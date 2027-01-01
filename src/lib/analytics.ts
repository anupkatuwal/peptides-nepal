// GA4 analytics and referral inspection hooks without hardcoded secrets.
// Configure VITE_GA4_MEASUREMENT_ID (e.g. G-XXXXXXXXXX) in your deployment
// environment to activate Google Analytics 4 event dispatch.

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const env = (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env) || {};

const GA4_ID = (env.VITE_GA4_MEASUREMENT_ID || '').trim();
const REFERRAL_SESSION_KEY = 'pn_referral_tracked_v1';

let gaInitialized = false;

export type ReferralCategory = 'ai_search' | 'organic_search' | 'social' | 'direct' | 'referral';

export interface ReferralInspection {
  category: ReferralCategory;
  source: string;
  medium: string;
  campaign: string;
  referrerHost: string;
  landingPath: string;
}

const AI_SEARCH_HOSTS: Array<{ match: RegExp; name: string }> = [
  { match: /(^|\.)chatgpt\.com$/i, name: 'chatgpt' },
  { match: /(^|\.)chat\.openai\.com$/i, name: 'chatgpt' },
  { match: /(^|\.)openai\.com$/i, name: 'openai' },
  { match: /(^|\.)perplexity\.ai$/i, name: 'perplexity' },
  { match: /(^|\.)claude\.ai$/i, name: 'claude' },
  { match: /(^|\.)gemini\.google\.com$/i, name: 'gemini' },
  { match: /(^|\.)copilot\.microsoft\.com$/i, name: 'copilot' },
  { match: /(^|\.)you\.com$/i, name: 'you_com' },
  { match: /(^|\.)phind\.com$/i, name: 'phind' },
];

const ORGANIC_SEARCH_HOSTS: Array<{ match: RegExp; name: string }> = [
  { match: /(^|\.)google\./i, name: 'google' },
  { match: /(^|\.)bing\.com$/i, name: 'bing' },
  { match: /(^|\.)duckduckgo\.com$/i, name: 'duckduckgo' },
  { match: /(^|\.)search\.yahoo\.com$/i, name: 'yahoo' },
  { match: /(^|\.)ecosia\.org$/i, name: 'ecosia' },
  { match: /(^|\.)search\.brave\.com$/i, name: 'brave_search' },
];

const SOCIAL_HOSTS: Array<{ match: RegExp; name: string }> = [
  { match: /(^|\.)instagram\.com$/i, name: 'instagram' },
  { match: /(^|\.)l\.instagram\.com$/i, name: 'instagram' },
  { match: /(^|\.)facebook\.com$/i, name: 'facebook' },
  { match: /(^|\.)lm\.facebook\.com$/i, name: 'facebook' },
  { match: /(^|\.)m\.facebook\.com$/i, name: 'facebook' },
  { match: /(^|\.)tiktok\.com$/i, name: 'tiktok' },
];

/** Safely initializes GA4 gtag.js only when VITE_GA4_MEASUREMENT_ID is configured. */
export function initGA4(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!GA4_ID || !/^G-[A-Z0-9]+$/i.test(GA4_ID)) return false;
  if (gaInitialized) return true;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  window.gtag('js', new Date());
  window.gtag('config', GA4_ID, {
    send_page_view: false,
    anonymize_ip: true,
  });

  if (!document.querySelector(`script[data-ga4-id="${GA4_ID}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
    script.setAttribute('data-ga4-id', GA4_ID);
    document.head.appendChild(script);
  }

  gaInitialized = true;
  return true;
}

/** Sends a GA4 event when gtag is present, and always dispatches a DOM custom event for verification/debugging. */
export function trackGA4Event(eventName: string, params: Record<string, string | number | boolean | undefined> = {}): void {
  if (typeof window === 'undefined') return;
  initGA4();

  const cleaned: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) cleaned[k] = v;
  }

  if (typeof window.gtag === 'function' && GA4_ID) {
    window.gtag('event', eventName, cleaned);
  }

  try {
    window.dispatchEvent(new CustomEvent('pn:analytics', { detail: { eventName, params: cleaned } }));
  } catch {
    // ignore in restricted environments
  }
}

export interface OutboundDirectoryClickPayload {
  destinationUrl: string;
  label: string;
  sourceName: string;
  listingSlug?: string;
  listingCategory?: string;
  isSponsored?: boolean;
  isOfficialRegulator?: boolean;
}

/** Tracks outbound directory / licensed pharmacy / regulator verification link clicks. */
export function trackOutboundDirectoryClick(payload: OutboundDirectoryClickPayload): void {
  let destinationHost = '';
  try {
    destinationHost = new URL(payload.destinationUrl).hostname;
  } catch {
    destinationHost = '';
  }

  trackGA4Event('outbound_directory_click', {
    link_url: payload.destinationUrl,
    link_domain: destinationHost,
    link_label: payload.label,
    source_name: payload.sourceName,
    listing_slug: payload.listingSlug || 'directory_general',
    listing_category: payload.listingCategory || 'pharmacy_directory',
    is_sponsored: Boolean(payload.isSponsored),
    is_official_regulator: Boolean(payload.isOfficialRegulator),
    page_path: typeof window !== 'undefined' ? window.location.pathname : '/',
  });
}

/** Inspects document.referrer and UTM query params to classify AI search, organic search, and social referrals. */
export function inspectReferralSource(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
  referrer: string = typeof document !== 'undefined' ? document.referrer : '',
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/'
): ReferralInspection {
  const params = new URLSearchParams(search);
  const utmSource = (params.get('utm_source') || '').trim().toLowerCase();
  const utmMedium = (params.get('utm_medium') || '').trim().toLowerCase();
  const utmCampaign = (params.get('utm_campaign') || '').trim().toLowerCase();

  let referrerHost = '';
  if (referrer) {
    try {
      referrerHost = new URL(referrer).hostname.toLowerCase();
    } catch {
      referrerHost = '';
    }
  }

  // 1. Check AI search engines (referrer or utm_source)
  for (const ai of AI_SEARCH_HOSTS) {
    if ((referrerHost && ai.match.test(referrerHost)) || utmSource === ai.name) {
      return {
        category: 'ai_search',
        source: ai.name,
        medium: utmMedium || 'ai_referral',
        campaign: utmCampaign || 'organic_ai',
        referrerHost,
        landingPath: pathname,
      };
    }
  }

  // 2. Check social UTM or social referrer
  if (utmMedium === 'social' || ['instagram', 'facebook', 'tiktok'].includes(utmSource)) {
    return {
      category: 'social',
      source: utmSource || 'social',
      medium: utmMedium || 'social',
      campaign: utmCampaign || 'unspecified',
      referrerHost,
      landingPath: pathname,
    };
  }
  for (const soc of SOCIAL_HOSTS) {
    if (referrerHost && soc.match.test(referrerHost)) {
      return {
        category: 'social',
        source: soc.name,
        medium: utmMedium || 'social',
        campaign: utmCampaign || 'organic_social',
        referrerHost,
        landingPath: pathname,
      };
    }
  }

  // 3. Check traditional organic search engines
  for (const eng of ORGANIC_SEARCH_HOSTS) {
    if ((referrerHost && eng.match.test(referrerHost)) || utmSource === eng.name) {
      return {
        category: 'organic_search',
        source: eng.name,
        medium: utmMedium || 'organic',
        campaign: utmCampaign || 'organic_search',
        referrerHost,
        landingPath: pathname,
      };
    }
  }

  // 4. Generic external referral or direct
  if (referrerHost && !referrerHost.endsWith('anabolicsnepal.store')) {
    return {
      category: 'referral',
      source: utmSource || referrerHost,
      medium: utmMedium || 'referral',
      campaign: utmCampaign || 'none',
      referrerHost,
      landingPath: pathname,
    };
  }

  return {
    category: 'direct',
    source: utmSource || 'direct',
    medium: utmMedium || 'none',
    campaign: utmCampaign || 'none',
    referrerHost,
    landingPath: pathname,
  };
}

/** Runs referral inspection once per session (or whenever UTM params appear) and emits a GA4 event. */
export function trackSessionReferral(): ReferralInspection | null {
  if (typeof window === 'undefined') return null;
  const info = inspectReferralSource();
  try {
    const signature = `${info.category}:${info.source}:${info.campaign}`;
    if (sessionStorage.getItem(REFERRAL_SESSION_KEY) === signature) {
      return info;
    }
    sessionStorage.setItem(REFERRAL_SESSION_KEY, signature);
  } catch {
    // private browsing mode
  }

  trackGA4Event('referral_source_detected', {
    referral_category: info.category,
    referral_source: info.source,
    referral_medium: info.medium,
    referral_campaign: info.campaign,
    referrer_host: info.referrerHost || 'none',
    landing_path: info.landingPath,
  });

  return info;
}

/** Tracks SPA virtual page views. */
export function trackPageView(path: string, title?: string): void {
  trackGA4Event('page_view', {
    page_path: path,
    page_title: title || (typeof document !== 'undefined' ? document.title : ''),
  });
}
