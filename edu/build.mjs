// Builds the education-only Peptides Nepal site into edu/dist.
// No shop, no prices, no dosing. Data comes from ../data/posts.json and ../data/guide.json.
// Run: node edu/build.mjs   (or `node build.mjs` from inside edu/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile } from './profile.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(HERE, 'dist');
// The site's public address. Canonical links, the sitemap and share previews all use it.
const SITE = (process.env.EDU_SITE_URL || 'https://suppepnep.store').replace(/\/$/, '');
const IG = 'https://www.instagram.com/peptidesnepal/';
const EMAIL = 'contact@anup-katuwal.com.np';
const WHATSAPP = '9779745947888'; // +977 974-5947888, digits only for wa.me links
const WHATSAPP_SHOWN = '+977 974-5947888';
const waLink = (text = 'Hi Peptides Nepal, I have a question about peptides.') => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const mailLink = (subject = 'Question for Peptides Nepal') => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;
const OLD_MEDIA_HOST = 'peptides.anup-katuwal.com.np';
const BUILT = new Date().toISOString().slice(0, 10);

const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/posts.json'), 'utf8'));
const guide = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/guide.json'), 'utf8'));

// Learn-site additions: more peptides, Nepal access info, Nepali summaries (edu/peptides.json).
// Compound profiles (edu/compounds.json): newer, fuller pages. Peptides join the guide; steroids and other drugs get /drugs/.
const PEPTIDE_IDS = new Set(['gonadorelin', 'igf-1-lr3', 'ghrp-2-and-ghrp-6', 'mgf', 'follistatin-344', 'hgh-fragment-176-191', 'glutathione', 'cibinetide']);
const COMP = JSON.parse(fs.readFileSync(path.join(HERE, 'compounds.json'), 'utf8')).compounds.map(c => ({ ...c, section: PEPTIDE_IDS.has(c.id) ? 'guide' : 'drugs' }));
const sportText = c => (c.legal.find(l => l.place === 'Sport') || {}).text;
const asEntry = c => ({ id: c.id, name: c.name, aka: c.aka, status: c.status, statusLabel: c.statusLabel, specialist: c.specialist, ne: c.ne, sources: c.sources, keywords: c.keywords || '',
  facts: [{ label: 'What it is', text: c.summary }, ...(sportText(c) ? [{ label: 'Sport', text: sportText(c) }] : [])], profile: c });
const COMP_PEPTIDES = COMP.filter(c => c.section === 'guide').map(asEntry);
const more = JSON.parse(fs.readFileSync(path.join(HERE, 'peptides.json'), 'utf8'));
const PEPTIDES = [...guide.peptides.map(p => {
  const e = more.enrich[p.id] || {};
  const facts = p.facts.map(f => e.factOverrides?.[f.label] ? { ...f, text: e.factOverrides[f.label] } : f);
  return { ...p, ...e, facts, sources: [...(p.sources || []), ...(e.extraSources || [])] };
}), ...more.extra, ...COMP_PEPTIDES].sort((a, b) => more.statusOrder.indexOf(a.status) - more.statusOrder.indexOf(b.status));
const DRUGS = COMP.filter(c => c.section === 'drugs').map(asEntry).sort((a, b) => more.statusOrder.indexOf(a.status) - more.statusOrder.indexOf(b.status));
const LEGEND = [...guide.legend.slice(0, 1), more.legendExtra, ...guide.legend.slice(1)];
const HOSPITALS = more.hospitals;
const REVIEWED = more.lastReviewed;

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const linkify = s => esc(s).replace(/https?:\/\/[^\s<)]+[^\s<).,;]/g, u => `<a href="${u}" rel="noopener" target="_blank">${u}</a>`);
const stripEmoji = s => s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{20E3}\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/\s+/g, ' ').trim();
const slugify = s => {
  const full = stripEmoji(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (full.length <= 64) return full || 'post';
  const cut = full.slice(0, 65);
  return cut.slice(0, cut.lastIndexOf('-')) || full.slice(0, 64);
};
const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kathmandu' });
const isVideo = u => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u);
function write(rel, content) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
}
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return 0;
  let n = 0;
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) n += copyDir(s, d); else { fs.copyFileSync(s, d); n++; }
  }
  return n;
}

