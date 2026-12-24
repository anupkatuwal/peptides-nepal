// Writes crawlable HTML pages for /shop/ and /products/<slug>/ after
// `vite build` and build-learn.mjs have run.
//
// Each page is the app's own dist/index.html with route-specific title,
// description, canonical link, Open Graph/Twitter tags, and JSON-LD
// (CollectionPage/ItemList + BreadcrumbList on /shop/; Product/Offer +
// BreadcrumbList on /products/<slug>/), plus crawlable plain HTML inside #root.
// Search engines read that HTML; in a browser the React app mounts and opens
// the exact same view. All URLs are appended to /sitemap.xml (with accurate
// lastmod timestamps) and /llms.txt.
//
// The catalogue comes from src/data/initialData.ts (loaded through Vite, so
// TypeScript and image imports resolve identically to the app).

import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createServer } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist");
const SITE = (process.env.SITE_URL || process.env.VITE_SITE_URL || "https://anabolicsnepal.store").replace(/\/+$/, "");
const NPR_PER_INR = 1.6;
const NEPAL_AREA_SERVED = [
  { "@type": "Country", name: "Nepal" },
  { "@type": "City", name: "Kathmandu" },
  { "@type": "City", name: "Lalitpur" },
  { "@type": "City", name: "Bhaktapur" },
  { "@type": "City", name: "Madhyapur Thimi" },
  { "@type": "City", name: "Pokhara" },
];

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
const npr = (p) => p.priceNpr || Math.round(p.priceInr * NPR_PER_INR);

const latestFileDate = (paths, fallback = "2026-12-24") => {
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
  "src/assets/productImages.ts",
]);

const vite = await createServer({ root, logLevel: "silent", server: { middlewareMode: true }, appType: "custom" });
let products;
let isPrescriptionOnly, rxNotice;
try {
  const { INITIAL_PRODUCTS } = await vite.ssrLoadModule("/src/data/initialData.ts");
  const { withProductPhoto } = await vite.ssrLoadModule("/src/assets/productImages.ts");
  const { applyCatalogueFixes } = await vite.ssrLoadModule("/src/data/catalogueFixes.ts");
  ({ isPrescriptionOnly, rxNotice } = await vite.ssrLoadModule("/src/lib/prescription.ts"));
  products = applyCatalogueFixes(INITIAL_PRODUCTS).map(withProductPhoto);
} finally {
  await vite.close();
}

// Only real product photos (served from /assets/products/) are used as the
// share image; products without one use the site's share image.
const imageFor = (p) => (p.image && p.image.startsWith("/assets/products/") ? `${SITE}${p.image}` : `${SITE}/og-image.png`);

const template = readFileSync(join(out, "index.html"), "utf8");

const setHead = (html, { title, description, url, image, ogType = "product" }) => html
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
  // The home page's JSON-LD describes the home page; swap in the route's.
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "");

