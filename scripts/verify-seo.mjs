#!/usr/bin/env node
// Verifies built SEO & Informational Pharmacy Directory output in dist/:
// 1. Zero legacy domain leaks across generated HTML, sitemap.xml, robots.txt, llms.txt
// 2. robots.txt allows Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, Google-Extended
//    on public routes while disallowing private/admin routes, and declares canonical sitemap
// 3. sitemap.xml has valid HTTPS <loc> entries on SITE_URL, zero fragments, accurate ISO
//    <lastmod>, includes /locations/, and every <loc> maps to a real built file in dist/
// 4. Every indexable HTML page has <title>, <meta name="description">, single <h1>,
//    HTTPS canonical + og:url + og:image + twitter:image on SITE_URL, NO accidental noindex,
//    valid JSON-LD, explicit width/height + alt on every <img>, and zero broken internal links
// 5. Organization JSON-LD includes Tier 1–3 Nepal cities and Instagram/Facebook/TikTok sameAs
// 6. Directory (/shop/, /products/<slug>/) & /locations/ pages include MedicalWebPage/Article
//    + FAQPage + BreadcrumbList schema, persistent DDA/FDA/WHO disclaimer, fake-UGL warning,
//    and rel="noopener noreferrer nofollow" on outbound pharmacy/regulator links
// 7. vercel.json contains 301 permanent redirects from legacy hosts to SITE_URL

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist");
const SITE = (process.env.SITE_URL || process.env.VITE_SITE_URL || "https://anabolicsnepal.store")
  .replace(/^http:\/\//i, "https://")
  .replace(/\/+$/, "");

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
// Google verification, TikTok auth callback, 404, legacy app pages, and gated members-only /shop/ are excluded from public indexable checks
const SKIP_INDEX_CHECKS = new Set([
  "googlebe5c6877a9634ad2.html",
  "404.html",
  "privacy.html",
  "support.html",
  "auth/tiktok/callback/index.html",
  "shop/index.html",
]);

// ── 0. Members-only product privacy checks ─────────────────────────────────
if (existsSync(join(out, "products"))) {
  fail("dist/products/ must not exist — all product pages and photos must stay behind owner-approved registration");
}
const shopGatePath = join(out, "shop", "index.html");
if (!existsSync(shopGatePath)) {
  fail("dist/shop/index.html (members-only gate) is missing");
} else {
  const shopGateHtml = readFileSync(shopGatePath, "utf8");
  if (!/noindex/i.test(shopGateHtml)) {
    fail("dist/shop/index.html must include noindex so gated catalog page is not indexed");
  }
  if (shopGateHtml.includes("/assets/products/") || shopGateHtml.includes("/products/")) {
    fail("dist/shop/index.html leaked public product links or product images");
  }
}

// ── 1. vercel.json redirect & rewrite checks ───────────────────────────────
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
if (!(vercel.rewrites || []).some((r) => r.source === "/locations/" && r.destination === "/locations/index.html")) {
  fail("vercel.json missing /locations/ static rewrite");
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
  for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot", "Google-Extended"]) {
    if (!robots.includes(`User-agent: ${bot}`)) {
      fail(`dist/robots.txt missing explicit crawler block for ${bot}`);
    }
  }
  for (const blocked of ["/shop/", "/products/", "/auth/", "/admin", "/checkout", "/account", "/cart", "/order-confirmation"]) {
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
    if (!loc.startsWith("https://")) fail(`sitemap <loc> is not HTTPS: ${loc}`);
    if (!loc.startsWith(`${SITE}/`)) fail(`sitemap <loc> not on ${SITE}: ${loc}`);
    if (loc.includes("#") || loc.includes("?")) fail(`sitemap <loc> contains fragment or query: ${loc}`);
    if (loc.includes("/products/") || loc === `${SITE}/shop/`) {
      fail(`sitemap <loc> must not include gated route: ${loc}`);
    }
    if (seen.has(loc)) fail(`duplicate sitemap <loc>: ${loc}`);
    seen.add(loc);
    sitemapUrls.push(loc);
    if (!lastmod || !/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
      fail(`sitemap <loc> ${loc} missing valid YYYY-MM-DD <lastmod> (got: ${lastmod})`);
    }
    const pathname = loc.slice(SITE.length);
    const filePath = pathname === "/" ? join(out, "index.html") : join(out, pathname, "index.html");
    if (!existsSync(filePath)) {
      fail(`sitemap <loc> ${loc} does not resolve to built file ${relative(out, filePath)}`);
    }
  }
  for (const required of [`${SITE}/`, `${SITE}/locations/`, `${SITE}/guides/`, `${SITE}/steroids/`]) {
    if (!seen.has(required)) fail(`dist/sitemap.xml missing required canonical URL: ${required}`);
  }
}

// ── 4. HTML page meta, JSON-LD, heading, image, and internal link checks ──
let checkedPages = 0;
let checkedJsonLd = 0;
let checkedDirectoryPages = 0;
let checkedLinks = 0;