// Lines that only make sense inside Instagram, or that we add ourselves.
const DROP = [/^follow @peptidesnepal/i, /^visit (our website|https?:)/i, /^education only/i, /^⚠️ education only/i, /^(📌|📤)/u, /^#\S+(\s+#\S+)*\s*$/];

function parsePost(p) {
  const lines = (p.caption || '').split('\n');
  const first = lines.findIndex(l => l.trim());
  const title = stripEmoji(lines[first] || 'Untitled');
  const body = lines.slice(first + 1).filter(l => !DROP.some(r => r.test(l.trim())));
  const sources = (p.firstComment || '').split('\n').map(l => l.trim().replace(/^[•\-–]\s*/, '')).filter(l => l && !/^sources\b/i.test(stripEmoji(l)));
  const media = (p.images || []).map(u => {
    try {
      const url = new URL(u);
      if (url.hostname === OLD_MEDIA_HOST && url.pathname.startsWith('/media/')) return url.pathname; // copied locally
    } catch { /* keep as is */ }
    return u;
  });
  return { ...p, title, body, sources, media };
}

const items = posts.map(parsePost).sort((a, b) => b.date.localeCompare(a.date));
const used = new Set();
for (const it of items) {
  let s = slugify(it.title), n = 2;
  while (used.has(s)) s = `${slugify(it.title)}-${n++}`;
  used.add(s); it.slug = s;
}

function bodyHtml(lines) {
  const blocks = [];
  let cur = [];
  for (const l of lines) { if (!l.trim()) { if (cur.length) blocks.push(cur); cur = []; } else cur.push(l.trim()); }
  if (cur.length) blocks.push(cur);
  return blocks.map(b => {
    const bullet = /^(→|•|-\s)/;
    if (b.every(l => bullet.test(l))) return `<ul class="points">${b.map(l => `<li>${esc(l.replace(bullet, '').trim())}</li>`).join('')}</ul>`;
    return b.map(l => bullet.test(l) ? `<p class="point">${esc(l.replace(bullet, '').trim())}</p>` : `<p>${esc(l)}</p>`).join('');
  }).join('\n');
}

// ---------- the signature element: a real peptide drawn as a chain of amino acids ----------
const CHAINS = [
  { seq: 'CYIQNCPLG', name: 'Oxytocin', note: '9 amino acids. Made in the brain.' },
  { seq: 'YGGFM', name: 'Met-enkephalin', note: '5 amino acids. One of the brain’s own painkillers.' },
  { seq: 'CYFQNCPRG', name: 'Vasopressin', note: '9 amino acids. Helps your kidneys hold on to water.' },
  { seq: 'GHK', name: 'GHK', note: '3 amino acids. Glycine, histidine, lysine.' },
  { seq: 'YGGFL', name: 'Leu-enkephalin', note: '5 amino acids. One letter away from met-enkephalin.' },
];
function chainSvg({ seq, name }) {
  const n = seq.length, gap = 104, r = 34, w = (n - 1) * gap + r * 2 + 8, h = 190;
  const pts = [...seq].map((_, i) => [r + 4 + i * gap, i % 2 ? h - r - 8 : r + 8]);
  const line = pts.map(p => p.join(',')).join(' ');
  const beads = [...seq].map((a, i) => `<g class="bead" style="--i:${i}"><circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${r}"/><text x="${pts[i][0]}" y="${pts[i][1]}" dy="0.36em">${a}</text></g>`).join('');
  return `<svg class="chain" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(name)} drawn as a chain of ${n} amino acids: ${seq.split('').join(', ')}"><polyline points="${line}"/>${beads}</svg>`;
}

// ---------- page shell ----------
const CSS = fs.readFileSync(path.join(HERE, 'site.css'), 'utf8');
const LOGO = fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8');
const NAV = [['/guide/', 'Peptides'], ['/drugs/', 'Steroids & drugs'], ['/get-it-legally/', 'Get it legally'], ['/posts/', 'Posts'], ['/quiz/', 'Quiz'], ['/ask/', 'Ask us']];
const WA_ICON = '<svg class="wa-i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.7-.4Z"/></svg>';

const ORG = {
  '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Peptides Nepal', url: `${SITE}/`, logo: `${SITE}/logo.svg`,
  description: 'Education project from the Kathmandu valley explaining peptide science in plain language, with sources.',
  areaServed: { '@type': 'Country', name: 'Nepal' }, sameAs: [IG],
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: EMAIL, telephone: `+${WHATSAPP}`, areaServed: 'NP', availableLanguage: ['English', 'Nepali'] }],
};
const ld = obj => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...obj }).replace(/</g, '\\u003c')}</script>`;
const crumbs = list => ld({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${p}` })) });

