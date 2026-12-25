// Shared by the playground (docs/play) and the browser extension: the visitors that need nothing
// but the page itself. Functions marked "page" run inside the visited page and are self-contained.
import { describe, COMPLAINTS, ORDER } from './issues.js';

/** Who can visit without control over the network, the window or the keyboard. */
export const LIVE = ['klaus', 'fatima', 'aliaga', 'rose', 'max', 'dan', 'iris', 'tomas'];

/** page: no picture ever arrives. Run `detect` between the two calls: it needs to know a picture was meant to be there. */
export function losePictures(stage) {
  if (stage === 1) {
    window.__worstuserNoImages = true;
    return Promise.all([...document.images].map((i) => new Promise((ok) => {
      i.removeAttribute('srcset'); i.closest('picture')?.querySelectorAll('source').forEach((s) => s.remove());
      i.loading = 'eager'; i.onload = i.onerror = ok; i.src = 'data:image/png;base64,AA=='; setTimeout(ok, 500);
    }))).then(() => true);
  }
  for (const el of document.querySelectorAll('body, body *')) if (/url\(/.test(getComputedStyle(el).backgroundImage)) el.style.setProperty('background-image', 'none', 'important');
  return true;
}

/** What this visitor has to say, given the page before and after they arrived. */
export function findings(persona, base, found) {
  const known = new Set(base.issues.map((i) => i.kind + '|' + i.selector));
  let list = found.issues.filter((i) => !known.has(i.kind + '|' + i.selector));
  if (persona.vision) list.push(...found.colorOnly.map((l) => ({ ...l, kind: 'color-only', severity: 'error', detail: { ratio: l.ratio }, count: 1 })));
  if (persona.images === false) {
    const was = new Map(base.images.map((i) => [i.selector, i]));
    for (const i of found.images) if (i.broken && !was.get(i.selector)?.broken && i.alt === null && !i.named) list.push({ ...i, kind: 'image-unnamed', severity: 'error', text: '', rect: { ...i.rect, w: Math.max(24, i.rect.w), h: Math.max(24, i.rect.h) }, detail: {}, count: 1 });
  }
  const merged = [];
  const loose = (i) => i.kind + '|' + (i.detail.holder || i.selector.replace(/:nth-of-type\(\d+\)/g, ''));
  for (const i of list) {
    const twin = merged.find((m) => loose(m) === loose(i));
    if (twin) { twin.count++; twin.rects.push(i.rect); } else merged.push({ ...i, rects: [i.rect] });
  }
  const issues = merged.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)).map(describe);
  const mood = issues.some((i) => i.severity === 'error') ? 'left' : issues.length ? 'annoyed' : 'happy';
  return { issues, mood, says: mood === 'happy' ? persona.happy : persona.angry?.[issues[0].kind] || COMPLAINTS[issues[0].kind] };
}
