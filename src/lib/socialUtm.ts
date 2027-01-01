// Social entity graph configuration and UTM-tagged social routing helper.
// Supports Instagram (Peptides Nepal), Facebook (Peptides Nepal), and
// TikTok (Peptides Anabolic Nepal) without inventing unverified third-party pharmacy URLs.

export type SocialPlatform = 'instagram' | 'facebook' | 'tiktok';

export interface SocialProfile {
  id: SocialPlatform;
  name: string;
  label: string;
  url: string;
  verificationNote?: string;
}

const env = (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env) || {};

const resolveSiteUrl = (): string => {
  const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const raw = env.VITE_SITE_URL || nodeEnv?.SITE_URL || nodeEnv?.VITE_SITE_URL || 'https://anabolicsnepal.store';
  return raw.replace(/^http:\/\//i, 'https://').replace(/\/+$/, '');
};

export const SOCIAL_PROFILES: Record<SocialPlatform, SocialProfile> = {
  instagram: {
    id: 'instagram',
    name: 'Peptides Nepal',
    label: 'Peptides Nepal (Instagram)',
    url: env.VITE_INSTAGRAM_URL || 'https://www.instagram.com/peptidesnepal/',
  },
  facebook: {
    id: 'facebook',
    name: 'Peptides Nepal',
    label: 'Peptides Nepal (Facebook)',
    url: env.VITE_FACEBOOK_URL || 'https://www.facebook.com/peptidesnepal/',
    verificationNote: 'Verify exact Facebook Page slug via VITE_FACEBOOK_URL before launch if different.',
  },
  tiktok: {
    id: 'tiktok',
    name: 'Peptides Anabolic Nepal',
    label: 'Peptides Anabolic Nepal (TikTok)',
    url: env.VITE_TIKTOK_URL || 'https://www.tiktok.com/@peptidesanabolicnepal',
    verificationNote: 'Verify exact TikTok handle via VITE_TIKTOK_URL before launch if different.',
  },
};

export const SOCIAL_SAME_AS: string[] = [
  SOCIAL_PROFILES.instagram.url,
  SOCIAL_PROFILES.facebook.url,
  SOCIAL_PROFILES.tiktok.url,
];

export interface SocialUtmOptions {
  /** Target internal route on https://anabolicsnepal.store, e.g. '/locations/' or '/guides/bpc-157/'. */
  path: string;
  source: SocialPlatform;
  /** City slug or educational topic slug, e.g. 'kathmandu', 'pokhara', 'bpc-157', 'steroid-safety'. */
  campaign: string;
  /** Optional creative/placement tag, e.g. 'bio-link', 'reel-cta', 'carousel'. */
  content?: string;
}

const cleanToken = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'general';

/**
 * Builds a canonical https://anabolicsnepal.store URL tagged with standardized social UTM parameters:
 * utm_source=instagram|facebook|tiktok, utm_medium=social, utm_campaign=<city_or_topic>.
 */
export function buildSocialUtmUrl({ path, source, campaign, content }: SocialUtmOptions): string {
  const site = resolveSiteUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const cleanPath = normalizedPath.split('#')[0].split('?')[0];
  const hash = normalizedPath.includes('#') ? `#${normalizedPath.split('#')[1]}` : '';
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: 'social',
    utm_campaign: cleanToken(campaign),
  });
  if (content && content.trim()) {
    params.set('utm_content', cleanToken(content));
  }
  return `${site}${cleanPath}?${params.toString()}${hash}`;
}

export interface SocialCampaignPreset {
  id: string;
  title: string;
  path: string;
  campaign: string;
  links: Record<SocialPlatform, string>;
}

/** Ready-to-use UTM-tagged links pointing to /locations/ and core educational guides. */
export const SOCIAL_UTM_PRESETS: SocialCampaignPreset[] = [
  {
    id: 'locations-hub',
    title: 'Nepal Cities Hub (/locations/)',
    path: '/locations/',
    campaign: 'nepal-locations',
    links: {
      instagram: buildSocialUtmUrl({ path: '/locations/', source: 'instagram', campaign: 'nepal-locations' }),
      facebook: buildSocialUtmUrl({ path: '/locations/', source: 'facebook', campaign: 'nepal-locations' }),
      tiktok: buildSocialUtmUrl({ path: '/locations/', source: 'tiktok', campaign: 'nepal-locations' }),
    },
  },
  {
    id: 'kathmandu-valley',
    title: 'Kathmandu Valley Guidance (/locations/#kathmandu)',
    path: '/locations/#kathmandu',
    campaign: 'kathmandu-valley',
    links: {
      instagram: buildSocialUtmUrl({ path: '/locations/#kathmandu', source: 'instagram', campaign: 'kathmandu-valley' }),
      facebook: buildSocialUtmUrl({ path: '/locations/#kathmandu', source: 'facebook', campaign: 'kathmandu-valley' }),
      tiktok: buildSocialUtmUrl({ path: '/locations/#kathmandu', source: 'tiktok', campaign: 'kathmandu-valley' }),
    },
  },
  {
    id: 'pokhara-hub',
    title: 'Pokhara Harm Reduction & Pharmacy Guide (/locations/#pokhara)',
    path: '/locations/#pokhara',
    campaign: 'pokhara',
    links: {
      instagram: buildSocialUtmUrl({ path: '/locations/#pokhara', source: 'instagram', campaign: 'pokhara' }),
      facebook: buildSocialUtmUrl({ path: '/locations/#pokhara', source: 'facebook', campaign: 'pokhara' }),
      tiktok: buildSocialUtmUrl({ path: '/locations/#pokhara', source: 'tiktok', campaign: 'pokhara' }),
    },
  },
  {
    id: 'peptide-guides',
    title: 'Peptide Evidence Guides (/guides/)',
    path: '/guides/',
    campaign: 'peptide-evidence-guides',
    links: {
      instagram: buildSocialUtmUrl({ path: '/guides/', source: 'instagram', campaign: 'peptide-evidence-guides' }),
      facebook: buildSocialUtmUrl({ path: '/guides/', source: 'facebook', campaign: 'peptide-evidence-guides' }),
      tiktok: buildSocialUtmUrl({ path: '/guides/', source: 'tiktok', campaign: 'peptide-evidence-guides' }),
    },
  },
  {
    id: 'steroid-safety',
    title: 'Steroid Harm-Reduction Guide (/steroids/)',
    path: '/steroids/',
    campaign: 'steroid-harm-reduction',
    links: {
      instagram: buildSocialUtmUrl({ path: '/steroids/', source: 'instagram', campaign: 'steroid-harm-reduction' }),
      facebook: buildSocialUtmUrl({ path: '/steroids/', source: 'facebook', campaign: 'steroid-harm-reduction' }),
      tiktok: buildSocialUtmUrl({ path: '/steroids/', source: 'tiktok', campaign: 'steroid-harm-reduction' }),
    },
  },
];