function page({ title, desc, pathname, body, extraHead = '', current = '', type = 'website', hideAsk = false }) {
  const full = title ? `${title} | Peptides Nepal` : 'Peptides Nepal: peptide science in plain English, for Nepal';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${SITE}${pathname}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${pathname}">
<meta property="og:site_name" content="Peptides Nepal">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${SITE}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og-image.png">
<meta name="geo.region" content="NP-P3">
<meta name="geo.placename" content="Kathmandu Valley, Nepal">
<meta name="theme-color" content="#3E481D">
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/bricolage-grotesque-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
${extraHead}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="/" aria-label="Peptides Nepal home">${LOGO.replace('<svg', '<svg class="mark" aria-hidden="true"')}<span>Peptides Nepal</span></a>
  <nav aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${current === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <a class="follow" href="${IG}" rel="noopener">Follow<span class="wide"> on Instagram</span></a>
</header>
<main id="main">
${body}
</main>
${hideAsk ? '' : `<a class="ask-fab" href="${waLink()}" rel="noopener" aria-label="Ask Peptides Nepal a question on WhatsApp">${WA_ICON}<span>Ask a question</span></a>`}
<footer class="foot"><div class="inner">
  <p class="promise">Peptides Nepal is an education page. We don’t sell medicines and we don’t give doses. For prescription medicines we only point you to a doctor and a licensed pharmacy. Nothing here is medical advice.</p>
  <p><a href="${waLink()}" rel="noopener">WhatsApp ${WHATSAPP_SHOWN}</a> <span aria-hidden="true">/</span> <a href="mailto:${EMAIL}">${EMAIL}</a> <span aria-hidden="true">/</span> <a href="${IG}" rel="noopener">@peptidesnepal</a></p>
  <p class="foot-links"><a href="/about/">About</a> <a href="/get-it-legally/">Get a prescription medicine legally</a> <a href="/ask/">Ask a question</a></p>
  <p lang="ne" class="ne-foot">पेप्टाइडबारे नेपालीमा सरल जानकारी। हामी औषधि बेच्दैनौं।</p>
</div></footer>
</body>
</html>
`;
}

function thumb(it, eager = false) {
  const img = it.media.find(u => !isVideo(u));
  const visual = img
    ? `<img src="${esc(img)}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" width="1080" height="1350">`
    : `<span class="reel-tile" aria-hidden="true"><span>Reel</span></span>`;
  return `<li class="post-item"><a href="/posts/${it.slug}/">${visual}<span class="meta">${fmtDate(it.date)}${img && !it.poster ? '' : ', reel'}</span><span class="t">${esc(it.title)}</span></a></li>`;
}

const pill = p => `<span class="pill ${p.status}">${esc(p.statusLabel)}</span>`;
const searchBox = (id, label) => `<div class="finder" role="search">
  <label for="${id}">${label}</label>
  <input id="${id}" class="finder-input" type="search" placeholder="Try BPC-157, Ozempic, HGH, Mounjaro…" autocomplete="off">
  <ul class="finder-results" hidden></ul>
</div>`;
const SEARCH_INDEX = [...PEPTIDES.map(p => ({ n: p.name, a: p.aka || '', k: p.keywords || '', u: `/guide/${p.id}/`, s: p.statusLabel })), ...DRUGS.map(p => ({ n: p.name, a: p.aka || '', k: p.keywords || '', u: `/drugs/${p.id}/`, s: p.statusLabel }))];

function askBox(name) {
  const q = name ? `Hi Peptides Nepal, I have a question about ${name}.` : undefined;
  return `<aside class="ask-box">
  <h2>Have a question${name ? ` about ${esc(name)}` : ''}?</h2>
  <p>Message us and we’ll explain the research in simple words. If it’s an approved medicine, we’ll tell you which kind of doctor prescribes it and how to get it from a licensed pharmacy in Nepal.</p>
  <p class="ask-buttons"><a class="button wa" href="${waLink(q)}" rel="noopener">${WA_ICON} WhatsApp us</a> <a class="button ghost" href="${mailLink(name ? `Question about ${name}` : undefined)}">Email us</a></p>
  <p class="small">We reply with information, not doses or products.</p>
</aside>`;
}

function legalPath(p) {
  if (p.status === 'approved') {
    return `<section class="legal" aria-labelledby="legal-h"><h2 id="legal-h">How to get ${esc(p.name)} legally in Nepal</h2>
<ol class="steps">
  <li><strong>See the right doctor.</strong> ${esc(p.specialist || 'A qualified doctor')}. Bring any past reports and a list of the medicines you take.</li>
  <li><strong>Get tested and get a written prescription.</strong> The doctor decides if it suits you, and how to use it safely.</li>
  <li><strong>Buy only from a licensed pharmacy</strong> registered with the Department of Drug Administration (DDA), and keep the bill. Check the box shows the batch number, expiry date and the importer or maker.</li>
  <li><strong>If it isn’t sold in Nepal yet,</strong> ask your doctor or hospital pharmacy about the DDA’s import process for medicines that aren’t registered here. Don’t buy from Instagram, Facebook or WhatsApp sellers.</li>
</ol>
<p><a href="/get-it-legally/">Read the full guide and see hospitals near you →</a></p></section>`;
  }
  if (p.status === 'limited') {
    return `<section class="legal" aria-labelledby="legal-h"><h2 id="legal-h">Can you get ${esc(p.name)} legally in Nepal?</h2>
<p>Only if it is registered in Nepal or a doctor arranges it through the Department of Drug Administration’s import process. Ask a specialist first. They can also suggest an approved alternative. Online “research use only” products are not a legal or safe substitute.</p>
<p><a href="/get-it-legally/">How the legal route works →</a></p></section>`;
  }
  return `<section class="legal" aria-labelledby="legal-h"><h2 id="legal-h">Can you get ${esc(p.name)} legally in Nepal?</h2>
<p>No. ${p.status === 'trials' ? 'It is still being tested, so the only legal way to receive it is inside a registered clinical trial.' : 'It is not an approved medicine anywhere, so there is no legal way to buy it for human use.'} A “for research use only” label does not make a product safe to inject, and these products are often mislabeled or contaminated. If you’re dealing with the problem it’s promoted for, a doctor can talk you through approved options.</p>
<p><a href="/get-it-legally/">See approved options and where to find a doctor →</a></p></section>`;
}

function faqFor(p) {
  const sport = p.facts.find(f => f.label === 'Sport');
  const where = p.facts.find(f => /^Where to get/.test(f.label));
  const what = p.facts.find(f => /^What (it is|they are)/.test(f.label));
  const out = [];
  if (what) out.push([`What is ${p.name}?`, what.text]);
  out.push([`Is ${p.name} approved?`, `${p.statusLabel}. ${{ approved: 'It is a licensed medicine for specific uses and needs a prescription.', limited: 'It is not approved by the US FDA or the European Medicines Agency.', trials: 'It is still being tested in people and is not approved yet.', 'not-approved': 'It has no licensed human use. Most of the evidence comes from animals or lab studies.' }[p.status]}`]);
  out.push([`Can I get ${p.name} legally in Nepal?`, p.status === 'approved'
    ? `Yes, with a prescription. See ${(p.specialist || 'a qualified doctor').replace(/\.$/, '')}, then buy it only from a pharmacy registered with the Department of Drug Administration. ${where ? where.text : ''}`.trim()
    : p.status === 'limited' ? 'Only if a doctor confirms it is registered in Nepal or arranges it through the Department of Drug Administration’s import process.'
    : p.status === 'trials' ? 'Only inside a registered clinical trial.' : 'No. There is no legal medical source for human use.']);
  if (sport) out.push([`Is ${p.name} banned in sport?`, sport.text]);
  return out;
}

// ---------- reset output ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
write('site.css', CSS);
write('logo.svg', LOGO);
const ogImageSrc = path.join(ROOT, 'og-image.png');
if (fs.existsSync(ogImageSrc)) fs.copyFileSync(ogImageSrc, path.join(OUT, 'og-image.png'));
else console.warn('build.mjs: og-image.png not found at repo root — share-preview image skipped');
copyDir(path.join(HERE, 'fonts'), path.join(OUT, 'fonts'));
copyDir(path.join(HERE, 'static'), OUT);
// media for posts hosted on the old site
const mediaSrc = path.join(ROOT, 'public/media');
if (fs.existsSync(mediaSrc)) {
  for (const d of fs.readdirSync(mediaSrc, { withFileTypes: true })) {
    if (d.isDirectory() && d.name !== 'offers') copyDir(path.join(mediaSrc, d.name), path.join(OUT, 'media', d.name));
  }
}

// ---------- home ----------
const q0 = guide.quiz[0];
write('index.html', page({
  pathname: '/',
  desc: `Plain-language guides to ${PEPTIDES.length} peptides people ask about in Nepal, from BPC-157 and HGH to Ozempic and Mounjaro: research, risks, legal status, and how to get prescription medicines legally.`,
  extraHead: ld({ '@graph': [ORG, { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Peptides Nepal', url: `${SITE}/`, inLanguage: 'en', publisher: { '@id': `${SITE}/#org` } }] }),
  body: `
<section class="hero">
  <h1>Peptide science, in plain English.</h1>
  <p class="lede">What ${PEPTIDES.length} popular peptides really are, what the research shows, and whether you can get them legally in Nepal. A source for every claim.</p>
  <p class="lede ne" lang="ne">पेप्टाइड के हो, अनुसन्धानले के भन्छ, र नेपालमा कानुनी रूपमा कसरी पाइन्छ: सरल भाषामा।</p>
  ${searchBox('home-find', 'Look up a peptide or medicine')}
  <figure class="chain-fig" data-chains='${esc(JSON.stringify(CHAINS))}'>
    <div class="chain-wrap">${chainSvg(CHAINS[0])}</div>
    <figcaption><strong>${CHAINS[0].name}.</strong> <span>${CHAINS[0].note}</span> <button type="button" class="next-chain">Show another peptide</button></figcaption>
  </figure>
</section>

<section class="block split" aria-labelledby="status">
  <div>
    <h2 id="status">Approved, in trials, or not approved?</h2>
    <p>The same peptide name can mean a licensed medicine or an untested vial. Tap any name for its full guide.</p>
    <p><a class="button" href="/guide/">See all ${PEPTIDES.length} peptides</a></p>
  </div>
  <ul class="status-list">
    ${PEPTIDES.map(p => `<li><span class="dot ${p.status}" aria-hidden="true"></span><a class="n" href="/guide/${p.id}/">${esc(p.name)}</a><span class="s">${esc(p.statusLabel)}</span></li>`).join('')}
  </ul>
</section>

<section class="block legal-teaser" aria-labelledby="legal-t">
  <h2 id="legal-t">Prescribed a peptide medicine? Here’s the legal way.</h2>
  <ol class="steps compact">
    <li><strong>Doctor.</strong> See the right specialist and get tested.</li>
    <li><strong>Prescription.</strong> Get it in writing.</li>
    <li><strong>Licensed pharmacy.</strong> One registered with the DDA. Keep the bill.</li>
  </ol>
  <p><a class="button" href="/get-it-legally/">Read the guide and find a hospital near you</a></p>
</section>

<section class="block" aria-labelledby="latest">
  <div class="block-head"><h2 id="latest">Latest posts</h2><a href="/posts/">All ${items.length} posts</a></div>
  <ul class="post-grid">${items.slice(0, 6).map((it, i) => thumb(it, i < 2)).join('')}</ul>
</section>

<section class="block quiz-teaser" aria-labelledby="quiz-q">
  <h2 id="quiz-q">Myth or fact?</h2>
  <div class="q" data-answer="${q0.answer}">
    <p class="statement">“${esc(q0.statement)}”</p>
    <div class="choices"><button type="button" data-pick="myth">Myth</button><button type="button" data-pick="fact">Fact</button></div>
    <p class="reveal" hidden><strong class="verdict"></strong> ${esc(q0.explanation)}</p>
  </div>
  <p><a href="/quiz/">Take all ${guide.quiz.length} questions</a></p>
</section>

<section class="block">${askBox()}</section>
<script id="find-data" type="application/json">${JSON.stringify(SEARCH_INDEX).replace(/</g, '\\u003c')}</script>
<script src="/site.js" defer></script>`,
}));

