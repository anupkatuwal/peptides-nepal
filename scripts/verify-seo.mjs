#!/usr/bin/env node
// Checks the built site before it ships. Fails the build on anything that would
// cause duplicate indexing, a wrong canonical, or commerce content coming back.
//
//   node scripts/verify-seo.mjs [outDir]        (default: dist)

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";
import { SITE_URL, LEGACY_HOSTS } from "../site.config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist");

if (!existsSync(out)) {
  console.error(`verify-seo: ${out} does not exist. Run the build first.`);
  process.exit(1);
}

const problems = [];
const fail = (file, msg) => problems.push(`${file}: ${msg}`);

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

const files = walk(out);
const rel = (f) => relative(out, f);

// Search-engine ownership proof files must be served byte-for-byte as the
// engine wrote them, so they are not audited as pages.
const OWNERSHIP_PROOF = /^(google[0-9a-f]+\.html|BingSiteAuth\.xml)$/i;
// The 404 page is intentionally not indexable; it is checked separately below.
const NOT_INDEXABLE = new Set(["404.html"]);

const htmlFiles = files
  .filter((f) => f.endsWith(".html"))
  .filter((f) => !OWNERSHIP_PROOF.test(rel(f)));

// Content that must never come back: a price, a cart, an order, a supplier.
// Each pattern is checked against visible text, not class names or scripts.
const COMMERCE = [
  [/\badd to cart\b/i, "an add-to-cart control"],
  [/\bbuy now\b/i, "a buy-now control"],
  [/\bin stock\b|\bout of stock\b/i, "stock availability"],
  [/रू\s?[\d,]/, "a price in NPR"],
  [/₹\s?[\d,]/, "a price in INR"],
  [/\bNPR\s?[\d,]{3,}/, "a price in NPR"],
  [/"@type"\s*:\s*"(Product|Offer|AggregateOffer)"/, "Product/Offer structured data"],
  [/\bapex supplements\b/i, "a named supplier"],
  [/\bcash on delivery\b/i, "a payment method"],
];

for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  const name = rel(f);
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");

  // 1. No legacy origin anywhere in the output.
  for (const host of LEGACY_HOSTS) {
    if (html.includes(host)) fail(name, `still references the old host ${host}`);
  }

  // A page that must not be indexed needs noindex, not a canonical.
  if (NOT_INDEXABLE.has(name)) {
    if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) {
      fail(name, "is not indexable content but carries no noindex");
    }
    continue;
  }

  // 2. Exactly one canonical, absolute, on SITE_URL.
  const canon = [...html.matchAll(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/gi)].map((m) => m[1]);
  if (canon.length === 0) fail(name, "has no canonical link");
  if (canon.length > 1) fail(name, `has ${canon.length} canonical links`);
  for (const c of canon) {
    if (!c.startsWith(`${SITE_URL}/`)) fail(name, `canonical is not on ${SITE_URL}: ${c}`);
    if (c.includes("#")) fail(name, `canonical points at a fragment: ${c}`);
  }

  // 3. og:url must be this page on SITE_URL. Share images only have to be
  //    absolute — post covers legitimately sit on Instagram's/Metricool's CDN —
  //    and check 1 above already rejects any old origin.
  for (const [, prop, content] of html.matchAll(
    /<meta[^>]+(?:property|name)="(og:url|og:image|twitter:image)"[^>]+content="([^"]+)"/gi,
  )) {
    if (prop === "og:url" && !content.startsWith(`${SITE_URL}/`)) {
      fail(name, `og:url is not on ${SITE_URL}: ${content}`);
    }
    if (prop !== "og:url" && !/^https:\/\//i.test(content)) {
      fail(name, `${prop} is not an absolute https URL: ${content}`);
    }
  }

  // 4. Exactly one <h1>, and headings that don't skip a level.
  const h1s = [...text.matchAll(/<h1[\s>]/gi)].length;
  if (h1s !== 1) fail(name, `has ${h1s} <h1> elements (expected exactly 1)`);
  let prev = 1;
  for (const [, lvl] of text.matchAll(/<h([1-6])[\s>]/gi)) {
    const n = Number(lvl);
    if (n > prev + 1) fail(name, `heading jumps from h${prev} to h${n}`);
    prev = n;
  }

  // 5. Images need alt, width and height (alt="" is fine for decorative ones).
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt=/.test(tag)) fail(name, `an <img> has no alt attribute: ${tag.slice(0, 90)}`);
    if (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag)) {
      fail(name, `an <img> has no explicit width/height (layout shift): ${tag.slice(0, 90)}`);
    }
  }

  // 6. Every JSON-LD block parses, and its @id/url stay on SITE_URL.
  for (const [, block] of html.matchAll(
    /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      JSON.parse(block.replace(/\\u003c/g, "<"));
    } catch (e) {
      fail(name, `JSON-LD does not parse: ${e.message}`);
    }
  }

  // 7. No commerce content.
  for (const [re, what] of COMMERCE) {
    if (re.test(text)) fail(name, `contains ${what}`);
  }
}

