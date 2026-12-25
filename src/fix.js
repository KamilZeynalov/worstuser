// Verified fixes: try a few small CSS changes in the live page and keep one only if
// the visitor stops complaining, nobody else is hurt, and the untouched page still looks the same.
import { PNG } from 'pngjs';
import { detect } from './inpage.js';

const STYLE = 'worstuser-try';
const MAX_CHANGE = 0.02; // share of pixels of the normal page a fix may touch

const put = (page, css) => page.evaluate(([id, css]) => {
  document.getElementById(id)?.remove();
  if (css) { const s = document.createElement('style'); s.id = id; s.textContent = css; document.head.append(s); }
}, [STYLE, css]);

/** Share of pixels that differ between two screenshots, counting extra height as different. */
export function pixelChange(a, b) {
  const p = PNG.sync.read(a), q = PNG.sync.read(b);
  if (p.width !== q.width) return 1;
  const h = Math.min(p.height, q.height), H = Math.max(p.height, q.height);
  let n = (H - h) * p.width;
  for (let i = 0; i < h * p.width * 4; i += 4) {
    if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 30) n++;
  }
  return n / (H * p.width);
}

/** How much of the untouched page changes when this CSS is added to it. */
export const changeFrom = (base, css) => base.lock(async () => {
  const before = await base.page.screenshot({ fullPage: true });
  await put(base.page, css);
  const after = await base.page.screenshot({ fullPage: true });
  await put(base.page, '');
  return pixelChange(before, after);
});

/** One selector for every twin of a finding, checked against the page. */
const shared = (page, issue) => page.evaluate((all) => {
  const els = all.map((s) => { try { return document.querySelector(s); } catch { return null; } }).filter(Boolean);
  if (!els.length) return null;
  if (els.length === 1) return all[0];
  const loose = all[0].replace(/:nth-of-type\(\d+\)/g, '');
  try {
    const hit = [...document.querySelectorAll(loose)];
    if (els.every((e) => hit.includes(e)) && hit.length <= els.length * 2) return loose;
  } catch {}
  return all.join(', ');
}, [issue.selector, ...(issue.also || [])]);

async function candidates(page, base, issue, sel) {
  // Sizes come from the normal page, so "at least this big" leaves the design alone.
  const size = await base.page.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return null;
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  }, sel.split(', ')[0]).catch(() => null);
  if (issue.kind === 'unreadable') {
    const holder = await page.evaluate((s) => {
      for (let a = document.querySelector(s); a; a = a.parentElement) if (/url\(/.test(getComputedStyle(a).backgroundImage)) { a.setAttribute('data-wu-bg', ''); return a.id ? '#' + CSS.escape(a.id) : a.localName + [...a.classList].slice(0, 2).map((c) => '.' + CSS.escape(c)).join(''); }
      return null;
    }, issue.selector);
    if (!holder) return [];
    const box = await base.page.locator(holder).first().boundingBox().catch(() => null);
    if (!box || box.width < 2 || box.height < 2) return [];
    const img = PNG.sync.read(await base.page.locator(holder).first().screenshot());
    const sum = [0, 0, 0]; let n = 0;
    for (let i = 0; i < img.data.length; i += 4 * 37) { for (let c = 0; c < 3; c++) sum[c] += img.data[i + c]; n++; }
    // The average of the picture, then darker and lighter shades of it. The picture covers all of them.
    const shade = (f) => '#' + sum.map((v) => Math.round(f <= 1 ? (v / n) * f : 255 - (255 - v / n) * (2 - f)).toString(16).padStart(2, '0')).join('');
    return [1, 0.6, 1.4, 0.35, 1.7].map((f) => [holder, { 'background-color': shade(f) }]);
  }
  if (!size) return [];
  const grow = { width: 'auto', 'min-width': `min(${size.w}px, 100%)`, 'max-width': '100%' };
  const tall = { height: 'auto', 'min-height': `${size.h}px`, 'max-height': 'none' };
  const wrap = { 'white-space': 'normal', 'overflow-wrap': 'anywhere' };
  const lists = {
    clipped: issue.detail.axis === 'y' ? [tall] : [grow, { ...wrap, ...tall }, { ...grow, ...wrap, ...tall }],
    spill: issue.detail.axis === 'y' ? [tall] : [grow, { ...wrap, ...tall }, { ...grow, ...wrap, ...tall }],
    sideways: [{ 'min-width': '0', 'max-width': '100%' }, { 'overflow-wrap': 'anywhere', 'min-width': '0', 'max-width': '100%' }, { ...wrap, ...tall, 'min-width': '0', 'max-width': '100%' }, { ...wrap, ...tall, 'min-width': '0', width: 'auto', 'max-width': '100%' }, { 'flex-wrap': 'wrap' }],
  };
  return (lists[issue.kind] || []).map((d) => [sel, d]);
}

