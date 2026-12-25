import { personas } from './personas.js';

const colour = (s) => (s.left === 0 ? '#0b7a53' : s.stayed > s.left ? '#8f5b00' : '#c22a1f');
export const badgeText = (s) => (s.came ? `${s.stayed}/${s.came} stayed` : 'nobody came');

/** A badge for the README. No service behind it: it is a file you commit. */
export function toBadge(s) {
  const text = badgeText(s), a = 74, b = Math.round(text.length * 6.6 + 16);
  const label = (x, w, t) => `<text x="${x + w / 2}" y="14" textLength="${w - 14}" lengthAdjust="spacingAndGlyphs">${t}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${a + b}" height="20" role="img" aria-label="worstuser: ${text}"><title>worstuser: ${text}</title><clipPath id="r"><rect width="${a + b}" height="20" rx="4"/></clipPath><g clip-path="url(#r)"><rect width="${a}" height="20" fill="#16172b"/><rect x="${a}" width="${b}" height="20" fill="${colour(s)}"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11">${label(0, a, 'worstuser')}${label(a, b, text)}</g></svg>\n`;
}

const RAW = 'https://raw.githubusercontent.com/KamilZeynalov/worstuser/main/assets/visitors';
const known = new Set(personas.map((p) => p.id));
const cell = (s) => String(s).replace(/[|\n\r]/g, ' ').replace(/[<>`@]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The pull request comment. The marker lets the next run update it instead of adding another. */
export function toComment(r, reportUrl) {
  const s = r.summary;
  const face = (v) => (known.has(v.id) ? `<img src="${RAW}/${v.id}${v.mood === 'left' ? '-left' : ''}.svg" width="36" alt="">` : '');
  const out = ['<!-- worstuser -->', `### ${s.left ? `${s.left} of ${s.came} visitors left` : 'Everybody stayed'}`, ''];
  const bad = r.visitors.filter((v) => v.issues.length);
  if (bad.length) {
    out.push('| | Visitor | Why |', '|---|---|---|');
    for (const v of bad) out.push(`| ${face(v)} | **${cell(v.name)}**<br>${cell(v.trait)} | ${v.issues.slice(0, 3).map((i) => `${cell(i.title)}: <code>${cell(i.selector.length > 60 ? '…' + i.selector.slice(-58) : i.selector)}</code>${i.count > 1 ? ` ×${i.count}` : ''}`).join('<br>')}${v.issues.length > 3 ? `<br>and ${v.issues.length - 3} more` : ''}${v.limit && v.limit.at < 1 ? `<br><em>${cell(v.limit.text)}</em>` : ''} |`);
    out.push('');
  }
  if (r.patch?.back.length) out.push(`<details><summary>A tested CSS patch brings ${r.patch.back.length} back</summary>`, '', '```css', r.patch.css.slice(0, 6000), '```', '', '</details>', '');
  const quiet = r.visitors.filter((v) => v.skipped);
  if (quiet.length) out.push(`<sub>Not tested here: ${quiet.map((v) => cell(v.name)).join(', ')}.</sub>`, '');
  if (reportUrl) out.push(`[Full report with before and after](${reportUrl})`);
  return out.join('\n') + '\n';
}
