// Functions in this file run INSIDE the page (they are serialised by Playwright).
// Each one must be self-contained: no imports, no outer variables.

/** Turn every piece of visible copy into another language / length. */
export function mutateText({ dict, pool, names, factor, lang, dir, wrap }) {
  const done = (window.__wuDone ||= new WeakSet()); // safe to call again after the page changed
  const FIRST = new Set('james john robert michael william david richard joseph thomas charles mary patricia jennifer linda elizabeth barbara susan jessica sarah karen emma olivia ava sophia isabella mia charlotte amelia harper evelyn liam noah oliver elijah lucas mason logan ethan jacob alexander daniel matthew henry jackson sebastian jack aiden owen samuel anna alice bob carol dave eve frank grace jane kate laura lisa maria mark max nick paul peter sam sofia steve tom alex chris jordan taylor morgan casey jamie riley priya amara leo maya theo nina omar zoe'.split(' '));
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const stretch = (n) => { for (const [max, f] of factor) if (n <= max) return f; return 1; };

  const fill = (src) => {
    let left = Math.max(2, Math.round(src.length * stretch(src.length)));
    let seed = hash(src);
    const out = [];
    while (left > 1) {
      let fit = pool.filter((w) => w.length <= left + 1 && w !== out[out.length - 1]);
      if (!fit.length) break;
      // Short labels want one word that is about the right size, not three tiny ones.
      if (src.length < 14) fit = fit.sort((a, b) => b.length - a.length).slice(0, 5);
      const w = fit[seed % fit.length];
      seed = Math.imul(seed ^ 0x9e3779b9, 16777619) >>> 0;
      out.push(w);
      left -= w.length + 1;
    }
    return out.join(' ') || pool[0];
  };

  const translate = (raw) => {
    const s = raw.replace(/\s+/g, ' ').trim();
    if (!/\p{L}/u.test(s)) return null;
    if (/^\S*(@|:\/\/|\/)\S*$/.test(s) || /^[\w-]+(\.[\w-]+)+$/.test(s)) return null; // mail, url, path, file, domain
    const key = s.toLowerCase().replace(/[.!…:]+$/, '');
    let t;
    const words = s.split(' ');
    if (dict[key]) t = dict[key];
    else if (words.length === 2 && FIRST.has(words[0].toLowerCase()) && /^\p{Lu}/u.test(words[1])) t = names[hash(s) % names.length];
    else {
      // Numbers and symbols stay where they are; only the words around them change.
      t = s.split(/((?:^|\s)\S*\d\S*(?=\s|$))/).map((part) => (/\p{L}/u.test(part) && !/\d/.test(part) ? fill(part.trim()) : part.trim())).filter(Boolean).join(' ');
      if (/^\p{Lu}/u.test(s)) t = t.charAt(0).toLocaleUpperCase(lang) + t.slice(1);
      if (/[.!?]$/.test(s)) t += s.slice(-1);
    }
    if (s.length > 1 && s === s.toUpperCase() && s !== s.toLowerCase()) t = t.toLocaleUpperCase(lang);
    return t;
  };

  if (lang) document.documentElement.lang = lang;
  if (dir) document.documentElement.dir = dir;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let changed = 0;
  for (const n of nodes) {
    const p = n.parentElement;
    if (!p || done.has(n) || p.closest('script,style,noscript,template,code,pre,kbd,samp,textarea,svg,[contenteditable=""],[contenteditable=true],[translate=no],.material-icons,.material-symbols-outlined,.material-symbols-rounded,[data-worstuser-ignore]')) continue;
    const t = translate(n.nodeValue);
    if (t == null) continue;
    const text = n.nodeValue.match(/^\s*/)[0] + t + n.nodeValue.match(/\s*$/)[0];
    if (wrap) {
      const outer = document.createElement('font'), inner = document.createElement('font');
      inner.textContent = text; outer.append(inner); done.add(inner.firstChild);
      n.replaceWith(outer);
    } else { n.nodeValue = text; done.add(n); }
    changed++;
  }
  for (const i of document.querySelectorAll('input[type=submit],input[type=button],input[type=reset]')) {
    const t = done.has(i) ? null : translate(i.value);
    if (t) { i.value = t; done.add(i); changed++; }
  }
  return changed;
}

