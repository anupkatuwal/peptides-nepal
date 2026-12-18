// Compound profile pages for the learn site (edu/compounds.json). Education only: no doses, sellers or prices.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STR = ['None', 'Thin', 'Some', 'Solid for this use'];
const PILL = { approved: 'ok', limited: 'warn', 'not-approved': 'no', trials: 'warn' };

const gnrh = `<svg viewBox="0 0 960 300" role="img" aria-labelledby="dg-t dg-d"><title id="dg-t">How gonadorelin works</title><desc id="dg-d">The hypothalamus sends GnRH in bursts to the pituitary, which releases LH and FSH to the testes or ovaries. Bursts keep the pituitary switched on; constant exposure switches it off.</desc>
<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="fill-ink"/></marker></defs>
<g class="node"><circle cx="90" cy="110" r="62"/><text x="90" y="104" class="nt">Hypothalamus</text><text x="90" y="126" class="ns">makes GnRH</text></g>
<path d="M160 110 h24 l8 -34 l8 34 h26 l8 -34 l8 34 h26 l8 -34 l8 34 h26" class="pulse"/><text x="250" y="150" class="ns">GnRH in bursts</text><text x="250" y="170" class="ns">(gonadorelin copies this)</text>
<line x1="346" y1="110" x2="392" y2="110" class="arr" marker-end="url(#ah)"/>
<g class="node"><circle cx="460" cy="110" r="62"/><text x="460" y="104" class="nt">Pituitary</text><text x="460" y="126" class="ns">releases LH, FSH</text></g>
<line x1="526" y1="96" x2="680" y2="60" class="arr" marker-end="url(#ah)"/><line x1="526" y1="124" x2="680" y2="164" class="arr" marker-end="url(#ah)"/>
<text x="604" y="62" class="ns" transform="rotate(-13 604 62)">LH</text><text x="604" y="168" class="ns" transform="rotate(14 604 168)">FSH</text>
<g class="node alt"><rect x="690" y="26" width="240" height="64" rx="32"/><text x="810" y="54" class="nt">Testes</text><text x="810" y="74" class="ns">testosterone, sperm</text></g>
<g class="node alt"><rect x="690" y="134" width="240" height="64" rx="32"/><text x="810" y="162" class="nt">Ovaries</text><text x="810" y="182" class="ns">egg growth, ovulation</text></g>
<g transform="translate(40 232)"><text x="0" y="14" class="nk">Bursts</text><path d="M70 30 h20 l6 -24 l6 24 h20 l6 -24 l6 24 h20 l6 -24 l6 24 h20" class="pulse sm"/><text x="250" y="24" class="ok">pituitary stays on</text>
<text x="470" y="14" class="nk">Constant</text><path d="M560 30 h18 l6 -24 h150" class="pulse sm"/><text x="750" y="24" class="no">pituitary switches off</text></g>
</svg>`;

const igf = `<svg viewBox="0 0 960 300" role="img" aria-labelledby="di-t di-d"><title id="di-t">How IGF-1 LR3 differs from IGF-1</title><desc id="di-d">Natural IGF-1 is mostly held by binding proteins, so only a little reaches cell receptors. LR3 slips past the binding proteins, so much more stays free and active.</desc>
<defs><marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="fill-ink"/></marker></defs>
<text x="20" y="40" class="nk">Natural IGF-1</text><text x="20" y="190" class="nk">IGF-1 LR3</text>
${[0,1,2,3,4].map(i => `<g transform="translate(${190 + i*62} 40)"><path d="M0 22 a24 24 0 0 0 48 0" class="cup"/><circle cx="24" cy="18" r="11" class="mol"/></g>`).join('')}
<circle cx="530" cy="58" r="11" class="mol"/>
<text x="190" y="104" class="ns l">most held by binding proteins (the brake)</text>
${[0,1,2,3,4].map(i => `<g transform="translate(${190 + i*62} 190)"><path d="M0 22 a24 24 0 0 0 48 0" class="cup"/></g>`).join('')}
${[0,1,2,3,4].map(i => `<circle cx="${505 + i*24}" cy="${200 + (i%2)*20}" r="11" class="mol lr"/>`).join('')}
<text x="190" y="254" class="ns l">brake can't grip, so most stays free</text>
<line x1="560" y1="58" x2="730" y2="58" class="arr" marker-end="url(#ah2)"/><line x1="625" y1="210" x2="730" y2="210" class="arr thick" marker-end="url(#ah2)"/>
<g class="node alt"><rect x="740" y="26" width="200" height="64" rx="32"/><text x="840" y="54" class="nt">Cell receptor</text><text x="840" y="74" class="ns">a little signal</text></g>
<g class="node alt hot"><rect x="740" y="178" width="200" height="64" rx="32"/><text x="840" y="206" class="nt">Cell receptor</text><text x="840" y="226" class="ns">much more signal</text></g>
</svg>`;

