// Writes crawlable HTML pages for /shop/ (Informational Pharmacy Directory),
// /locations/ (Nepal Tier 1–3 Cities Hub), and /products/<slug>/ (Directory
// Reference Entries) after `vite build` and build-learn.mjs have run.
//
// Each page is built from dist/index.html with route-specific title,
// description, HTTPS canonical link, Open Graph/Twitter tags, and JSON-LD
// (MedicalWebPage / Article + FAQPage + BreadcrumbList, plus CollectionPage
// on /shop/), plus crawlable plain HTML inside #root. In a browser the React
// app mounts and hydrates the exact same view. All URLs are appended to
// /sitemap.xml (with accurate lastmod dates) and /llms.txt.

import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, statSync } from "node:fs";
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

const CATALOG_LASTMOD = latestFileDate([
  "src/data/initialData.ts",
  "src/data/catalogueFixes.ts",
  "src/lib/directoryConfig.ts",
  "src/assets/productImages.ts",
]);

const LOCATIONS_LASTMOD = latestFileDate([
  "src/lib/locations.ts",
  "src/pages/LocationsPage.tsx",
]);

const vite = await createServer({ root, logLevel: "silent", server: { middlewareMode: true }, appType: "custom" });
let products;
let isPrescriptionOnly, rxNotice;
let DIRECTORY_TITLE, DIRECTORY_DISCLAIMER, FAKE_UGL_WARNING, MEDICAL_REVIEW_METADATA, OFFICIAL_VERIFICATION_LINKS, LEGAL_WELLNESS_DISCLAIMER, LEGAL_WELLNESS_SUPPLEMENTS, DIRECTORY_FAQS, resolveOutboundPharmacyLink;
let NEPAL_LOCATIONS, NEPAL_CITY_TIERS, ORGANIZATION_AREA_SERVED;
let SOCIAL_PROFILES, SOCIAL_SAME_AS, SOCIAL_UTM_PRESETS;

try {
  const { INITIAL_PRODUCTS } = await vite.ssrLoadModule("/src/data/initialData.ts");
  const { withProductPhoto } = await vite.ssrLoadModule("/src/assets/productImages.ts");
  const { applyCatalogueFixes } = await vite.ssrLoadModule("/src/data/catalogueFixes.ts");
  ({ isPrescriptionOnly, rxNotice } = await vite.ssrLoadModule("/src/lib/prescription.ts"));
  ({
    DIRECTORY_TITLE,
    DIRECTORY_DISCLAIMER,
    FAKE_UGL_WARNING,
    MEDICAL_REVIEW_METADATA,
    OFFICIAL_VERIFICATION_LINKS,
    LEGAL_WELLNESS_DISCLAIMER,
    LEGAL_WELLNESS_SUPPLEMENTS,
    DIRECTORY_FAQS,
    resolveOutboundPharmacyLink,
  } = await vite.ssrLoadModule("/src/lib/directoryConfig.ts"));
  ({ NEPAL_LOCATIONS, NEPAL_CITY_TIERS, ORGANIZATION_AREA_SERVED } = await vite.ssrLoadModule("/src/lib/locations.ts"));
  ({ SOCIAL_PROFILES, SOCIAL_SAME_AS, SOCIAL_UTM_PRESETS } = await vite.ssrLoadModule("/src/lib/socialUtm.ts"));

  products = applyCatalogueFixes(INITIAL_PRODUCTS).map(withProductPhoto);
} finally {
  await vite.close();
}

const imageFor = (p) => (p.image && p.image.startsWith("/assets/products/") ? `${SITE}${p.image}` : `${SITE}/og-image.png`);
const template = readFileSync(join(out, "index.html"), "utf8");

const setHead = (html, { title, description, url, image, ogType = "article" }) => html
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

