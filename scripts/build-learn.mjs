#!/usr/bin/env node
// Writes the education pages as plain, pre-rendered HTML into dist/ after
// `vite build`, so search engines and AI search tools read real text without
// running JavaScript:
//
//   /guides/                 every peptide guide
//   /guides/<peptide>/       one page per guide (src/data/education.json)
//   /posts/                  every Instagram post (data/posts.json)
//   /posts/<title>/          one page per post: full caption, slides, sources
//   /myth-or-fact/           the Myth-or-fact cards
//   /sitemap.xml, /llms.txt
//
//   node scripts/build-learn.mjs [outDir]       (default: dist)
//
// The pages only show what is already in the data files; nothing is invented.
// Output is deterministic for the same data.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { SITE_URL, INSTAGRAM } from "../site.config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, process.argv[2] || "dist");
// Every canonical, og:url, JSON-LD @id and sitemap <loc> below comes from here.
const SITE = SITE_URL;
const IG = INSTAGRAM;
const ORG_ID = `${SITE}/#org`;

const { guides, quiz } = JSON.parse(readFileSync(join(root, "src/data/education.json"), "utf8"));
const AAS = JSON.parse(readFileSync(join(root, "src/data/steroids.json"), "utf8"));
const posts = JSON.parse(readFileSync(join(root, "data/posts.json"), "utf8"))
  .slice()
  .sort((a, b) => new Date(b.date) - new Date(a.date));

if (!existsSync(out)) {
  console.error(`build-learn: ${out} does not exist. Run vite build first.`);
  process.exit(1);
}

