import { readFile } from 'node:fs/promises';
import { avatar, backdrop } from './avatars.js';
import { toMarkdown } from './markdown.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export async function fontCss() {
  const load = async (f) => (await readFile(new URL(`../assets/fonts/${f}.woff2`, import.meta.url))).toString('base64');
  const [a, b] = await Promise.all([load('familjen-latin'), load('familjen-latin-ext')]);
  const face = (d, r) => `@font-face{font-family:"Familjen Grotesk";font-weight:400 700;src:url(data:font/woff2;base64,${d}) format("woff2");unicode-range:${r}}`;
  return face(a, 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+2212') + face(b, 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F');
}
export const headline = (s) => !s.came ? 'Nobody came.' : s.left === 0 ? (s.came === 1 ? 'They stayed.' : 'Everybody stayed.') : s.stayed === 0 ? (s.came === 1 ? 'They left.' : 'Everybody left.') : `${s.left} of ${s.came} left.`;

/** Rectangles of the findings visible in a shot, as percentages of it. */
export const marks = (v) => v.issues.flatMap((i, n) => [i.rect, ...(i.more || []).slice(0, i.kind === 'font' ? 3 : 40)].map((r) => ({ r, n, severity: i.severity }))).map(({ r, n, severity }) => {
  const s = v.after, pad = 4;
  const x0 = Math.max(r.x - pad, 3), x1 = Math.min(r.x + r.w + pad, s.width - 3), y0 = Math.max(r.y - pad - s.y, 3), y1 = Math.min(r.y + r.h + pad - s.y, s.height - 3);
  return x1 - x0 > 6 && y1 - y0 > 6 ? { n: n + 1, severity, l: x0 / s.width * 100, t: y0 / s.height * 100, w: (x1 - x0) / s.width * 100, h: (y1 - y0) / s.height * 100 } : null;
}).filter(Boolean);

const MOOD = { left: 'Left', annoyed: 'Annoyed', happy: 'Stayed', skipped: 'Not tested' };

const issue = (i, n) => `<li class="${i.severity}"><span class="n">${n}</span><div><h4>${esc(i.title)}</h4><p>${esc(i.says)}.${i.count > 1 ? ` Same in ${i.count} places.` : ''}</p>${i.text ? `<p class="copy" dir="auto">${esc(i.text)}</p>` : ''}<code>${esc(i.selector)}</code>${i.fix ? `<details><summary>How to fix it</summary><p>${esc(i.fix)}</p></details>` : ''}</div></li>`;

const visitor = (v) => {
  const { before: b, after: a } = v;
  const phone = a.screen < 600;
  const wide = a.width > a.screen;
  return `<section class="visit ${v.mood}" id="${esc(v.id)}">
<div class="who"><div class="face">${avatar(v.id, v.mood, 132)}</div><div class="id"><h2>${esc(v.name)}</h2><p>${esc(v.trait)}</p><span class="mood ${v.mood}">${MOOD[v.mood]}</span></div>${v.skipped ? '' : `<blockquote>${esc(v.says || (v.mood === 'left' ? 'I am out.' : 'Fine by me.'))}</blockquote>`}</div>
${v.skipped ? `<p class="none">${esc(v.skipped)}</p>` : `<div class="stage${phone ? ' phone' : ''}"><figure style="--r:${a.width}/${a.height};--max:${phone ? Math.round(a.width * 0.92) : 1100}px" class="cmp">
<img class="b" style="width:${Math.min(100, b.width / a.width * 100)}%" src="data:image/jpeg;base64,${b.image}" alt="Before: the page as you designed it">
<div class="a" data-worstuser-ignore><img src="data:image/jpeg;base64,${a.image}" alt="After: the page as ${esc(v.name)} sees it">${marks(v).map((m) => `<i class="${m.severity}${m.t < 4 ? ' in' : ''}" style="left:${m.l.toFixed(2)}%;top:${m.t.toFixed(2)}%;width:${m.w.toFixed(2)}%;height:${m.h.toFixed(2)}%"><b>${m.n}</b></i>`).join('')}${wide ? `<u style="left:${a.screen / a.width * 100}%"></u>` : ''}</div>
<input type="range" min="0" max="100" value="${v.issues.length ? 0 : 50}" aria-label="Drag to compare before and after"><span class="grip"></span></figure>
<div class="legend"><span>${esc(v.name)} sees this</span><span>Drag for your version</span></div>
${wide ? '<p class="edge">The dashed line is where the screen ends.</p>' : ''}</div>
${v.issues.length ? `<ol class="issues">${v.issues.slice(0, 12).map((i, n) => issue(i, n + 1)).join('')}</ol>${v.issues.length > 12 ? `<p class="none">And ${v.issues.length - 12} more in fixes.md.</p>` : ''}` : '<p class="none good">Nothing to complain about.</p>'}`}
</section>`;
};

