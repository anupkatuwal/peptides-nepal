// Single source of truth for the site's public origin.
//
// Every canonical link, Open Graph / Twitter URL, JSON-LD @id, sitemap <loc>
// and llms.txt link is built from this. Override it per environment with
// SITE_URL (or VITE_SITE_URL) — never hardcode an origin anywhere else.
//
//   SITE_URL=https://staging.example.com npm run build
//
// Previous origins are listed so the build can emit 301 host redirects and so
// a grep can prove none of them are left in the output.

export const SITE_URL = (
  process.env.SITE_URL ||
  process.env.VITE_SITE_URL ||
  'https://anabolicsnepal.store'
).replace(/\/+$/, '');

// Hosts that used to serve this site. Each one 301s to SITE_URL, path kept,
// so no duplicate of a page stays indexable on an old address.
export const LEGACY_HOSTS = [
  'peptidesnepal.vercel.app',
  'peptides-nepal.vercel.app',
  'peptides.anup-katuwal.com.np',
];

export const SITE_NAME = 'Peptides Nepal';
export const INSTAGRAM = 'https://www.instagram.com/peptidesnepal/';
export const CONTACT_EMAIL = 'contact@anup-katuwal.com.np';

// Canonical absolute URL for a site-root-relative path.
export const abs = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

export default { SITE_URL, LEGACY_HOSTS, SITE_NAME, INSTAGRAM, CONTACT_EMAIL, abs };
