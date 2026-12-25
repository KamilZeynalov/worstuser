import { personas } from './lib/personas.js';
import { avatar } from './lib/avatars.js';
import { mutateText, scaleText, inflateNumbers, detect } from './lib/inpage.js';
import { LIVE, losePictures, findings } from './lib/live.js';

const $ = (id) => document.getElementById(id);
const target = new URLSearchParams(location.search).get('tab'); // only used by the tests
const tab = target ? await chrome.tabs.get(+target) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
const inPage = async (func, ...args) => (await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args }))[0].result;
const crowd = personas.filter((p) => LIVE.includes(p.id));

/** page: frames around the findings, drawn above everything. */
function draw(rects) {
  document.getElementById('worstuser-marks')?.remove();
  const layer = document.createElement('div');
  layer.id = 'worstuser-marks';
  layer.setAttribute('data-worstuser-ignore', '');
  layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';
  for (const r of rects) {
    const m = document.createElement('div');
    m.style.cssText = `position:absolute;left:${r.x - 4}px;top:${r.y - 4}px;width:${r.w + 8}px;height:${r.h + 8}px;border:3px solid #e5392b;border-radius:6px;box-shadow:0 0 0 1.5px #fff;box-sizing:border-box`;
    layer.append(m);
  }
  document.body.append(layer);
  if (rects[0]) scrollTo({ top: Math.max(0, rects[0].y - innerHeight / 3), behavior: 'smooth' });
}
const settle = (ms) => new Promise((r) => setTimeout(r, ms));
async function fresh() {
  await chrome.tabs.reload(tab.id);
  for (let k = 0; k < 100; k++) { await settle(150); if (k > 1 && (await chrome.tabs.get(tab.id)).status === 'complete') break; }
  await settle(500);
}

let used = false;
async function visit(p, button) {
  for (const b of $('crowd').children) { b.disabled = true; b.setAttribute('aria-pressed', b === button); }
  $('result').className = '';
  $('result').innerHTML = `<p class="hint">${p.name} is opening the page…</p>`;
  try {
    if (used) await fresh();
    used = true;
    const base = await inPage(detect);
    if (p.text) await inPage(mutateText, p.text);
    if (p.zoom) await inPage(scaleText);
    if (p.numbers) await inPage(inflateNumbers);
    if (p.images === false) await inPage(losePictures, 1);
    if (p.vision) await inPage(() => { document.documentElement.style.filter = 'grayscale(1)'; });
    await settle(150);
    const { issues, mood, says } = findings(p, base, await inPage(detect));
    if (p.images === false) await inPage(losePictures, 2);
    await inPage(draw, issues.flatMap((i) => i.rects).filter((r) => r?.w));
    button.querySelector('svg').outerHTML = avatar(p.id, mood);
    $('result').className = mood;
    $('result').replaceChildren(Object.assign(document.createElement('p'), { className: 'quote', textContent: says }));
    if (issues.length) {
      const ol = document.createElement('ol');
      ol.tabIndex = 0;
      for (const i of issues) {
        const li = document.createElement('li');
        li.append(Object.assign(document.createElement('b'), { textContent: i.title + (i.count > 1 ? ` (${i.count} places)` : '') }), Object.assign(document.createElement('span'), { className: 'what', textContent: `${i.says}. ` }), Object.assign(document.createElement('code'), { textContent: i.selector }));
        ol.append(li);
      }
      $('result').append(ol);
    }
    $('reset').hidden = false;
  } catch {
    $('result').innerHTML = '<p class="hint">Browsers do not let extensions touch this page. Try it on a normal website.</p>';
  }
  for (const b of $('crowd').children) b.disabled = false;
}

for (const p of crowd) {
  const b = document.createElement('button');
  b.type = 'button';
  b.title = p.trait;
  b.setAttribute('aria-pressed', 'false');
  b.innerHTML = avatar(p.id, 'happy') + `<span>${p.name}</span>`;
  b.onclick = () => visit(p, b);
  $('crowd').append(b);
}
$('reset').onclick = async () => { await chrome.tabs.reload(tab.id); window.close(); };