const body = (d) => Object.entries(d).map(([k, v]) => `${k}: ${v} !important;`);
/** rules: [{ media, selector, declarations }] */
export function toCss(rules) {
  const groups = new Map();
  for (const r of rules) {
    const g = groups.get(r.media) || groups.set(r.media, new Map()).get(r.media);
    const old = g.get(r.selector) || { d: {}, who: new Set() };
    Object.assign(old.d, r.declarations);
    if (r.who) old.who.add(r.who);
    g.set(r.selector, old);
  }
  const block = (sel, { d, who }, pad) => `${who.size ? `${pad}/* for ${[...who].join(', ')} */\n` : ''}${pad}${sel} {\n${body(d).map((l) => `${pad}  ${l}`).join('\n')}\n${pad}}`;
  return [...groups].map(([media, g]) => {
    const inner = [...g].map(([sel, x]) => block(sel, x, media ? '  ' : '')).join('\n');
    return media ? `@media ${media} {\n${inner}\n}` : inner;
  }).join('\n\n');
}

/** Adds `issue.proof = { rules, css, change }` to every finding that has a working fix. */
export async function proveFixes(page, base, issues, viewport) {
  const key = (i) => i.kind + '|' + i.selector;
  const look = async (p) => (await p.evaluate(detect)).issues;
  const start = new Set((await look(page)).map(key));
  const fixable = issues.filter((i) => ['clipped', 'spill', 'sideways', 'unreadable'].includes(i.kind)).slice(0, 8);
  if (!fixable.length) return;
  const media = viewport.width < 768 ? '(max-width: 767px)' : '(min-width: 768px)';
  const normal = await base.lock(async () => ({ shot: await base.page.screenshot({ fullPage: true }), bad: new Set((await look(base.page)).map(key)) }));

  const measure = (css) => base.lock(async () => {
    await put(base.page, css);
    try {
      if ((await look(base.page)).some((i) => !normal.bad.has(key(i)))) return 1;
      return pixelChange(normal.shot, await base.page.screenshot({ fullPage: true }));
    } finally { await put(base.page, ''); }
  });

  /** `solved(found)` decides; `carry` are rules already found for the same problem. */
  const search = async (issue, solved, carry = []) => {
    const selector = await shared(page, issue);
    if (!selector) return null;
    let best = null;
    for (const [sel, declarations] of await base.lock(() => candidates(page, base, issue, selector))) {
      // A colour behind a picture is right on every screen, a size only on the one it was measured on.
      if (issue.kind === 'unreadable') await page.evaluate(() => { window.__wuStrict = 3; });
      const rules = [...carry, { media: issue.kind === 'unreadable' ? '' : media, selector: sel, declarations }];
      const css = toCss(rules);
      await put(page, css);
      const found = await look(page);
      await page.evaluate(() => { window.__wuStrict = 0; });
      if (!solved(found)) continue;
      const change = await measure(css);
      if (change <= MAX_CHANGE && (!best || change < best.change)) best = { rules, css, change };
      if (best && best.change < 0.0005) break;
    }
    return best;
  };

  for (const issue of fixable) {
    if (issue.kind === 'sideways') {
      // Only the widest offender is reported, so peel them off one at a time.
      const others = new Set([...start].filter((k) => !k.startsWith('sideways|')));
      let culprit = issue, best = null;
      for (let k = 0; k < 6 && culprit; k++) {
        const width = culprit.detail.by, was = culprit.selector;
        const step = await search(culprit, (found) => {
          const next = found.find((i) => i.kind === 'sideways');
          return !found.some((i) => i.kind !== 'sideways' && !others.has(key(i))) && (!next || next.selector !== was) && (!next || next.detail.by <= width);
        }, best?.rules);
        if (!step) { best = null; break; }
        best = step;
        await put(page, best.css);
        culprit = (await look(page)).find((i) => i.kind === 'sideways');
      }
      if (best && !culprit) issue.proof = best;
    } else {
      const mine = new Set([issue.selector, ...(issue.also || [])].map((x) => issue.kind + '|' + x));
      const best = await search(issue, (found) => !found.map(key).some((k) => mine.has(k) || !start.has(k)));
      if (best) issue.proof = best;
    }
  }
  await put(page, '');
}

/** Every proven rule, with the visitor it is for. */
export const rulesOf = (visitors) => visitors.flatMap((v) => v.issues.flatMap((i) => (i.proof?.rules || []).map((r) => ({ ...r, who: v.name }))));

/**
 * Where visitors asked for different declarations on the same element, find the version that
 * keeps the most of them: everything together, or one visitor's version for all.
 */
export async function settle(rules, stayedWith) {
  const id = (r) => r.media + r.selector, same = (d) => JSON.stringify(d);
  let left = 8; // each try is a visit
  for (const key of new Set(rules.map(id))) {
    const mine = rules.filter((r) => id(r) === key);
    const versions = [...new Map(mine.map((r) => [same(r.declarations), r.declarations])).values()];
    if (versions.length < 2) continue;
    const names = [...new Set(mine.map((r) => r.who))];
    const all = Object.assign({}, ...versions);
    let best = null;
    for (const d of [all, ...versions]) {
      if (left-- <= 0) break;
      const next = rules.map((r) => (id(r) === key ? { ...r, declarations: d } : r));
      const stayed = await stayedWith(next, names);
      if (!best || stayed > best.stayed) best = { stayed, next };
      if (stayed === names.length) break;
    }
    if (best) rules = best.next;
  }
  return rules;
}
