import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { SITE_URL } from './site.config.mjs';

// Substitutes %SITE_URL% in index.html at build and dev time, so the canonical
// link, Open Graph / Twitter URLs and JSON-LD @ids all come from one place
// (site.config.mjs) instead of being pasted into the markup.
const siteUrlHtml = () => ({
  name: 'site-url-html',
  transformIndexHtml: {
    order: 'pre' as const,
    handler: (html: string) => html.replaceAll('%SITE_URL%', SITE_URL),
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrlHtml()],
  define: {
    'import.meta.env.VITE_SITE_URL': JSON.stringify(SITE_URL),
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
