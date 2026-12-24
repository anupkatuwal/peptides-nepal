// The app's view of the site origin. Mirrors site.config.mjs, which the build
// scripts read; both default to the production origin so a missing env var can
// never emit a canonical pointing at localhost.
export const SITE_URL: string = (
  (import.meta.env?.VITE_SITE_URL as string | undefined) || 'https://anabolicsnepal.store'
).replace(/\/+$/, '');

export const SITE_NAME = 'Peptides Nepal';
export const INSTAGRAM = 'https://www.instagram.com/peptidesnepal/';

/** Canonical absolute URL for a site-root-relative path. */
export const abs = (path = '/'): string => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
