import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';
import { mutateText, scaleText, inflateNumbers, detect } from './inpage.js';
import { personas as builtIn } from './personas.js';
import { proveFixes, rulesOf, settle, changeFrom, toCss } from './fix.js';
import { breakingPoint, room } from './limits.js';
import { describe, COMPLAINTS, ORDER } from './issues.js';

const FREEZE = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}';

export async function launch() {
  const tries = [
    process.env.WORSTUSER_BROWSER && { executablePath: process.env.WORSTUSER_BROWSER },
    { channel: 'chrome' }, { channel: 'msedge' }, {},
  ].filter(Boolean);
  for (const t of tries) {
    try { return await chromium.launch({ headless: true, ...t }); } catch { /* try the next one */ }
  }
  throw new Error('No browser found. Install Chrome or Edge, or run: npx playwright-core install chromium');
}

export async function open(browser, url, viewport, opts, persona = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', colorScheme: persona.dark ? 'dark' : 'light', deviceScaleFactor: 1, storageState: opts.storageState, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  page.setDefaultTimeout(opts.timeout);
  const errors = [];
  let apiHits = 0;
  page.on('pageerror', (e) => errors.push(String(e.message || e).split('\n')[0].slice(0, 160)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));

  if (persona.api) {
    await page.route('**/*', async (route) => {
      const req = route.request();
      if (!['fetch', 'xhr'].includes(req.resourceType()) || req.method() !== 'GET') return route.fallback();
      try {
        const res = await route.fetch();
        if (!/json/.test(res.headers()['content-type'] || '')) return route.fulfill({ response: res });
        if (persona.api === 'offline') { apiHits++; return route.abort('internetdisconnected'); }
        const empty = (v) => (Array.isArray(v) ? [] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, empty(x)])) : v);
        const body = await res.json();
        const hollow = empty(body);
        if (JSON.stringify(hollow) !== JSON.stringify(body)) apiHits++;
        return route.fulfill({ response: res, json: hollow });
      } catch { return route.abort().catch(() => {}); }
    });
  }
  if (persona.images === false) {
    await page.route('**/*', (r) => (r.request().resourceType() === 'image' ? r.abort() : r.fallback()));
    await page.addInitScript(() => { window.__worstuserNoImages = true; });
  }

  let late = 0;
  if (persona.slow) await page.route('**/*', async (r) => {
    if (['image', 'font', 'fetch', 'xhr'].includes(r.request().resourceType())) { late++; await new Promise((ok) => setTimeout(ok, persona.slow)); }
    return r.fallback().catch(() => {});
  });

  const res = await page.goto(url, { waitUntil: persona.slow ? 'domcontentloaded' : 'load', timeout: opts.timeout });
  if (res && res.status() >= 400) throw new Error(`${url} answered with ${res.status()}`);
  if (persona.slow) {
    // Remember where everything is while the slow things are still on their way.
    await page.waitForTimeout(Math.min(500, persona.slow / 2));
    await page.evaluate(() => {
      window.__wuEarly = [...document.body.querySelectorAll('*')].filter((e) => !e.closest('svg,script,style') && ([...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()) || e.matches('button,input,select')) && e.checkVisibility())
        .map((e) => [e, e.getBoundingClientRect().top + scrollY]).filter(([, y]) => y < innerHeight);
    });
    await page.waitForLoadState('load', { timeout: opts.timeout });
  }
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  if (opts.waitFor) await page.waitForSelector(opts.waitFor).catch(() => {});
  const click = async () => { for (const css of opts.click) { await page.click(css); await page.waitForTimeout(400); } };
  if (!persona.text?.wrap) await click(); // a translator has already been over the page when people start to click
  if (opts.patch) await page.addStyleTag({ content: opts.patch }).catch(() => {});
  await page.addStyleTag({ content: FREEZE }).catch(() => {});
  // Walk down once so lazy content and scroll-reveals have happened.
  await page.evaluate(async () => {
    await document.fonts.ready;
    const end = Math.min(document.documentElement.scrollHeight, 15000);
    for (let y = 0; y < end; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
    scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 150));
  });
  return { context, page, errors, click, api: () => apiHits, late: () => late };
}

