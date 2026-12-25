// Walk through a task as one visitor. A normal user walks beside them and does the same steps,
// so "it did not work" always means: it works for you, and not for them.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, open, picture } from './run.js';
import { mutateText, scaleText, inflateNumbers, detect } from './inpage.js';
import { describe } from './issues.js';

const FREEZE = '*,*::before,*::after{animation-duration:0s!important;transition:none!important}';

export function parseStep(s) {
  const m = s.trim().match(/^(click|type|press|see)\s+(.+)$/is);
  if (!m) throw new Error(`I do not understand the step "${s}". Use: click <name>, type <field> = <text>, press <key>, see <text>`);
  const [, verb, rest] = m;
  if (verb.toLowerCase() !== 'type') return { verb: verb.toLowerCase(), target: rest.trim(), step: s.trim() };
  const cut = rest.indexOf(' = ');
  if (cut < 1) throw new Error(`"${s}" needs the form: type <field> = <text>`);
  return { verb: 'type', target: rest.slice(0, cut).trim(), value: rest.slice(cut + 3), step: s.trim() };
}

/** Find something by the words a person would use for it. */
async function find(page, { verb, target }) {
  const roles = ['button', 'link', 'tab', 'menuitem', 'checkbox', 'radio', 'switch', 'option', 'combobox'];
  const tries = [];
  for (const exact of [true, false]) {
    if (verb === 'type') tries.push(page.getByLabel(target, { exact }), page.getByPlaceholder(target, { exact }), page.getByRole('textbox', { name: target, exact }), page.getByRole('searchbox', { name: target, exact }));
    else {
      if (verb === 'click') for (const r of roles) tries.push(page.getByRole(r, { name: target, exact }));
      tries.push(page.getByText(target, { exact }));
    }
  }
  for (const t of tries) for (let k = 0, n = Math.min(await t.count(), 5); k < n; k++) if (await t.nth(k).isVisible()) return t.nth(k);
  return null;
}

const pathOf = (locator) => locator.evaluate((el) => {
  const path = [];
  for (let e = el; e && e !== document.documentElement; e = e.parentElement) path.unshift(e === document.body ? 'body' : `${e.localName}:nth-of-type(${[...e.parentElement.children].filter((c) => c.localName === e.localName).indexOf(e) + 1})`);
  return path.join(' > ');
});

/** Can a hand reach this? Scrolls only what a person could scroll. Returns a point or a reason. */
const reach = (page, path) => page.evaluate((path) => {
  const el = document.querySelector(path);
  if (!el) return { why: 'it is not on their page' };
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return { why: 'it is not visible for them' };
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    const s = getComputedStyle(a), r = el.getBoundingClientRect(), q = a.getBoundingClientRect();
    if (/auto|scroll/.test(s.overflowY) && (r.top < q.top || r.bottom > q.bottom)) a.scrollTop += r.top - q.top - (q.height - r.height) / 2;
    if (/auto|scroll/.test(s.overflowX) && (r.left < q.left || r.right > q.right)) a.scrollLeft += r.left - q.left - (q.width - r.width) / 2;
  }
  let r = el.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) scrollBy(0, r.top - (innerHeight - r.height) / 2);
  if (r.right > innerWidth || r.left < 0) scrollBy(r.left - (innerWidth - r.width) / 2, 0);
  r = el.getBoundingClientRect();
  const v = { l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(innerWidth, r.right), b: Math.min(innerHeight, r.bottom) };
  let cutter = null;
  for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const s = getComputedStyle(a), q = a.getBoundingClientRect();
    if (/hidden|clip/.test(s.overflowX) && a !== document.body) { if (q.right < v.r - 1 || q.left > v.l + 1) cutter ||= a; v.l = Math.max(v.l, q.left); v.r = Math.min(v.r, q.right); }
    if (/hidden|clip/.test(s.overflowY) && a !== document.body) { if (q.bottom < v.b - 1 || q.top > v.t + 1) cutter ||= a; v.t = Math.max(v.t, q.top); v.b = Math.min(v.b, q.bottom); }
    if (s.position === 'fixed') break;
  }
  const name = (e) => e.localName + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '');
  const share = Math.max(0, v.r - v.l) * Math.max(0, v.b - v.t) / Math.max(1, r.width * r.height);
  if (share < 0.3) return { why: cutter ? `it is cut off by ${name(cutter)}` : 'it is off the screen and they cannot scroll to it' };
  const x = (v.l + v.r) / 2, y = (v.t + v.b) / 2, top = document.elementFromPoint(x, y);
  if (top && top !== el && !el.contains(top) && !top.contains(el) && top.closest('label')?.control !== el) return { why: `${name(top)} lies on top of it` };
  return { x, y };
}, path);

async function tabTo(page, path) {
  for (let k = 0; k < 120; k++) {
    if (await page.evaluate((p) => { const el = document.querySelector(p); return !!el && (document.activeElement === el || el.contains(document.activeElement)); }, path)) return true;
    await page.keyboard.press('Tab');
  }
  return false;
}

