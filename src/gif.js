import gifenc from 'gifenc';
import { PNG } from 'pngjs';
import { launch } from './run.js';
import { avatar, backdrop } from './avatars.js';
import { esc, fontCss, headline, marks } from './report.js';

const { GIFEncoder, quantize, applyPalette } = gifenc;
const W = 960, H = 600;

const CSS = `*{box-sizing:border-box;margin:0}body{width:${W}px;height:${H}px;overflow:hidden;font-family:"Familjen Grotesk",sans-serif;color:#16172b;background:#fff}
.f{width:${W}px;height:${H}px;position:relative;overflow:hidden}
.p{position:absolute;left:0;top:0;bottom:0;width:320px;padding:32px 28px}.p svg{display:block;margin:0 0 18px -6px}
h1{font-size:33px;line-height:1.02;letter-spacing:-.03em;font-weight:700}.t{font-size:20px;line-height:1.25;margin-top:8px}
.q{position:absolute;left:28px;right:24px;bottom:30px;font-size:25px;line-height:1.15;font-weight:700;letter-spacing:-.02em;background:#16172b;color:#fff;border-radius:16px;padding:16px 18px}
.s{position:absolute;left:320px;top:0;right:0;bottom:0;display:grid;place-items:center;background:#e4e7f2}
.w{position:relative;overflow:hidden;border-radius:10px;background:#fff}.w img{display:block;height:100%}
.w i{position:absolute;border:4px solid #e5392b;border-radius:6px;box-shadow:0 0 0 2px #fff}.w i.warning{border-color:#c27c00}
.w u{position:absolute;top:0;bottom:0;border-left:4px dashed #e5392b}
.big{display:flex;flex-direction:column;justify-content:center;padding:0 56px;background:#2b3bff;color:#fff}.big h1{font-size:104px;line-height:.92;letter-spacing:-.05em}.big p{font-size:28px;margin-top:22px}
.row{display:flex;gap:8px;margin-bottom:34px}.row svg{border-radius:12px;width:100%;max-width:78px;height:auto;flex:0 1 78px;min-width:0}
.cmd{font:700 26px ui-monospace,Menlo,"DejaVu Sans Mono",monospace;margin-top:30px}`;

/** A short looping GIF of the visits, small enough for a README or a post. */
export async function toGif(r, { limit = 6 } = {}) {
  const guests = r.visitors.filter((v) => !v.skipped);
  const cast = [...guests.filter((v) => v.mood === 'left'), ...guests.filter((v) => v.mood === 'annoyed'), ...guests.filter((v) => v.mood === 'happy')].slice(0, limit);
  const row = (mood) => `<div class="row">${guests.slice(0, 14).map((v) => avatar(v.id, mood || v.mood, 78)).join('')}</div>`;
  const screen = (v, s, boxes) => {
    const k = Math.min(600 / s.width, 552 / s.height);
    return `<div class="s"><div class="w" style="width:${s.width * k}px;height:${s.height * k}px"><img src="data:image/jpeg;base64,${s.image}">${boxes ? marks(v).map((m) => `<i class="${m.severity}" style="left:${m.l}%;top:${m.t}%;width:${m.w}%;height:${m.h}%"></i>`).join('') + (s.width > s.screen ? `<u style="left:${s.screen / s.width * 100}%"></u>` : '') : ''}</div></div>`;
  };
  const panel = (v, mood, quote) => `<div class="p" style="background:${backdrop(v.id)}">${avatar(v.id, mood, 150)}<h1>${esc(v.name)}</h1><p class="t">${esc(v.trait)}</p>${quote ? `<p class="q">${esc(v.says || '')}</p>` : ''}</div>`;
  const frames = [
    [`<div class="f big">${row('happy')}<h1>Your UI looks great.</h1><p>Now meet your worst ${guests.length === 1 ? 'user' : 'users'}.</p></div>`, 1700],
    ...cast.flatMap((v) => [
      [`<div class="f">${panel(v, 'happy')}${screen(v, v.before, false)}</div>`, 900],
      [`<div class="f">${panel(v, v.mood, !!v.says)}${screen(v, v.after, true)}</div>`, 2300],
    ]),
    ...(r.patch?.back.length ? [[`<div class="f big">${row()}<h1>${esc(headline(r.summary))}</h1><p>${r.summary.problems} ${r.summary.problems === 1 ? 'problem' : 'problems'} found.</p></div>`, 1900]] : []),
    [`<div class="f big">${r.patch?.back.length ? `<div class="row">${guests.slice(0, 14).map((v) => avatar(v.id, r.patch.back.includes(v.name) ? 'happy' : v.mood, 78)).join('')}</div><h1>${r.patch.back.length} come back.</h1><p>With a CSS patch, tested on the page.</p>` : `${row()}<h1>${esc(headline(r.summary))}</h1><p>${r.summary.problems} ${r.summary.problems === 1 ? 'problem' : 'problems'} found.</p>`}<p class="cmd">npx worstuser localhost:3000</p></div>`, 2800],
  ];
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(`<style>${await fontCss()}${CSS}</style><div id="x"></div>`);
    const gif = GIFEncoder();
    for (const [html, delay] of frames) {
      await page.evaluate(async (h) => { document.getElementById('x').innerHTML = h; await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); }, html);
      const { data } = PNG.sync.read(await page.screenshot());
      const palette = quantize(data, 256, { format: 'rgb565' });
      gif.writeFrame(applyPalette(data, palette, 'rgb565'), W, H, { palette, delay });
    }
    gif.finish();
    return Buffer.from(gif.bytes());
  } finally { await browser.close(); }
}