/** Text at 200%, tapering off for headlines the way phones do it. */
export function scaleText(amount = 1) {
  if (window.__wuPlan) for (const [el, size, ratio] of window.__wuPlan) { el.style.setProperty('font-size', size + 'px', 'important'); if (ratio) el.style.setProperty('line-height', String(ratio), 'important'); }
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
  const els = [...document.body.querySelectorAll('*')].filter((el) => !el.closest('svg') && (own(el) || el.matches('input,select,textarea')));
  const known = new Map((window.__wuPlan || []).map((p) => [p[0], p]));
  const plan = els.map((el) => {
    const cs = getComputedStyle(el);
    const seen = known.get(el);
    const px = seen ? seen[1] : parseFloat(cs.fontSize);
    const f = 1 + ((px <= 18 ? 2 : px >= 48 ? 1.15 : 2 - ((px - 18) / 30) * 0.85) - 1) * amount;
    const lh = parseFloat(cs.lineHeight);
    const ratio = seen ? seen[2] : lh ? lh / px : 0;
    known.set(el, [el, px, ratio]);
    return [el, px * f, ratio];
  });
  window.__wuPlan = [...known.values()];
  for (const [el, size, ratio] of plan) {
    el.style.setProperty('font-size', size + 'px', 'important');
    if (ratio) el.style.setProperty('line-height', String(ratio), 'important');
  }
  return plan.length;
}

/** Every figure on the page grows to what it looks like on a very good day. */
export function inflateNumbers(digits = 7) {
  const old = window.__wuNumbers;
  if (old) for (const [n, v] of old) n.nodeValue = v;
  window.__wuNumbers = [];
  const figure = { 3: '128', 4: '1,284', 5: '12,849', 6: '128,490', 7: '1,284,903' }[digits];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  let changed = 0;
  for (const n of nodes) {
    const s = n.nodeValue.trim();
    if (!s || n.parentElement.closest('script,style,code,pre,time,svg,[data-worstuser-ignore]')) continue;
    if (/^(19|20)\d\d$/.test(s) || /\d[:/]\d|\d-\d/.test(s)) continue; // years, clocks, dates
    if (/^\d{1,3}$/.test(s)) {
      // 1 2 3 in a row are page numbers, steps or a calendar. Those never reach a million.
      let row = n.parentElement;
      while (row.parentElement && row.parentElement !== document.body && row.parentElement.innerText.trim() === s) row = row.parentElement;
      const near = [row.previousElementSibling, row.nextElementSibling].map((e) => parseInt(e?.innerText, 10));
      if (near.some((v) => Math.abs(v - s) === 1) || row.closest('[class*=pagin i],[aria-label*=pagin i],[class*=calendar i],[class*=datepicker i],[class*=stepper i],[role=grid]')) continue;
    }
    const m = s.match(/^([+\-−]?\s?)([$€£₼₺¥₹]\s?)?(\d[\d.,\s]*)([kKmMbB%]?)(\s?[$€£₼₺¥₹])?(\s*(?:\/|per\b)?\s*[\p{L}]{0,12})$/u);
    if (!m) continue;
    const money = m[2] || m[5];
    const big = money ? figure + '.47' : m[4] === '%' ? figure.slice(0, 5) + '%' : figure;
    window.__wuNumbers.push([n, n.nodeValue]);
    n.nodeValue = n.nodeValue.replace(s, m[1] + (m[2] || '') + big + (m[5] || '') + (m[6] || ''));
    changed++;
  }
  return changed;
}

