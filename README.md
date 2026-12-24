# Peptides Nepal — website

**Education only.** This site publishes peptide science with sources. It sells nothing: there is no catalogue, no price, no cart, no checkout, no order, and no supplier, pharmacy or source is named or recommended anywhere. `npm run verify` fails the build if commerce content (a price, an add-to-cart control, `Product`/`Offer` structured data, a named supplier) reappears in the output.

Static site for [@peptidesnepal](https://instagram.com/peptidesnepal). No build step: Vercel serves the files as they are.

- `index.html` — the app shell. The peptide guide cards are written by hand. The `<head>` holds the SEO tags (title, description, canonical, Open Graph / Twitter card) and JSON-LD (Organization, WebSite, WebPage).
- `styles.css` — Matcha theme (colours, spacing, radii from the Astryx Matcha theme), light and dark.
- `app.js` — the live parts: guide filter + search, swipeable post slides with arrows and a "2 / 7" counter, "New" tags and "3 days ago" dates, the "New on Instagram" strip in the hero, counting-up numbers, the Myth or fact quiz (4 random cards at a time), fade-in on scroll, the jump buttons, the image fallback and the email link. Everything it touches is already in the HTML, so the page still works with JavaScript off, and motion is skipped for visitors who ask for reduced motion.
- `data/posts.json` — every Instagram post the site knows about (from Metricool).
- `data/guide.json` — the guide cards and Myth-or-fact cards as data, for the mobile app. Made from `index.html` by `scripts/build-guide.mjs`; don't edit it by hand.
- `public/privacy.html`, `public/support.html` — privacy policy and support page (the App Store and Google Play need both links). They live in `public/` so the build copies them; files at the repo root are not served.
- `scripts/build-posts.mjs` — writes the newest 9 posts (every slide of each) into `index.html` between the `POSTS:START` / `POSTS:END` markers, plus the total post count (`data-total`). The hero strip and the post counter read from that block, so a sync only ever changes the block and `data/posts.json`.
- `public/404.html` — 404 page. Plain pages like this use `public/styles.css`.
- `robots.txt`, `sitemap.xml`, `og-image.png` (1200×630 share image) — for search engines and link previews.
- `ac2bc0a7d86395eca9eff18b691bd343.txt` — IndexNow key. It proves to Bing (and other IndexNow engines) that pings for this site come from us. After a change, ping: `https://api.indexnow.org/indexnow?url=https://anabolicsnepal.store/&key=ac2bc0a7d86395eca9eff18b691bd343`. Don't delete or rename it.
- `googlebe5c6877a9634ad2.html` — Google Search Console ownership proof. Google needs `/googlebe5c6877a9634ad2.html` to answer 200 with no redirect, which is why `cleanUrls` is off in `vercel.json` (it redirected every `.html` URL). Don't delete it, or Search Console access is lost.
- `vercel.json` — security headers (CSP, HSTS, X-Frame-Options, COOP, …), font caching, and image optimization settings.

The quiz answers use only facts already on the page or in a post. Add a new card by copying a `.q` block in `index.html` and setting `data-answer` to `myth` or `fact`.

## Images

Post images live on Metricool's CDN (`static.metricool.com`). The page loads them through Vercel Image Optimization (`/_vercel/image`, configured under `images` in `vercel.json`), which fetches each original once and serves a cached AVIF/WebP at the width the device needs.

If that fails (for example the Hobby plan's 5,000 transformations a month are used up), `app.js` switches the image to the Metricool original. If the original is gone too, the slide shows "Image unavailable. Open on Instagram →" instead of a broken image.

## Education pages (for search engines)

`npm run build` runs `vite build`, then `scripts/build-learn.mjs`, which writes plain pre-rendered HTML pages into `dist/` so Google, Bing and AI search tools can read them without running JavaScript:

- `/guides/` and `/guides/<peptide>/` from `src/data/education.json` (the same guide cards the app shows)
- `/posts/` and `/posts/<title>/` from `data/posts.json` (full caption, every slide, the sources from the first comment)
- `/myth-or-fact/` from the Myth-or-fact cards in `src/data/education.json`
- `/steroids/` and `/steroids/<topic>/` from `src/data/steroids.json`: anabolic steroid harm reduction (how they work, risks, blood tests, fake products, safer injecting, coming off). Education only: no doses, cycles, stacks or sources
- `/nepal/` — how Nepal regulates these compounds: DDA registration, who may prescribe and dispense, what "research use only" means, and an FAQ (also emitted as FAQPage schema). This is the page that answers Nepal-wide and Kathmandu Valley searches; it names no seller, pharmacy or price
- Guides can carry `summary`, `sections` and `faq` in `src/data/education.json`; FAQ entries also become FAQPage schema
- The home page's empty `#root` is filled with plain links to the guides, the Nepal page, the steroid pages and the posts, so crawlers that don't run JavaScript find them
- `/sitemap.xml` and `/llms.txt`

Each page has its own title, description, canonical link, Open Graph tags and JSON-LD (Article / CollectionPage, BreadcrumbList). `vercel.json` routes those paths to the static files; everything else goes to the app. Edit the data files, never the generated pages.

## Updating the Instagram posts

1. Save a Metricool `getScheduledPosts` response (brand 7048982, timezone Asia/Kathmandu) to a file.
2. `node scripts/build-posts.mjs that-file.json` adds new PUBLISHED Instagram posts to `data/posts.json` (and its served copy `public/data/posts.json`) and skips ones already there. Known posts only gain missing sources, alt text or a reel cover; captions are never changed.
3. Commit and push; Vercel rebuilds the `/posts/` pages and the sitemap.

## Domain

The site lives at **https://anabolicsnepal.store**.

**There is one origin, in one place: `SITE_URL` in `site.config.mjs`** (override per environment with the `SITE_URL` env var). Every canonical link, `og:url`, JSON-LD `@id`, sitemap `<loc>` and `llms.txt` link is built from it:

- `index.html` uses `%SITE_URL%`, substituted by the `site-url-html` plugin in `vite.config.ts`.
- The app imports `SITE_URL` from `src/lib/site.ts`.
- `scripts/build-learn.mjs` imports it and emits `robots.txt` and `sitemap.xml` with it.
- `public/privacy.html` and `public/support.html` use `%SITE_URL%`, substituted at build time.

So moving to another domain is one value plus the host list below — no find-and-replace through the markup. `npm run verify` fails the build if any old origin survives.

`vercel.json` permanently redirects every `LEGACY_HOSTS` entry in `site.config.mjs` (`peptidesnepal.vercel.app`, `peptides-nepal.vercel.app`, `peptides.anup-katuwal.com.np`) to the canonical origin, path preserved, so no page stays indexable on an old address. Preview deployments are unaffected.

Self-hosted post media is stored **root-relative** in `data/posts.json` (`/media/<code>/1.jpg`) and made absolute at build time, so a domain move needs no data migration.

## The mobile app

The Peptides Nepal app (separate repo, `peptides-nepal-app`) reads two files from this site: `/data/posts.json` and `/data/guide.json`. So a post synced here, or a guide card edited in `index.html` (then `node scripts/build-guide.mjs`), shows up in the app without an app update. `vercel.json` lets any origin read `/data/*` (needed by the app's web version) and caches it for 5 minutes. The app links to `/privacy.html` and `/support.html` (with `.html`, because `cleanUrls` is off).

Keep the ids stable: the app uses each peptide's id (made from its name, e.g. `bpc-157`) for saved items and links. Renaming a card's `<h3>` changes its id.

## Checks before deploy

`npm run build` ends with `scripts/verify-seo.mjs`, which fails the build on:

- any reference to a `LEGACY_HOSTS` origin in the output
- a page with no canonical, more than one canonical, a canonical off `SITE_URL`, or a canonical pointing at a fragment
- an `og:url` off `SITE_URL`, or a share image that is not an absolute https URL
- a page without exactly one `<h1>`, or a heading outline that skips a level
- an `<img>` with no `alt`, or with no explicit `width`/`height` (layout shift → CLS)
- JSON-LD that does not parse
- commerce content: a price in NPR or INR, an add-to-cart or buy-now control, stock availability, `Product`/`Offer` structured data, a named supplier, a payment method
- a sitemap `<loc>` off `SITE_URL`, pointing at a fragment, duplicated, missing a `<lastmod>`, or with no built page behind it
- a `robots.txt` that does not name this origin's sitemap
- a home page still shipping an empty `#root` (nothing for a crawler that doesn't run JavaScript)
- a build directory for a route that was removed (`products`, `shop`, `cart`, `checkout`, `account`, `admin`, `lab-results`, `calculator`)

Run it alone against an existing build with `npm run verify`.

Exempt from the page audit: `google*.html` and `BingSiteAuth.xml` (ownership proofs must be served byte-for-byte), and `404.html` (checked for `noindex` instead of a canonical).