// ── 1. /shop/ crawlable Informational Pharmacy Directory ───────────────────
{
  const shopPath = "/shop/";
  const shopUrl = `${SITE}${shopPath}`;
  const shopTitle = `${DIRECTORY_TITLE} for Nepal | Peptides Nepal`;
  const shopDesc = clip(
    `Informational Pharmacy Directory for Nepal covering ${products.length} compound reference entries, DDA/FDA/WHO guidance, fake-UGL risk warnings, and separated legal wellness supplements. No direct checkout for Rx or peptides.`,
    160
  );
  const primaryOutbound = resolveOutboundPharmacyLink();

  const shopJsonLd = ld({
    "@context": "https://schema.org",
    "@graph": [
      ORG_NODE,
      {
        "@type": ["CollectionPage", "MedicalWebPage", "Article"],
        "@id": `${shopUrl}#collection`,
        url: shopUrl,
        mainEntityOfPage: shopUrl,
        headline: shopTitle,
        name: `${DIRECTORY_TITLE} for Nepal`,
        description: shopDesc,
        inLanguage: "en",
        dateModified: CATALOG_LASTMOD,
        lastReviewed: CATALOG_LASTMOD,
        author: EDITORIAL_AUTHOR,
        reviewedBy: { "@type": "Person", name: MEDICAL_REVIEW_METADATA.reviewerPlaceholder },
        citation: REGULATORY_CITATIONS,
        usageInfo: DIRECTORY_DISCLAIMER.shortBody,
        isPartOf: { "@id": `${SITE}/#website` },
        publisher: { "@id": `${SITE}/#org` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: products.length,
          itemListElement: products.map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: p.name,
            url: `${SITE}/products/${p.slug}/`,
          })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${shopUrl}#faq`,
        mainEntity: DIRECTORY_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Peptides Nepal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: DIRECTORY_TITLE, item: shopUrl },
        ],
      },
    ],
  });

  const shopBody = `<div id="root">
    <main style="max-width:860px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#10241E">
      <nav aria-label="Breadcrumb"><a href="/">Peptides Nepal</a> › ${esc(DIRECTORY_TITLE)}</nav>
      <h1>${esc(DIRECTORY_TITLE)} for Nepal</h1>
      ${renderDisclaimerHtml()}
      <p><a href="${esc(primaryOutbound.url)}" target="_blank" rel="${esc(primaryOutbound.rel)}">${esc(primaryOutbound.label)}</a> · <a href="/locations/">Nepal Cities Hub (Tier 1–3)</a></p>
      ${renderFakeUglWarningHtml()}
      ${renderAskUsNoteHtml()}
      <h2>All ${products.length} Informational Directory Entries</h2>
      <ul>
        ${products.map((p) => `<li><a href="/products/${esc(p.slug)}/">${esc(p.name)}</a>${p.brand ? ` (${esc(p.brand)})` : ""} · ${esc(p.categoryLabel)}${isPrescriptionOnly(p) ? " · ℞ Prescription Only" : ""} · <a href="${esc(primaryOutbound.url)}" target="_blank" rel="${esc(primaryOutbound.rel)}">Verify DDA</a></li>`).join("\n        ")}
      </ul>
      <section id="wellness-supplements" aria-labelledby="wellness-supplements-heading">
        <h2 id="wellness-supplements-heading">Legal Wellness Supplements (Separated Non-Prescription Nutrition)</h2>
        <ul>
          ${LEGAL_WELLNESS_SUPPLEMENTS.map((item) => `<li><strong>${esc(item.name)} (${esc(item.category)}):</strong> ${esc(item.structureFunctionStatement)}</li>`).join("\n          ")}
        </ul>
        <p><small>${esc(LEGAL_WELLNESS_DISCLAIMER)}</small></p>
      </section>
      <h2>Frequently Asked Questions</h2>
      ${DIRECTORY_FAQS.map((f) => `<details open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n      ")}
      <p><small>Medical review status: ${esc(MEDICAL_REVIEW_METADATA.reviewerPlaceholder)}</small></p>
      <p><a href="/locations/">Nepal Locations Hub</a> · <a href="/guides/">Peptide evidence guides</a> · <a href="/steroids/">Steroid harm reduction</a> · <a href="/posts/">Instagram research posts</a> · <a href="/myth-or-fact/">Myth or fact</a></p>
    </main>
  </div>`;

  const shopHtml = setHead(template, {
    title: shopTitle,
    description: shopDesc,
    url: shopUrl,
    image: `${SITE}/og-image.png`,
    ogType: "website",
  })
    .replace("</head>", `  ${shopJsonLd}\n</head>`)
    .replace(/<div id="root"><\/div>/, shopBody);

  const shopDir = join(out, "shop");
  mkdirSync(shopDir, { recursive: true });
  writeFileSync(join(shopDir, "index.html"), shopHtml);
}

// ── 2. /locations/ crawlable Nepal Tier 1–3 Cities Hub ─────────────────────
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
      <p><a href="/shop/">Informational Pharmacy Directory</a> · <a href="/guides/">Peptide guides</a> · <a href="/steroids/">Steroid safety</a> · <a href="/about/">About</a></p>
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

// ── 3. /products/<slug>/ crawlable Informational Directory Entries ─────────
const urls = [
  ["/shop/", CATALOG_LASTMOD],
  ["/locations/", LOCATIONS_LASTMOD],
];

for (const p of products) {
  const path = `/products/${p.slug}/`;
  const url = `${SITE}${path}`;
  const image = imageFor(p);
  const title = `${p.name} — ${DIRECTORY_TITLE} | Peptides Nepal`;
  const brandPrefix = p.brand && !p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? `${p.brand} ` : "";
  const description = clip(
    `${brandPrefix}${p.name}: Informational Pharmacy Directory reference entry for Nepal with DDA/FDA/WHO safety guidance and counterfeit/UGL warnings. No direct checkout.`,
    160
  );
  const outbound = resolveOutboundPharmacyLink(p);
  const entryFaqs = [
    {
      q: `Can I buy ${p.name} directly on anabolicsnepal.store?`,
      a: "No. This listing is part of our Informational Pharmacy Directory. We do not offer direct cart or checkout for prescription medications, peptides, or controlled substances. Verify licensed pharmacy status via Nepal DDA (dda.gov.np) and consult a registered physician.",
    },
    {
      q: `What counterfeit or underground-lab (UGL) risks apply to ${p.name}?`,
      a: "Unverified underground labs and informal social-media imports frequently involve counterfeit labels, bacterial/endotoxin contamination, heavy-metal impurities, or severe misdosing.",
    },
  ];

  const jsonLd = ld({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["MedicalWebPage", "Article"],
        "@id": `${url}#directory-entry`,
        url,
        mainEntityOfPage: url,
        headline: `${p.name} — ${DIRECTORY_TITLE}`,
        name: `${p.name} — ${DIRECTORY_TITLE}`,
        description: clip(`${p.description || p.shortDesc} Informational directory entry only; no direct checkout.`, 450),
        image,
        inLanguage: "en",
        dateModified: CATALOG_LASTMOD,
        lastReviewed: CATALOG_LASTMOD,
        about: {
          "@type": "Thing",
          name: p.name,
          alternateName: [p.scientificName, p.brand].filter(Boolean),
        },
        author: EDITORIAL_AUTHOR,
        reviewedBy: { "@type": "Person", name: MEDICAL_REVIEW_METADATA.reviewerPlaceholder },
        citation: REGULATORY_CITATIONS,
        usageInfo: DIRECTORY_DISCLAIMER.shortBody,
        publisher: { "@id": `${SITE}/#org` },
        isPartOf: { "@id": `${SITE}/shop/#collection` },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: entryFaqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Peptides Nepal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: DIRECTORY_TITLE, item: `${SITE}/shop/` },
          { "@type": "ListItem", position: 3, name: p.name, item: url },
        ],
      },
    ],
  });

  const related = products.filter((other) => other.slug !== p.slug && other.category === p.category).slice(0, 4);

  const body = `<div id="root">
    <main style="max-width:720px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#10241E">
      <nav aria-label="Breadcrumb"><a href="/">Peptides Nepal</a> › <a href="/shop/">${esc(DIRECTORY_TITLE)}</a> › ${esc(p.categoryLabel)}</nav>
      <h1>${esc(p.name)}</h1>
      ${renderDisclaimerHtml()}
      ${isPrescriptionOnly(p) ? `<p role="note" style="border:1px solid #C2362B;background:#FDF0EE;color:#7A1F17;padding:10px 12px;border-radius:8px"><strong>℞ </strong>${esc(rxNotice(p))}</p>` : ""}
      ${image.endsWith("/og-image.png") ? "" : `<img src="${esc(p.image)}" alt="${esc(`${brandPrefix}${p.name}`)}" width="480" height="360" fetchpriority="high" decoding="async" style="max-width:100%;height:auto" />`}
      <p><strong>Informational Directory Reference Only</strong> · No direct cart or checkout on this site.</p>
      <p><a href="${esc(outbound.url)}" target="_blank" rel="${esc(outbound.rel)}">${esc(outbound.label)}</a></p>
      ${renderFakeUglWarningHtml()}
      ${renderAskUsNoteHtml()}
      ${p.brand ? `<p>Manufacturer / Brand Reference: ${esc(p.brand)}</p>` : ""}
      <p>Reference Lot: ${esc(p.batchNumber)}</p>
      <p>${esc(p.shortDesc)}</p>
      ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      <h2>Frequently Asked Questions</h2>
      ${entryFaqs.map((f) => `<details open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n      ")}
      <p><small>Medical review status: ${esc(MEDICAL_REVIEW_METADATA.reviewerPlaceholder)}</small></p>
      ${related.length ? `<h2>Related ${esc(p.categoryLabel)} Directory Entries</h2><ul>${related.map((r) => `<li><a href="/products/${esc(r.slug)}/">${esc(r.name)}</a></li>`).join("")}</ul>` : ""}
      <p><a href="/shop/">Back to ${esc(DIRECTORY_TITLE)}</a> · <a href="/locations/">Nepal Locations Hub</a> · <a href="/guides/">Read peptide evidence guides</a></p>
    </main>
  </div>`;

  const html = setHead(template, { title, description, url, image, ogType: "article" })
    .replace("</head>", `  ${jsonLd}\n</head>`)
    .replace(/<div id="root"><\/div>/, body);

  const dir = join(out, "products", p.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  urls.push([path, CATALOG_LASTMOD]);
}

// Add /shop/, /locations/, and directory entry pages with accurate lastmod to sitemap.xml and llms.txt.
const sitemapPath = join(out, "sitemap.xml");
if (existsSync(sitemapPath)) {
  const entries = urls.map(([p, lm]) => `  <url><loc>${SITE}${p}</loc><lastmod>${lm}</lastmod></url>`).join("\n");
  writeFileSync(sitemapPath, readFileSync(sitemapPath, "utf8").replace("</urlset>", `${entries}\n</urlset>`));
}
const llmsPath = join(out, "llms.txt");
if (existsSync(llmsPath)) {
  const list = products.map((p) => `- [${p.name}](${SITE}/products/${p.slug}/): ${p.categoryLabel} (Informational Directory Entry)`).join("\n");
  writeFileSync(
    llmsPath,
    `${readFileSync(llmsPath, "utf8").trimEnd()}\n\n## Informational Pharmacy Directory (${products.length} Reference Entries)\n\n- [${DIRECTORY_TITLE}](${SITE}/shop/): DDA/FDA/WHO-aligned informational directory with fake-UGL warnings and separated legal wellness supplements (no direct checkout for Rx or peptides)\n${list}\n`
  );
}

// Last step: put the crawlable home-page text (written by build-learn.mjs) into
// the home page's empty #root. Done after the directory pages, which use the
// empty #root as their template.
const homeRootPath = join(out, ".home-root.html");
if (existsSync(homeRootPath)) {
  const homePath = join(out, "index.html");
  writeFileSync(homePath, readFileSync(homePath, "utf8").replace(/<div id="root"><\/div>/, readFileSync(homeRootPath, "utf8")));
  unlinkSync(homeRootPath);
}

console.log(`directory: /shop/ + /locations/ + ${products.length} directory pages, added to sitemap (lastmod ${CATALOG_LASTMOD}) and llms.txt → ${out}`);