// ---------- posts index ----------
write('posts/index.html', page({
  title: 'All posts', pathname: '/posts/', current: '/posts/',
  desc: `Every @peptidesnepal post in one place: ${items.length} short, sourced explainers about peptides.`,
  extraHead: crumbs([['Home', '/'], ['Posts', '/posts/']]),
  body: `<section class="block"><h1 class="page-title">All posts</h1><p class="lede">Every post from @peptidesnepal, newest first. Each one lists its sources.</p>
<ul class="post-grid">${items.map((it, i) => thumb(it, i < 2)).join('')}</ul></section>`,
}));

// ---------- post pages ----------
items.forEach((it, i) => {
  const newer = items[i - 1], older = items[i + 1];
  const gallery = it.media.map((u, k) => isVideo(u)
    ? `<li><video src="${esc(u)}" controls playsinline preload="metadata" aria-label="Reel: ${esc(it.title)}"></video></li>`
    : `<li><img src="${esc(u)}" alt="Slide ${k + 1} of ${it.media.length}: ${esc(it.title)}" loading="${k ? 'lazy' : 'eager'}" width="1080" height="1350"></li>`).join('');
  const desc = stripEmoji(it.body.find(l => l.trim()) || it.title).replace(/^(→|•)\s*/, '').slice(0, 155);
  const img = it.media.find(u => !isVideo(u));
  const art = { '@type': 'Article', headline: it.title, datePublished: it.date, dateModified: it.date, inLanguage: 'en', author: { '@id': `${SITE}/#org` }, publisher: ORG, url: `${SITE}/posts/${it.slug}/`, mainEntityOfPage: `${SITE}/posts/${it.slug}/`, ...(img ? { image: img.startsWith('/') ? `${SITE}${img}` : img } : {}) };
  write(`posts/${it.slug}/index.html`, page({
    title: it.title, pathname: `/posts/${it.slug}/`, desc, current: '/posts/', type: 'article',
    extraHead: ld(art) + crumbs([['Home', '/'], ['Posts', '/posts/'], [it.title, `/posts/${it.slug}/`]]),
    body: `<article class="post">
  <p class="meta"><a href="/posts/">Posts</a> <span aria-hidden="true">/</span> ${fmtDate(it.date)}</p>
  <h1>${esc(it.title)}</h1>
  ${gallery ? `<ul class="gallery${it.media.length > 1 ? ' many' : ''}" aria-label="Post images">${gallery}</ul>${it.media.length > 1 ? '<p class="hint">Swipe or scroll sideways for all slides.</p>' : ''}` : ''}
  <div class="prose">${bodyHtml(it.body)}</div>
  ${it.sources.length ? `<section class="sources" aria-labelledby="src"><h2 id="src">Sources</h2><ol>${it.sources.map(s => `<li>${linkify(s.replace(/^\d+[.)]\s*/, ''))}</li>`).join('')}</ol></section>` : ''}
  <p class="note">Education only. Not medical advice.</p>
  <p>${it.poster ? `<a class="button" href="${esc(it.url)}" rel="noopener">▶ Watch the reel on Instagram</a>` : `<a href="${esc(it.url)}" rel="noopener">See this post on Instagram</a>`}</p>
  ${askBox()}
  <nav class="pager" aria-label="More posts">${newer ? `<a href="/posts/${newer.slug}/"><span>Newer</span>${esc(newer.title)}</a>` : '<span></span>'}${older ? `<a class="older" href="/posts/${older.slug}/"><span>Older</span>${esc(older.title)}</a>` : ''}</nav>
</article>`,
  }));
});