// ── Helpers ────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const noEmoji = (s) => s.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{20E3}\u{200D}]/gu, "").replace(/\s{2,}/g, " ").trim();
const slugify = (s, max = 70) => {
  let x = noEmoji(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (x.length > max) x = x.slice(0, max).replace(/-[^-]*$/, "");
  return x || "post";
};
const clip = (s, n) => {
  s = s.replace(/\s+/g, " ").trim();
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "").replace(/[,;:.\s]+$/, "") + "…";
};
// A description that ends on a full sentence when one fits, instead of "…" mid-thought.
const summary = (s, n) => {
  s = String(s).replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end >= 70 ? cut.slice(0, end + 1) : clip(s, n);
};
const fmtDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kathmandu" });
const isVideo = (u) => /\.(mp4|mov|webm)(\?|$)/i.test(u);
// Absolute URL for metadata and structured data. Root-relative media paths are
// resolved against SITE; a link that already names a host is returned as-is.
const absUrl = (u) => (!u ? u : /^https?:\/\//i.test(u) ? u : `${SITE}${u.startsWith("/") ? u : `/${u}`}`);
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
const write = (path, html) => {
  const dir = join(out, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
};
// Bare URLs in caption text become links (only http/https).
const linkify = (s) => esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`);
const paragraphs = (text) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${p.split("\n").map(linkify).join("<br>")}</p>`).join("\n");

// ── Data shaping ───────────────────────────────────────────────────────────
// A guide keeps its published URL even if its name changes.
const guideSlug = (g) => g.slug || slugify(g.name);
const hashtagLine = /^\s*(#\S+\s*)+$/;
const shapePost = (p) => {
  const text = p.caption.split("\n").filter((l) => !hashtagLine.test(l)).join("\n").trim();
  const paras = text.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  const firstLine = paras[0] ? paras[0].split("\n")[0] : "Instagram post";
  const title = noEmoji(firstLine).replace(/^[\s:–—-]+|[\s:–—-]+$/g, "") || "Instagram post";
  const rest = [paras[0] ? paras[0].split("\n").slice(1).join(" ") : "", ...paras.slice(1)].join(" ");
  const tags = (p.caption.match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.slice(1));
  const pics = p.images.filter((u) => !isVideo(u));
  const cover = pics[0] || p.poster || null;
  return { ...p, text, title, body: text.slice(firstLine.length).trim(), excerpt: clip(noEmoji(rest), 155), tags, cover };
};
const P = posts.map(shapePost);
const used = new Set();
for (const p of P) {
  let s = slugify(p.title);
  if (used.has(s)) s = `${s}-${p.id}`;
  used.add(s);
  p.slug = s;
}
// A guide and a post are related when the post names the peptide.
const mentions = (text, g) => {
  const names = [g.name, ...g.aka.split(",").map((a) => a.trim())].filter((n) => n.length >= 4);
  return names.some((n) => new RegExp(`(^|[^A-Za-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z0-9]|$)`, "i").test(text));
};

// ── Layout ─────────────────────────────────────────────────────────────────
const CSS = `
:root{--ink:#0E2A23;--soft:#3F574D;--paper:#F2F5F3;--line:#CBD5CF;--mist:#E4EBE7;--blue:#2152B8;--green:#1F8A5B;--yellow:#B07D0A;--red:#C2362B}
@font-face{font-family:"DM Sans";src:url(/fonts/dm-sans-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"DM Sans";src:url(/fonts/dm-sans-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:swap}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.6 "DM Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--blue);text-underline-offset:3px}
.wrap{max-width:760px;margin:0 auto;padding:0 18px}
header.top{border-bottom:1px solid var(--line);background:#fff}
header.top .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 18px;padding-top:14px;padding-bottom:14px}
.brand{font-weight:700;color:var(--ink);text-decoration:none;font-size:18px}
nav a{color:var(--ink);text-decoration:none;margin-left:16px;font-size:15px}nav a:first-child{margin-left:0}
nav a[aria-current]{text-decoration:underline}
main{padding:28px 0 56px}
h1{font-size:clamp(30px,6vw,44px);line-height:1.1;margin:.2em 0 .4em}
h2{font-size:24px;line-height:1.25;margin:1.6em 0 .5em}
h3{font-size:19px;margin:0 0 .25em}
.crumbs{font-size:14px;color:var(--soft)}.crumbs a{color:var(--soft)}
.lede{font-size:19px;color:var(--soft)}
.chip{display:inline-block;font-size:13px;font-weight:700;padding:2px 10px;border-radius:999px;border:1px solid currentColor;vertical-align:middle}
.chip.approved{color:var(--green)}.chip.trials{color:var(--yellow)}.chip.not{color:var(--red)}
dl.facts{border-top:1px solid var(--line);margin:1.2em 0}
dl.facts div{border-bottom:1px solid var(--line);padding:12px 0}
dl.facts dt{font-weight:700}dl.facts dd{margin:2px 0 0}
.card{display:block;background:#fff;border:1px solid var(--line);border-radius:10px;padding:16px 18px;margin:12px 0;color:var(--ink);text-decoration:none}
.card h2{font-size:19px;margin:.1em 0 .3em;line-height:1.3}
.card:hover{border-color:var(--ink)}
.card p{margin:.3em 0 0;color:var(--soft)}
.row{display:flex;gap:14px;align-items:flex-start}.row img{width:88px;height:110px;object-fit:cover;border-radius:6px;flex:none;background:var(--mist)}
time{color:var(--soft);font-size:14px}
.slides{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:16px 0;padding-bottom:6px}
.slides figure{margin:0;flex:0 0 min(88%,420px);scroll-snap-align:start}
.slides img,.slides video{width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;border-radius:8px;background:var(--mist);display:block}
.slides figcaption{font-size:13px;color:var(--soft);margin-top:4px}
.note{background:var(--mist);border-radius:8px;padding:12px 16px;font-size:15px}
.sources li{margin:.3em 0}
.answer{font-weight:700}.answer.myth{color:var(--red)}.answer.fact{color:var(--green)}
.byline{font-size:14px;color:var(--soft);margin:.2em 0 1em}.byline a{color:var(--soft)}
.transcript{border-left:3px solid var(--line);padding-left:14px}
details.faq{border-bottom:1px solid var(--line);padding:12px 0}details.faq summary{font-weight:700;cursor:pointer}details.faq p{margin:.5em 0 0}
table{width:100%;border-collapse:collapse;margin:1.2em 0;font-size:15px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-weight:700;background:rgba(0,0,0,.03)}
@media(max-width:620px){table,thead,tbody,tr,th,td{display:block}thead{display:none}tr{border-bottom:2px solid var(--line);padding:8px 0}td{border:0;padding:4px 0}td:first-child{font-weight:700}}
.pager{display:flex;justify-content:space-between;gap:12px;margin-top:2em;font-size:15px}
footer{border-top:1px solid var(--line);padding:24px 0 40px;font-size:14px;color:var(--soft)}
`;

const nav = (active) => `<header class="top"><div class="wrap">
<a class="brand" href="/guides/">Peptides Nepal</a>
<nav aria-label="Main">${[["/guides/", "Guides"], ["/nepal/", "Nepal and the law"], ["/steroids/", "Steroid safety"], ["/posts/", "Posts"], ["/myth-or-fact/", "Myth or fact"], ["/about/", "About"]].map(([h, t]) => `<a href="${h}"${active === h ? ' aria-current="page"' : ""}>${t}</a>`).join("")}<a href="${IG}" rel="me noopener">Instagram</a></nav>
</div></header>`;

const page = ({ path, title, description, image, type = "website", active, body, schema, extraHead = "", canonical }) => {
  const url = `${SITE}${path}`;
  const canon = canonical ? `${SITE}${canonical}` : url;
  const img = absUrl(image) || `${SITE}/og-image.png`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canon}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0E2A23">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Peptides Nepal">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(img)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/dm-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
${extraHead}<style>${CSS.trim()}</style>
${schema.map(ld).join("\n")}
</head>
<body>
${nav(active)}
<main><div class="wrap">
${body}
</div></main>
<footer><div class="wrap">
<p><strong>Education only. Not medical advice.</strong> Talk to a doctor before using any medicine.</p>
<p>Nothing is sold on this site: no catalogue, no prices, no suppliers.</p>
<p>Peptides Nepal · <a href="${IG}" rel="me noopener">@peptidesnepal on Instagram</a> · <a href="/guides/">Guides</a> · <a href="/nepal/">Nepal and the law</a> · <a href="/steroids/">Steroid safety</a> · <a href="/posts/">Posts</a> · <a href="/myth-or-fact/">Myth or fact</a> · <a href="/about/">About</a> · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a></p>
</div></footer>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script>
<script defer src="/_vercel/insights/script.js"></script>
<!-- Metricool tracker: counts visits for the peptidesnepal brand in Metricool. -->
<script>function loadScript(a){var b=document.getElementsByTagName("head")[0],c=document.createElement("script");c.type="text/javascript",c.src="https://tracker.metricool.com/resources/be.js",c.onreadystatechange=a,c.onload=a,b.appendChild(c)}loadScript(function(){beTracker.t({hash:"ce3097acabec72e187fee3182ada01d0"})});</script>
</body>
</html>
`;
};

const crumbs = (items) => ({
  html: `<p class="crumbs">${items.map(([n, p], i) => (i < items.length - 1 ? `<a href="${p}">${esc(n)}</a>` : esc(n))).join(" › ")}</p>`,
  schema: {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${p}` })),
  },
});
const AUTHOR_ID = `${SITE}/about/#anup-katuwal`;
const FOUNDER = {
  "@type": "Person",
  "@id": AUTHOR_ID,
  name: "Anup Katuwal",
  url: `${SITE}/about/`,
  jobTitle: "Founder and editor, Peptides Nepal",
  homeLocation: { "@type": "Place", name: "Kathmandu, Nepal" },
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "Pokhara University (NCIT)" },
    { "@type": "CollegeOrUniversity", name: "Columbia College, Denver" },
  ],
  sameAs: ["https://anup-katuwal.com.np/", "https://www.linkedin.com/in/anupkatuwal89", "https://github.com/anupkatuwal"],
};
// When the guides were last re-checked against their sources. Update after each review.
const GUIDES_REVIEWED = "2026-11-28";
// Hand-written pages (/nepal/, /about/, /myth-or-fact/, /privacy/, /terms/).
// Bump when their text changes, so <lastmod> means something.
const PAGE_UPDATED = "2026-12-24";
const byline = (dateIso, label = "Published") => `<p class="byline">By <a href="/about/" rel="author">Anup Katuwal</a> · ${label} <time datetime="${esc(dateIso)}">${fmtDate(dateIso)}</time> · Fact-checked against the sources below</p>`;
// Old posts that cover the same thing as a newer, fuller post point search engines at the newer one.
const DUPLICATE_OF = {
  "how-to-read-a-study-in-60-seconds": "how-to-read-a-peptide-study-in-60-seconds",
  "what-are-peptides": "what-is-a-peptide-really",
};
const ORG = { "@type": "Organization", "@id": ORG_ID, name: "Peptides Nepal", url: `${SITE}/`, logo: `${SITE}/favicon.svg`, sameAs: [IG], founder: { "@id": AUTHOR_ID }, email: "contact@anup-katuwal.com.np" };
const chip = (g) => `<span class="chip ${g.status === "Approved" ? "approved" : g.status === "In trials" ? "trials" : "not"}">${esc(g.badge || g.status)}</span>`;
const STATUS_TEXT = { Approved: "a licensed medicine in at least one country, prescribed by a doctor", "In trials": "being tested in people and not approved as a medicine", "Not approved": "studied mostly in animals or the lab and not approved as a medicine" };

const postCard = (p) => `<a class="card" href="/posts/${p.slug}/"><div class="row">${p.cover ? `<img src="${esc(p.cover)}" alt="" width="88" height="110" loading="lazy" decoding="async">` : ""}<div><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time><h2>${esc(p.title)}</h2>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}</div></div></a>`;
const guideCard = (g) => `<a class="card" href="/guides/${guideSlug(g)}/"><h2>${esc(g.name)} ${chip(g)}</h2><p>${esc(clip(g.facts[0]?.text || g.aka, 150))}</p></a>`;

