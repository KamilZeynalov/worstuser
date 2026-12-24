// Rebuilds everything generated: the sample reports in docs/, the README GIF, portraits and the social card.
import { mkdir, writeFile } from 'node:fs/promises';
import { run, personas, toHtml, toGif } from '../src/index.js';
import { avatar } from '../src/avatars.js';
import { launch } from '../src/run.js';
import { fontCss } from '../src/report.js';
import { serveDemo } from '../demo/server.js';

await mkdir('docs/fixed', { recursive: true });
await mkdir('assets/visitors', { recursive: true });
for (const p of personas) await writeFile(`assets/visitors/${p.id}.svg`, avatar(p.id, 'happy').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
for (const [variant, file] of [['broken', 'docs/index.html'], ['fixed', 'docs/fixed/index.html']]) {
  const demo = await serveDemo(variant);
  const r = await run(demo.url);
  await demo.close();
  r.url = `demo app${variant === 'fixed' ? ' (fixed)' : ''}`;
  await writeFile(file, await toHtml(r));
  if (variant === 'broken') await writeFile('assets/worstuser.gif', await toGif(r));
}
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
await page.setContent(`<style>${await fontCss()}body{margin:0;background:#2b3bff;color:#fff;font-family:"Familjen Grotesk";height:640px;display:flex;flex-direction:column;justify-content:center;padding:0 72px;box-sizing:border-box}div{display:flex;gap:12px;margin-bottom:44px}svg{border-radius:20px;width:102px;height:102px}h1{font-size:132px;letter-spacing:-.05em;line-height:.9;margin:0}p{font-size:44px;margin:26px 0 0}</style><div>${personas.map((p) => avatar(p.id, 'left')).join('')}</div><h1>Everybody left.</h1><p>Your UI looks great. Now meet your worst user.</p>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'assets/social.png' });
await browser.close();