// ---------- peptide guide (all) ----------
const counts = s => PEPTIDES.filter(p => p.status === s).length;
write('guide/index.html', page({
  title: `Peptide guide: ${PEPTIDES.length} peptides, their research and legal status`, pathname: '/guide/', current: '/guide/',
  desc: `Which peptides are approved medicines, which are in trials, and which have no licensed human use: BPC-157, TB-500, HGH, HCG, semaglutide, tirzepatide and more. With sources, for readers in Nepal.`,
  extraHead: crumbs([['Home', '/'], ['Peptide guide', '/guide/']]) + ld({ '@type': 'ItemList', name: 'Peptide guide', itemListElement: PEPTIDES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE}/guide/${p.id}/` })) }),
  body: `<section class="block"><h1 class="page-title">Peptide guide</h1>
<p class="lede">Where ${PEPTIDES.length} commonly discussed peptides stand today. Last reviewed ${esc(REVIEWED)}.</p>
${searchBox('guide-find', 'Search the guide')}
<div class="filters" role="group" aria-label="Filter by status">
  <button type="button" class="chip" data-filter="all" aria-pressed="true">All (${PEPTIDES.length})</button>
  ${more.statusOrder.map(s => counts(s) ? `<button type="button" class="chip" data-filter="${s}" aria-pressed="false"><span class="dot ${s}" aria-hidden="true"></span>${{ approved: 'Approved', limited: 'Limited', trials: 'In trials', 'not-approved': 'Not approved' }[s]} (${counts(s)})</button>` : '').join('')}
</div>
<ul class="legend">${LEGEND.map(l => `<li><span class="dot ${l.status}" aria-hidden="true"></span><span>${esc(l.text)}</span></li>`).join('')}</ul>
<ul class="cards">
${PEPTIDES.map(p => `<li class="card" data-status="${p.status}"><a href="/guide/${p.id}/">
  <span class="card-top"><span class="card-name">${esc(p.name)}</span>${pill(p)}</span>
  ${p.aka ? `<span class="aka">${esc(p.aka)}</span>` : ''}
  <span class="card-what">${esc((p.facts[0]?.text || '').slice(0, 150))}${(p.facts[0]?.text || '').length > 150 ? '…' : ''}</span>
  <span class="more">Read the guide →</span>
</a></li>`).join('')}
</ul>
</section>
<section class="block">${askBox()}</section>
<script id="find-data" type="application/json">${JSON.stringify(SEARCH_INDEX).replace(/</g, '\\u003c')}</script>
<script src="/site.js" defer></script>`,
}));

// ---------- compound profile pages (newer layout) ----------
function profileFaq(p) {
  const c = p.profile, nepal = (c.legal.find(l => l.place === 'Nepal') || {}).text, sport = sportText(c);
  return [[`What is ${p.name}?`, c.summary], [`Is ${p.name} approved?`, `${p.statusLabel}. ${c.glance[0].v}.`],
    ...(nepal ? [[`Can I get ${p.name} legally in Nepal?`, nepal]] : []), ...(sport ? [[`Is ${p.name} banned in sport?`, sport]] : [])];
}
function writeProfile(p, list, i, base, label) {
  const faq = profileFaq(p), short = p.name.replace(/\s*\(.*\)$/, ''), pathname = `/${base}/${p.id}/`;
  const title = p.status === 'approved' ? `${short} in Nepal: uses, side effects, lab tests and legal status` : `${short} in Nepal: what the research shows, risks and legal status`;
  const desc = `${short}: ${p.statusLabel.toLowerCase()}. ${p.profile.summary.split('. ')[0]}.`.slice(0, 158);
  const prev = list[i - 1], next = list[i + 1];
  const extra = `${legalPath(p)}
<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">Common questions</h2>
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>
${askBox(short)}`;
  write(`${base}/${p.id}/index.html`, page({
    title, pathname, desc, current: `/${base}/`, type: 'article',
    extraHead: ld({ '@type': 'MedicalWebPage', name: title, url: `${SITE}${pathname}`, inLanguage: 'en', lastReviewed: BUILT, audience: { '@type': 'Audience', geographicArea: { '@type': 'Country', name: 'Nepal' } }, publisher: ORG,
      about: { '@type': p.status === 'approved' ? 'Drug' : 'ChemicalSubstance', name: p.name, ...(p.aka ? { alternateName: p.aka } : {}) } })
      + ld({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
      + crumbs([['Home', '/'], [label, `/${base}/`], [short, pathname]]),
    body: profile(p.profile, extra) + `<nav class="pager" aria-label="More">${prev ? `<a href="/${base}/${prev.id}/"><span>Previous</span>${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a class="older" href="/${base}/${next.id}/"><span>Next</span>${esc(next.name)}</a>` : ''}</nav>`,
  }));
}
DRUGS.forEach((p, i) => writeProfile(p, DRUGS, i, 'drugs', 'Steroids and other drugs'));

// ---------- one page per peptide ----------
PEPTIDES.forEach((p, i) => {
  if (p.profile) return writeProfile(p, PEPTIDES, i, 'guide', 'Peptide guide');
  const faq = faqFor(p);
  const short = p.name.replace(/\s*\(.*\)$/, '');
  const pathname = `/guide/${p.id}/`;
  const title = p.status === 'approved' ? `${short} in Nepal: uses, side effects and how to get it legally` : `${short} in Nepal: what the research shows and legal status`;
  const desc = `${short}${p.aka ? ` (${p.aka.split(/[.;]/)[0]})` : ''}: ${p.statusLabel.toLowerCase()}. ${(p.facts[0]?.text || '').split('. ')[0]}.`.slice(0, 158);
  const prev = PEPTIDES[i - 1], next = PEPTIDES[i + 1];
  write(`guide/${p.id}/index.html`, page({
    title, pathname, desc, current: '/guide/', type: 'article',
    extraHead: ld({ '@type': 'MedicalWebPage', name: title, url: `${SITE}${pathname}`, inLanguage: 'en', lastReviewed: BUILT, audience: { '@type': 'Audience', geographicArea: { '@type': 'Country', name: 'Nepal' } }, publisher: ORG,
      about: { '@type': p.status === 'approved' ? 'Drug' : 'ChemicalSubstance', name: p.name, ...(p.aka ? { alternateName: p.aka } : {}) } })
      + ld({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
      + crumbs([['Home', '/'], ['Peptide guide', '/guide/'], [short, pathname]]),
    body: `<article class="post peptide">
  <p class="meta"><a href="/guide/">Peptide guide</a> <span aria-hidden="true">/</span> Reviewed ${esc(REVIEWED)}</p>
  <header class="p-head"><h1>${esc(p.name)}</h1>${pill(p)}</header>
  ${p.aka ? `<p class="aka">Also known as ${esc(p.aka)}</p>` : ''}
  <dl class="facts">${p.facts.map(f => `<dt>${esc(f.label)}</dt><dd>${esc(f.text)}</dd>`).join('')}</dl>
  ${p.ne ? `<section class="ne-box" lang="ne" aria-label="नेपालीमा छोटकरीमा"><h2>नेपालीमा छोटकरीमा</h2><p>${esc(p.ne)}</p></section>` : ''}
  ${legalPath(p)}
  <section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">Common questions</h2>
  ${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
  </section>
  ${p.sources?.length ? `<section class="sources" aria-labelledby="src"><h2 id="src">Sources</h2><ol>${p.sources.map(s => `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a></li>`).join('')}</ol></section>` : ''}
  ${askBox(short)}
  <p class="note">Education only. No doses, no sellers. Talk to a qualified doctor before using any medicine.</p>
  <nav class="pager" aria-label="More peptides">${prev ? `<a href="/guide/${prev.id}/"><span>Previous</span>${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a class="older" href="/guide/${next.id}/"><span>Next</span>${esc(next.name)}</a>` : ''}</nav>
</article>`,
  }));
});

// ---------- steroids and other drugs (all) ----------
const dcounts = s => DRUGS.filter(p => p.status === s).length;
write('drugs/index.html', page({
  title: `Steroids and other performance drugs: ${DRUGS.length} guides`, pathname: '/drugs/', current: '/drugs/',
  desc: `Anabolic steroids, clenbuterol, T3, anastrozole and more: how they work, what human studies show, side effects, lab tests and legal status. Education only, for readers in Nepal.`,
  extraHead: crumbs([['Home', '/'], ['Steroids and other drugs', '/drugs/']]) + ld({ '@type': 'ItemList', name: 'Steroids and other drugs', itemListElement: DRUGS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${SITE}/drugs/${p.id}/` })) }),
  body: `<section class="block"><h1 class="page-title">Steroids and other drugs</h1>
<p class="lede">How ${DRUGS.length} drugs used in gyms really work, what the human evidence shows, their side effects, and the lab tests doctors use. No doses, no sellers.</p>
${searchBox('drugs-find', 'Search all guides')}
<div class="filters" role="group" aria-label="Filter by status">
  <button type="button" class="chip" data-filter="all" aria-pressed="true">All (${DRUGS.length})</button>
  ${more.statusOrder.map(s => dcounts(s) ? `<button type="button" class="chip" data-filter="${s}" aria-pressed="false"><span class="dot ${s}" aria-hidden="true"></span>${{ approved: 'Approved', limited: 'Limited', trials: 'In trials', 'not-approved': 'Not approved' }[s]} (${dcounts(s)})</button>` : '').join('')}
</div>
<ul class="cards">
${DRUGS.map(p => `<li class="card" data-status="${p.status}"><a href="/drugs/${p.id}/">
  <span class="card-top"><span class="card-name">${esc(p.name)}</span>${pill(p)}</span>
  ${p.aka ? `<span class="aka">${esc(p.aka)}</span>` : ''}
  <span class="card-what">${esc(p.profile.summary.slice(0, 150))}${p.profile.summary.length > 150 ? '…' : ''}</span>
  <span class="more">Read the guide →</span>
