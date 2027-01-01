// Writes the public crawlable HTML page for /locations/ (Nepal Tier 1–3 Cities Hub)
// and a gated, noindex members-only shell for /shop/ after `vite build` and
// `build-learn.mjs` have run.
//
// Product listings, product detail pages (/products/<slug>/), and product photos
// are intentionally NOT pre-rendered into static HTML, sitemap.xml, or llms.txt:
// all products and pictures are private and only unlocked inside the React app
// after website registration and explicit owner approval.

import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, rmSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createServer } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist");
const SITE = (process.env.SITE_URL || process.env.VITE_SITE_URL || "https://anabolicsnepal.store")
  .replace(/^http:\/\//i, "https://")
  .replace(/\/+$/, "");

if (!existsSync(join(out, "index.html"))) {
  console.error(`build-products: ${out}/index.html does not exist. Run vite build first.`);
  process.exit(1);
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
const clip = (s, n) => {
  s = String(s).replace(/\s+/g, " ").trim();
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "").replace(/[,;:.\s]+$/, "") + "…";
};

const latestFileDate = (paths, fallback = "2027-01-01") => {
  let maxMs = 0;
  for (const rel of paths) {
    try {
      const ms = statSync(join(root, rel)).mtimeMs;
      if (ms > maxMs) maxMs = ms;
    } catch {
      // ignore
    }
  }
  return maxMs ? new Date(maxMs).toISOString().slice(0, 10) : fallback;
};

const LOCATIONS_LASTMOD = latestFileDate([
  "src/lib/locations.ts",
  "src/pages/LocationsPage.tsx",
]);

const vite = await createServer({ root, logLevel: "silent", server: { middlewareMode: true }, appType: "custom" });
let DIRECTORY_DISCLAIMER, FAKE_UGL_WARNING, MEDICAL_REVIEW_METADATA, OFFICIAL_VERIFICATION_LINKS, resolveOutboundPharmacyLink;
let NEPAL_LOCATIONS, NEPAL_CITY_TIERS, ORGANIZATION_AREA_SERVED;
let SOCIAL_PROFILES, SOCIAL_SAME_AS, SOCIAL_UTM_PRESETS;

try {
  ({
    DIRECTORY_DISCLAIMER,
    FAKE_UGL_WARNING,
    MEDICAL_REVIEW_METADATA,
    OFFICIAL_VERIFICATION_LINKS,
    resolveOutboundPharmacyLink,
  } = await vite.ssrLoadModule("/src/lib/directoryConfig.ts"));
  ({ NEPAL_LOCATIONS, NEPAL_CITY_TIERS, ORGANIZATION_AREA_SERVED } = await vite.ssrLoadModule("/src/lib/locations.ts"));
  ({ SOCIAL_PROFILES, SOCIAL_SAME_AS, SOCIAL_UTM_PRESETS } = await vite.ssrLoadModule("/src/lib/socialUtm.ts"));
} finally {
  await vite.close();
}

const template = readFileSync(join(out, "index.html"), "utf8");

const setHead = (html, { title, description, url, image, ogType = "article", noindex = false }) => {
  let next = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:type" content="[^"]*"\s*\/?>/, `<meta property="og:type" content="${ogType}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}" />`)
    .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${image}" />`)
    .replace(/\s*<meta property="og:image:(width|height)" content="[^"]*"\s*\/?>/g, "")
    .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/?>/, `<meta property="og:image:alt" content="${esc(title)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(description)}" />`)
    .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${image}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "");
  if (noindex) {
    if (/<meta name="robots"/i.test(next)) {
      next = next.replace(/<meta name="robots" content="[^"]*"\s*\/?>/i, `<meta name="robots" content="noindex, nofollow" />`);
    } else {
      next = next.replace("</head>", `  <meta name="robots" content="noindex, nofollow" />\n</head>`);
    }
  }
  return next;
};