const urls = []; // for the sitemap: [path, lastmod?]

// ── /guides/<peptide>/ ─────────────────────────────────────────────────────
for (const g of guides) {
  const slug = guideSlug(g);
  const path = `/guides/${slug}/`;
  const related = P.filter((p) => mentions(p.caption, g));
  const akaShort = g.aka.split(",").slice(0, 2).map((s) => s.trim()).join(", ");
  const core = `${g.name}: research, WADA status and sources`;
  const title = core.length <= 46 ? `${core} | Peptides Nepal` : core;
  const description = g.summary
    ? summary(g.summary, 158)
    : clip(`${g.name} (${akaShort}) in plain language: ${g.facts[0]?.text || ""} Evidence status, anti-doping status and the studies to read.`, 158);
  const sections = g.sections || [];
  const faq = g.faq || [];
  const bc = crumbs([["Guides", "/guides/"], [g.name, path]]);
  const body = `${bc.html}
<article>
<h1>${esc(g.name)}: what the research says</h1>
${byline(GUIDES_REVIEWED, "Last reviewed")}
<p class="lede">Also known as ${esc(g.aka)}.</p>
<p>${chip(g)} ${esc(g.name)} is ${STATUS_TEXT[g.status] || esc(g.status)}.</p>
${g.summary ? `<p><strong>In short:</strong> ${esc(g.summary)}</p>` : ""}
${sections.length ? `<nav class="note" aria-label="On this page"><strong>On this page:</strong> ${[...sections.map((x) => x.heading), "Key facts", ...(faq.length ? ["Questions people ask"] : []), "Sources"].map((h) => `<a href="#${slugify(h)}">${esc(h)}</a>`).join(" · ")}</nav>` : ""}
${sections.map((x) => `<h2 id="${slugify(x.heading)}">${esc(x.heading)}</h2>\n${x.paragraphs.map((t) => `<p>${esc(t)}</p>`).join("\n")}`).join("\n")}
<h2 id="key-facts">Key facts</h2>
<dl class="facts">${g.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.text)}</dd></div>`).join("")}</dl>
${g.dopingStatus ? `<h2>Anti-doping (WADA) status</h2>\n<p>${esc(g.dopingStatus)}</p>` : ""}
${g.nepalRegulatoryStatus ? `<h2>Status in Nepal</h2>\n<p>${esc(g.nepalRegulatoryStatus)}</p>` : ""}
${faq.length ? `<h2 id="questions-people-ask">Questions people ask</h2>\n${faq.map((f) => `<details class="faq" open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}` : ""}
<h2 id="sources">Sources</h2>
<ul class="sources">${g.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`).join("")}</ul>
<p class="note">This page explains research. It is not a recommendation to use ${esc(g.name)}. Talk to a doctor before using any medicine.</p>
</article>
${related.length ? `<h2>Instagram posts about ${esc(g.name)}</h2>\n${related.map(postCard).join("\n")}` : ""}
<h2>Other guides</h2>
${guides.filter((x) => x !== g).map(guideCard).join("\n")}`;
  write(path, page({
    path, title, description, type: "article", active: "/guides/", body,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${SITE}${path}#article`,
        headline: `${g.name}: what the research says`,
        description,
        url: `${SITE}${path}`,
        mainEntityOfPage: `${SITE}${path}`,
        inLanguage: "en",
        image: `${SITE}/og-image.png`,
        about: { "@type": "Thing", name: g.name, alternateName: g.aka.split(",").map((s) => s.trim()) },
        citation: g.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, url: s.url })),
        dateModified: GUIDES_REVIEWED,
        lastReviewed: GUIDES_REVIEWED,
        author: FOUNDER,
        publisher: ORG,
        isPartOf: { "@type": "CollectionPage", "@id": `${SITE}/guides/`, name: "Peptide guides" },
      },
      bc.schema,
      ...(faq.length ? [{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${SITE}${path}#faq`,
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }] : []),
    ],
  }));
  urls.push([path, GUIDES_REVIEWED]);
}

// ── /guides/ ───────────────────────────────────────────────────────────────
{
  const path = "/guides/";
  const description = `Plain-language guides to ${guides.map((g) => g.name).join(", ")}: what the research shows, evidence and anti-doping status, and the studies to read. For people in Nepal.`;
  const body = `<h1>Peptide guides</h1>
<p class="lede">Plain-language summaries of the peptides people in Nepal ask about most: what they are, what the research shows, their status with the World Anti-Doping Agency, and the studies you can read yourself.</p>
<dl class="facts">
<div><dt><span class="chip approved">Approved</span></dt><dd>A licensed medicine, prescribed by a doctor.</dd></div>
<div><dt><span class="chip trials">In trials</span></dt><dd>Being tested in people. Not approved anywhere yet.</dd></div>
<div><dt><span class="chip not">Not approved</span></dt><dd>Mostly animal or lab studies.</dd></div>
</dl>
${guides.map(guideCard).join("\n")}
<h2>More to read</h2>
<a class="card" href="/myth-or-fact/"><h2>Myth or fact</h2><p>${quiz.length} common claims about peptides, checked against the evidence.</p></a>
<a class="card" href="/posts/"><h2>All Instagram posts</h2><p>${P.length} posts from @peptidesnepal, with full captions and sources.</p></a>`;
  write(path, page({
    path, title: "Peptide guides: BPC-157, semaglutide, tirzepatide and more | Peptides Nepal", description: clip(description, 158), active: path, body,
    schema: [{
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE}${path}`,
      name: "Peptide guides",
      description: clip(description, 158),
      url: `${SITE}${path}`,
      inLanguage: "en",
      publisher: ORG,
      mainEntity: { "@type": "ItemList", itemListElement: guides.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/guides/${guideSlug(g)}/`, name: g.name })) },
    }],
  }));
  urls.unshift([path, GUIDES_REVIEWED]);
}

