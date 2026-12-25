#!/usr/bin/env node
// Verifies built SEO output in dist/:
// 1. Zero legacy domain leaks across generated HTML, sitemap.xml, robots.txt, llms.txt
// 2. robots.txt references canonical sitemap and disallows private paths
// 3. sitemap.xml has valid <loc> entries on SITE_URL, zero fragments, accurate ISO <lastmod>,
//    and every <loc> maps to a real built file in dist/
// 4. Every indexable HTML page has <title>, <meta name="description">, single <h1>,
//    canonical + og:url + og:image + twitter:image on SITE_URL, valid JSON-LD,
//    explicit width/height + alt on every <img>, and zero broken internal links
// 5. Every product page's Product/Offer JSON-LD price and availability strictly match rendered HTML
// 6. vercel.json contains 301 permanent redirects from legacy hosts to SITE_URL

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist");
const SITE = (process.env.SITE_URL || process.env.VITE_SITE_URL || "https://anabolicsnepal.store").replace(/\/+$/, "");

const LEGACY_PATTERNS = [
  "peptidesnepal.vercel.app",
  "peptides-nepal.vercel.app",
  "peptides.anup-katuwal.com.np",
  "peptidesnepal.com",
];

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);

if (!existsSync(out)) {
  console.error(`verify-seo: ${out} does not exist. Run npm run build first.`);
  process.exit(1);
}

// Recursively list HTML files in dist/
function listHtml(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) listHtml(full, acc);
    else if (name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

const htmlFiles = listHtml(out);
// Google verification, TikTok auth callback, 404, and legacy app privacy.html are excluded from indexable page checks
const SKIP_INDEX_CHECKS = new Set([
  "googlebe5c6877a9634ad2.html",
  "404.html",
  "privacy.html",
  "support.html",
  "auth/tiktok/callback/index.html",
]);

// ── 1. vercel.json redirect checks ─────────────────────────────────────────
const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
const requiredRedirectHosts = [
  "peptidesnepal.vercel.app",
  "peptides-nepal.vercel.app",
  "peptides.anup-katuwal.com.np",
  "www.anabolicsnepal.store",
];
for (const host of requiredRedirectHosts) {
  const match = (vercel.redirects || []).find(
    (r) =>
      r.permanent === true &&
      r.source === "/(.*)" &&
      r.destination === `${SITE}/$1` &&
      (r.has || []).some((h) => h.type === "host" && h.value === host)
  );
  if (!match) fail(`vercel.json missing permanent regex redirect /(.*) for host "${host}" → "${SITE}/$1"`);
}

// ── 2. robots.txt checks ───────────────────────────────────────────────────
const robotsPath = join(out, "robots.txt");
if (!existsSync(robotsPath)) {
  fail("dist/robots.txt is missing");
} else {
  const robots = readFileSync(robotsPath, "utf8");
  if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) {
    fail(`dist/robots.txt does not declare Sitemap: ${SITE}/sitemap.xml`);
  }
  for (const blocked of ["/auth/", "/admin", "/checkout", "/account"]) {
    if (!robots.includes(`Disallow: ${blocked}`)) {
      fail(`dist/robots.txt missing Disallow: ${blocked}`);
    }
  }
  for (const legacy of LEGACY_PATTERNS) {
    if (robots.includes(legacy)) fail(`dist/robots.txt contains legacy domain: ${legacy}`);
  }
}

// ── 3. sitemap.xml checks ──────────────────────────────────────────────────
const sitemapPath = join(out, "sitemap.xml");
let sitemapUrls = [];
if (!existsSync(sitemapPath)) {
  fail("dist/sitemap.xml is missing");
} else {
  const xml = readFileSync(sitemapPath, "utf8");
  for (const legacy of LEGACY_PATTERNS) {
    if (xml.includes(legacy)) fail(`dist/sitemap.xml contains legacy domain: ${legacy}`);
  }
  const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  if (urlBlocks.length < 10) fail(`dist/sitemap.xml has unexpectedly few URLs (${urlBlocks.length})`);
  const seen = new Set();
  for (const [, block] of urlBlocks) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
    if (!loc) {
      fail("dist/sitemap.xml has <url> without <loc>");
      continue;
    }
    if (!loc.startsWith(`${SITE}/`)) fail(`sitemap <loc> not on ${SITE}: ${loc}`);
    if (loc.includes("#")) fail(`sitemap <loc> contains fragment: ${loc}`);
    if (seen.has(loc)) fail(`duplicate sitemap <loc>: ${loc}`);
    seen.add(loc);
    sitemapUrls.push(loc);
    if (!lastmod || !/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
      fail(`sitemap <loc> ${loc} missing valid YYYY-MM-DD <lastmod> (got: ${lastmod})`);
    }
    // Check corresponding built file exists
    const pathname = loc.slice(SITE.length);
    const filePath = pathname === "/" ? join(out, "index.html") : join(out, pathname, "index.html");
    if (!existsSync(filePath)) {
      fail(`sitemap <loc> ${loc} does not resolve to built file ${relative(out, filePath)}`);
    }
  }
}

// ── 4. HTML page meta, JSON-LD, heading, image, and internal link checks ──
let checkedPages = 0;
let checkedJsonLd = 0;
let checkedProducts = 0;
let checkedLinks = 0;