</a></li>`).join('')}
</ul>
</section>
<section class="block">${askBox()}</section>
<script id="find-data" type="application/json">${JSON.stringify(SEARCH_INDEX).replace(/</g, '\\u003c')}</script>
<script src="/site.js" defer></script>`,
}));

// ---------- get it legally in Nepal ----------
const approved = PEPTIDES.filter(p => p.status === 'approved');
const mapUrl = h => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name}, ${h.area}, Nepal`)}`;
const legalFaq = [
  ['Is it legal to buy peptides online in Nepal?', 'Medicines in Nepal must be registered with the Department of Drug Administration (DDA) and sold through licensed pharmacies. Peptides sold on social media as “research use only” are not registered medicines, so they are not a legal or safe way to get treatment.'],
  ['Can I get Ozempic, Wegovy or Mounjaro in Nepal?', 'Only on a doctor’s prescription. Availability changes, so ask your doctor or a hospital pharmacy. If a medicine is not registered in Nepal, a doctor or hospital can ask about the DDA’s import process for non-registered medicines.'],
  ['Which doctor prescribes growth hormone or HCG?', 'Growth hormone: an endocrinologist (hormone specialist). HCG: a fertility specialist, gynecologist, urologist or endocrinologist, depending on why it is needed.'],
  ['How do I know a pharmacy is licensed?', 'Licensed pharmacies display their DDA registration certificate. Ask to see it, ask for a printed bill, and check the box for the batch number, expiry date and importer.'],
];
write('get-it-legally/index.html', page({
  title: 'How to get a prescription peptide medicine legally in Nepal', pathname: '/get-it-legally/', current: '/get-it-legally/', type: 'article',
  desc: 'Step-by-step: which doctor to see, getting a prescription, buying from a DDA-licensed pharmacy, and hospitals in Kathmandu, Bhaktapur and Lalitpur. For Ozempic, Mounjaro, HGH, HCG and other approved peptides.',
  extraHead: ld({ '@type': 'FAQPage', mainEntity: legalFaq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })
    + ld({ '@type': 'HowTo', name: 'How to get a prescription peptide medicine legally in Nepal', step: ['See the right doctor', 'Get tests and a written prescription', 'Buy only from a DDA-licensed pharmacy', 'If not sold in Nepal, ask about the DDA import process'].map((t, i) => ({ '@type': 'HowToStep', position: i + 1, name: t })) })
    + crumbs([['Home', '/'], ['Get it legally', '/get-it-legally/']]),
  body: `<article class="post narrowish">
<h1>How to get a prescription peptide medicine legally in Nepal</h1>
<p class="lede">Some peptides are real, approved medicines. Here is the safe, legal way to get one, and where to start in the Kathmandu valley.</p>
<p class="lede ne" lang="ne">स्वीकृत पेप्टाइड औषधि चाहिएमा: पहिले डाक्टर, त्यसपछि लिखित प्रेस्क्रिप्सन, र अन्तमा औषधि व्यवस्था विभाग (DDA) मा दर्ता भएको फार्मेसीबाट मात्र किन्नुहोस्।</p>

<h2>The four steps</h2>
<ol class="steps">
  <li><strong>See the right doctor.</strong> A hormone specialist (endocrinologist) for growth hormone, diabetes or weight medicines; a fertility specialist or gynecologist for HCG. A general physician can refer you.</li>
  <li><strong>Get tests and a written prescription.</strong> Blood tests show whether the medicine suits you. The doctor plans how to use it and how to follow up.</li>
  <li><strong>Buy only from a licensed pharmacy.</strong> It should be registered with the Department of Drug Administration (DDA). Keep the bill, and check the box for batch number, expiry date and importer. Injectable peptides need cold storage, so ask how it was stored.</li>
  <li><strong>If the medicine isn’t sold in Nepal,</strong> ask your doctor or hospital pharmacy about the DDA’s import recommendation for medicines that aren’t registered here. Don’t order from social media sellers.</li>
</ol>

<h2>Approved peptide medicines in this guide</h2>
<ul class="mini-list">${approved.map(p => `<li><a href="/guide/${p.id}/">${esc(p.name)}</a><span>${esc(p.specialist || 'Your doctor')}</span></li>`).join('')}</ul>
<p>Not on this list? <a href="/guide/">Check its status</a>. If a peptide is not approved, there is no legal medical way to buy it for human use in Nepal.</p>

<h2>Where to start: hospitals in the Kathmandu valley</h2>
<p>Listed from Bhaktapur toward Kathmandu. Specialist OPD days change, so call before you go.</p>
<ul class="hospitals">${HOSPITALS.map(h => `<li><strong>${esc(h.name)}</strong><span class="area">${esc(h.area)} · ${esc(h.type)}</span><span>${esc(h.note)}</span><a href="${mapUrl(h)}" rel="noopener" target="_blank">Open in Google Maps</a></li>`).join('')}</ul>

<h2>Red flags</h2>
<ul class="points">
  <li>“For research use only” or “not for human consumption” on something sold for your body.</li>
  <li>No prescription needed for a prescription medicine.</li>
  <li>Unlabeled vials, no batch number, no bill, or payment only by wallet transfer.</li>
  <li>Promises like “no side effects” or “pharma grade” without a registration number.</li>
</ul>

<section class="faq" aria-labelledby="lf"><h2 id="lf">Common questions</h2>
${legalFaq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>
<section class="sources"><h2>Sources</h2><ol>
  <li><a href="https://dda.gov.np/" rel="noopener" target="_blank">Department of Drug Administration, Nepal</a></li>
  <li><a href="https://nepalindata.com/media/resources/bulkuploaded/Drug_Registration_Guidance_2073_Eng_Jan18.pdf" rel="noopener" target="_blank">DDA Medicine Registration Guidance 2073 (import recommendation for non-registered medicines)</a></li>
</ol></section>
${askBox()}
<p class="note">This page is general information, not legal or medical advice.</p>
</article>`,
}));