const renderDisclaimerHtml = () => `<aside role="note" style="border:1px solid #184B3C;background:#F3F0EA;padding:12px 14px;border-radius:10px;margin:16px 0">
  <strong>${esc(DIRECTORY_DISCLAIMER.heading)}:</strong> ${esc(DIRECTORY_DISCLAIMER.body)}
  <p style="margin:8px 0 0">${OFFICIAL_VERIFICATION_LINKS.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="${esc(l.rel)}">${esc(l.sourceName)}</a>`).join(" · ")}</p>
</aside>`;

const renderFakeUglWarningHtml = () => `<section aria-label="Counterfeit and underground lab warning" style="border:1px solid #C2362B;background:#FDF2F2;color:#7A1F17;padding:12px 14px;border-radius:10px;margin:16px 0">
  <strong>${esc(FAKE_UGL_WARNING.heading)}</strong>
  <p>${esc(FAKE_UGL_WARNING.summary)}</p>
  <ul>${FAKE_UGL_WARNING.risks.map((r) => `<li><strong>${esc(r.label)}:</strong> ${esc(r.detail)}</li>`).join("")}</ul>
  <p>${esc(FAKE_UGL_WARNING.actionNote)}</p>
</section>`;

const renderAskUsNoteHtml = () => `<aside aria-label="Ask us any question or message us" style="border:2px solid #184B3C;background:#FFFFFF;padding:14px 16px;border-radius:10px;margin:16px 0">
  <strong>Looking for anything or have any questions? Just ask.</strong>
  <p>Whether you’re looking for something not listed yet, have any questions, or want to share a topic or story, send us a message right here <a href="/#contact">on the website</a> or reach us anywhere on <a href="https://wa.me/9779808318864?text=Namaste%20Peptides%20Nepal!%20I%20have%20a%20question%20%2F%20am%20looking%20for%20something%20%E2%80%94%20could%20you%20help%3F" target="_blank" rel="noopener noreferrer">WhatsApp</a>, <a href="${esc(SOCIAL_PROFILES.instagram.url)}" target="_blank" rel="noopener noreferrer">Instagram</a>, <a href="${esc(SOCIAL_PROFILES.facebook.url)}" target="_blank" rel="noopener noreferrer">Facebook</a>, or <a href="${esc(SOCIAL_PROFILES.tiktok.url)}" target="_blank" rel="noopener noreferrer">TikTok</a> — we’ll look into it for you.</p>
</aside>`;

const ORG_NODE = {
  "@type": "Organization",
  "@id": `${SITE}/#org`,
  name: "Peptides Nepal",
  alternateName: ["Anabolics Nepal Store", "anabolicsnepal.store", "Peptides Anabolic Nepal"],
  url: `${SITE}/`,
  logo: `${SITE}/favicon.svg`,
  areaServed: ORGANIZATION_AREA_SERVED,
  sameAs: SOCIAL_SAME_AS,
};

const EDITORIAL_AUTHOR = {
  "@type": "Organization",
  "@id": `${SITE}/about/#editorial-team`,
  name: "Peptides Nepal Editorial Team",
  url: `${SITE}/about/`,
};

const REGULATORY_CITATIONS = [
  ...OFFICIAL_VERIFICATION_LINKS.map((l) => ({
    "@type": "CreativeWork",
    name: l.sourceName,
    url: l.url,
  })),
  {
    "@type": "CreativeWork",
    name: MEDICAL_REVIEW_METADATA.sourceVerificationPlaceholder,
  },
];

// Ensure zero public /products/ static pages exist in dist/.
const productsDir = join(out, "products");
if (existsSync(productsDir)) {
  rmSync(productsDir, { recursive: true, force: true });
}