// ── /posts/<title>/ ────────────────────────────────────────────────────────
P.forEach((p, i) => {
  const path = `/posts/${p.slug}/`;
  const newer = P[i - 1];
  const older = P[i + 1];
  const relatedGuides = guides.filter((g) => mentions(p.caption, g));
  const alt = (k) => (p.alts && p.alts[k]) || `Slide ${k + 1} of ${p.images.length}: ${p.title}`;
  const slides = p.images.map((u, k) => isVideo(u)
    ? `<figure><video controls preload="none" playsinline${p.poster ? ` poster="${esc(p.poster)}"` : ""} src="${esc(u)}" aria-label="${esc(alt(k))}"></video></figure>`
    : `<figure><img src="${esc(u)}" alt="${esc(alt(k))}" width="1080" height="1350" ${k === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`).join("");
  const bc = crumbs([["Posts", "/posts/"], [clip(p.title, 60), path]]);
  const description = summary(noEmoji(p.body.split("\n").filter((l) => l.trim()).join(" ")), 155) || p.excerpt || clip(p.title, 155);
  // The words on each slide (from the alt text), so readers and search engines get the full post.
  const slideText = p.alts ? p.images.map((_, k) => p.alts[k]).filter((t) => t && t.trim().length > 20) : [];
  // Related: posts that share a guide topic or the most hashtags, excluding the pager neighbours.
  const topics = new Set(relatedGuides.map((g) => g.name));
  const related = P.filter((q) => q !== p && q !== newer && q !== older && !DUPLICATE_OF[q.slug])
    .map((q) => ({ q, score: guides.filter((g) => topics.has(g.name) && mentions(q.caption, g)).length * 3 + q.tags.filter((t) => p.tags.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || new Date(b.q.date) - new Date(a.q.date))
    .slice(0, 3).map((x) => x.q);
  const dupOf = DUPLICATE_OF[p.slug] && P.find((q) => q.slug === DUPLICATE_OF[p.slug]);
  const body = `${bc.html}
<article>
<h1>${esc(p.title)}</h1>
${byline(p.date)}
${dupOf ? `<p class="note">There is a newer, fuller version of this post: <a href="/posts/${dupOf.slug}/">${esc(dupOf.title)}</a>.</p>` : ""}
${p.images.length ? `<div class="slides" tabindex="0" aria-label="${p.images.length} slide${p.images.length === 1 ? "" : "s"}">${slides}</div>` : ""}
${paragraphs(p.body)}
${slideText.length ? `<h2>What the slides say</h2>\n<ol class="transcript">${slideText.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>` : ""}
${p.firstComment ? `<h2>Sources</h2>\n${paragraphs(p.firstComment)}` : ""}
<p><a href="${esc(p.url)}" rel="noopener">View this post on Instagram →</a></p>
</article>
${relatedGuides.length ? `<h2>Related guides</h2>\n${relatedGuides.map(guideCard).join("\n")}` : ""}
${related.length ? `<h2>Related posts</h2>\n${related.map(postCard).join("\n")}` : ""}
<nav class="pager" aria-label="More posts"><span>${newer ? `<a href="/posts/${newer.slug}/">← ${esc(clip(newer.title, 50))}</a>` : ""}</span><span>${older ? `<a href="/posts/${older.slug}/">${esc(clip(older.title, 50))} →</a>` : ""}</span></nav>`;
  const images = p.images.filter((u) => !isVideo(u));
  const video = p.images.find(isVideo);
  write(path, page({
    path, title: p.title.length <= 46 ? `${p.title} | Peptides Nepal` : clip(p.title, 65), description, image: p.cover, type: "article", active: "/posts/", body,
    canonical: dupOf ? `/posts/${dupOf.slug}/` : undefined,
    extraHead: `<meta property="article:published_time" content="${esc(p.date)}">\n`,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${SITE}${path}#article`,
        headline: clip(p.title, 110),
        description,
        url: `${SITE}${path}`,
        mainEntityOfPage: `${SITE}${path}`,
        datePublished: p.date,
        inLanguage: "en",
        ...(images.length ? { image: images.map(absUrl) } : p.poster ? { image: [absUrl(p.poster)] } : {}),
        ...(video ? { video: { "@type": "VideoObject", name: p.title, description, contentUrl: absUrl(video), uploadDate: p.date, thumbnailUrl: absUrl(p.poster) || `${SITE}/og-image.png` } } : {}),
        keywords: p.tags.join(", "),
        isBasedOn: p.url,
        dateModified: p.date,
        ...(slideText.length || p.body ? { wordCount: `${p.body} ${slideText.join(" ")}`.split(/\s+/).filter(Boolean).length } : {}),
        author: FOUNDER,
        publisher: ORG,
      },
      bc.schema,
    ],
  }));
  if (!dupOf) urls.push([path, p.date.slice(0, 10)]);
});

// ── /posts/ ────────────────────────────────────────────────────────────────
{
  const path = "/posts/";
  const description = `All ${P.length} posts from @peptidesnepal: peptide science in plain language, with full captions, every slide and the sources.`;
  write(path, page({
    path, title: "Instagram posts: peptide science in plain language | Peptides Nepal", description, active: path,
    body: `<h1>Posts from @peptidesnepal</h1>\n<p class="lede">Every post, newest first, with the full caption, every slide and the sources.</p>\n${P.map(postCard).join("\n")}`,
    schema: [{
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE}${path}`,
      name: "Posts from @peptidesnepal",
      description,
      url: `${SITE}${path}`,
      inLanguage: "en",
      publisher: ORG,
      mainEntity: { "@type": "ItemList", itemListElement: P.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/posts/${p.slug}/`, name: p.title })) },
    }],
  }));
  urls.push([path, P[0]?.date.slice(0, 10)]);
}

// ── /myth-or-fact/ ─────────────────────────────────────────────────────────
{
  const path = "/myth-or-fact/";
  const description = clip(`Myth or fact? ${quiz.length} common claims about peptides, checked against the evidence: ${quiz.map((q) => q.statement).join(" ")}`, 158);
  const body = `<h1>Myth or fact?</h1>
<p class="lede">Common claims about peptides, and what the evidence says.</p>
${quiz.map((q, i) => `<section class="card" id="${esc(q.id)}"><h2 style="margin-top:0;font-size:20px">${i + 1}. ${esc(q.statement)}</h2><p class="answer ${q.answer}">${q.answer === "myth" ? "Myth" : "Fact"}</p><p>${esc(q.explanation)}</p><p><small>Reference: ${esc(q.reference)}</small></p></section>`).join("\n")}
<h2>Read more</h2>
${guides.map(guideCard).join("\n")}`;
  write(path, page({
    path, title: "Peptide myths and facts, checked against the evidence | Peptides Nepal", description, active: path, body,
    schema: [{ "@context": "https://schema.org", "@type": "WebPage", "@id": `${SITE}${path}`, name: "Myth or fact?", description, url: `${SITE}${path}`, inLanguage: "en", publisher: ORG }],
  }));
  urls.push([path, PAGE_UPDATED]);
}

