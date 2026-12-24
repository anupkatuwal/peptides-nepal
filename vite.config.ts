import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const DEFAULT_SITE_URL = 'https://anabolicsnepal.store';

function siteUrlHtmlPlugin(): Plugin {
  const siteUrl = (
    process.env.VITE_SITE_URL ||
    process.env.SITE_URL ||
    DEFAULT_SITE_URL
  ).replace(/\/+$/, '');

  return {
    name: 'peptides-nepal-site-url-html',
    transformIndexHtml(html) {
      if (siteUrl === DEFAULT_SITE_URL) return html;
      return html.split(DEFAULT_SITE_URL).join(siteUrl);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrlHtmlPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