/** Measure the page and list everything a person would call broken. */
export function detect() {
  const vw = document.documentElement.clientWidth;
  const sx = scrollX, sy = scrollY;
  const styles = new Map();
  const css = (el) => { let s = styles.get(el); if (!s) styles.set(el, (s = getComputedStyle(el))); return s; };
  const rects = new Map();
  const box = (el) => { let r = rects.get(el); if (!r) rects.set(el, (r = el.getBoundingClientRect())); return r; };

  const selector = (el) => {
    if (el === document.documentElement) return 'html';
    if (el === document.body) return 'body';
    const unique = (s) => { try { return document.querySelectorAll(s).length === 1; } catch { return false; } };
    const parts = [];
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.id && unique('#' + CSS.escape(e.id))) { parts.unshift('#' + CSS.escape(e.id)); break; }
      let p = e.localName;
      const same = [...e.parentElement.children].filter((c) => c.localName === e.localName);
      const cls = [...e.classList].find((c) => /^[a-z][\w-]{2,30}$/i.test(c));
      if (cls) p += '.' + CSS.escape(cls);
      if (same.length > 1) p += `:nth-of-type(${same.indexOf(e) + 1})`;
      parts.unshift(p);
      if (unique(parts.join(' > '))) break;
    }
    return parts.join(' > ');
  };
  const label = (el) => el.localName + (el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : '');
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  const pageRect = (r) => ({ x: r.left + sx, y: r.top + sy, w: r.right - r.left, h: r.bottom - r.top });
  const alpha = (c) => { const m = c.match(/[\d.]+/g); return !m ? 0 : m.length > 3 ? +m[3] : 1; };
  const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
  const lum = (c) => { const [r, g, b] = rgb(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const isBox = (el) => {
    if (el === document.body || el === document.documentElement) return false;
    if (el.matches('button,[role=button],input,select,textarea')) return true;
    const s = css(el);
    if (s.display === 'inline') return false;
    return alpha(s.backgroundColor) > 0.03 || s.backgroundImage !== 'none' || s.boxShadow !== 'none' ||
      (parseFloat(s.borderLeftWidth) > 0 && parseFloat(s.borderRightWidth) > 0 && alpha(s.borderLeftColor) > 0.03);
  };

  // Is this element really painted at this point (page coordinates)? Geometry alone also finds
  // text in closed menus and behind panels. null means the point is off screen, so nobody can tell.
  const opaque = (e) => alpha(css(e).backgroundColor) > 0.9 || css(e).backgroundImage !== 'none' || e.matches('img,video,canvas');
  const layers = (x, y) => {
    if (x < 1 || x > vw - 1) return null;
    scrollTo({ left: sx, top: Math.max(0, y - innerHeight / 2), behavior: 'instant' });
    const at = y - scrollY;
    const list = at < 0 || at > innerHeight ? null : document.elementsFromPoint(x, at);
    scrollTo({ left: sx, top: sy, behavior: 'instant' });
    return list;
  };
  const painted = (el, x, y) => {
    const list = layers(x, y);
    if (!list) return null;
    for (const e of list) { if (e === el || el.contains(e)) return true; if (opaque(e) && !e.contains(el)) return false; }
    return false;
  };

  const issues = new Map();
  const add = (kind, severity, el, text, r, detail) => {
    const sel = selector(el);
    const key = kind + '|' + sel;
    const old = issues.get(key);
    if (old) { old.count++; return; }
    issues.set(key, { kind, severity, selector: sel, label: label(el), text: (text || '').replace(/\s+/g, ' ').trim().slice(0, 90), rect: pageRect(r), detail: detail || {}, count: 1 });
  };

  // --- text: cut off, spilling out of its box, or off the screen ---
  const pageHidden = /hidden|clip/.test(css(document.documentElement).overflowX) || /hidden|clip/.test(css(document.body).overflowX);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lines = [];
  const texts = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.nodeValue.trim() || !el || el.closest('script,style,noscript,template,svg,select,[data-worstuser-ignore]') || !shown(el)) continue;
    range.selectNodeContents(node);
    const rs = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!rs.length) continue;
    const t = { left: Math.min(...rs.map((r) => r.left)), right: Math.max(...rs.map((r) => r.right)), top: Math.min(...rs.map((r) => r.top)), bottom: Math.max(...rs.map((r) => r.bottom)) };
    const fs = parseFloat(css(el).fontSize);
    const clip = { left: -1e6, right: 1e6, top: -1e6, bottom: 1e6 };
    let floating = false, scrollX_ = false, scrollY_ = false, done = false, srOnly = false, pinned = false;
    let found = null;
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const s = css(a), r = box(a);
      if (s.position === 'fixed' || s.position === 'sticky') pinned = true;
      if (a === document.body) break;
      if (s.display === 'inline' || s.display === 'contents') continue;
      const hx = /hidden|clip/.test(s.overflowX), hy = /hidden|clip/.test(s.overflowY);
      if ((hx || hy) && (r.width <= 2 || r.height <= 2)) { srOnly = true; break; }
      if (/auto|scroll/.test(s.overflowX)) scrollX_ = true;
      if (/auto|scroll/.test(s.overflowY)) scrollY_ = true;
      const ox = Math.max(t.right - r.right, r.left - t.left);
      const oy = Math.max(t.bottom - r.bottom, r.top - t.top);
      if (s.overflowX !== 'visible') { clip.left = Math.max(clip.left, r.left); clip.right = Math.min(clip.right, r.right); }
      if (s.overflowY !== 'visible') { clip.top = Math.max(clip.top, r.top); clip.bottom = Math.min(clip.bottom, r.bottom); }
      if (!done) {
        if (s.textOverflow === 'ellipsis' && hx && ox > 1) { done = true; }              // deliberate
        else if (s.webkitLineClamp && s.webkitLineClamp !== 'none') { done = true; }      // deliberate
        else if ((hx && !scrollX_ && ox > 5) || (hy && !scrollY_ && oy > Math.max(3, fs * 0.35))) {
          found = ['clipped', a, { axis: hx && ox > 5 ? 'x' : 'y', by: Math.round(hx && ox > 5 ? ox : oy) }]; done = true;
        } else if (!floating && isBox(a) && ((!scrollX_ && ox > 5) || (!scrollY_ && oy > Math.max(3, fs * 0.35)))) {
          found = ['spill', a, { axis: ox > 5 ? 'x' : 'y', by: Math.round(ox > 5 ? ox : oy) }]; done = true;
        }
      }
      if (s.position === 'absolute' || s.position === 'fixed') floating = true;
    }
    if (srOnly) continue;
    if (t.left >= vw - 1 || t.right <= 1) continue; // parked beside the screen: a closed drawer, a slide that is not up yet
    if (!found && !done && pageHidden && !scrollX_ && (t.right > vw + 2 || t.left < -2) && t.left < vw * 2 && t.right > -vw) {
      found = ['clipped', el, { axis: 'x', by: Math.round(Math.max(t.right - vw, -t.left)), screen: true }];
    }
    if (found?.[0] === 'spill') {
      // Look at the part that sticks out. If nothing is painted there, nobody sees a problem.
      const b = box(found[1]), side = found[2].axis === 'x';
      const out = side ? rs.find((r) => r.right > b.right + 2 || r.left < b.left - 2) : rs.find((r) => r.bottom > b.bottom + 2 || r.top < b.top - 2);
      if (out) {
        const x = side ? (out.right > b.right ? (Math.max(out.left, b.right) + out.right) / 2 : (out.left + Math.min(out.right, b.left)) / 2) : Math.min(out.left + 6, (out.left + out.right) / 2);
        const inside = side ? (out.right > b.right ? b.right - 3 : b.left + 3) : x;
        const y = (out.top + out.bottom) / 2 + sy;
        const seen = painted(el, x + sx, y);
        if (seen === false) {
          // Hidden outside but visible inside means it is cut off, which is just as bad.
          // (Buttons do not answer for text outside them, so without a clipping parent it is still a spill.)
          const cut = side ? (x > clip.right || x < clip.left) : (out.bottom > clip.bottom || out.top < clip.top);
          if (!painted(el, inside + sx, side ? y : box(found[1]).top + 3 + sy)) found = null;
          else if (cut) found[0] = 'clipped';
        }
      }
    }
    texts.push(node.nodeValue.replace(/\s+/g, ' ').trim());
    if (found) add(found[0], 'error', found[1], node.nodeValue, box(found[1]), found[2]);
    if (!pinned) for (const r of rs) {
      const cut = r.height * 0.22;
      const v = { left: Math.max(r.left, clip.left), right: Math.min(r.right, clip.right), top: Math.max(r.top + cut, clip.top), bottom: Math.min(r.bottom - cut, clip.bottom), el, text: node.nodeValue };
      if (v.right - v.left > 3 && v.bottom - v.top > 3) lines.push(v);
    }

    // --- text that relied on a background picture which never arrived ---
    if (window.__worstuserNoImages) {
      const fg = css(el).color;
      for (let a = el, sawPicture = null; a; a = a.parentElement) {
        const s = css(a);
        if (/url\(/.test(s.backgroundImage)) sawPicture ||= a;
        const solid = alpha(s.backgroundColor) > 0.6 ? s.backgroundColor : a === document.documentElement ? 'rgb(255,255,255)' : null;
        if (/gradient/.test(s.backgroundImage)) break;
        if (solid) {
          if (sawPicture && /^rgb/.test(fg)) {
            const [a1, b1] = [lum(fg), lum(solid)].sort((p, q) => q - p);
            const ratio = (a1 + 0.05) / (b1 + 0.05);
            if (ratio < (window.__wuStrict || 2)) add('unreadable', 'error', el, node.nodeValue, box(el), { ratio: +ratio.toFixed(1), holder: selector(sawPicture) });
          }
          break;
        }
      }
    }
  }

  // --- two texts on top of each other ---
  lines.sort((a, b) => a.top - b.top);
  let overlaps = 0;
  for (let i = 0; i < lines.length && overlaps < 40; i++) {
    for (let j = i + 1; j < lines.length && lines[j].top < lines[i].bottom; j++) {
      const a = lines[i], b = lines[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 4 && h > Math.min(a.bottom - a.top, b.bottom - b.top) * 0.3) {
        const x = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2 + sx, y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2 + sy;
        overlaps++;
        const list = layers(x, y);
        if (!list) continue;
        {
          // Both must be painted here, with nothing solid between them (that would be a popup).
          const ia = list.findIndex((e) => e === a.el || a.el.contains(e)), ib = list.findIndex((e) => e === b.el || b.el.contains(e));
          if (ia < 0 || ib < 0) continue;
          if (list.slice(0, Math.max(ia, ib)).some((e) => opaque(e) && !e.contains(list[Math.max(ia, ib)]))) continue;
        }
        const u = { left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) };
        add('overlap', 'error', b.el, a.text.trim().slice(0, 40) + ' × ' + b.text.trim().slice(0, 40), u, { other: selector(a.el) });
      }
    }
  }

  // --- the whole page slides sideways ---
  const over = document.documentElement.scrollWidth - vw;
  if (over > 1 && !pageHidden) {
    let worst = null, most = 1;
    for (const el of document.body.querySelectorAll('*')) {
      const r = box(el);
      if (!r.width || !r.height) continue;
      const out = Math.max(r.right - vw, -r.left);
      if (out < most - 0.5 || out <= 1 || !shown(el)) continue;
      let held = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (css(a).overflowX !== 'visible') { held = true; break; }
      if (!held) { most = out; worst = el; }
    }
    add('sideways', 'error', worst || document.body, worst ? worst.innerText : '', box(worst || document.body), { by: over });
  }

  // --- pictures ---
  const images = [...document.images].filter((i) => shown(i)).map((i) => ({ selector: selector(i), alt: i.getAttribute('alt'), broken: i.complete && !i.naturalWidth, rect: pageRect(box(i)), label: label(i), named: !!i.closest('a,button')?.innerText.trim() }));

  // --- things that look clickable but are not for keyboards ---
  const interactive = 'a[href],button,input,select,textarea,summary,label,[tabindex],[role=button],[contenteditable]';
  const mouseOnly = [...document.body.querySelectorAll('div,span,li,img,td,tr,a:not([href])')].filter((el) => css(el).cursor === 'pointer' && css(el.parentElement).cursor !== 'pointer' && !el.closest(interactive) && !el.querySelector(interactive) && shown(el) && box(el).width > 8)
    .map((el) => ({ selector: selector(el), label: label(el), text: (el.innerText || '').trim().slice(0, 60), rect: pageRect(box(el)) }));

  const busy = [...document.querySelectorAll('[aria-busy=true],[class*=spinner i],[class*=skeleton i],[class*=loading i]')].filter((el) => shown(el) && box(el).width > 4)
    .map((el) => ({ selector: selector(el), label: label(el), rect: pageRect(box(el)) }));

  // --- links that differ from the text around them by colour alone ---
  const ratioOf = (c1, c2) => { const [p, q] = [lum(c1), lum(c2)].sort((x, y) => y - x); return (p + 0.05) / (q + 0.05); };
  const colorOnly = [];
  for (const a of document.body.querySelectorAll('p a[href],li a[href],dd a[href],td a[href],figcaption a[href]')) {
    const p = a.parentElement, s = css(a), q = css(p);
    const around = [...p.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).join(' ');
    if (around.length < 20 || !a.innerText.trim() || !shown(a) || a.querySelector('img,svg,button') || a.closest('nav')) continue;
    if (/underline/.test(s.textDecorationLine) || parseFloat(s.borderBottomWidth) || alpha(s.backgroundColor) > 0.05 || s.fontWeight !== q.fontWeight || s.fontStyle !== q.fontStyle || s.fontSize !== q.fontSize) continue;
    const ratio = /^rgb/.test(s.color) && /^rgb/.test(q.color) ? ratioOf(s.color, q.color) : 9;
    if (ratio < 3) colorOnly.push({ selector: selector(a), label: label(a), text: a.innerText.trim().slice(0, 80), rect: pageRect(box(a)), ratio: +ratio.toFixed(1) });
  }

  // --- text and the plain colour behind it ---
  const canvas = document.createElement('i');
  canvas.style.cssText = 'position:absolute;background:Canvas;width:0;height:0';
  document.body.append(canvas);
  const paper = getComputedStyle(canvas).backgroundColor;
  canvas.remove();
  const faint = [], palette = [];
  const seenText = new Set();
  for (const { el, text } of lines) {
    if (seenText.has(el)) continue;
    seenText.add(el);
    const fg = css(el).color;
    let bg = null;
    for (let a = el; a; a = a.parentElement) {
      const s = css(a);
      if (s.backgroundImage !== 'none' || +s.opacity < 0.95) { bg = 'unknown'; break; }
      const o = alpha(s.backgroundColor);
      if (o > 0.95) { bg = s.backgroundColor; break; }
      if (o > 0.03) { bg = 'unknown'; break; }
    }
    bg ||= paper;
    if (palette.length < 200) palette.push(fg + bg);
    if (bg === 'unknown' || !/^rgb/.test(fg) || !/^rgb/.test(bg) || alpha(fg) < 0.95) continue;
    const ratio = ratioOf(fg, bg);
    if (ratio < 3) faint.push({ selector: selector(el), label: label(el), text: text.trim().slice(0, 80), rect: pageRect(box(el)), ratio: +ratio.toFixed(1) });
  }

  return { colorOnly, faint, palette: palette.join(), issues: [...issues.values()], texts, images, mouseOnly, busy, height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth, vw, chars: document.body.innerText.trim().length };
}