// ── /about/ ────────────────────────────────────────────────────────────────
{
  const path = "/about/";
  const description = "Who runs Peptides Nepal, how every guide and post is fact-checked, and how to report a mistake.";
  const body = `<h1>About Peptides Nepal</h1>
<p class="lede">Peptides Nepal explains peptide science in plain language for people in Nepal, with the source for every claim. It started on Instagram as <a href="${IG}" rel="me noopener">@peptidesnepal</a> in September 2026.</p>

<h2 id="anup-katuwal">Who runs it</h2>
<p>Peptides Nepal is run by <a href="https://anup-katuwal.com.np/" rel="author">Anup Katuwal</a>, based in Kathmandu. Anup has a background in computer information systems and data analysis (MCIS, NCIT, Pokhara University; BSc, Columbia College, Denver) and competes in men's physique.</p>
<p><strong>Anup is not a doctor or a pharmacist.</strong> The guides summarize published research and official rules. They are not medical advice.</p>

<h2>Why this page exists</h2>
<p>Much of what people hear about peptides comes from gym talk, sellers and social media. This page tries to show what the research and the regulators actually say, including when the honest answer is "we don't know yet".</p>

<h2>How we check facts</h2>
<ol>
<li>Every claim comes from an official or peer-reviewed source: regulators such as the FDA and EMA, anti-doping bodies such as WADA and USADA, or published studies (for example on PubMed).</li>
<li>The sources are listed on every guide, and in the first comment of every Instagram post.</li>
<li>We say clearly when results come only from animal or lab studies, and we give placebo results next to trial numbers.</li>
<li>Posts and guides are researched and drafted with the help of AI tools, then checked against the original sources before they go up.</li>
<li>When we get something wrong, we fix it. In October 2026 we re-checked every guide and Myth-or-fact card and corrected the mistakes we found.</li>
</ol>

<h2>What we don't do</h2>
<ul>
<li>No medical advice, no dosing and no "how to use" instructions in the guides or posts.</li>
<li>No health promises. If a claim isn't supported by good evidence, we say so.</li>
<li>No suppliers, sellers, pharmacies or prices — nothing on this site is for sale, and no source will be recommended.</li>
</ul>
<p class="note">If you are considering a prescription medicine such as semaglutide or tirzepatide, see a doctor registered with the Nepal Medical Council and fill the prescription at a pharmacy licensed by the Department of Drug Administration.</p>

<h2 id="corrections">Found a mistake?</h2>
<p>Email <a href="mailto:contact@anup-katuwal.com.np">contact@anup-katuwal.com.np</a> or send a DM to <a href="${IG}" rel="noopener">@peptidesnepal</a> with the page and the source. We'll check it and correct the page if we got it wrong.</p>`;
  write(path, page({
    path, title: "About Peptides Nepal: who we are and how we check facts", description, active: path, body,
    schema: [{
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "@id": `${SITE}${path}`,
      name: "About Peptides Nepal",
      description,
      url: `${SITE}${path}`,
      inLanguage: "en",
      mainEntity: ORG,
    }, { "@context": "https://schema.org", ...FOUNDER, worksFor: { "@id": ORG_ID } }],
  }));
  urls.push([path, PAGE_UPDATED]);
}

// ── /nepal/ (how the rules work in Nepal) ─────────────────────────────────
// The local-search page. It answers what people in Nepal actually search for —
// whether these things are legal and approved here, and who may prescribe or
// dispense them — and it names no seller, pharmacy, price or source.
{
  const path = "/nepal/";
  const title = "Peptides and the law in Nepal: what the DDA has approved | Peptides Nepal";
  const description =
    "How Nepal regulates medicines like semaglutide and tirzepatide, why BPC-157 and TB-500 are not approved medicines here, and who can legally prescribe and dispense them.";

  const faq = [
    [
      "Are peptides legal in Nepal?",
      "It depends entirely on which peptide. A medicine can be sold in Nepal only if the Department of Drug Administration (DDA) has registered that product, and the Drug Act 2035 (1978) makes selling an unregistered medicine an offence. Semaglutide and tirzepatide are licensed medicines in a number of countries and are prescription-only wherever they are licensed. BPC-157, TB-500 and retatrutide are not approved as medicines anywhere, so there is no lawful route to them as a treatment in Nepal or elsewhere.",
    ],
    [
      "Can I buy semaglutide or tirzepatide over the counter in Kathmandu?",
      "No. Where these medicines are licensed they are prescription-only, and under Nepal's risk-based registration rules medicines other than approved over-the-counter products may be dispensed only against a prescription. A pharmacy also needs a DDA licence to dispense at all. Anyone offering them without a prescription — in a shop, on Facebook, on Instagram or through a courier — is operating outside those rules, and you have no way to know what is in the vial.",
    ],
    [
      "Is BPC-157 approved for injuries?",
      "No regulator anywhere has approved BPC-157 for any use. Almost all of the published evidence comes from rats, not people. It is also prohibited in sport at all times by the World Anti-Doping Agency, so a tested athlete in Nepal risks a ban.",
    ],
    [
      "What does \"research use only\" on a label mean?",
      "It is a labelling convention for laboratory chemicals, not a legal category that permits human use. It means the seller has not shown anyone that the contents are safe, sterile, correctly dosed or even the substance named. A research label does not make an unregistered medicine lawful to sell or safe to inject.",
    ],
    [
      "Who can legally prescribe these in Nepal?",
      "A doctor registered with the Nepal Medical Council. A prescription is then filled at a pharmacy licensed by the DDA, where the medicine's own registration can be checked. That is the only route that gives you a known product, a known dose and someone accountable if something goes wrong.",
    ],
    [
      "How do I report a suspect medicine?",
      "The DDA runs drug recalls and takes complaints about substandard and unregistered medicines, and publishes its notices at dda.gov.np. If a product you were given looks wrong, keep the packaging and the batch number.",
    ],
  ];

  const body = `<h1>Peptides and the law in Nepal</h1>
<p class="lede">Nepali ma sodhine sabai bhanda thulo prashna: <em>yo Nepal ma legal cha?</em> The honest answer differs for each compound, and "approved by the FDA" is not the same as "registered in Nepal". This page explains how the rules work and where to check them yourself.</p>

<h2>Who decides, and under which law</h2>
<p>Medicines in Nepal are regulated by the <a href="https://dda.gov.np/" rel="noopener">Department of Drug Administration (DDA)</a>, based in Bijulibazar, Kathmandu, under the Drug Act 2035 (1978). Two things matter for anything discussed on this site:</p>
<ul>
<li><strong>Product registration.</strong> A medicine may be imported and sold only if that specific product is registered with the DDA. Selling an unregistered medicine is an offence under the Act, whatever it is labelled as.</li>
<li><strong>Who may dispense.</strong> Pharmacies need a DDA licence, and under Nepal's risk-based registration rules anything that is not an approved over-the-counter product is dispensed against a prescription.</li>
</ul>
<p>The DDA publishes its notices, recalls and disclosures at <a href="https://dda.gov.np/" rel="noopener">dda.gov.np</a>. If you want to know whether a particular product is registered, that is where to ask — not a seller's own page.</p>

<h2>Approval status is not a detail</h2>
<p>It is the single thing that decides how much weight a claim deserves.</p>
<table>
<thead><tr><th>Compound</th><th>Status as a medicine</th><th>What that means for you</th></tr></thead>
<tbody>
<tr><td>Semaglutide</td><td>Licensed medicine in many countries; prescription-only</td><td>A real medicine with real trial data — and real side effects that need a clinician</td></tr>
<tr><td>Tirzepatide</td><td>Licensed medicine in many countries; prescription-only</td><td>Same: prescribed, monitored, dose adjusted over months</td></tr>
<tr><td>Retatrutide</td><td>Still in clinical trials</td><td>Not approved anywhere; outside a trial there is no legitimate supply</td></tr>
<tr><td>BPC-157</td><td>Not approved anywhere</td><td>Evidence is almost entirely in rats; banned in sport by WADA</td></tr>
<tr><td>TB-500</td><td>Not approved anywhere</td><td>Same, and also banned in sport</td></tr>
<tr><td>GHK-Cu</td><td>Cosmetic ingredient, not a medicine</td><td>Used in skincare; not a treatment for anything</td></tr>
</tbody>
</table>
<p>Read each one in full: ${guides.map((g) => `<a href="/guides/${guideSlug(g)}/">${esc(g.name)}</a>`).join(" · ")}.</p>

<h2>Wherever you are in Nepal, the rule is the same</h2>
<p>People search for this from Kathmandu, Lalitpur and Bhaktapur, from Madhyapur Thimi and the rest of the valley, and from Pokhara, Chitwan, Biratnagar, Butwal and Dharan. The city does not change the law: a DDA-licensed pharmacy with a prescription from a Nepal Medical Council doctor is the lawful route everywhere, and an unregistered vial sold from a gym bag or a Facebook page is unlawful everywhere.</p>
<p>What does change between places is how far you are from a clinician who knows these medicines. GLP-1 medicines in particular need follow-up — weight, blood sugar, kidney function, thyroid history, pregnancy plans — so a clinic you can actually return to matters more than the fastest way to get a pen.</p>

<h2>Gym mitra bhanchha… (what the gym says)</h2>
<p>Three claims that circulate in Nepali gyms and groups, and what the evidence says:</p>
<ul>
<li><strong>"Peptide ho, steroid haina, so safe cha."</strong> Peptide and steroid are chemical classes, not safety ratings. An unapproved peptide of unknown purity, injected without supervision, is not made safe by its category. See the <a href="/steroids/">harm reduction pages</a> for how that reasoning goes wrong.</li>
<li><strong>"Research grade ho, pharma grade bhanda sasto."</strong> "Research grade" means nobody has shown it is sterile, correctly dosed, or the substance on the label. Cheaper, yes — because the testing is what costs money.</li>
<li><strong>"Doctor le dindaina, tyesaile online bata lineu."</strong> If a clinician declines, that is usually a reason, not an obstacle to route around. Ask what the reason is; a second NMC-registered opinion is a better answer than a courier.</li>
</ul>

<h2>Common questions</h2>
${faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}

<h2>If you are thinking about a GLP-1 medicine</h2>
<p>See a doctor registered with the Nepal Medical Council, bring your weight history and any diabetes, thyroid or pancreatitis history, and fill the prescription at a DDA-licensed pharmacy where the product's registration can be checked. That is the whole of the advice this page can responsibly give. It does not name a clinic, a pharmacy or a price, and it never will.</p>
<p class="note">Education only. This page is not legal advice and not medical advice. Rules change: check <a href="https://dda.gov.np/" rel="noopener">dda.gov.np</a> for the current position, and ask a Nepali lawyer or pharmacist about your own situation.</p>`;

  const bc = crumbs([["Peptides Nepal", "/guides/"], ["Nepal and the law", path]]);
  write(path, page({
    path, title, description, active: path,
    body: bc.html + body,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${SITE}${path}`,
        name: title,
        description,
        url: `${SITE}${path}`,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@type": "Thing", name: "Drug regulation in Nepal" },
        publisher: ORG,
        author: { "@id": AUTHOR_ID },
      },
      bc.schema,
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${SITE}${path}#faq`,
        mainEntity: faq.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  }));
  urls.push([path, PAGE_UPDATED]);
}