for (const file of htmlFiles) {
  const rel = relative(out, file).replace(/\\/g, "/");
  const html = readFileSync(file, "utf8");

  // No legacy host references in HTML (excluding personal author link anup-katuwal.com.np)
  for (const legacy of LEGACY_PATTERNS) {
    if (html.includes(legacy)) {
      fail(`${rel}: contains legacy domain "${legacy}"`);
    }
  }

  if (SKIP_INDEX_CHECKS.has(rel)) continue;
  checkedPages++;

  // Title & description
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.trim();
  const desc = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1]?.trim();
  if (!title) fail(`${rel}: missing <title>`);
  if (!desc) fail(`${rel}: missing <meta name="description">`);

  // Canonical + OG/Twitter
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/)?.[1];
  const ogUrl = html.match(/<meta\s+property="og:url"\s+content="([^"]+)"/)?.[1];
  const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/)?.[1];
  const twImg = html.match(/<meta\s+name="twitter:image"\s+content="([^"]+)"/)?.[1];

  if (!canonical || !canonical.startsWith(`${SITE}/`)) {
    fail(`${rel}: canonical not on ${SITE} (got: ${canonical})`);
  }
  if (!ogUrl || !ogUrl.startsWith(`${SITE}/`)) {
    fail(`${rel}: og:url not on ${SITE} (got: ${ogUrl})`);
  }
  if (!ogImg || !ogImg.startsWith("https://")) {
    fail(`${rel}: invalid og:image (${ogImg})`);
  }
  if (!twImg || !twImg.startsWith("https://")) {
    fail(`${rel}: invalid twitter:image (${twImg})`);
  }

  // Single H1 check
  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1Count !== 1) {
    fail(`${rel}: expected exactly 1 <h1>, found ${h1Count}`);
  }

  // Image attributes check (alt, width, height)
  for (const m of html.matchAll(/<img\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (!/\balt=/.test(attrs)) fail(`${rel}: <img> missing alt attribute`);
    if (!/\bwidth=/.test(attrs) || !/\bheight=/.test(attrs)) {
      fail(`${rel}: <img> missing explicit width/height (${m[0].slice(0, 90)})`);
    }
  }

  // Internal link validation (root-relative links inside dist/)
  for (const m of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)"/gi)) {
    const href = m[1];
    if (href === "/" || href.startsWith("/_vercel/")) continue;
    checkedLinks++;
    const direct = join(out, href);
    const asDir = join(out, href, "index.html");
    if (!existsSync(direct) && !existsSync(asDir)) {
      fail(`${rel}: broken internal link "${href}"`);
    }
  }

  // JSON-LD parsing & Product price/availability sync check
  const ldBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  if (!ldBlocks.length) {
    fail(`${rel}: missing JSON-LD structured data`);
  }
  let parsedSchemas = [];
  for (const [, raw] of ldBlocks) {
    try {
      const obj = JSON.parse(raw);
      checkedJsonLd++;
      if (obj["@context"] !== "https://schema.org") {
        fail(`${rel}: JSON-LD @context is not https://schema.org`);
      }
      parsedSchemas.push(obj);
    } catch (e) {
      fail(`${rel}: invalid JSON-LD (${e.message})`);
    }
  }

  // Product pages: verify Product/Offer JSON-LD price & stock strictly match rendered HTML
  if (rel.startsWith("products/") && rel.endsWith("/index.html")) {
    checkedProducts++;
    const graphNodes = parsedSchemas.flatMap((s) => (Array.isArray(s["@graph"]) ? s["@graph"] : [s]));
    const prod = graphNodes.find((n) => n["@type"] === "Product");
    const bc = graphNodes.find((n) => n["@type"] === "BreadcrumbList");
    if (!prod) {
      fail(`${rel}: missing Product JSON-LD`);
    } else {
      const offer = prod.offers;
      if (!offer || offer.priceCurrency !== "NPR") {
        fail(`${rel}: Product Offer missing NPR priceCurrency`);
      } else {
        if (offer.price !== undefined) {
          const expectedFormatted = `रू ${Number(offer.price).toLocaleString("en-IN")}`;
          if (!html.includes(expectedFormatted)) {
            fail(`${rel}: Product JSON-LD price (${offer.price} NPR) does not match rendered HTML (${expectedFormatted})`);
          }
        } else if (!html.includes("Ask for price")) {
          fail(`${rel}: Product JSON-LD omits price but HTML does not show "Ask for price"`);
        }
        const expectedStockText = offer.availability === "https://schema.org/InStock" ? "In stock" : "Out of stock";
        if (!html.includes(expectedStockText)) {
          fail(`${rel}: Product JSON-LD availability (${offer.availability}) does not match rendered HTML ("${expectedStockText}")`);
        }
      }
    }
    if (!bc) fail(`${rel}: missing BreadcrumbList JSON-LD`);
  }
}

// ── 5. llms.txt legacy check ───────────────────────────────────────────────
const llmsPath = join(out, "llms.txt");
if (existsSync(llmsPath)) {
  const llms = readFileSync(llmsPath, "utf8");
  for (const legacy of LEGACY_PATTERNS) {
    if (llms.includes(legacy)) fail(`dist/llms.txt contains legacy domain: ${legacy}`);
  }
}

if (warnings.length) {
  console.warn("SEO warnings:");
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (errors.length) {
  console.error(`SEO verification FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log(
  `verify-seo PASSED ✓ | origin=${SITE} | pages=${checkedPages} | products=${checkedProducts} | sitemap_urls=${sitemapUrls.length} | jsonld_blocks=${checkedJsonLd} | internal_links_checked=${checkedLinks}`
);