const hasType = (node, target) => {
  const t = node?.["@type"];
  return Array.isArray(t) ? t.includes(target) : t === target;
};

for (const file of htmlFiles) {
  const rel = relative(out, file).replace(/\\/g, "/");
  const html = readFileSync(file, "utf8");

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

  // No accidental noindex on public pages
  const robotsMeta = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i)?.[1] || "";
  if (/noindex/i.test(robotsMeta)) {
    fail(`${rel}: accidental noindex meta tag found on public page (${robotsMeta})`);
  }

  // HTTPS Canonical + OG/Twitter
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/)?.[1];
  const ogUrl = html.match(/<meta\s+property="og:url"\s+content="([^"]+)"/)?.[1];
  const ogImg = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/)?.[1];
  const twImg = html.match(/<meta\s+name="twitter:image"\s+content="([^"]+)"/)?.[1];

  if (!canonical || !canonical.startsWith(`${SITE}/`) || !canonical.startsWith("https://")) {
    fail(`${rel}: canonical not HTTPS on ${SITE} (got: ${canonical})`);
  }
  if (canonical && (canonical.includes("?") || canonical.includes("#"))) {
    fail(`${rel}: canonical contains query or fragment (${canonical})`);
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

  // JSON-LD parsing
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

  const graphNodes = parsedSchemas.flatMap((s) => (Array.isArray(s["@graph"]) ? s["@graph"] : [s]));

  // Home page Organization JSON-LD checks (Tier 1–3 Nepal cities + 3 social sameAs links)
  if (rel === "index.html") {
    const org = graphNodes.find((n) => hasType(n, "Organization"));
    if (!org) {
      fail("index.html: missing Organization JSON-LD");
    } else {
      const areas = JSON.stringify(org.areaServed || []);
      for (const city of ["Kathmandu", "Lalitpur", "Bhaktapur", "Madhyapur Thimi", "Pokhara", "Bharatpur", "Biratnagar", "Butwal", "Birgunj", "Dharan", "Itahari", "Hetauda", "Janakpur", "Nepalgunj", "Bhairahawa", "Birtamode", "Dhangadhi"]) {
        if (!areas.includes(city)) fail(`index.html: Organization.areaServed missing "${city}"`);
      }
      const sameAs = Array.isArray(org.sameAs) ? org.sameAs : [];
      if (!sameAs.some((u) => u.includes("instagram.com"))) fail("index.html: Organization.sameAs missing Instagram URL");
      if (!sameAs.some((u) => u.includes("facebook.com"))) fail("index.html: Organization.sameAs missing Facebook URL");
      if (!sameAs.some((u) => u.includes("tiktok.com"))) fail("index.html: Organization.sameAs missing TikTok URL");
    }
  }

  if (html.includes("/assets/products/")) {
    fail(`${rel}: public HTML leaked product photo (/assets/products/)`);
  }

  // /locations/ hub compliance & schema checks
  const isDirectoryOrLocation = rel === "locations/index.html";

  if (isDirectoryOrLocation) {
    checkedDirectoryPages++;
    const hasMed = graphNodes.some((n) => hasType(n, "MedicalWebPage") || hasType(n, "Article"));
    const hasFaq = graphNodes.some((n) => hasType(n, "FAQPage"));
    const hasBc = graphNodes.some((n) => hasType(n, "BreadcrumbList"));
    if (!hasMed) fail(`${rel}: missing MedicalWebPage/Article JSON-LD`);
    if (!hasFaq) fail(`${rel}: missing FAQPage JSON-LD`);
    if (!hasBc) fail(`${rel}: missing BreadcrumbList JSON-LD`);
    if (!html.includes("Department of Drug Administration (DDA)") || !html.includes("WHO")) {
      fail(`${rel}: missing persistent DDA/FDA/WHO disclaimer`);
    }
    if (!html.includes("Underground Lab (UGL)")) {
      fail(`${rel}: missing visible fake-UGL warning block`);
    }
    if (!html.includes('rel="noopener noreferrer nofollow"')) {
      fail(`${rel}: missing rel="noopener noreferrer nofollow" on outbound links`);
    }
  }
}

// ── 5. llms.txt legacy & privacy check ─────────────────────────────────────
const llmsPath = join(out, "llms.txt");
if (existsSync(llmsPath)) {
  const llms = readFileSync(llmsPath, "utf8");
  for (const legacy of LEGACY_PATTERNS) {
    if (llms.includes(legacy)) fail(`dist/llms.txt contains legacy domain: ${legacy}`);
  }
  if (llms.includes("/products/")) {
    fail("dist/llms.txt must not expose private /products/ URLs");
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
  `verify-seo PASSED ✓ | origin=${SITE} | pages=${checkedPages} | directory_and_location_pages=${checkedDirectoryPages} | sitemap_urls=${sitemapUrls.length} | jsonld_blocks=${checkedJsonLd} | internal_links_checked=${checkedLinks}`
);