const aas = `<svg viewBox="0 0 960 300" role="img" aria-labelledby="da-t da-d"><title id="da-t">How anabolic steroids work, and why they shut down your own testosterone</title><desc id="da-d">The steroid binds the androgen receptor in a muscle cell, which switches on muscle-building genes. The brain senses the high androgen level and stops sending LH and FSH, so the testes shrink and make less testosterone and sperm.</desc>
<defs><marker id="ah3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="fill-ink"/></marker></defs>
<text x="20" y="34" class="nk">In muscle</text>
<circle cx="70" cy="120" r="14" class="mol lr"/><text x="70" y="160" class="ns">steroid</text>
<line x1="90" y1="120" x2="160" y2="120" class="arr" marker-end="url(#ah3)"/>
<g class="node alt"><rect x="170" y="70" width="300" height="110" rx="26"/><text x="320" y="104" class="nt">Muscle cell</text><text x="320" y="128" class="ns">binds the androgen receptor</text><text x="320" y="150" class="ns">switches on protein-building genes</text></g>
<line x1="520" y1="20" x2="520" y2="280" class="arr" stroke-dasharray="4 6"/>
<text x="560" y="34" class="nk">The feedback brake</text>
<g class="node"><circle cx="640" cy="120" r="56"/><text x="640" y="114" class="nt">Brain</text><text x="640" y="136" class="ns">senses high androgen</text></g>
<line x1="700" y1="120" x2="760" y2="120" class="arr" stroke-dasharray="6 6" marker-end="url(#ah3)"/>
<text x="730" y="104" class="no" text-anchor="middle">LH, FSH</text><text x="730" y="146" class="no" text-anchor="middle">drop</text>
<g class="node hot alt"><rect x="770" y="80" width="170" height="80" rx="30"/><text x="855" y="112" class="nt">Testes</text><text x="855" y="136" class="ns">shrink, less T</text></g>
<text x="855" y="190" class="ns">and fewer sperm</text>
<text x="20" y="250" class="ns l">Effect wanted: more muscle protein.</text><text x="560" y="250" class="ns l">Effect not wanted: your own hormone system switches off.</text>
</svg>`;
const beta2 = `<svg viewBox="0 0 960 300" role="img" aria-labelledby="db-t db-d"><title id="db-t">Where clenbuterol acts</title><desc id="db-d">Clenbuterol activates beta-2 receptors. In the airways they open the breathing tubes. In the heart they raise the heart rate, in muscle they cause tremor, and in cells they pull potassium out of the blood.</desc>
<defs><marker id="ah4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="fill-ink"/></marker></defs>
<g class="node"><circle cx="140" cy="150" r="80"/><text x="140" y="140" class="nt">Clenbuterol</text><text x="140" y="164" class="ns">activates beta-2</text><text x="140" y="184" class="ns">receptors, for days</text></g>
${[['Airways','tubes open (the medical use)',40,false],['Heart','faster beat, palpitations',112,true],['Muscles','tremor',184,true],['Blood','potassium falls, sugar rises',256,true]].map(([a,b,y,hot]) => `<line x1="222" y1="150" x2="440" y2="${y-8}" class="arr" marker-end="url(#ah4)"/><g class="node alt${hot?' hot':''}"><rect x="450" y="${y-30}" width="480" height="48" rx="24"/><text x="470" y="${y}" class="nt l2">${a}</text><text x="600" y="${y}" class="ns l">${b}</text></g>`).join('')}
</svg>`;
const DIAGRAMS = { gnrh, igf, aas, beta2 };