/** Elements whose own web font lacks letters it is asked to draw. */
async function borrowedLetters(page) {
  const cdp = await page.context().newCDPSession(page);
  const out = [];
  try {
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const count = await page.evaluate(() => {
      let n = 0;
      for (const el of document.body.querySelectorAll('*')) {
        if (n >= 80) break;
        if (el.closest('svg,script,style,code,pre') || !el.checkVisibility()) continue;
        if ([...el.childNodes].some((c) => c.nodeType === 3 && /[^\x00-\x7F]/.test(c.nodeValue) && /\p{L}/u.test(c.nodeValue))) el.setAttribute('data-wu-font', n++);
      }
      return n;
    });
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    for (let i = 0; i < count; i++) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-wu-font="${i}"]` });
      if (!nodeId) continue;
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      const own = fonts.find((f) => f.isCustomFont);
      const other = fonts.find((f) => !f.isCustomFont && !/emoji|symbol/i.test(f.familyName) && f.familyName !== own?.familyName);
      if (own && other) out.push({ i, font: own.familyName, fallback: other.familyName });
    }
  } catch { /* CDP hiccup: skip the check, never the persona */ } finally { await cdp.detach().catch(() => {}); }
  return out;
}

async function walkWithTab(page) {
  const lost = [], seen = new Set();
  let stops = 0;
  const diff = (a, b) => {
    const p = PNG.sync.read(a), q = PNG.sync.read(b);
    if (p.width !== q.width || p.height !== q.height) return 1e9;
    let n = 0;
    for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 24) n++;
    return n;
  };
  for (let k = 0; k < 40; k++) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate((k) => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement || el.localName === 'iframe') return null;
      if (el.hasAttribute('data-wu-tab')) return { again: true };
      el.setAttribute('data-wu-tab', k);
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return { clip: { width: 0, height: 0 } }; // skip links and empty anchors
      const x = Math.max(0, r.left - 8), y = Math.max(0, r.top - 8);
      return { clip: { x, y, width: Math.min(innerWidth, r.right + 8) - x, height: Math.min(innerHeight, r.bottom + 8) - y } };
    }, k);
    if (!at) { if (stops) break; else continue; }
    if (at.again || seen.has(k)) break;
    stops++;
    if (at.clip.width < 4 || at.clip.height < 4) continue;
    const on = await page.screenshot({ clip: at.clip });
    await page.evaluate(() => document.activeElement.blur());
    const off = await page.screenshot({ clip: at.clip });
    if (diff(on, off) < 10) lost.push(k);
  }
  return { lost, stops };
}

const locate = (page, selectorAttr) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const path = [];
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (e.id) { path.unshift('#' + CSS.escape(e.id)); break; }
    const same = [...e.parentElement.children].filter((c) => c.localName === e.localName);
    path.unshift(e.localName + (same.length > 1 ? `:nth-of-type(${same.indexOf(e) + 1})` : ''));
  }
  const r = el.getBoundingClientRect();
  return { selector: path.join(' > '), label: el.localName + (el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''), text: (el.innerText || el.value || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 80), rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } };
}, selectorAttr);

/** The visible screen. Playwright's own pictures are shifted on right-to-left pages that are too wide, so ask Chrome directly there. */
export async function picture(page, options = {}) {
  if (!(await page.evaluate(() => getComputedStyle(document.documentElement).direction === 'rtl'))) return page.screenshot(options);
  const cdp = await page.context().newCDPSession(page);
  try { return Buffer.from((await cdp.send('Page.captureScreenshot', { format: options.type || 'png', ...(options.quality ? { quality: options.quality } : {}) })).data, 'base64'); } finally { await cdp.detach().catch(() => {}); }
}

/** Screenshot of one screenful around y (page coordinates). */
async function shot(page, viewport, y, extraWidth = 0, rtl = false) {
  const size = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  const height = Math.min(viewport.height, size.h);
  const width = Math.min(Math.max(viewport.width, viewport.width + extraWidth), Math.max(size.w, viewport.width), Math.round(viewport.width * 1.3));
  const top = Math.max(0, Math.min(Math.round(y), size.h - height));
  if (rtl) { // full-page captures shift right-to-left documents that overflow, so take the real viewport
    await page.evaluate((t) => scrollTo(0, t), top);
    const image = await picture(page, { type: 'jpeg', quality: 78 });
    await page.evaluate(() => scrollTo(0, 0));
    return { image: image.toString('base64'), x: 0, y: top, width: viewport.width, height: viewport.height, screen: viewport.width };
  }
  const image = await page.screenshot({ fullPage: true, clip: { x: 0, y: top, width, height }, type: 'jpeg', quality: 78 });
  return { image: image.toString('base64'), x: 0, y: top, width, height, screen: viewport.width };
}

const NOWHERE = { x: 0, y: 0, w: 0, h: 0 }; // a finding about the whole page has no box

async function visit(browser, url, persona, viewport, base, opts) {
  const t0 = Date.now();
  const v = await open(browser, url, viewport, opts, persona);
  const { page } = v;
  try {
    let issues = [], skipped = null;
    const error = (kind, at, detail = {}, severity = 'error') => issues.push({ kind, severity, selector: at.selector || 'body', label: at.label || 'body', text: at.text || '', rect: at.rect, detail, count: 1 });

    if (persona.text) await page.evaluate(mutateText, persona.text);
    if (persona.text?.wrap) { await v.click().catch(() => {}); await page.waitForTimeout(300); await page.evaluate(mutateText, persona.text); }
    let sight;
    if (persona.vision) { sight = await page.context().newCDPSession(page); await sight.send('Emulation.setEmulatedVisionDeficiency', { type: persona.vision }); }
    if (persona.zoom) await page.evaluate(scaleText);
    if (persona.numbers && !(await page.evaluate(inflateNumbers))) skipped = 'There are no figures on this page.';
    if (persona.mutate) await page.evaluate(persona.mutate);
    if (persona.api) await page.waitForTimeout(1500);
    if (persona.api && !v.api()) skipped = persona.api === 'empty' ? 'The page did not load any lists as JSON.' : 'The page did not load any data as JSON.';

    if (!skipped) {
      const found = await page.evaluate(detect);
      const known = new Set(base.found.issues.map((i) => i.kind + '|' + i.selector));
      issues.push(...found.issues.filter((i) => !known.has(i.kind + '|' + i.selector)));

      if (base.found.chars > 100 && found.chars < 20) error('blank', { rect: NOWHERE });
      const fresh = v.errors.filter((e) => !base.errors.includes(e));
      for (const message of new Set(fresh)) error('crash', { rect: NOWHERE, label: 'console' }, { message });

      if (persona.api) {
        const before = new Set(base.found.texts);
        const now = new Set(found.texts);
        const gone = base.found.texts.filter((t) => !now.has(t));
        const spoke = found.texts.some((t) => !before.has(t) && (t.match(/\p{L}/gu) || []).length >= 8);
        const spinning = found.busy.filter((b) => !base.found.busy.some((x) => x.selector === b.selector));
        for (const b of spinning.slice(0, 3)) error('endless-loading', b);
        if (gone.length && !spoke && !spinning.length) {
          // Point at the place where most of the lost content used to be.
          const home = await base.lock(() => base.page.evaluate((gone) => {
            const set = new Set(gone);
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            const els = [];
            while (w.nextNode()) if (set.has(w.currentNode.nodeValue.replace(/\s+/g, ' ').trim())) els.push(w.currentNode.parentElement);
            let best = document.body;
            for (let a = els[Math.floor(els.length / 2)]; a && a !== document.body; a = a.parentElement) {
              if (els.filter((e) => a.contains(e)).length >= els.length / 2) { best = a; break; }
            }
            document.querySelector('[data-wu-home]')?.removeAttribute('data-wu-home');
            best.setAttribute('data-wu-home', '');
            return true;
          }, gone).then(() => locate(base.page, '[data-wu-home]')));
          // The container may be gone or flat now; show the closest thing that is still there.
          const spot = home && await page.evaluate((path) => {
            const parts = path.split(' > ');
            for (; parts.length; parts.pop()) {
              let el = null; try { el = document.querySelector(parts.join(' > ')); } catch {}
              const r = el?.getBoundingClientRect();
              if (r && r.height >= 40 && r.width) return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: Math.min(r.height, 420) };
              if (el && parts.length === 1) { const q = el.parentElement.getBoundingClientRect(); return { x: q.left + scrollX, y: q.top + scrollY, w: q.width, h: Math.min(q.height, 420) }; }
            }
            return null;
          }, home.selector).then((rect) => ({ ...home, text: '', rect }));
          error(persona.api === 'empty' ? 'no-empty-state' : 'silent-failure', spot || {});
        }
      }
      if (persona.vision) for (const l of found.colorOnly) error('color-only', l, { ratio: l.ratio });
      if (persona.dark) {
        if (found.palette === base.found.palette) skipped = 'This page has no dark mode.';
        const was = new Set(base.found.faint.map((f) => f.selector));
        for (const f of found.faint.filter((f) => !was.has(f.selector))) error('low-contrast', f, { ratio: f.ratio });
      }
      if (persona.slow) {
        if (!v.late()) skipped = 'Nothing on this page arrives late.';
        const moved = await page.evaluate(() => (window.__wuEarly || []).filter(([e]) => e.isConnected && e.checkVisibility()).map(([e, y], k) => { e.setAttribute('data-wu-moved', k); const r = e.getBoundingClientRect(); return { k, by: Math.round(Math.abs(r.top + scrollY - y)), size: r.width * r.height }; }).filter((m) => m.by >= 40).sort((a, b) => b.by - a.by || b.size - a.size));
        if (moved.length) { const at = await locate(page, `[data-wu-moved="${moved[0].k}"]`); if (at) { error('jump', at, { by: moved[0].by }, moved[0].by >= 100 ? 'error' : 'warning'); issues.at(-1).count = moved.length; } }
      }
      if (persona.images === false) {
        const was = new Map(base.found.images.map((i) => [i.selector, i]));
        for (const i of found.images.filter((i) => i.broken && !was.get(i.selector)?.broken)) {
          const b = was.get(i.selector);
          if (i.alt === null && !i.named) error('image-unnamed', { ...i, rect: { ...i.rect, w: Math.max(i.rect.w, 24), h: Math.max(i.rect.h, 24) } }, {}, 'error');
          else if (b && b.rect.h >= 48 && i.rect.h < b.rect.h * 0.5) error('image-collapse', i, { from: Math.round(b.rect.h), to: Math.round(i.rect.h) }, 'warning');
        }
        const pictures = found.images.some((i) => i.broken) || (await page.evaluate(() => [...document.querySelectorAll('body, body *')].some((e) => /url\((?!"?data:)/.test(getComputedStyle(e).backgroundImage))));
        if (!pictures) skipped = 'There are no pictures on this page.';
      }
      if (persona.text && persona.text.dir !== 'rtl') for (const f of await borrowedLetters(page)) {
        const at = await locate(page, `[data-wu-font="${f.i}"]`);
        if (at) error('font', at, { font: f.font, fallback: f.fallback }, 'warning');
      }
      if (persona.keyboard) {
        for (const m of found.mouseOnly) error('mouse-only', m, {}, 'error');
        const { lost, stops } = await walkWithTab(page);
        for (const k of lost) { const at = await locate(page, `[data-wu-tab="${k}"]`); if (at) error('no-focus', at); }
        if (!stops && !found.mouseOnly.length) skipped = 'There is nothing to press on this page.';
        await page.evaluate(() => { document.activeElement?.blur?.(); scrollTo(0, 0); });
      }
      if (persona.check) for (const c of (await page.evaluate(persona.check)) || []) error('custom', c, { message: c.message }, c.severity || 'error');
    }
    if (skipped) issues = [];

    issues = issues.filter((i) => !opts.ignore.some((s) => i.selector.includes(s) || i.label.includes(s)))
      .map((i) => ({ ...i, rect: i.rect || NOWHERE }))
      .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.rect.y - b.rect.y);
    // The same mistake on every row of a list is one problem.
    const merged = [];
    const pageWide = ['font', 'no-focus', 'endless-loading', 'color-only', 'low-contrast'];
    const pattern = (i) => i.kind + (i.detail.holder ? '|' + i.detail.holder : pageWide.includes(i.kind) ? '' : '|' + i.selector.replace(/:nth-of-type\(\d+\)/g, ''));
    for (const i of issues) {
      const twin = merged.find((m) => pattern(m) === pattern(i));
      if (twin) { twin.count++; (twin.also ||= []).push(i.selector); (twin.more ||= []).push(i.rect); } else merged.push(i);
    }

    const errors = merged.filter((i) => i.severity === 'error').length;
    const mood = skipped ? 'skipped' : errors ? 'left' : merged.length ? 'annoyed' : 'happy';

    // Pick the screenful that shows the most trouble.
    const spots = merged.flatMap((i) => [i.rect, ...(i.more || [])].filter((r) => r.w).map((r) => [r, i.severity === 'error' ? 3 : 1]));
    let y = 0, best = -1;
    for (const [r] of spots) {
      const top = r.y < viewport.height * 0.6 ? 0 : r.y - 90;
      const score = spots.reduce((n, [q, w]) => n + (q.y >= top && q.y + Math.min(q.h, 60) <= top + viewport.height ? w : 0), 0) - top / 1e5;
      if (score > best) { best = score; y = top; }
    }
    const sideways = merged.find((i) => i.kind === 'sideways');
    const after = await shot(page, viewport, y, sideways?.detail.by || 0, persona.text?.dir === 'rtl');
    // Same place on the happy page: follow the element, not the pixel.
    const anchor = merged.find((i) => i.rect.y >= after.y && i.rect.y < after.y + after.height);
    const beforeY = !anchor ? after.y : await base.lock(() => base.page.evaluate(({ s, off, d }) => {
      try { const el = document.querySelector(s); if (el && el !== document.body) return el.getBoundingClientRect().top + scrollY - off; } catch {}
      return d;
    }, { s: anchor.selector, off: anchor.rect.y - after.y, d: after.y }));
    const before = await base.lock(() => shot(base.page, base.viewport, beforeY));

    // The pictures are taken; from here on the page may be bent to learn more about it.
    let limit = null;
    if (!skipped && opts.explore) {
      try {
        const known = new Set(base.found.issues.map((i) => i.kind + '|' + i.selector));
        if (!persona.keyboard) await proveFixes(page, base, merged, viewport);
        const links = merged.find((i) => i.kind === 'color-only');
        if (links) {
          const rules = [links.selector, ...(links.also || [])].map((s) => s.replace(/:nth-of-type\(\d+\)/g, '')).filter((s, k, all) => all.indexOf(s) === k).map((selector) => ({ media: '', selector, declarations: { 'text-decoration': 'underline' } }));
          const css = toCss(rules);
          const change = await changeFrom(base, css);
          await page.addStyleTag({ content: css });
          if (!(await page.evaluate(detect)).colorOnly.length && change < 0.02) links.proof = { rules, css, change };
        }
        if (persona.text) for (const i of merged.filter((i) => ['clipped', 'spill'].includes(i.kind) && i.detail.axis === 'x').slice(0, 4)) i.room = await room(page, i);
        limit = await breakingPoint(page, persona, viewport, base.viewport, known, merged.some((i) => ['clipped', 'spill', 'overlap', 'sideways'].includes(i.kind)));
        if (persona.keyboard && merged.some((i) => i.kind === 'no-focus')) {
          // Text colour first; if it vanishes somewhere, a two-tone ring that shows on any background.
          for (const declarations of [{ outline: '3px solid', 'outline-offset': '2px' }, { outline: '2px solid #fff', 'outline-offset': '0', 'box-shadow': '0 0 0 5px #16172b' }]) {
            const rules = [{ media: '', selector: ':focus-visible', declarations }];
            const css = toCss(rules);
            const second = await open(browser, url, viewport, { ...opts, patch: css });
            try {
              const again = await walkWithTab(second.page);
              if (again.stops && !again.lost.length) { merged.find((i) => i.kind === 'no-focus').proof = { rules, css, change: 0 }; break; }
            } finally { await second.context.close(); }
          }
        }
      } catch { /* extras must never cost you the finding itself */ }
    }

    return { id: persona.id, name: persona.name, trait: persona.trait, says: mood === 'happy' ? persona.happy : mood === 'skipped' ? '' : persona.angry?.[merged[0].kind] || COMPLAINTS[merged[0].kind], mood, skipped, viewport, issues: merged.map(describe), limit, before, after, ms: Date.now() - t0 };
  } finally { await v.context.close(); }
}

/**
 * Send every persona to `url`.
 * @returns {{url, title, date, visitors, already, summary}}
 */
export async function run(url, options = {}) {
  const opts = { timeout: 30000, concurrency: 3, ignore: [], only: null, skip: [], click: [], explore: true, patch: '', viewport: null, extra: [], onVisitor: () => {}, ...options };
  const crowd = [...builtIn, ...opts.extra].filter((p) => (!opts.only || opts.only.includes(p.id)) && !opts.skip.includes(p.id));
  if (!crowd.length) throw new Error('Nobody was invited. Check --only and --skip.');
  const browser = opts.browser || await launch();
  const bases = new Map();
  try {
    const baseFor = (vp) => {
      const key = vp.width + 'x' + vp.height;
      if (!bases.has(key)) bases.set(key, (async () => {
        const b = await open(browser, url, vp, opts);
        let queue = Promise.resolve();
        b.lock = (fn) => { const p = queue.then(fn); queue = p.catch(() => {}); return p; };
        b.found = await b.page.evaluate(detect);
        b.title = await b.page.title();
        b.viewport = vp;
        return b;
      })());
      return bases.get(key);
    };
    const visitors = new Array(crowd.length);
    let next = 0, title = '';
    const worker = async () => {
      while (next < crowd.length) {
        const k = next++, p = crowd[k];
        const vp = opts.viewport || p.viewport || { width: 1280, height: 800 };
        const base = await baseFor(opts.viewport || p.comparedWith || vp);
        title ||= base.title;
        visitors[k] = await visit(browser, url, p, vp, base, opts);
        opts.onVisitor(visitors[k]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(opts.concurrency, crowd.length) }, worker));

    // Problems nobody had to provoke.
    const already = [];
    for (const [key, b] of bases) for (const i of (await b).found.issues) {
      const old = already.find((a) => a.kind === i.kind && a.selector === i.selector);
      if (old) old.at.push(key); else already.push({ ...describe(i), at: [key] });
    }
    // Put all proven fixes on the page at once and invite everybody again.
    let patch = null;
    if (opts.explore && visitors.some((v) => v.issues.some((i) => i.proof))) {
      const invite = (css, only = opts.only) => run(url, { ...opts, only, explore: false, patch: css, onVisitor: () => {}, browser });
      // Two visitors may need different things from the same element. Try what suits both.
      const rules = await settle(rulesOf(visitors), async (rules, names) => (await invite(toCss(rules), visitors.filter((v) => names.includes(v.name)).map((v) => v.id))).summary.stayed);
      const css = toCss(rules);
      const again = await invite(css);
      const mood = Object.fromEntries(again.visitors.map((v) => [v.id, v.mood]));
      let change = 0;
      for (const b of bases.values()) change = Math.max(change, await changeFrom(await b, css));
      patch = { css, change, stayed: again.summary.stayed, came: again.summary.came, back: visitors.filter((v) => v.mood === 'left' && mood[v.id] !== 'left').map((v) => v.name), lost: visitors.filter((v) => v.mood !== 'left' && mood[v.id] === 'left').map((v) => v.name) };
    }
    const count = (m) => visitors.filter((v) => v.mood === m).length;
    const came = visitors.length - count('skipped');
    return {
      url, title, date: new Date().toISOString(), visitors, already, patch,
      summary: { came, stayed: came - count('left'), left: count('left'), annoyed: count('annoyed'), skipped: count('skipped'), problems: visitors.reduce((n, v) => n + v.issues.length, 0) },
    };
  } finally {
    if (opts.browser) for (const b of bases.values()) await b.then((x) => x.context.close()).catch(() => {});
    else await browser.close();
  }
}
