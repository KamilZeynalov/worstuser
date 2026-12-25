// Rebuilds everything generated: sample reports, playground, extension library, README GIF, portraits, icons and social card.
import { cp, mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { run, personas, toHtml, toGif, toBadge } from '../src/index.js';
import { avatar } from '../src/avatars.js';
import { launch } from '../src/run.js';
import { fontCss, CSS } from '../src/report.js';
import { serveDemo } from '../demo/server.js';

const only = process.argv[2]; // e.g. "play" to skip the slow parts
for (const d of ['docs/fixed', 'docs/play', 'assets/visitors', 'extension/lib', 'extension/icons', 'extension/fonts']) await mkdir(d, { recursive: true });
const svg = (s) => s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
for (const p of personas) { await writeFile(`assets/visitors/${p.id}.svg`, svg(avatar(p.id, 'happy'))); await writeFile(`assets/visitors/${p.id}-left.svg`, svg(avatar(p.id, 'left'))); }

// The extension and the playground use the same code as the command line.
const shared = ['inpage', 'words', 'personas', 'avatars', 'issues', 'live'];
for (const f of shared) await copyFile(`src/${f}.js`, `extension/lib/${f}.js`);
await cp('assets/fonts', 'extension/fonts', { recursive: true });

const browser = await launch();
const uri = (type, data) => `data:${type};base64,${Buffer.from(data).toString('base64')}`;
/** The demo app as one file without scripts. */
async function snapshot(variant) {
  const demo = await serveDemo(variant);
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  await page.goto(demo.url, { waitUntil: 'networkidle' });
  const html = await page.evaluate(async () => {
    const data = async (u) => { const b = await (await fetch(u)).blob(); return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); };
    const inline = async (css) => { for (const m of new Set([...css.matchAll(/url\((\/[^)]+)\)/g)].map((m) => m[1]))) css = css.replaceAll(`url(${m})`, `url(${await data(m)})`); return css; };
    let css = '';
    for (const l of document.querySelectorAll('link[rel=stylesheet]')) css += await inline(await (await fetch(l.href)).text());
    for (const i of document.images) i.src = await data(i.src);
    document.querySelectorAll('link,script').forEach((e) => e.remove());
    document.querySelectorAll('[onclick]').forEach((e) => e.removeAttribute('onclick'));
    const s = document.createElement('style'); s.textContent = css; document.head.append(s);
    return '<!doctype html>' + document.documentElement.outerHTML;
  });
  await page.close(); await demo.close();
  return html;
}
const lamp = uri('image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 560" width="600" height="560"><rect width="600" height="560" fill="#f3b48a"/><circle cx="300" cy="230" r="230" fill="#f8cfa9"/><rect y="430" width="600" height="130" fill="#7c3f20"/><path d="M262 270h76l22 170H240z" fill="#fff3e2"/><path d="M110 280c0-120 80-190 190-190s190 70 190 190c-60 26-320 26-380 0z" fill="#ea580c"/><path d="M150 262c8-84 64-132 130-140-50 34-80 80-84 148z" fill="#fb8a4c"/><ellipse cx="300" cy="441" rx="84" ry="16" fill="#e8d5bd"/><circle cx="380" cy="190" r="22" fill="#fff3e2"/><circle cx="250" cy="225" r="14" fill="#fff3e2"/><circle cx="330" cy="255" r="11" fill="#fff3e2"/></svg>');
const hills = uri('image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" width="1200" height="400"><rect width="1200" height="400" fill="#065f46"/><circle cx="960" cy="90" r="46" fill="#fcd34d"/><path d="M0 250q200-120 420-20t420-30t360 20v180H0z" fill="#0b7a5a"/><path d="M0 320q260-90 520-10t680-40v130H0z" fill="#044e3a"/></svg>');
const fill = async (f, v) => Object.entries(v).reduce((s, [k, x]) => s.replaceAll(`{{${k}}}`, () => x), await readFile(f, 'utf8'));
const samples = { 'House money': await snapshot('broken'), 'Lamp shop': await fill('play/shop.html', { lamp }), 'Pricing page': await fill('play/pricing.html', { hills }), 'House money, fixed': await snapshot('fixed') };
const modules = await Promise.all([...shared, null].map((f) => readFile(f ? `src/${f}.js` : 'play/play.js', 'utf8')));
const script = modules.join('\n').replace(/^import .*$/gm, '').replace(/^export /gm, '');
new Function(script); // throws here, not in the visitor's browser, if two modules define the same name
await writeFile('docs/play/index.html', await fill('play/index.html', { css: (await fontCss()) + CSS, samples: JSON.stringify(samples).replace(/</g, '\\u003c'), script: script.replace(/<\/script/g, '<\\/script') }));

const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
for (const n of [16, 48, 128]) {
  await page.setViewportSize({ width: n, height: n });
  await page.setContent(`<style>body{margin:0}svg{display:block;border-radius:22%}</style>${avatar('klaus', 'left', n)}`);
  await writeFile(`extension/icons/${n}.png`, await page.screenshot({ omitBackground: true }));
}
await page.setViewportSize({ width: 1280, height: 640 });
await page.setContent(`<style>${await fontCss()}body{margin:0;background:#2b3bff;color:#fff;font-family:"Familjen Grotesk";height:640px;display:flex;flex-direction:column;justify-content:center;padding:0 72px;box-sizing:border-box}div{display:grid;grid-template-columns:repeat(${personas.length},1fr);gap:9px;margin-bottom:48px}svg{border-radius:16px;width:100%;height:auto}h1{font-size:132px;letter-spacing:-.05em;line-height:.9;margin:0}p{font-size:44px;margin:26px 0 0}</style><div>${personas.map((p) => avatar(p.id, 'left')).join('')}</div><h1>Everybody left.</h1><p>Your UI looks great. Now meet your worst user.</p>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'assets/social.png' });
await copyFile('assets/social.png', 'docs/social.png');
await browser.close();
if (only === 'play') process.exit(0);

for (const [variant, file] of [['broken', 'docs/index.html'], ['fixed', 'docs/fixed/index.html']]) {
  const demo = await serveDemo(variant);
  const r = await run(demo.url);
  await demo.close();
  r.url = `demo app${variant === 'fixed' ? ' (fixed)' : ''}`;
  await writeFile(file, await toHtml(r));
  if (variant === 'broken') await writeFile('assets/worstuser.gif', await toGif(r));
  else await writeFile('assets/badge.svg', toBadge(r.summary));
}
