// Breaking points: not only "it breaks", but how far the page gets before it does.
import { detect, scaleText, inflateNumbers } from './inpage.js';

const ERRORS = new Set(['clipped', 'spill', 'overlap', 'sideways']);

/** Largest step in (good, bad) that still holds. Assumes things only get worse. */
async function lastGood(good, bad, step, holds) {
  while (bad - good > step) {
    const mid = Math.round((good + bad) / 2 / step) * step;
    if (mid <= good || mid >= bad) break;
    if (await holds(mid)) good = mid; else bad = mid;
  }
  return good;
}

/** One dial for the whole page: text size, screen width or number of digits. */
export async function breakingPoint(page, persona, viewport, comparedWith, known, broken) {
  const clean = async () => !(await page.evaluate(detect)).issues.some((i) => ERRORS.has(i.kind) && !known.has(i.kind + '|' + i.selector));
  if (persona.zoom) {
    if (!broken) return { dial: 'text size', from: '100%', to: '200%', at: 1, text: 'Holds all the way to 200%' };
    const p = await lastGood(100, 200, 5, async (z) => { await page.evaluate(scaleText, (z - 100) / 100); return clean(); });
    return { dial: 'text size', from: '100%', to: '200%', at: (p - 100) / 100, text: p === 100 ? 'Breaks as soon as text grows' : `Holds until text is at ${p}%` };
  }
  if (persona.comparedWith && viewport.width < comparedWith.width) {
    const a = comparedWith.width, b = viewport.width;
    if (!broken) return { dial: 'screen width', from: `${a} px`, to: `${b} px`, at: 1, text: `Holds all the way down to ${b} px` };
    const lost = await lastGood(0, a - b, 1, async (d) => { await page.setViewportSize({ width: a - d, height: viewport.height }); await page.waitForTimeout(60); return clean(); });
    return { dial: 'screen width', from: `${a} px`, to: `${b} px`, at: lost / (a - b), text: `Holds down to ${a - lost} px` };
  }
  if (persona.numbers) {
    if (!broken) return { dial: 'digits', from: '3', to: '7', at: 1, text: 'Holds seven digits' };
    const d = await lastGood(2, 7, 1, async (n) => { await page.evaluate(inflateNumbers, n); return clean(); });
    return { dial: 'digits', from: '3', to: '7', at: Math.max(0, (d - 3) / 4), text: d < 3 ? 'Breaks at three digits' : `Holds until ${['three', 'four', 'five', 'six'][d - 3]} digits` };
  }
  return null;
}

/** How many characters fit before this one element breaks. */
export async function room(page, issue) {
  const len = await page.evaluate(([s, text]) => {
    const box = document.querySelector(s); if (!box) return 0;
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const t = w.currentNode.nodeValue.replace(/\s+/g, ' ').trim();
      if (t && t.slice(0, 90) === text) { window.__wuNode = w.currentNode; window.__wuText = t; return [...t].length; }
    }
    return 0;
  }, [issue.selector, issue.text]);
  if (len < 3) return null;
  const n = await lastGood(1, len, 1, async (k) => {
    await page.evaluate((k) => { window.__wuNode.nodeValue = [...window.__wuText].slice(0, k).join('').trim(); }, k);
    return !(await page.evaluate(detect)).issues.some((i) => i.kind === issue.kind && i.selector === issue.selector);
  });
  await page.evaluate(() => { window.__wuNode.nodeValue = window.__wuText; });
  return n > 1 ? { fits: n, theirs: len } : null;
}
