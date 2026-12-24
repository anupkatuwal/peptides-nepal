# Peptides Nepal — website

Site for [@peptidesnepal](https://instagram.com/peptidesnepal), live at **https://anabolicsnepal.store**. React + Vite + Tailwind, deployed on Vercel.

- `npm run dev` — local dev server on port 3000.
- `npm run build` — `vite build`, then `scripts/build-learn.mjs` and `scripts/build-products.mjs` write pre-rendered HTML pages into `dist/`.
- `npm run typecheck`, `npm run verify:seo` — checks.

- `index.html` — the app shell. The `<head>` holds the SEO tags (title, description, canonical, Open Graph / Twitter card) and JSON-LD.
- `src/` — the React app (pages, components, catalogue in `src/data/`).
- `data/posts.json` — every Instagram post the site knows about (served copy in `public/data/`).
- `data/guide.json` — guide and Myth-or-fact cards as data, for the mobile app (`scripts/build-guide.mjs`).
- `public/` — files served as they are: `privacy.html`, `support.html`, `404.html`, `robots.txt`, `og-image.png`, fonts, media. Files at the repo root are not served.
- `public/ac2bc0a7d86395eca9eff18b691bd343.txt` — IndexNow key. Don't delete or rename it.
- `public/googlebe5c6877a9634ad2.html` — Google Search Console ownership proof; must answer 200 with no redirect, which is why `cleanUrls` is off in `vercel.json`. Don't delete it.
- `vercel.json` — rewrites, redirects, security headers (CSP, HSTS, …) and caching.

## Education pages (for search engines)

`npm run build` runs `vite build`, then `scripts/build-learn.mjs`, which writes plain pre-rendered HTML pages into `dist/` so Google, Bing and AI search tools can read them without running JavaScript:

- `/guides/` and `/guides/<peptide>/` from `src/data/education.json` (the same guide cards the app shows)
- `/posts/` and `/posts/<title>/` from `data/posts.json` (full caption, every slide, the sources from the first comment)
- `/myth-or-fact/` from the Myth-or-fact cards in `src/data/education.json`
- `/steroids/` and `/steroids/<topic>/` from `src/data/steroids.json`: anabolic steroid harm reduction (how they work, risks, blood tests, fake products, safer injecting, coming off). Education only: no doses, cycles, stacks or sources, and no shop links
- Guides can carry `summary`, `sections` and `faq` in `src/data/education.json`; FAQ entries also become FAQPage schema
- The home page's empty `#root` gets plain links to the guides, steroid pages and posts (build-products.mjs adds it last), so crawlers that don't run JavaScript find them
- `/sitemap.xml` and `/llms.txt`

Then `scripts/build-products.mjs` writes `/products/<slug>/` for every product in `src/data/initialData.ts`: the app's page with the product's title, description, canonical link, Open Graph tags, Product JSON-LD (price in NPR) and the product details as plain HTML, and adds them to the sitemap and `llms.txt`. In a browser the app opens the same product; clicking a product in the shop moves to its `/products/` URL.

Each page has its own title, description, canonical link, Open Graph tags and JSON-LD (Article / CollectionPage, BreadcrumbList). `vercel.json` routes those paths to the static files; everything else goes to the app. Edit the data files, never the generated pages.

## Updating the Instagram posts

1. Save a Metricool `getScheduledPosts` response (brand 7048982, timezone Asia/Kathmandu) to a file.
2. `node scripts/build-posts.mjs that-file.json` adds new PUBLISHED Instagram posts to `data/posts.json` (and its served copy `public/data/posts.json`) and skips ones already there. Known posts only gain missing sources, alt text or a reel cover; captions are never changed.
3. Commit and push; Vercel rebuilds the `/posts/` pages and the sitemap.

## Domain

The site lives at **https://anabolicsnepal.store** (configured via `VITE_SITE_URL` / `SITE_URL`, defaulting to `https://anabolicsnepal.store`). `vercel.json` permanently redirects legacy addresses (`peptidesnepal.vercel.app`, `peptides-nepal.vercel.app`, `peptides.anup-katuwal.com.np`, `www.anabolicsnepal.store`, `peptidesnepal.com`, `www.peptidesnepal.com`) there; preview deployments are unaffected.

To override the origin for another environment, set `VITE_SITE_URL` and `SITE_URL` before running `npm run build`, and verify with `npm run verify:seo`.

## Prescription notices

`src/lib/prescription.ts` decides which products need a valid prescription (growth hormone and the GLP-1 family). The product card, product page, static `/products/` page and checkout read it; checkout asks the buyer to confirm and writes that into the order notes.

## The mobile app

The Peptides Nepal app (separate repo, `peptides-nepal-app`) reads two files from this site: `/data/posts.json` and `/data/guide.json`. So a post synced here, or a guide card edited in `index.html` (then `node scripts/build-guide.mjs`), shows up in the app without an app update. `vercel.json` lets any origin read `/data/*` (needed by the app's web version) and caches it for 5 minutes. The app links to `/privacy.html` and `/support.html` (with `.html`, because `cleanUrls` is off).

Keep the ids stable: the app uses each peptide's id (made from its name, e.g. `bpc-157`) for saved items and links. Renaming a card's `<h3>` changes its id.