// ── 1. /shop/ gated members-only shell (noindex, zero products/photos) ──────
{
  const shopPath = "/shop/";
  const shopUrl = `${SITE}${shopPath}`;
  const shopTitle = "Members-Only Catalog (Registration & Approval Required) | Peptides Nepal";
  const shopDesc =
    "Product listings and photos are hidden from public visitors. Register on anabolicsnepal.store and wait for owner approval to view the catalog.";

  const shopBody = `<div id="root">
    <main style="max-width:760px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#10241E">
      <nav aria-label="Breadcrumb"><a href="/">Peptides Nepal</a> › Members-Only Catalog</nav>
      <h1>Members-Only Catalog — Registration &amp; Owner Approval Required</h1>
      <p>All product listings, pictures, and catalog details are private and unavailable to public visitors. Register an account on this website and await manual approval from the Peptides Nepal owner to unlock access.</p>
      ${renderDisclaimerHtml()}
      ${renderAskUsNoteHtml()}
      <p><a href="/#account">Register or Sign In</a> · <a href="/locations/">Nepal Locations Hub</a> · <a href="/guides/">Peptide evidence guides</a> · <a href="/steroids/">Steroid harm reduction</a> · <a href="/posts/">Instagram research posts</a></p>
    </main>
  </div>`;

  const shopHtml = setHead(template, {
    title: shopTitle,
    description: shopDesc,
    url: shopUrl,
    image: `${SITE}/og-image.png`,
    ogType: "website",
    noindex: true,
  }).replace(/<div id="root"><\/div>/, shopBody);

  const shopDir = join(out, "shop");
  mkdirSync(shopDir, { recursive: true });
  writeFileSync(join(shopDir, "index.html"), shopHtml);
}

