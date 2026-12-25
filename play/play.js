const $ = (id) => document.getElementById(id);
const samples = JSON.parse($('samples').textContent);
const crowd = personas.filter((p) => LIVE.includes(p.id) || p.id === 'pete');
const MOBILE = { width: 390, height: 780 };
let page = Object.keys(samples)[0], who = null, base = null, turn = 0, mood = {}, original = false;

// The page functions expect to run inside the page. The frame has scripts switched off, so hand them its globals instead.
const bind = (fn) => {
  const w = $('view').contentWindow, d = w.document;
  return new Function('window', 'document', 'getComputedStyle', 'scrollX', 'scrollY', 'scrollTo', 'innerHeight', 'setTimeout', `return (${fn})`)(w, d, w.getComputedStyle.bind(w), w.scrollX, w.scrollY, w.scrollTo.bind(w), w.innerHeight, setTimeout);
};
const load = (html, size) => new Promise((ok) => {
  const f = $('view');
  f.style.width = size.width + 'px'; f.style.height = size.height + 'px';
  f.onload = async () => { await f.contentDocument.fonts.ready; await Promise.all([...f.contentDocument.images].map((i) => i.decode().catch(() => {}))); ok(); };
  f.srcdoc = html;
});
function fit(size) {
  const doc = $('view').contentDocument;
  const width = Math.min(Math.max(size.width, doc.documentElement.scrollWidth), size.width * 1.3);
  $('view').style.width = size.width + 'px';
  const height = doc.documentElement.scrollHeight;
  $('view').style.height = height + 'px';
  const k = Math.min(1, ($('window').clientWidth - 32) / width);
  $('view').style.transform = `scale(${k})`;
  $('fit').style.width = Math.round(size.width * k) + 'px';
  $('fit').style.height = Math.round(height * k) + 'px';
  return k;
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const paintCrowd = () => { for (const b of $('crowd').children) { b.setAttribute('aria-pressed', b.dataset.id === who?.id); b.querySelector('svg').outerHTML = avatar(b.dataset.id, mood[b.dataset.id] || 'happy'); b.querySelector('span').textContent = { left: 'Left', annoyed: 'Annoyed', happy: 'Stayed' }[mood[b.dataset.id]] || 'Waiting'; b.className = mood[b.dataset.id] || ''; } };

const DIALS = {
  rose: { label: (v) => `Text at ${v}%`, min: 100, max: 200, step: 5, set: (v) => bind(scaleText)((v - 100) / 100) },
  pete: { label: (v) => `Screen ${v} px wide`, min: 320, max: 390, step: 1, flip: true, set: () => {} },
  max: { label: (v) => `${v} digits`, min: 3, max: 7, step: 1, set: (v) => bind(inflateNumbers)(v) },
};
function judge(p, size) {
  $('view').style.width = size.width + 'px';
  $('view').style.height = Math.max(size.height, $('view').contentDocument.documentElement.scrollHeight) + 'px';
  const r = findings(p, base, bind(detect)());
  const k = fit(size);
  $('marks').replaceChildren(...r.issues.flatMap((i) => i.rects).filter((q) => q?.w).map((q) => { const m = el('i'); m.style.cssText = `left:${(q.x - 4) * k}px;top:${(q.y - 4) * k}px;width:${(q.w + 8) * k}px;height:${(q.h + 8) * k}px`; return m; }));
  return r;
}
function tell(p, r) {
  const say = el('p', { className: 'say ' + r.mood, textContent: `“${r.says}”` });
  const list = r.issues.length ? el('ol', {}, ...r.issues.slice(0, 6).map((i) => el('li', {}, el('b', { textContent: i.title }), `${i.says}.${i.count > 1 ? ` Same in ${i.count} places.` : ''}`))) : el('p', { textContent: 'Nothing to complain about here.' });
  $('panel').querySelector('.answer').replaceChildren(say, list);
}
async function visit(p) {
  const mine = ++turn;
  who = p; original = false; paintCrowd();
  const phone = $('window').clientWidth < 640;
  const size = !p ? (phone ? MOBILE : { width: 1100, height: 800 }) : p.id === 'pete' ? MOBILE : phone ? MOBILE : p.viewport.width > 1000 ? { width: 1100, height: 800 } : p.viewport;
  await load(samples[page], size);
  if (mine !== turn) return;
  $('fit').classList.toggle('grey', !!p?.vision);
  $('marks').replaceChildren();
  $('view').style.height = Math.max(size.height, $('view').contentDocument.documentElement.scrollHeight) + 'px';
  base = bind(detect)();
  if (!p) { fit(size); $('panel').replaceChildren(el('p', { className: 'say', textContent: 'Looks good, right?' }), el('p', { textContent: 'This is the page as its designer sees it. Pick a visitor above.' })); return; }
  const answer = el('div', { className: 'answer' });
  const bits = [el('h2', { textContent: p.name }), el('p', { className: 'sub', textContent: p.trait })];
  const dial = DIALS[p.id];
  if (dial) {
    const input = el('input', { type: 'range', min: dial.min, max: dial.max, step: dial.step, id: 'dial' });
    input.value = dial.flip ? dial.min : dial.max;
    const label = el('label', { htmlFor: 'dial', textContent: dial.label(+input.value) });
    input.oninput = () => { const v = +input.value; label.textContent = dial.label(v); input.setAttribute('aria-valuetext', dial.label(v)); dial.set(v); const r = judge(p, p.id === 'pete' ? { width: v, height: 780 } : size); tell(p, r); };
    bits.push(el('div', { className: 'dial' }, label, input));
  }
  const back = el('button', { type: 'button', textContent: 'Show the original' });
  back.onclick = async () => { if (original) return visit(p); original = true; back.textContent = `Back to ${p.name}`; await load(samples[page], size); $('marks').replaceChildren(); $('fit').classList.remove('grey'); fit(size); };
  $('panel').replaceChildren(...bits, answer, el('div', { className: 'tools' }, back));
  if (p.text) bind(mutateText)(p.text);
  if (p.zoom) bind(scaleText)(1);
  if (p.numbers) bind(inflateNumbers)(7);
  if (p.images === false) await bind(losePictures)(1);
  if (mine !== turn) return;
  const r = judge(p, p.id === 'pete' ? { width: 320, height: 780 } : size);
  if (p.images === false) bind(losePictures)(2);
  mood[p.id] = r.mood; paintCrowd(); tell(p, r);
}
for (const p of crowd) {
  const b = el('button', { type: 'button' });
  b.dataset.id = p.id;
  b.innerHTML = `${avatar(p.id)}<b></b><span></span>`;
  b.querySelector('b').textContent = p.name;
  b.onclick = () => visit(p);
  $('crowd').append(b);
}
function pages() {
  $('pages').replaceChildren(...Object.keys(samples).map((name) => { const b = el('button', { type: 'button', textContent: name }); b.setAttribute('aria-pressed', name === page); b.onclick = () => { page = name; mood = {}; pages(); visit(who); }; return b; }));
}
$('use').onclick = () => { if (!$('html').value.trim()) return $('html').focus(); samples['Your page'] = $('html').value; page = 'Your page'; mood = {}; pages(); visit(who); $('crowd').scrollIntoView(); };
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; visit(who); } });
pages(); paintCrowd(); visit(null);