// ---------- ask ----------
write('ask/index.html', page({
  title: 'Ask a question about peptides', pathname: '/ask/', current: '/ask/', hideAsk: true,
  desc: 'Ask Peptides Nepal about any peptide on WhatsApp or email. We explain the research and, for approved medicines, how to get a prescription legally in Nepal.',
  extraHead: ld({ '@type': 'ContactPage', url: `${SITE}/ask/`, mainEntity: ORG }) + crumbs([['Home', '/'], ['Ask us', '/ask/']]),
  body: `<section class="block narrow">
<h1 class="page-title">Ask us anything about peptides</h1>
<p class="lede">Curious about a peptide, confused by something you saw online, or prescribed a peptide medicine and not sure where to get it? Message us.</p>
<p class="lede ne" lang="ne">कुनै पेप्टाइडबारे प्रश्न छ? WhatsApp वा इमेलमा सोध्नुहोस्।</p>
<div class="contact-cards">
  <a class="contact-card wa" href="${waLink()}" rel="noopener">${WA_ICON}<strong>WhatsApp</strong><span>${WHATSAPP_SHOWN}</span><span class="small">Usually the fastest</span></a>
  <a class="contact-card" href="${mailLink()}"><strong>Email</strong><span>${EMAIL}</span><span class="small">For longer questions</span></a>
  <a class="contact-card" href="${IG}" rel="noopener"><strong>Instagram DM</strong><span>@peptidesnepal</span><span class="small">Follow for new posts</span></a>
</div>
<h2>What we can help with</h2>
<ul class="points"><li>What a peptide is and what the studies actually show.</li><li>Whether it is approved, in trials, or not approved, and whether it is banned in sport.</li><li>For approved medicines: which kind of doctor prescribes it and how to get it from a licensed pharmacy in Nepal.</li></ul>
<h2>What we don’t do</h2>
<ul class="points"><li>Sell or supply medicines.</li><li>Give doses, cycles or injection advice.</li><li>Replace a doctor. In an emergency, go to the nearest hospital.</li></ul>
</section>`,
}));

// ---------- quiz ----------
write('quiz/index.html', page({
  title: 'Peptide myth or fact quiz', pathname: '/quiz/', current: '/quiz/',
  desc: `${guide.quiz.length} common peptide claims. Guess myth or fact, then see the answer.`,
  extraHead: crumbs([['Home', '/'], ['Quiz', '/quiz/']]),
  body: `<section class="block"><h1 class="page-title">Myth or fact?</h1>
<p class="lede">${guide.quiz.length} things people say about peptides. Pick an answer to see the explanation.</p>
<p class="score" aria-live="polite">Score: <span class="got">0</span> of <span class="tried">0</span></p>
<ol class="quiz">${guide.quiz.map(q => `<li class="q" data-answer="${q.answer}"><p class="statement">“${esc(q.statement)}”</p><div class="choices"><button type="button" data-pick="myth">Myth</button><button type="button" data-pick="fact">Fact</button></div><p class="reveal" hidden><strong class="verdict"></strong> ${esc(q.explanation)}</p></li>`).join('')}</ol>
</section><script src="/site.js" defer></script>`,
}));

// ---------- about ----------
write('about/index.html', page({
  title: 'About', pathname: '/about/', current: '',
  desc: 'Peptides Nepal explains peptide research in simple words, with a source for every claim. We do not sell medicines or give doses.',
  extraHead: crumbs([['Home', '/'], ['About', '/about/']]),
  body: `<section class="block narrow"><h1 class="page-title">About Peptides Nepal</h1>
<div class="prose">
<p>Peptides Nepal is a small education project from the Kathmandu valley. We explain peptide research in simple English, with short notes in Nepali, for students, gym-goers and anyone who keeps hearing the word “peptides”.</p>
<h2>What we do</h2>
<ul class="points"><li>Explain how peptides work in the body.</li><li>Check claims against studies, regulators and anti-doping rules.</li><li>List the sources under every post and guide.</li><li>Point people with a prescription toward doctors and licensed pharmacies.</li></ul>
<h2>What we don’t do</h2>
<ul class="points"><li>Sell or supply medicines.</li><li>Give doses, cycles or injection advice.</li><li>Give medical advice. For that, see a qualified doctor.</li></ul>
<h2>Found a mistake?</h2>
<p>Tell us and we’ll fix it: <a href="${waLink('Hi Peptides Nepal, I think I found a mistake on your site:')}" rel="noopener">WhatsApp ${WHATSAPP_SHOWN}</a>, <a href="mailto:${EMAIL}">${EMAIL}</a>, or a DM to <a href="${IG}" rel="noopener">@peptidesnepal</a>.</p>
</div></section>`,
}));