// ── 2. /locations/ public crawlable Nepal Tier 1–3 Cities Hub ───────────────
{
  const locPath = "/locations/";
  const locUrl = `${SITE}${locPath}`;
  const locTitle = "Nepal Cities Hub (Tier 1–3): Licensed Pharmacy & Harm Reduction | Peptides Nepal";
  const locDesc = clip(
    "Localized DDA pharmacy verification, climate/storage realities, bloodwork context, and harm-reduction FAQs across Kathmandu, Lalitpur (Patan), Bhaktapur, Pokhara, Bharatpur, Biratnagar, Butwal, Birgunj, and 17 Nepal cities.",
    160
  );
  const primaryOutbound = resolveOutboundPharmacyLink();

  const locJsonLd = ld({
    "@context": "https://schema.org",
    "@graph": [
      ORG_NODE,
      {
        "@type": ["MedicalWebPage", "Article"],
        "@id": `${locUrl}#medical-article`,
        url: locUrl,
        mainEntityOfPage: locUrl,
        headline: "Nepal City Guides: Licensed Pharmacy Verification & Harm Reduction (Tier 1–3 Cities)",
        name: locTitle,
        description: locDesc,
        inLanguage: "en",
        image: `${SITE}/og-image.png`,
        dateModified: LOCATIONS_LASTMOD,
        lastReviewed: LOCATIONS_LASTMOD,
        author: EDITORIAL_AUTHOR,
        reviewedBy: { "@type": "Person", name: MEDICAL_REVIEW_METADATA.reviewerPlaceholder },
        citation: REGULATORY_CITATIONS,
        usageInfo: DIRECTORY_DISCLAIMER.shortBody,
        publisher: { "@id": `${SITE}/#org` },
        isPartOf: { "@id": `${SITE}/#website` },
      },
      {
        "@type": "FAQPage",
        "@id": `${locUrl}#faq`,
        mainEntity: NEPAL_LOCATIONS.map((loc) => ({
          "@type": "Question",
          name: loc.localFaq.q,
          acceptedAnswer: { "@type": "Answer", text: loc.localFaq.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Peptides Nepal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Nepal Locations Hub", item: locUrl },
        ],
      },
    ],
  });

  const locBody = `<div id="root">
    <main style="max-width:860px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#10241E">
      <nav aria-label="Breadcrumb"><a href="/">Peptides Nepal</a> › Nepal Locations Hub</nav>
      <h1>Nepal Cities Hub: Pharmacy Verification &amp; Harm Reduction (Tier 1–3)</h1>
      ${renderDisclaimerHtml()}
      ${renderFakeUglWarningHtml()}
      ${renderAskUsNoteHtml()}
      ${NEPAL_CITY_TIERS.map((t) => `<section><h2>${esc(t.label)}</h2><p>${esc(t.summary)}</p>${NEPAL_LOCATIONS.filter((l) => l.tier === t.tier).map((loc) => `<article id="${esc(loc.slug)}"><h3>${esc(loc.alternateName ? `${loc.name} (${loc.alternateName})` : loc.name)} — ${esc(loc.province)}</h3><p><strong>Climate &amp; Storage:</strong> ${esc(loc.climateNote)}</p><p><strong>Licensed Pharmacy Verification:</strong> ${esc(loc.pharmacyGuidance)}</p><p><strong>Harm Reduction &amp; Bloodwork:</strong> ${esc(loc.harmReductionNote)} ${esc(loc.bloodworkContext)}</p><details open><summary>${esc(loc.localFaq.q)}</summary><p>${esc(loc.localFaq.a)}</p></details><p><a href="${esc(primaryOutbound.url)}" target="_blank" rel="${esc(primaryOutbound.rel)}">Verify DDA Pharmacy Status</a></p></article>`).join("\n")}</section>`).join("\n")}
      <section>
        <h2>Official Social Channels &amp; UTM Routing</h2>
        <p>${Object.values(SOCIAL_PROFILES).map((p) => `<a href="${esc(p.url)}" target="_blank" rel="me noopener noreferrer">${esc(p.label)}</a>`).join(" · ")}</p>
        <ul>${SOCIAL_UTM_PRESETS.map((pr) => `<li>${esc(pr.title)}: <a href="${esc(pr.links.instagram)}">Instagram UTM</a> · <a href="${esc(pr.links.facebook)}">Facebook UTM</a> · <a href="${esc(pr.links.tiktok)}">TikTok UTM</a></li>`).join("")}</ul>
      </section>
      <p><small>Medical review status: ${esc(MEDICAL_REVIEW_METADATA.reviewerPlaceholder)}</small></p>
      <p><a href="/#account">Members Registration</a> · <a href="/guides/">Peptide guides</a> · <a href="/steroids/">Steroid safety</a> · <a href="/about/">About</a></p>
    </main>
  </div>`;

  const locHtml = setHead(template, {
    title: locTitle,
    description: locDesc,
    url: locUrl,
    image: `${SITE}/og-image.png`,
    ogType: "website",
  })
    .replace("</head>", `  ${locJsonLd}\n</head>`)
    .replace(/<div id="root"><\/div>/, locBody);

  const locDir = join(out, "locations");
  mkdirSync(locDir, { recursive: true });
  writeFileSync(join(locDir, "index.html"), locHtml);
}

// Add ONLY public /locations/ to sitemap.xml (no /shop/ or /products/ in sitemap).
const sitemapPath = join(out, "sitemap.xml");
if (existsSync(sitemapPath)) {
  const entry = `  <url><loc>${SITE}/locations/</loc><lastmod>${LOCATIONS_LASTMOD}</lastmod></url>`;
  writeFileSync(sitemapPath, readFileSync(sitemapPath, "utf8").replace("</urlset>", `${entry}\n</urlset>`));
}

// Last step: put the crawlable home-page text (written by build-learn.mjs) into
// the home page's empty #root. Done after the pages above, which use the empty
// #root as their template.
const homeRootPath = join(out, ".home-root.html");
if (existsSync(homeRootPath)) {
  const homePath = join(out, "index.html");
  writeFileSync(homePath, readFileSync(homePath, "utf8").replace(/<div id="root"><\/div>/, readFileSync(homeRootPath, "utf8")));
  unlinkSync(homeRootPath);
}

console.log(`locations & gated shop: /locations/ (public, lastmod ${LOCATIONS_LASTMOD}) + /shop/ (noindex members-only gate, 0 public product pages) → ${out}`);