// ── /steroids/ and /steroids/<topic>/ (harm reduction, src/data/steroids.json) ──
// Education and harm reduction only: no doses, cycles, stacks or sources, and
// no links to the shop.
{
  const R = AAS.reviewed;
  const hubPath = "/steroids/";
  const aasCard = (x) => `<a class="card" href="${hubPath}${x.slug}/"><h2>${esc(x.title)}</h2><p>${esc(clip(x.summary, 160))}</p></a>`;
  const aasNote = `<p class="note"><strong>Harm reduction, not encouragement.</strong> This page doesn't recommend using steroids and gives no doses, cycles or sources. If you use them, a doctor you are honest with is your best protection.</p>`;
  for (const x of AAS.pages) {
    const path = `${hubPath}${x.slug}/`;
    const bc = crumbs([["Steroid safety", hubPath], [x.title, path]]);
    const faq = x.faq || [];
    const body = `${bc.html}
<article>
<h1>${esc(x.title)}</h1>
${byline(R, "Last reviewed")}
<p class="lede">${esc(x.summary)}</p>
${aasNote}
<nav class="note" aria-label="On this page"><strong>On this page:</strong> ${[...x.sections.map((t) => t.heading), ...(faq.length ? ["Questions people ask"] : []), "Sources"].map((h) => `<a href="#${slugify(h)}">${esc(h)}</a>`).join(" · ")}</nav>
${x.sections.map((t) => `<h2 id="${slugify(t.heading)}">${esc(t.heading)}</h2>\n${t.paragraphs.map((q) => `<p>${esc(q)}</p>`).join("\n")}`).join("\n")}
${faq.length ? `<h2 id="questions-people-ask">Questions people ask</h2>\n${faq.map((f) => `<details class="faq" open><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n")}` : ""}
<h2 id="sources">Sources</h2>
<ul class="sources">${x.sources.map((q) => `<li><a href="${esc(q.url)}" rel="noopener">${esc(q.title)}</a></li>`).join("")}</ul>
</article>
<h2>More on steroid safety</h2>
${AAS.pages.filter((y) => y !== x).map(aasCard).join("\n")}`;
    write(path, page({
      path, title: x.title.length <= 46 ? `${x.title} | Peptides Nepal` : clip(x.title, 70), description: summary(x.summary, 158), type: "article", active: hubPath, body,
      schema: [
        {
          "@context": "https://schema.org",
          "@type": ["Article", "MedicalWebPage"],
          "@id": `${SITE}${path}#article`,
          headline: x.title,
          description: summary(x.summary, 158),
          url: `${SITE}${path}`,
          mainEntityOfPage: `${SITE}${path}`,
          inLanguage: "en",
          image: `${SITE}/og-image.png`,
          about: { "@type": "Drug", name: "Anabolic-androgenic steroids", alternateName: ["AAS", "anabolic steroids"] },
          audience: { "@type": "PeopleAudience", suggestedMinAge: 18, geographicArea: { "@type": "Country", name: "Nepal" } },
          citation: x.sources.map((q) => ({ "@type": "CreativeWork", name: q.title, url: q.url })),
          dateModified: R,
          lastReviewed: R,
          author: FOUNDER,
          publisher: ORG,
          isPartOf: { "@id": `${SITE}${hubPath}` },
        },
        bc.schema,
        ...(faq.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", "@id": `${SITE}${path}#faq`, mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : []),
      ],
    }));
    urls.push([path, R]);
  }
  const h = AAS.hub;
  const body = `<h1>${esc(h.title)}</h1>
${byline(R, "Last reviewed")}
<p class="lede">${esc(h.summary)}</p>
${h.intro.map((q) => `<p>${esc(q)}</p>`).join("\n")}
${aasNote}
<h2>Read the guides</h2>
${AAS.pages.map(aasCard).join("\n")}
<h2 id="${slugify(AAS.sport.heading)}">${esc(AAS.sport.heading)}</h2>
${AAS.sport.paragraphs.map((q) => `<p>${esc(q)}</p>`).join("\n")}
<h2>Sources</h2>
<ul class="sources">${[...AAS.hubSources, ...AAS.sport.sources].map((q) => `<li><a href="${esc(q.url)}" rel="noopener">${esc(q.title)}</a></li>`).join("")}</ul>`;
  write(hubPath, page({
    path: hubPath, title: "Anabolic steroids: a harm reduction guide for Nepal | Peptides Nepal", description: summary(h.summary, 158), active: hubPath, body,
    schema: [{
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE}${hubPath}`,
      name: h.title,
      description: summary(h.summary, 158),
      url: `${SITE}${hubPath}`,
      inLanguage: "en",
      dateModified: R,
      author: FOUNDER,
      publisher: ORG,
      mainEntity: { "@type": "ItemList", itemListElement: AAS.pages.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}${hubPath}${x.slug}/`, name: x.title })) },
    }],
  }));
  urls.push([hubPath, R]);
}