const flowSvg = c => { const n=c.flow.length, w=960, gap=40, bw=(w-40-gap*(n-1))/n;
  const nodes=c.flow.map((f,i)=>{const x=20+i*(bw+gap); return `<g class="node alt${f.hot?' hot':''}"><rect x="${x}" y="60" width="${bw}" height="120" rx="24"/><text x="${x+bw/2}" y="104" class="nt">${esc(f.t)}</text>${(f.s||'').split('|').map((l,j)=>`<text x="${x+bw/2}" y="${130+j*20}" class="ns">${esc(l)}</text>`).join('')}</g>${i<n-1?`<line x1="${x+bw+4}" y1="120" x2="${x+bw+gap-6}" y2="120" class="arr" marker-end="url(#ahf-${c.id})"/>`:''}`}).join('');
  return `<svg viewBox="0 0 960 260" role="img" aria-label="${esc(c.flowLabel||'How it works')}"><defs><marker id="ahf-${c.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="fill-ink"/></marker></defs>${nodes}${c.flowNote?`<text x="480" y="230" class="ns">${esc(c.flowNote)}</text>`:''}</svg>`; };
const meter = n => `<span class="meter" aria-hidden="true">${[1,2,3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const check = '<svg class="ck" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';

export const profile = (c, extra = '') => `<article class="pf" id="${esc(c.id)}">
<section class="pf-hero"><div class="pf-wrap pf-hero-in">
  <div class="pf-hero-txt">
    <p class="pf-crumb"><a href="${c.section === 'drugs' ? '/drugs/' : '/guide/'}">${c.section === 'drugs' ? 'Steroids and other drugs' : 'Peptide guide'}</a> <span aria-hidden="true">/</span> ${esc(c.kind)}</p>
    <h1>${esc(c.name)}</h1>
    <p class="pf-aka">${esc(c.aka)}</p>
    <p class="pf-pill ${PILL[c.status]}">${esc(c.statusLabel)}</p>
    <p class="pf-sum">${esc(c.summary)}</p>
  </div>
  <dl class="glance">${c.glance.map(g => `<div><dt>${esc(g.k)}</dt><dd>${esc(g.v)}</dd></div>`).join('')}</dl>
</div></section>
<section class="pic"><div class="pf-wrap">${c.flow ? flowSvg(c) : (DIAGRAMS[c.diagram] || '')}</div></section>
<nav class="pf-sec scroll" aria-label="On this page"><div class="pf-wrap">${[['how','How it works'],['legal','Legal status'],['evidence','Evidence'],['uses','Medical uses'],['side','Side effects'],['labs','Lab tests'],['src','Sources']].map(([h,t]) => `<a href="#${c.id}-${h}">${t}</a>`).join('')}</div></nav>
<div class="pf-wrap pf-body">
<section id="${c.id}-how"><h2>How it works</h2><ol class="pf-steps">${c.how.map(p => `<li>${esc(p)}</li>`).join('')}</ol></section>
<section id="${c.id}-legal"><h2>Legal status</h2><div class="places">${c.legal.map(l => `<div class="place"><h3>${esc(l.place)}</h3><p>${esc(l.text)}</p></div>`).join('')}</div></section>
<section id="${c.id}-evidence"><h2>What the human evidence shows</h2><ul class="ladder">${c.evidence.map(e => `<li><div class="lh"><h3>${esc(e.label)}</h3>${meter(e.strength)}<span class="st">${STR[e.strength]}</span></div><p>${esc(e.text)}</p></li>`).join('')}</ul></section>
<section id="${c.id}-uses"><h2>Approved medical uses</h2><ul class="uses">${c.uses.map(u => `<li>${check}<span>${esc(u)}</span></li>`).join('')}</ul></section>
<section id="${c.id}-side"><h2>Side effects</h2><div class="cols"><div><h3>More common</h3><ul>${c.sideCommon.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div><div class="serious"><h3>Serious or rare</h3><ul>${c.sideSerious.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></div></section>
<section id="${c.id}-labs"><h2>Lab tests doctors use to monitor it</h2>${c.labsNote ? `<p class="pf-note">${esc(c.labsNote)}</p>` : ''}<table class="stack"><thead><tr><th>Test</th><th>Why</th></tr></thead><tbody>${c.labs.map(l => `<tr><td data-l="Test">${esc(l.test)}</td><td data-l="Why">${esc(l.why)}</td></tr>`).join('')}</tbody></table></section>
<section class="pf-ne" lang="ne"><h2>नेपालीमा छोटकरीमा</h2><p>${esc(c.ne)}</p></section>
${extra}
<section id="${c.id}-src" class="src"><h2>Sources</h2><ol>${c.sources.map(s => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`).join('')}</ol><p class="pf-note">Reviewed December 2026. Education only. No doses, no sellers. Talk to a qualified doctor before using any medicine.</p></section>
</div></article>`;