// ── 1. /shop/ crawlable CollectionPage ─────────────────────────────────────
{
  const shopPath = "/shop/";
  const shopUrl = `${SITE}${shopPath}`;
  const shopTitle = "Shop Peptides in Nepal (Kathmandu, Lalitpur, Pokhara) | Peptides Nepal";
  const shopDesc = clip(
    `Browse ${products.length} HPLC-verified peptides, HGH kits, and sterile supplies in Nepali rupees (NPR). Cold-chain delivery across Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara.`,
    160
  );
  const shopJsonLd = ld({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${shopUrl}#collection`,
        url: shopUrl,
        name: "Peptides Nepal Shop Catalog",
        description: shopDesc,
        inLanguage: "en",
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
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Peptides Nepal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Shop", item: shopUrl },
        ],
      },
    ],
  });

  const shopBody = `<div id="root">
    <main style="max-width:860px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#10241E">
      <nav aria-label="Breadcrumb"><a href="/">Peptides Nepal</a> › Shop</nav>
      <h1>Shop HPLC-Verified Peptides in Nepal</h1>
      <p>Transparent pricing in Nepali rupees (NPR, fixed at 1:1.60 INR) with batch-verifiable HPLC purity tests. Cold-chain dispatch serving Nepal bhari — Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara — in 10–15 working days. Upfront payment via eSewa, Khalti, Fonepay, or bank transfer.</p>
      <h2>All ${products.length} Listed Products</h2>
      <ul>
        ${products.map((p) => `<li><a href="/products/${esc(p.slug)}/">${esc(p.name)}</a>${p.brand ? ` (${esc(p.brand)})` : ""} — <strong>रू ${npr(p).toLocaleString("en-IN")}</strong> · ${p.purityPercent}% HPLC · ${p.inStock ? "In stock" : "Out of stock"}</li>`).join("\n        ")}
      </ul>
      <h2>Nepal Research &amp; Verification Links</h2>
      <p><a href="/guides/">Peptide evidence guides</a> · <a href="/posts/">Instagram research posts</a> · <a href="/myth-or-fact/">Myth or fact</a> · <a href="/terms/">Shipping &amp; returns in Nepal</a></p>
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

// ── 2. /products/<slug>/ crawlable Product pages ───────────────────────────
const urls = [["/shop/", CATALOG_LASTMOD]];
for (const p of products) {
  const path = `/products/${p.slug}/`;
  const url = `${SITE}${path}`;
  const image = imageFor(p);
  const price = npr(p);
  // Stock with no settled rate: never print a figure, and leave the price out
  // of the structured data rather than publishing a zero.
  const askOnly = Boolean(p.priceOnRequest);
  const priceText = askOnly ? "Ask for price" : `रू ${price.toLocaleString("en-IN")}`;
  const title = `${p.name} in Nepal: ${priceText} | Peptides Nepal`;
  const brandPrefix = p.brand && !p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? `${p.brand} ` : "";
  const description = clip(
    `${brandPrefix}${p.name} — ${askOnly ? "price on request" : `${priceText} NPR`}. ${p.purityPercent}% HPLC purity, batch ${p.batchNumber}. Cold-chain delivery across Kathmandu Valley, Pokhara & Nepal (10–15 working days).`,
    160
  );

  const additionalProperty = [
    { "@type": "PropertyValue", name: "HPLC Purity", value: `${p.purityPercent}%` },
    { "@type": "PropertyValue", name: "Batch Number", value: p.batchNumber },
  ];
  if (p.casNumber) additionalProperty.push({ "@type": "PropertyValue", name: "CAS Registry Number", value: p.casNumber });
  if (p.molecularFormula) additionalProperty.push({ "@type": "PropertyValue", name: "Molecular Formula", value: p.molecularFormula });

  const jsonLd = ld({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: p.name,
        description: clip(p.description || p.shortDesc, 500),
        image,
        sku: p.id,
        ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
        category: p.categoryLabel,
        additionalProperty,
        offers: {
          "@type": "Offer",
          url,
          ...(askOnly ? {} : { price: String(price) }),
          priceCurrency: "NPR",
          availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          areaServed: NEPAL_AREA_SERVED,
          seller: { "@id": `${SITE}/#org` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: "7200", currency: "NPR" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "NP" },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              transitTime: { "@type": "QuantitativeValue", minValue: 10, maxValue: 14, unitCode: "DAY" },
            },
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Peptides Nepal", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE}/shop/` },
          { "@type": "ListItem", position: 3, name: p.name, item: url },
        ],
      },
    ],
  });

  const related = products.filter((other) => other.slug !== p.slug && other.category === p.category).slice(0, 4);

  const body = `<div id="root">
    <main style="max-width:720px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#10241E">
      <nav aria-label="Breadcrumb"><a href="/">Peptides Nepal</a> › <a href="/shop/">Shop</a> › ${esc(p.categoryLabel)}</nav>
      <h1>${esc(p.name)}</h1>
      ${isPrescriptionOnly(p) ? `<p role="note" style="border:1px solid #C2362B;background:#FDF0EE;color:#7A1F17;padding:10px 12px;border-radius:8px"><strong>℞ </strong>${esc(rxNotice(p))}</p>` : ""}
      ${image.endsWith("/og-image.png") ? "" : `<img src="${esc(p.image)}" alt="${esc(`${brandPrefix}${p.name}`)}" width="480" height="360" fetchpriority="high" decoding="async" style="max-width:100%;height:auto" />`}
      <p><strong>${priceText}</strong> · ${p.inStock ? "In stock" : "Out of stock"}</p>
      <p>Prices change with each shipment and offers run from time to time. Message us on WhatsApp for the current rate before you pay.</p>
      ${p.brand ? `<p>Brand: ${esc(p.brand)}</p>` : ""}
      <p>HPLC purity: ${esc(p.purityPercent)}% · Batch: ${esc(p.batchNumber)}</p>
      <p>${esc(p.shortDesc)}</p>
      ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      ${p.highlights?.length ? `<h2>Key Specifications</h2><ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      <h2>Nepal Delivery &amp; Payment</h2>
      <p>Cold-chain delivery across Nepal (Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara) in 10–15 working days. Pre-booking in advance only, no cash on delivery — payment via eSewa, Khalti, Fonepay, or Nepal bank transfer before dispatch.</p>
      ${related.length ? `<h2>Related ${esc(p.categoryLabel)}</h2><ul>${related.map((r) => `<li><a href="/products/${esc(r.slug)}/">${esc(r.name)} — ${r.priceOnRequest ? "Ask for price" : `रू ${npr(r).toLocaleString("en-IN")}`}</a></li>`).join("")}</ul>` : ""}
      <p><a href="/shop/">Back to all products</a> · <a href="/guides/">Read peptide evidence guides</a></p>
    </main>
  </div>`;

  const html = setHead(template, { title, description, url, image, ogType: "product" })
    .replace("</head>", `  ${jsonLd}\n</head>`)
    .replace(/<div id="root"><\/div>/, body);

  const dir = join(out, "products", p.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  urls.push([path, CATALOG_LASTMOD]);
}

// Add /shop/ and product pages with accurate lastmod to the sitemap and llms.txt written by build-learn.mjs.
const sitemapPath = join(out, "sitemap.xml");
if (existsSync(sitemapPath)) {
  const entries = urls.map(([p, lm]) => `  <url><loc>${SITE}${p}</loc><lastmod>${lm}</lastmod></url>`).join("\n");
  writeFileSync(sitemapPath, readFileSync(sitemapPath, "utf8").replace("</urlset>", `${entries}\n</urlset>`));
}
const llmsPath = join(out, "llms.txt");
if (existsSync(llmsPath)) {
  const list = products.map((p) => `- [${p.name}](${SITE}/products/${p.slug}/): रू ${npr(p).toLocaleString("en-IN")}, ${p.categoryLabel}`).join("\n");
  writeFileSync(llmsPath, `${readFileSync(llmsPath, "utf8").trimEnd()}\n\n## Shop & Products\n\n- [All Products (${products.length})](${SITE}/shop/): Nepal-wide cold-chain supply (Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, Pokhara)\n${list}\n`);
}

// Last step: put the crawlable home-page text (written by build-learn.mjs) into
// the home page's empty #root. Done after the product pages, which use the
// empty #root as their template.
const homeRootPath = join(out, ".home-root.html");
if (existsSync(homeRootPath)) {
  const homePath = join(out, "index.html");
  writeFileSync(homePath, readFileSync(homePath, "utf8").replace(/<div id="root"><\/div>/, readFileSync(homeRootPath, "utf8")));
  unlinkSync(homeRootPath);
}

console.log(`products: /shop/ + ${products.length} product pages, added to sitemap (lastmod ${CATALOG_LASTMOD}) and llms.txt → ${out}`);