// ── /privacy/ and /terms/ (static, so platform reviewers and crawlers can read them without JavaScript) ──
{
  const UPDATED = "24 December 2026";
  const CONTACT = `<a href="mailto:contact@anup-katuwal.com.np">contact@anup-katuwal.com.np</a>`;

  const privacyBody = `<h1>Privacy Policy</h1>
<p class="lede">Peptides Nepal (operated by Anup Katuwal). Website: ${SITE}. Last updated: ${UPDATED}.</p>
<p>This is an education website. It sells nothing, takes no orders and has no accounts, so there is very little about you for it to hold.</p>

<h2>1. What we collect</h2>
<ul>
<li><strong>If you write to us.</strong> Your email address and whatever you put in the message, so we can reply and, where you report a mistake, correct the page.</li>
<li><strong>Visit statistics.</strong> Aggregate counts of page views and where visitors came from, through Vercel Web Analytics and the Metricool tracker. These are counts, not profiles, and we cannot identify you from them.</li>
<li><strong>Social platform analytics.</strong> When you interact with our posts, Instagram and other platforms give us aggregated figures (views, likes, comments). We do not receive your private account data.</li>
</ul>
<p>We do not ask for, and ask you not to send, health information, medical history or identification details. We have no shop, so there is no order, address, phone number or payment data.</p>

<h2>2. What we do not do</h2>
<ul>
<li>No advertising, no ad targeting and no selling or sharing of personal information with data brokers.</li>
<li>No accounts, no sign-in and no stored profile.</li>
<li>No payment processing of any kind.</li>
</ul>

<h2>3. Who processes data for us</h2>
<ul>
<li><strong>Hosting:</strong> Vercel serves the site and receives standard request logs.</li>
<li><strong>Analytics:</strong> Vercel Web Analytics and the Metricool visitor tracker.</li>
<li><strong>Email:</strong> our mail provider, for messages you send us.</li>
<li><strong>Social platforms:</strong> Instagram (Meta) and other platforms where you interact with us there.</li>
</ul>
<p>We may disclose information if the law requires it.</p>

<h2>4. Cookies and local storage</h2>
<p>The site uses local storage only to remember small preferences, such as whether you closed the Instagram banner. Analytics are counted as described above. You can block or delete cookies and site data in your browser settings.</p>

<h2>5. Retention</h2>
<p>Messages are kept as long as needed to answer them and to keep a record of corrections. Server and analytics logs are kept for between 30 and 90 days.</p>

<h2>6. Your rights</h2>
<p>Depending on where you live (including under Nepal's Privacy Act, 2075 (2018), the EU/UK GDPR, or similar laws), you may have the right to access, correct or delete personal information we hold, and to object to processing. Write to ${CONTACT} and we will respond within 30 days.</p>

<h2>7. Children</h2>
<p>This site is written for adults. We do not knowingly collect information from anyone under 18.</p>

<h2>8. International transfers</h2>
<p>Information is processed in Nepal and by providers in other countries (such as Vercel). Where required, we rely on appropriate safeguards.</p>

<h2>9. Changes</h2>
<p>We may update this policy. The "Last updated" date shows the latest version.</p>

<h2>10. Contact</h2>
<p>Peptides Nepal (operated by Anup Katuwal)<br>${CONTACT}</p>
<p>See also our <a href="/terms/">Terms of Use</a>.</p>`;

  const termsBody = `<h1>Terms of Use</h1>
<p class="lede">Peptides Nepal (operated by Anup Katuwal). Website: ${SITE}. Last updated: ${UPDATED}.</p>
<p>By using this website you agree to these terms. If you do not agree, do not use the site.</p>

<h2>1. Education, not medical advice</h2>
<p>The guides, posts and videos are general information and education. They are not medical advice, diagnosis or treatment, and they do not replace a qualified healthcare professional. Research on many compounds discussed here is early, limited, or based on animal or laboratory studies. Do not start, stop or change any treatment without talking to a clinician registered with the Nepal Medical Council. We make no claim that anything discussed treats, cures or prevents any condition.</p>

<h2>2. Nothing is sold here</h2>
<p>This site is not a shop. It lists no products, prices, stock or suppliers, takes no orders and arranges no imports. It does not recommend any seller, pharmacy, courier or source, in Nepal or abroad, and we will not provide one on request. Nothing on this site should be read as an offer to supply any substance.</p>

<h2>3. Legality is yours to check</h2>
<p>Medicines may be sold in Nepal only if the product is registered with the Department of Drug Administration, and prescription medicines only against a prescription from a registered doctor, dispensed by a licensed pharmacy. Several compounds discussed on this site are not approved as medicines anywhere. Describing them is not encouragement to obtain or use them. You are responsible for knowing and following the law where you live. See <a href="/nepal/">Peptides and the law in Nepal</a>.</p>

<h2>4. Anti-doping</h2>
<p>Several compounds discussed here are prohibited in sport by the World Anti-Doping Agency. If you compete under WADA rules, the current Prohibited List governs, not this site.</p>

<h2>5. Accuracy and corrections</h2>
<p>We cite an official or peer-reviewed source for every factual claim and correct mistakes when they are pointed out, but we give no warranty that every page is complete or current. Regulatory status and research change. If you spot an error, write to ${CONTACT} with the page and the source.</p>

<h2>6. Responsibility and liability</h2>
<p>You are responsible for what you do with information you read here. To the extent the law allows, we are not liable for indirect or consequential loss, or for harm resulting from reliance on site content. Nothing in these terms limits liability that cannot be limited by law.</p>

<h2>7. Intellectual property</h2>
<p>The site's text, graphics and design belong to Peptides Nepal or its licensors. Do not copy or reuse them without written permission. Quoting a passage with a link back is fine.</p>

<h2>8. Third-party links</h2>
<p>The site links to regulators, journals and other websites we do not control. We are not responsible for their content.</p>

<h2>9. Privacy</h2>
<p>How we handle personal information is described in our <a href="/privacy/">Privacy Policy</a>.</p>

<h2>10. Governing law</h2>
<p>These terms are governed by the laws of Nepal, and disputes are subject to the courts of Nepal, unless the law of your country gives you other rights.</p>

<h2>11. Changes</h2>
<p>We may update these terms. The "Last updated" date shows the latest version.</p>

<h2>12. Contact</h2>
<p>Peptides Nepal (operated by Anup Katuwal)<br>${CONTACT}</p>`;

  for (const [path, title, description, body] of [
    ["/privacy/", "Privacy Policy | Peptides Nepal", "What this education site collects (very little), who processes it, and your rights. No shop, no accounts, no payments.", privacyBody],
    ["/terms/", "Terms of Use | Peptides Nepal", "Terms for using Peptides Nepal: education only, nothing sold, no medical advice, and how corrections work.", termsBody],
  ]) {
    write(path, page({
      path, title, description, active: path, body,
      schema: [{ "@context": "https://schema.org", "@type": "WebPage", "@id": `${SITE}${path}`, name: title, url: `${SITE}${path}`, inLanguage: "en" }],
    }));
    urls.push([path, PAGE_UPDATED]);
  }
}