const CSS = `
:root{--bg:#f1f3fa;--card:#fff;--ink:#16172b;--sub:#565a76;--line:#d9dcea;--blue:#2b3bff;--red:#d92d20;--amber:#8f5b00;--green:#0b7a53;--redbg:#fde5e2;--amberbg:#fdeecb;--greenbg:#d8f3e6;color-scheme:light}
@media(prefers-color-scheme:dark){:root{--bg:#12132200;--bg:#121322;--card:#1c1e33;--ink:#f0f1fb;--sub:#a9adc9;--line:#33365200;--line:#333652;--blue:#96a0ff;--red:#ff8a7e;--amber:#f5bd4f;--green:#5fd6a4;--redbg:#4a1f22;--amberbg:#43330f;--greenbg:#123c2e;color-scheme:dark}}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 "Familjen Grotesk",system-ui,sans-serif;overflow-wrap:anywhere}
h1,h2,h3,h4,p,figure,blockquote,ol{margin:0;padding:0}
main,.head{max-width:1160px;margin:0 auto;padding:0 24px}
.head{padding-top:36px}
.brand{display:flex;flex-wrap:wrap;gap:4px 16px;justify-content:space-between;color:var(--sub)}
.brand a{color:var(--ink);font-weight:700;text-decoration:none}
h1{font-size:clamp(52px,11vw,136px);line-height:.92;letter-spacing:-.05em;font-weight:700;margin:44px 0 20px}
.sum{font-size:21px;max-width:44ch;color:var(--sub)}
.act{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0 40px}
button,.act a{font:inherit;font-weight:700;border:2px solid var(--ink);background:var(--ink);color:var(--bg);border-radius:12px;padding:10px 18px;cursor:pointer;text-decoration:none}
.act a{background:none;color:var(--ink)}
:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.crowd{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,92px),1fr));gap:12px 10px;padding-bottom:48px}
.crowd a{color:inherit;text-decoration:none;font-size:15px;line-height:1.25}
.crowd svg{width:100%;height:auto;display:block;border-radius:18px;margin-bottom:8px}
.crowd .left svg{filter:saturate(.9)}
.crowd b{display:block}
.crowd span{color:var(--sub)}.crowd .left span{color:var(--red)}.crowd .happy span{color:var(--green)}.crowd .annoyed span{color:var(--amber)}
.crowd .skipped svg{opacity:.4}
.visit{background:var(--card);border-radius:28px;padding:28px;margin-bottom:24px;scroll-margin-top:16px}
.who{display:flex;flex-wrap:wrap;gap:20px 24px;align-items:center;margin-bottom:24px}
.face svg{display:block;border-radius:24px}
.id{flex:1 1 220px}
h2{font-size:34px;line-height:1.05;letter-spacing:-.03em}
.id p{color:var(--sub);margin:4px 0 10px}
.mood{display:inline-block;font-weight:700;font-size:15px;border-radius:8px;padding:2px 10px;background:var(--line)}
.mood.left{background:var(--redbg);color:var(--red)}.mood.annoyed{background:var(--amberbg);color:var(--amber)}.mood.happy{background:var(--greenbg);color:var(--green)}
blockquote{flex:1 1 300px;font-size:26px;line-height:1.2;letter-spacing:-.02em;font-weight:600}
blockquote::before{content:"“"}blockquote::after{content:"”"}
.stage{background:var(--bg);border-radius:18px;padding:18px}
.cmp{position:relative;aspect-ratio:var(--r);width:100%;max-width:var(--max);margin:0 auto;overflow:hidden;border-radius:10px;background:#fff;box-shadow:0 0 0 1px var(--line);--p:0%}
.cmp .b{position:absolute;left:0;top:0}
.cmp .a{position:absolute;inset:0;clip-path:inset(0 0 0 var(--p));background:#fff}
.cmp .a img{width:100%;height:100%;display:block}
.cmp i{position:absolute;border:3px solid #e5392b;border-radius:6px;box-shadow:0 0 0 1.5px #fff}
.cmp i.warning{border-color:#c27c00}
.cmp i b{position:absolute;left:-3px;top:-3px;background:#d92d20;color:#fff;font:700 13px/20px "Familjen Grotesk",sans-serif;min-width:20px;text-align:center;border-radius:5px 0 5px 0}
.cmp i:not(.in) b{top:-22px;border-radius:5px 5px 0 0}
.cmp i.warning b{background:#8f5b00}
.cmp u{position:absolute;top:0;bottom:0;border-left:3px dashed #e5392b}
.cmp input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
.grip{position:absolute;top:0;bottom:0;left:var(--p);width:4px;margin-left:-2px;background:#2b3bff;pointer-events:none}
.grip::after{content:"";position:absolute;left:-14px;top:50%;width:32px;height:44px;margin-top:-22px;border-radius:12px;background:#2b3bff;box-shadow:0 0 0 2px #fff}
.cmp:has(input:focus-visible){outline:3px solid var(--blue);outline-offset:3px}
.legend{display:flex;flex-wrap:wrap;gap:0 24px;justify-content:center;margin-top:12px;font-size:15px;color:var(--sub)}
.edge{text-align:center;font-size:15px;color:var(--sub)}
.issues{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:26px 28px;margin-top:26px}
.issues li{display:flex;gap:12px}.issues li>div{min-width:0}
.n{flex:none;align-self:flex-start;min-width:26px;min-height:26px;padding:0 6px;border-radius:8px;background:var(--redbg);color:var(--red);font-weight:700;text-align:center;line-height:1.75;font-size:15px}
.warning .n{background:var(--amberbg);color:var(--amber)}
h4{font-size:19px;line-height:1.3}
.issues p{color:var(--sub)}
.copy{border-left:3px solid var(--line);padding-left:10px;margin:6px 0!important;font-size:15px}
.copy[dir]:dir(rtl){border-left:0;border-right:3px solid var(--line);padding:0 10px 0 0}
code{font:13.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--sub)}
details{margin-top:6px}summary{cursor:pointer;font-weight:700;color:var(--blue)}
.none{margin-top:20px;color:var(--sub)}.good{color:var(--green);font-weight:700}
.foot{padding:16px 24px 64px;color:var(--sub);max-width:70ch}
.before{padding:4px 4px 32px}.before h2{margin-bottom:6px}
@media(max-width:760px){.stage:not(.phone) .cmp i b{display:none}.stage:not(.phone) .cmp i{border-width:2px}}
@media(max-width:600px){main,.head{padding-left:14px;padding-right:14px}.visit{padding:18px;border-radius:22px}.stage{padding:10px}.face svg{width:84px;height:84px}blockquote{font-size:22px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;

export async function toHtml(r) {
  const s = r.summary;
  const line = s.problems ? `They found ${s.problems} ${s.problems === 1 ? 'problem' : 'problems'} your own screen does not show.` : 'They found nothing new to complain about.';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(headline(s))} worstuser report</title><link rel="icon" href="data:,"><style>${await fontCss()}${CSS}</style></head><body>
<header class="head"><div class="brand"><a href="https://github.com/KamilZeynalov/worstuser" translate="no">worstuser</a><span>${esc(r.title)} · ${esc(r.url)} · ${esc(r.date.slice(0, 10))}</span></div>
<h1>${esc(headline(s))}</h1><p class="sum">${line}</p>
<div class="act"><button type="button" id="copy">Copy the fix list for your AI</button></div>
<nav class="crowd" aria-label="Visitors">${r.visitors.map((v) => `<a class="${v.mood}" href="#${esc(v.id)}">${avatar(v.id, v.mood)}<b>${esc(v.name)}</b><span>${MOOD[v.mood]}</span></a>`).join('')}</nav></header>
<main>${[...r.visitors].sort((a, b) => 'left annoyed happy skipped'.split(' ').indexOf(a.mood) - 'left annoyed happy skipped'.split(' ').indexOf(b.mood)).map(visitor).join('\n')}
${r.already.length ? `<section class="before"><h2>Broken before anyone came</h2><p>These show up on the untouched page.</p><ol class="issues">${r.already.slice(0, 12).map((i, n) => issue(i, n + 1)).join('')}</ol></section>` : ''}</main>
<footer class="foot"><p>These are not edge cases. They are people with long names, small phones, weak signal and other alphabets. The translated copy is filler of a realistic length, not a translation.</p></footer>
<script type="text/plain" id="md">${toMarkdown(r).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}</script>
<script>
for(const c of document.querySelectorAll('.cmp')){const i=c.querySelector('input'),f=()=>c.style.setProperty('--p',i.value+'%');i.addEventListener('input',f);f()}
const b=document.getElementById('copy'),label=b.textContent;b.onclick=async()=>{const t=document.getElementById('md').textContent;try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}b.textContent='Copied';setTimeout(()=>b.textContent=label,1600)};
</script></body></html>`;
}
export { backdrop };