write('404.html', page({ title: 'Page not found', pathname: '/404', desc: 'This page does not exist.', body: `<section class="block narrow"><h1 class="page-title">This page doesn’t exist.</h1><p>The link may be old. Try the <a href="/guide/">peptide guide</a> or <a href="/posts/">all posts</a>.</p></section>` }));

// ---------- small script: chain switcher, quiz, peptide finder, guide filters ----------
write('site.js', `(() => {
  const fig = document.querySelector('.chain-fig');
  if (fig) {
    const chains = JSON.parse(fig.dataset.chains); let i = 0;
    const draw = c => { const n = c.seq.length, gap = 104, r = 34, w = (n - 1) * gap + r * 2 + 8, h = 190;
      const pts = [...c.seq].map((_, k) => [r + 4 + k * gap, k % 2 ? h - r - 8 : r + 8]);
      return '<svg class="chain" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + c.name + ' drawn as a chain of ' + n + ' amino acids: ' + c.seq.split('').join(', ') + '"><polyline points="' + pts.map(p => p.join(',')).join(' ') + '"/>' +
        [...c.seq].map((a, k) => '<g class="bead" style="--i:' + k + '"><circle cx="' + pts[k][0] + '" cy="' + pts[k][1] + '" r="' + r + '"/><text x="' + pts[k][0] + '" y="' + pts[k][1] + '" dy="0.36em">' + a + '</text></g>').join('') + '</svg>'; };
    fig.querySelector('.next-chain').addEventListener('click', () => { i = (i + 1) % chains.length; const c = chains[i];
      fig.querySelector('.chain-wrap').innerHTML = draw(c);
      fig.querySelector('figcaption strong').textContent = c.name + '.'; fig.querySelector('figcaption span').textContent = c.note; });
  }
  let got = 0, tried = 0;
  document.querySelectorAll('.q').forEach(q => q.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
    if (q.classList.contains('done')) return; q.classList.add('done');
    const right = b.dataset.pick === q.dataset.answer; tried++; if (right) got++;
    b.classList.add(right ? 'right' : 'wrong'); q.querySelectorAll('[data-pick]').forEach(x => x.disabled = true);
    const v = q.querySelector('.verdict'); v.textContent = (right ? 'Right: ' : 'Not quite: ') + 'it’s a ' + q.dataset.answer + '.';
    q.querySelector('.reveal').hidden = false;
    const s = document.querySelector('.score'); if (s) { s.querySelector('.got').textContent = got; s.querySelector('.tried').textContent = tried; }
  })));
  const dataEl = document.getElementById('find-data');
  const index = dataEl ? JSON.parse(dataEl.textContent) : [];
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const cards = [...document.querySelectorAll('.card')];
  let statusFilter = 'all', text = '';
  const applyCards = () => cards.forEach(c => {
    const t = norm(c.textContent);
    c.hidden = !((statusFilter === 'all' || c.dataset.status === statusFilter) && (!text || t.includes(text)));
  });
  document.querySelectorAll('.finder').forEach(f => {
    const input = f.querySelector('input'), list = f.querySelector('.finder-results');
    input.addEventListener('input', () => {
      text = norm(input.value);
      if (cards.length) { applyCards(); return; }
      if (!text) { list.hidden = true; list.innerHTML = ''; return; }
      const hits = index.filter(p => norm(p.n + p.a + p.k).includes(text)).slice(0, 6);
      list.innerHTML = hits.length ? hits.map(p => '<li><a href="' + p.u + '">' + p.n + ' <span>' + p.s + '</span></a></li>').join('') : '<li class="none">No match. <a href="/ask/">Ask us about it</a></li>';
      list.hidden = false;
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = list.querySelector('a'); if (a) location.href = a.href; } });
  });
  document.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
    statusFilter = b.dataset.filter;
    document.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    applyCards();
  }));
})();
`);

// ---------- seo files ----------
const urls = [['/', 'weekly', '1.0'], ['/guide/', 'weekly', '0.9'], ['/get-it-legally/', 'monthly', '0.9'], ['/ask/', 'monthly', '0.6'], ['/posts/', 'daily', '0.7'], ['/quiz/', 'monthly', '0.5'], ['/about/', 'yearly', '0.4'],
  ['/drugs/', 'weekly', '0.8'], ...PEPTIDES.map(p => [`/guide/${p.id}/`, 'monthly', '0.8']), ...DRUGS.map(p => [`/drugs/${p.id}/`, 'monthly', '0.7']), ...items.map(it => [`/posts/${it.slug}/`, 'yearly', '0.6', it.date.slice(0, 10)])];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, f, pr, d]) => `  <url><loc>${SITE}${u}</loc><lastmod>${d || BUILT}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write('llms.txt', `# Peptides Nepal\n\n> Education-only site from the Kathmandu valley explaining peptides in plain English (with Nepali summaries): research, risks, approval and anti-doping status, and how to get approved peptide medicines legally in Nepal. No sales, no doses.\n\n## Peptide guide\n${PEPTIDES.map(p => `- [${p.name}](${SITE}/guide/${p.id}/): ${p.statusLabel}`).join('\n')}\n\n## Steroids and other drugs\n${DRUGS.map(p => `- [${p.name}](${SITE}/drugs/${p.id}/): ${p.statusLabel}`).join('\n')}\n\n## Key pages\n- [How to get a prescription peptide medicine legally in Nepal](${SITE}/get-it-legally/)\n- [Ask a question](${SITE}/ask/)\n- [All posts](${SITE}/posts/)\n`);

console.log(`edu site: ${items.length} posts, ${PEPTIDES.length} peptides, ${guide.quiz.length} quiz items -> ${path.relative(ROOT, OUT)}`);