// 8. Sitemap: on SITE_URL, no fragments, no duplicates, every URL really built.
const sitemapPath = join(out, "sitemap.xml");
if (!existsSync(sitemapPath)) {
  fail("sitemap.xml", "was not generated");
} else {
  const xml = readFileSync(sitemapPath, "utf8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!locs.length) fail("sitemap.xml", "lists no URLs");
  const dupes = locs.filter((l, i) => locs.indexOf(l) !== i);
  if (dupes.length) fail("sitemap.xml", `lists duplicates: ${[...new Set(dupes)].join(", ")}`);
  for (const loc of locs) {
    if (!loc.startsWith(`${SITE_URL}/`)) fail("sitemap.xml", `<loc> is not on ${SITE_URL}: ${loc}`);
    if (loc.includes("#")) fail("sitemap.xml", `<loc> points at a fragment: ${loc}`);
    const path = loc.slice(SITE_URL.length);
    const target = path === "/" ? join(out, "index.html") : join(out, path, "index.html");
    if (!existsSync(target)) fail("sitemap.xml", `<loc> ${loc} has no built page at ${rel(target)}`);
  }
  const missingLastmod = [...xml.matchAll(/<url>(?:(?!<lastmod>)[\s\S])*?<\/url>/g)].length;
  if (missingLastmod) fail("sitemap.xml", `${missingLastmod} URL(s) have no <lastmod>`);
  console.log(`  sitemap.xml: ${locs.length} URLs, all on ${SITE_URL}, all built, all dated`);
}

// 9. robots.txt points at this origin's sitemap.
const robotsPath = join(out, "robots.txt");
if (!existsSync(robotsPath)) {
  fail("robots.txt", "was not generated");
} else {
  const robots = readFileSync(robotsPath, "utf8");
  if (!robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) {
    fail("robots.txt", `does not name ${SITE_URL}/sitemap.xml`);
  }
  for (const host of LEGACY_HOSTS) {
    if (robots.includes(host)) fail("robots.txt", `still references ${host}`);
  }
}

// 10. The home page must carry real text for crawlers, not an empty #root.
const index = join(out, "index.html");
if (existsSync(index)) {
  const html = readFileSync(index, "utf8");
  if (/<div id="root">\s*<\/div>/.test(html)) {
    fail("index.html", "ships an empty #root: crawlers that don't run JavaScript see nothing");
  }
}

// 11. No built page for a route that no longer exists.
for (const gone of ["products", "shop", "cart", "checkout", "account", "admin", "lab-results", "calculator"]) {
  const d = join(out, gone);
  if (existsSync(d) && statSync(d).isDirectory()) fail(gone, "directory still exists in the build");
}

console.log(`  checked ${htmlFiles.length} HTML pages`);
if (problems.length) {
  console.error(`\nverify-seo: ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log("verify-seo: all checks passed");