// ── Home page text for crawlers ─────────────────────────────────────────────
// The home page is a client-rendered React app that starts with an empty
// #root. This plain HTML is written straight into dist/index.html, so search
// engines and AI tools that don't run JavaScript read real text and find every
// section. In a browser, React replaces it as soon as the app starts.
{
  const homeRoot = `<div id="root"><main style="max-width:760px;margin:0 auto;padding:24px 16px;font-family:system-ui,sans-serif;color:#0E2A23">
<h1>Peptides Nepal: peptide science in plain language, with sources</h1>
<p>Plain-language guides to the peptides people in Nepal ask about most: what they are, how they work in the body, what the research really shows, and their approval and anti-doping status. Every claim links to its source. Education only — nothing is sold here, and no supplier, price or source is listed.</p>
<h2>Peptide guides</h2>
<ul>${guides.map((g) => `<li><a href="/guides/${guideSlug(g)}/">${esc(g.name)}: what the research says</a></li>`).join("")}</ul>
<h2>Nepal and the law</h2>
<ul><li><a href="/nepal/">Peptides and the law in Nepal: what the DDA has approved</a></li></ul>
<h2>Steroid safety (harm reduction)</h2>
<ul><li><a href="/steroids/">Anabolic steroids: a harm reduction guide</a></li>${AAS.pages.map((x) => `<li><a href="/steroids/${x.slug}/">${esc(x.title)}</a></li>`).join("")}</ul>
<h2>Latest posts</h2>
<ul>${P.filter((p) => !DUPLICATE_OF[p.slug]).slice(0, 8).map((p) => `<li><a href="/posts/${p.slug}/">${esc(p.title)}</a></li>`).join("")}</ul>
<p><a href="/posts/">All posts</a> · <a href="/myth-or-fact/">Myth or fact</a> · <a href="/about/">About and fact-checking</a></p>
</main></div>`;

  const indexPath = join(out, "index.html");
  const html = readFileSync(indexPath, "utf8");
  if (!/<div id="root">\s*<\/div>/.test(html)) {
    console.error('build-learn: dist/index.html has no empty <div id="root"></div> to fill.');
    process.exit(1);
  }
  writeFileSync(indexPath, html.replace(/<div id="root">\s*<\/div>/, homeRoot));
}

// ── public/*.html placeholders ─────────────────────────────────────────────
// Vite copies public/ verbatim, so %SITE_URL% in those pages is replaced here.
// The app-store pages (/privacy.html, /support.html) are linked by the mobile
// app and must keep their .html names.
for (const name of ["privacy.html", "support.html", "404.html"]) {
  const f = join(out, name);
  if (!existsSync(f)) continue;
  const before = readFileSync(f, "utf8");
  const after = before.replaceAll("%SITE_URL%", SITE);
  if (after !== before) writeFileSync(f, after);
}

// ── /sitemap.xml ───────────────────────────────────────────────────────────
// One entry per canonical path, newest content first, every <loc> on SITE.
// Fragment URLs (/#shop and the like) are never listed: they are not separate
// pages and listing them invites duplicate-content reports.
const seen = new Set();
const all = [["/", PAGE_UPDATED], ...urls].filter(([p]) => {
  if (seen.has(p)) return false;
  seen.add(p);
  return true;
});
const bad = all.filter(([p]) => !p.startsWith("/") || p.includes("#") || p.includes("://"));
if (bad.length) {
  console.error(`build-learn: ${bad.length} sitemap path(s) are not site-root-relative:`, bad.map(([p]) => p));
  process.exit(1);
}
writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map(([p, lm]) => `  <url><loc>${SITE}${p}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`);

// robots.txt names the sitemap on this origin, so it is generated, not pasted.
writeFileSync(join(out, "robots.txt"), `# ${SITE}
User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);

// ── /llms.txt (a plain map of the site for AI assistants) ──────────────────
writeFileSync(join(out, "llms.txt"), `# Peptides Nepal

> Peptide science in plain language, with the sources, for people in Nepal. From the @peptidesnepal Instagram account. Education only, not medical advice. Nothing is sold on this site and no supplier, price or source is listed.

## Guides
${guides.map((g) => `- [${g.name}](${SITE}/guides/${guideSlug(g)}/): ${clip(g.facts[0]?.text || g.aka, 140)}`).join("\n")}

## Nepal and the law
- [Peptides and the law in Nepal](${SITE}/nepal/): which of these are registered medicines with Nepal's DDA, who may prescribe and dispense them, and what "research use only" really means.

## Steroid safety (harm reduction)
- [Anabolic steroids: a harm reduction guide](${SITE}/steroids/): ${AAS.hub.summary}
${AAS.pages.map((x) => `- [${x.title}](${SITE}/steroids/${x.slug}/): ${clip(x.summary, 140)}`).join("\n")}

## About
- [About Peptides Nepal](${SITE}/about/): who runs the site and how facts are checked.

## Myth or fact
- [Myth or fact?](${SITE}/myth-or-fact/): ${quiz.length} common claims about peptides, checked against the evidence.

## Instagram posts
${P.map((p) => `- [${p.title}](${SITE}/posts/${p.slug}/)${p.excerpt ? `: ${p.excerpt}` : ""}`).join("\n")}
`);

console.log(`learn: ${guides.length} guides, ${P.length} posts, /nepal/, myth-or-fact, steroids, sitemap (${all.length} URLs), robots.txt, llms.txt → ${out}`);