async function act(page, step, path, persona) {
  if (step.verb === 'press') { await page.keyboard.press(step.target); return null; }
  if (step.verb === 'see') { const r = await reach(page, path); return r.why || null; }
  if (persona?.keyboard) {
    if (!(await tabTo(page, path))) return 'the Tab key never gets there';
    if (step.verb === 'type') { await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(step.value); } else {
      const space = await page.evaluate(() => document.activeElement.matches('input[type=checkbox],input[type=radio],[role=checkbox],[role=switch]'));
      await page.keyboard.press(space ? 'Space' : 'Enter');
    }
    return null;
  }
  const r = await reach(page, path);
  if (r.why) return r.why;
  await page.mouse.click(r.x, r.y);
  if (step.verb === 'type') { await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type(step.value); }
  return null;
}

/**
 * @param {string} url
 * @param {object} persona one of `personas`
 * @param {string[]} steps e.g. ['click Settle up', 'type Email = a@b.example', 'press Enter', 'see Thank you']
 */
export async function walk(url, persona, steps, options = {}) {
  const opts = { timeout: 30000, click: [], patch: '', ...options };
  const plan = steps.map(parseStep);
  const viewport = persona.viewport || { width: 1280, height: 800 };
  const browser = await launch();
  try {
    const you = await open(browser, url, viewport, opts);
    const them = await open(browser, url, viewport, opts, persona);
    if (persona.vision) { const c = await them.page.context().newCDPSession(them.page); await c.send('Emulation.setEmulatedVisionDeficiency', { type: persona.vision }); }
    const become = async () => {
      const p = them.page;
      await p.addStyleTag({ content: FREEZE }).catch(() => {});
      if (persona.text) await p.evaluate(mutateText, persona.text);
      if (persona.zoom) await p.evaluate(scaleText);
      if (persona.numbers) await p.evaluate(inflateNumbers);
      if (persona.mutate) await p.evaluate(persona.mutate);
    };
    const settle = async (p) => { await p.waitForTimeout(250); await p.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {}); };
    const told = new Set();
    const news = async () => {
      const [a, b] = await Promise.all([you.page.evaluate(detect), them.page.evaluate(detect)]);
      const known = new Set(a.issues.map((i) => i.kind + '|' + i.selector));
      const out = b.issues.filter((i) => { const k = i.kind + '|' + i.selector; if (known.has(k) || told.has(k)) return false; told.add(k); return true; })
        .reduce((all, i) => { const loose = (x) => x.kind + x.selector.replace(/:nth-of-type\(\d+\)/g, ''); const twin = all.find((x) => loose(x) === loose(i)); if (twin) twin.count++; else all.push(i); return all; }, []).map(describe);
      for (const message of new Set(them.errors)) if (!you.errors.includes(message) && !told.has(message)) { told.add(message); out.push(describe({ kind: 'crash', severity: 'error', selector: 'body', label: 'console', text: '', detail: { message }, count: 1 })); }
      return out;
    };
    const log = [];
    const record = async (step, why) => log.push({ step, ok: !why, why, problems: await news(), you: await you.page.screenshot(), them: await picture(them.page) });

    await become();
    await record('open the page');
    let stuck = null;
    for (const step of plan) {
      let path = null;
      if (step.verb !== 'press') {
        const el = await find(you.page, step);
        if (!el) { const e = new Error(`There is no "${step.target}" to ${step.verb} on the normal page either. Pick a name from the list below.`); e.names = await names(you.page); throw e; }
        path = await pathOf(el);
      }
      const mine = await act(you.page, step, path);
      if (mine) { const e = new Error(`"${step.step}" does not work on the normal page: ${mine}.`); e.names = await names(you.page); throw e; }
      let why = await act(them.page, step, path, persona);
      await Promise.all([settle(you.page), settle(them.page)]);
      if (!why && new URL(you.page.url()).pathname !== new URL(them.page.url()).pathname) why = `it took them to ${new URL(them.page.url()).pathname} instead of ${new URL(you.page.url()).pathname}`;
      await become();
      await record(step.step, why);
      if (why) { stuck = log.at(-1); break; }
    }
    return { url, id: persona.id, name: persona.name, trait: persona.trait, log, stuck, names: await names(you.page) };
  } finally { await browser.close(); }
}

/** What can be pressed or filled in right now, in words. */
const names = async (page) => (await page.locator('body').ariaSnapshot()).split('\n').filter((l) => /^\s*- (button|link|textbox|searchbox|checkbox|radio|combobox|tab|menuitem|switch|heading|alert|dialog)/.test(l)).map((l) => l.trim().replace(/:$/, '')).filter((l, k, all) => all.indexOf(l) === k).slice(0, 80).join('\n');

export async function saveWalk(r, dir) {
  await mkdir(dir, { recursive: true });
  const md = [`# ${r.name} walks through ${r.url}`, '', `${r.name} ${r.trait}.`, '', r.stuck ? `**Stuck at "${r.stuck.step}":** ${r.stuck.why}. The same step works for a normal user.` : '**Got to the end.**', ''];
  for (const [k, s] of r.log.entries()) {
    await writeFile(join(dir, `${k}-${r.id}.png`), s.them);
    await writeFile(join(dir, `${k}-you.png`), s.you);
    md.push(`${k}. ${s.ok ? 'ok' : 'STUCK'}: ${s.step}${s.why ? ` (${s.why})` : ''}`, `   ![what ${r.name} sees](${k}-${r.id}.png)`);
    for (const p of s.problems) md.push(`   - ${p.title}: \`${p.selector}\`${p.text ? ` ("${p.text}")` : ''}. ${p.says}.`);
  }
  await writeFile(join(dir, 'walk.md'), md.join('\n') + '\n');
}
