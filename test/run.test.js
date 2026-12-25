import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, toHtml, toMarkdown, findPages, personas, toBadge, toComment, walk } from '../src/index.js';
import { KINDS, COMPLAINTS } from '../src/issues.js';
import { serveDemo } from '../demo/server.js';

const css = 'body{margin:20px;font:16px/1.4 sans-serif}';
const routes = {};
const server = http.createServer((q, s) => {
  const r = routes[new URL(q.url, 'http://x').pathname];
  if (!r) return s.writeHead(404).end();
  s.writeHead(200, { 'content-type': r.type || 'text/html; charset=utf-8' }).end(r.body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
test.after(() => { server.closeAllConnections(); server.close(); });
const base = `http://127.0.0.1:${server.address().port}`;
let n = 0;
/** Visit one page with one persona and return the kinds of findings. */
async function visit(id, html, opts = {}) {
  const path = `/p${n++}`;
  routes[path] = { body: `<!doctype html><html lang="en"><title>t</title><style>${css}</style><body>${html}` };
  const r = await run(base + path, { only: [id], ...opts });
  const v = r.visitors[0];
  return { ...v, kinds: v.issues.map((i) => i.kind), result: r };
}

test('klaus: fixed-width name is cut, flexible one is not', async () => {
  assert.deepEqual((await visit('klaus', '<div style="width:120px;overflow:hidden;white-space:nowrap">Maya Cole</div>')).kinds, ['clipped']);
  assert.equal((await visit('klaus', '<div style="min-width:120px">Maya Cole</div>')).mood, 'happy');
});
test('klaus: ellipsis and scroll areas are deliberate', async () => {
  assert.equal((await visit('klaus', '<div style="width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Maya Cole</div><div style="width:120px;overflow:auto;white-space:nowrap">Theo Park</div>')).mood, 'happy');
});
test('klaus: the same mistake in a list is one finding', async () => {
  const v = await visit('klaus', '<ul>' + '<li><button style="width:80px;white-space:nowrap">Save</button></li>'.repeat(5) + '</ul>');
  assert.deepEqual(v.kinds, ['spill']);
  assert.equal(v.issues[0].count, 5);
});
test('code, mail and URLs are not translated', async () => {
  const v = await visit('klaus', '<div style="width:170px;overflow:hidden;white-space:nowrap"><code>npm install it</code></div><div style="width:150px;overflow:hidden;white-space:nowrap">me@mail.example</div>');
  assert.equal(v.mood, 'happy');
});
test('problems that were already there are kept apart', async () => {
  const v = await visit('kim', '<a href="#a">Link</a><div style="width:20px;overflow:hidden;white-space:nowrap">Already cut off</div>');
  assert.equal(v.mood, 'happy');
  assert.equal(v.result.already[0].kind, 'clipped');
});
test('fatima: absolute left + right columns collide', async () => {
  const row = (s) => `<div style="position:relative;height:40px;width:300px">${s}</div>`;
  const v = await visit('fatima', row('<span style="position:absolute;left:0;width:200px">Rent money</span><span style="position:absolute;left:150px">Paid today</span>'));
  assert.ok(v.kinds.includes('overlap'));
  assert.equal((await visit('fatima', '<div style="display:flex;gap:12px"><span>Rent money</span><span>Paid today</span></div>')).mood, 'happy');
});
test('rose: fixed height fails, min-height is fine', async () => {
  const box = (p) => `<div style="${p}:60px;width:300px;border:1px solid #888">Rent went out on the first and four people still need to settle up.</div>`;
  assert.deepEqual((await visit('rose', box('height'))).kinds, ['spill']);
  assert.equal((await visit('rose', box('min-height'))).mood, 'happy');
});
test('pete: wide element slides the page, wide table in a scroller does not', async () => {
  const v = await visit('pete', '<div style="width:345px;background:#ddd">Wide</div>');
  assert.deepEqual(v.kinds, ['sideways']);
  assert.equal((await visit('pete', '<div style="overflow-x:auto"><table style="width:700px"><tr><td>Wide</table></div>')).mood, 'happy');
});
test('nora and sam: list without states fails, list with states is fine', async () => {
  routes['/items'] = { type: 'application/json', body: JSON.stringify({ items: ['First item', 'Second item'] }) };
  const page = (empty, fail) => `<h1>Your items</h1><ul id="l"></ul><script>fetch('/items').then(r=>r.json()).then(d=>{l.innerHTML=d.items.map(i=>'<li>'+i).join('')||${JSON.stringify(empty)}}).catch(()=>{l.innerHTML=${JSON.stringify(fail)}})</script>`;
  assert.deepEqual((await visit('nora', page('', ''))).kinds, ['no-empty-state']);
  assert.deepEqual((await visit('sam', page('', ''))).kinds, ['silent-failure']);
  const good = page('Nothing here yet. Add your first item.', 'We could not load your items. Try again.');
  assert.equal((await visit('nora', good)).mood, 'happy');
  assert.equal((await visit('sam', good)).mood, 'happy');
  assert.equal((await visit('nora', '<p>Static page')).mood, 'skipped');
});
test('dan: headline on a missing picture', async () => {
  routes['/x.svg'] = { type: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200"/></svg>' };
  const hero = (bg) => `<div style="background:${bg} url(/x.svg);color:#fff;padding:40px">Big headline</div>`;
  assert.deepEqual((await visit('dan', hero(''))).kinds, ['unreadable']);
  assert.equal((await visit('dan', hero('#123'))).mood, 'happy');
  assert.deepEqual((await visit('dan', '<img src="/x.svg">')).kinds, ['image-unnamed']);
  assert.equal((await visit('dan', '<img src="/x.svg" alt="" width="400" height="200">')).mood, 'happy');
});
test('max: figures grow, years and dates do not', async () => {
  assert.equal((await visit('max', '<div style="width:70px;overflow:hidden;white-space:nowrap;border:1px solid">$42.10</div>')).kinds[0], 'clipped');
  assert.equal((await visit('max', '<div style="width:70px;overflow:hidden;white-space:nowrap">2026</div>')).mood, 'skipped');
});
test('kim: focus ring and fake buttons', async () => {
  assert.deepEqual((await visit('kim', '<style>*{outline:none!important}</style><a href="#a">One</a> <a href="#b">Two</a>')).kinds, ['no-focus']);
  assert.deepEqual((await visit('kim', '<div style="cursor:pointer" onclick="1">Open menu</div>')).kinds, ['mouse-only']);
  assert.equal((await visit('kim', '<a href="#a">One</a> <button>Two</button>')).mood, 'happy');
});
test('your own visitor', async () => {
  const extra = [{ id: 'zed', name: 'Zed <b>', trait: 'test', mutate: () => { document.body.append('changed'); }, check: () => (document.body.innerText.includes('changed') ? [{ message: 'it changed' }] : []) }];
  const v = await visit('zed', '<p>Hello', { extra });
  assert.deepEqual(v.kinds, ['custom']);
  const html = await toHtml(v.result);
  assert.ok(!html.includes('Zed <b>') || html.split('<script type="text/plain"')[0].includes('Zed &lt;b&gt;'));
  assert.ok(!html.split('<script type="text/plain"')[0].includes('Zed <b>'));
});
test('page content cannot break out of the report', async () => {
  const v = await visit('klaus', '<div title="x" id="a" class="b" style="width:60px;overflow:hidden;white-space:nowrap">&lt;/script&gt;&lt;img src=x onerror=alert(1)&gt; hello there friend</div>');
  const html = await toHtml(v.result);
  assert.equal(html.split('</script>').length - 1, 2);
  assert.ok(!/<img src=x/.test(html.replace(/<script type="text\/plain"[\s\S]*?<\/script>/, '')));
});
test('every kind has wording, a fix and a complaint', () => {
  for (const k of Object.keys(KINDS)) assert.ok(KINDS[k].title && KINDS[k].say && COMPLAINTS[k], k);
});
test('demo: everybody leaves the broken app and stays in the fixed one', async () => {
  for (const [variant, stayed] of [['broken', 0], ['fixed', 14]]) {
    const demo = await serveDemo(variant);
    try {
      const r = await run(demo.url);
      assert.equal(r.summary.stayed, stayed, toMarkdown(r));
      assert.equal(r.summary.came, 14);
      if (variant === 'fixed') assert.equal(r.summary.problems + r.already.length, 0, toMarkdown(r));
    } finally { await demo.close(); }
  }
});
test('command line: files and exit codes', async () => {
  const bin = fileURLToPath(new URL('../bin/worstuser.js', import.meta.url));
  const cwd = await mkdtemp(join(tmpdir(), 'wu-'));
  const cli = (...a) => new Promise((r) => execFile(process.execPath, [bin, ...a], { cwd }, (e, out, err) => r({ code: e?.code ?? 0, out, err })));
  assert.equal((await cli('demo', '--only', 'pete', '--ci')).code, 1);
  assert.match(await readFile(join(cwd, 'worstuser-report/fixes.md'), 'utf8'), /Pocket Pete/);
  assert.equal((await readFile(join(cwd, 'worstuser-report/worstuser.gif'))).subarray(0, 4).toString(), 'GIF8');
  assert.equal((await cli('demo', '--fixed', '--only', 'pete', '--ci', '--no-gif')).code, 0);
  assert.equal((await cli('demo', '--only', 'nobody')).code, 2);
  assert.equal((await cli('http://127.0.0.1:1/')).code, 2);
  assert.equal(JSON.parse((await cli('demo', '--only', 'pete', '--json', '--no-gif')).out).summary.left, 1);
  await writeFile(join(cwd, 'worstuser.config.js'), 'export default { personas: [{ id: "zed", name: "Zed", trait: "config", mutate: () => {} }] }');
  await writeFile(join(cwd, 'package.json'), '{"type":"module"}');
  assert.match((await cli('demo', '--only', 'zed', '--no-gif')).out, /Zed/);
});
test('closed menus and popups are not overlaps', async () => {
  const menu = '<div style="position:relative;width:0;height:0;overflow:hidden"><p style="position:absolute;width:300px;margin:0">Hidden menu entry</p></div><p style="margin:0">Visible paragraph here</p>';
  assert.equal((await visit('klaus', menu)).mood, 'happy');
  const popup = '<p style="margin:0">Visible paragraph here</p><div style="position:absolute;top:18px;left:20px;background:#fff;border:1px solid">A panel on top of it</div>';
  assert.ok(!(await visit('klaus', popup)).kinds.includes('overlap'));
});
test('breaking points are measured', async () => {
  const rose = await visit('rose', '<div style="height:60px;width:300px;border:1px solid">Rent went out on the first and four people still need to settle up.</div>');
  assert.match(rose.limit.text, /until text is at 1\d\d%/);
  const pete = await visit('pete', '<div style="width:330px;background:#ddd">Wide</div>');
  assert.match(pete.limit.text, /Holds down to 3[45]\d px/);
  const klaus = await visit('klaus', '<div style="width:120px;overflow:hidden;white-space:nowrap">Maya Cole</div>');
  assert.ok(klaus.issues[0].room.fits > 8 && klaus.issues[0].room.fits < 25);
});
test('a proven fix solves it and leaves the page alone', async () => {
  const v = await visit('klaus', '<button style="width:110px;height:36px;white-space:nowrap">Save</button>');
  assert.match(v.issues[0].proof.css, /min-width/);
  assert.equal(v.result.patch.stayed, 1);
  assert.ok(v.result.patch.change < 0.001);
  const again = await run(v.result.url, { only: ['klaus'], explore: false, patch: v.result.patch.css });
  assert.equal(again.summary.stayed, 1);
  assert.equal((await visit('klaus', '<button style="width:110px;white-space:nowrap">Save</button>', { explore: false })).result.patch, null);
});
test('visitors who need different things from one element get one answer', async () => {
  const demo = await serveDemo('broken');
  try {
    const r = await run(demo.url, { only: ['klaus', 'rose'] });
    assert.deepEqual([r.patch.stayed, r.patch.lost.length], [2, 0], r.patch.css);
  } finally { await demo.close(); }
});
test('click opens a dialog before testing', async () => {
  const html = '<button id="b" onclick="d.hidden=false">Open</button><div id="d" hidden style="width:120px;overflow:hidden;white-space:nowrap">Maya Cole</div>';
  assert.equal((await visit('klaus', html)).mood, 'happy');
  assert.deepEqual((await visit('klaus', html, { click: ['#b'] })).kinds, ['clipped']);
});
test('crawl stays on the site, skips logout, files and look-alikes', async () => {
  for (const p of ['/c', '/c/a', '/c/post/1', '/c/post/2']) routes[p] = { body: `<a href="/c/a">A</a><a href="/logout">Log out</a><a href="/c/x.pdf">PDF</a><a href="https://example.com/">Out</a><a href="/c/post/1">1</a><a href="/c/post/2">2</a>` };
  assert.deepEqual((await findPages(base + '/c', 10)).map((u) => new URL(u).pathname), ['/c', '/c/a', '/c/post/1']);
});
test('page numbers stay page numbers, closed drawers stay closed', async () => {
  const pager = '<ul style="display:flex;list-style:none;padding:0">' + [1, 2, 3, 4].map((n) => `<li style="width:40px;border:1px solid"><a href="#">${n}</a></li>`).join('') + '</ul>';
  assert.equal((await visit('max', pager)).mood, 'skipped');
  assert.equal((await visit('klaus', '<p>Hello there, this is a page.</p><div style="position:fixed;right:-260px;top:0;width:250px;height:40px;background:#eee">Company navigation menu entries</div>')).mood, 'happy');
});
test('iris: links by colour alone', async () => {
  const p = (s) => `<style>a{color:#444;text-decoration:none;${s}}</style><p style="color:#333">Missing one? Ask in the <a href="#">house chat</a> and someone will help.</p>`;
  const bad = await visit('iris', p(''));
  assert.deepEqual(bad.kinds, ['color-only']);
  assert.match(bad.issues[0].proof.css, /underline/);
  assert.equal((await visit('iris', p('text-decoration:underline'))).mood, 'happy');
  assert.equal((await visit('iris', p('font-weight:700'))).mood, 'happy');
});
test('sofia: late content must not push the page', async () => {
  routes['/pic.svg'] = { type: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200"/></svg>' };
  assert.deepEqual((await visit('sofia', '<img src="/pic.svg" alt=""><p>Read me now</p>')).kinds, ['jump']);
  assert.equal((await visit('sofia', '<img src="/pic.svg" alt="" width="300" height="200"><p>Read me now</p>')).mood, 'happy');
  assert.equal((await visit('sofia', '<p>Read me now')).mood, 'skipped');
});
test('noah: half a dark theme', async () => {
  const p = (dark) => `<style>body{background:#fff;color:#222}@media(prefers-color-scheme:dark){body{${dark}}}</style><p>Good evening</p>`;
  assert.deepEqual((await visit('noah', p('background:#111'))).kinds, ['low-contrast']);
  assert.equal((await visit('noah', p('background:#111;color:#eee'))).mood, 'happy');
  assert.equal((await visit('noah', '<p>Good evening')).mood, 'skipped');
});
test('tomas: an app that dies when a translator touched it', async () => {
  const app = `<p id="p">Saved items here</p><button id="b">Refresh list</button><script>const t=p.firstChild;b.onclick=()=>{p.removeChild(t)}</script>`;
  assert.deepEqual((await visit('tomas', app, { click: ['#b'] })).kinds.filter((k) => k === 'crash'), ['crash']);
  assert.equal((await visit('tomas', '<p>Saved items here</p>')).mood, 'happy');
});
const byId = (id) => personas.find((p) => p.id === id);
test('walk: stuck for rose, fine for kim, fine for everybody once fixed', async () => {
  const steps = ['click Settle up', 'click Pay now', 'see All settled'];
  const broken = await serveDemo('broken'), fixed = await serveDemo('fixed');
  try {
    const rose = await walk(broken.url, byId('rose'), steps);
    assert.equal(rose.stuck.step, 'click Pay now');
    assert.match(rose.stuck.why, /cut off by div\.pay/);
    assert.equal((await walk(broken.url, byId('kim'), steps)).stuck, null);
    for (const id of ['rose', 'fatima', 'tomas']) assert.equal((await walk(fixed.url, byId(id), steps)).stuck, null, id);
  } finally { await broken.close(); await fixed.close(); }
});
test('walk: forms, fake buttons for kim, unknown steps', async () => {
  routes['/form'] = { body: `<!doctype html><title>f</title><style>${css}</style><label>Email <input id="e"></label><div style="cursor:pointer" onclick="o.textContent='Thanks '+e.value">Send it</div><p id="o"></p>` };
  const steps = ['type Email = a = b', 'click Send it', 'see Thanks a = b'];
  assert.equal((await walk(base + '/form', byId('klaus'), steps)).stuck, null);
  const kim = await walk(base + '/form', byId('kim'), steps);
  assert.equal(kim.stuck.step, 'click Send it');
  assert.match(kim.stuck.why, /Tab/);
  await assert.rejects(walk(base + '/form', byId('rose'), ['click Nothing here']), /normal page either/);
  await assert.rejects(walk(base + '/form', byId('rose'), ['jump around']), /do not understand/);
});
test('badge and pull request comment', async () => {
  const v = await visit('klaus', '<div class="x|y" style="width:120px;overflow:hidden;white-space:nowrap">Maya Cole</div>');
  assert.match(toBadge(v.result.summary), /0\/1 stayed/);
  v.result.visitors[0].issues[0].selector = 'div<img src=x>|@someone';
  const md = toComment(v.result, 'https://example.com/run');
  assert.ok(md.startsWith('<!-- worstuser -->'));
  assert.ok(!md.includes('<img src=x>') && !md.includes('@someone'));
  assert.equal(md.split('\n').find((l) => l.includes('Klaus')).match(/(?<!\\)\|/g).length, 4);
});
test('comment.sh updates its own comment instead of adding another', { skip: process.platform === 'win32' }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wu-gh-'));
  await writeFile(join(dir, 'c.md'), '<!-- worstuser -->');
  const sh = fileURLToPath(new URL('../scripts/comment.sh', import.meta.url));
  for (const [id, verb] of [['', 'POST'], ['77', 'PATCH']]) {
    await writeFile(join(dir, 'gh'), `#!/bin/sh\ncase "$*" in *--paginate*) echo "${id}";; *) echo "$*" > "${dir}/called";; esac\n`, { mode: 0o755 });
    await new Promise((r) => execFile('bash', [sh, join(dir, 'c.md')], { env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, GITHUB_REPOSITORY: 'a/b', PR: '5' } }, r));
    const called = await readFile(join(dir, 'called'), 'utf8');
    assert.ok(called.includes(`-X ${verb}`) && called.includes(id ? 'comments/77' : 'issues/5/comments'), called);
  }
});
test('the extension ships the same code as the command line', async () => {
  for (const f of ['inpage', 'words', 'personas', 'avatars', 'issues', 'live']) assert.equal(await readFile(new URL(`../extension/lib/${f}.js`, import.meta.url), 'utf8'), await readFile(new URL(`../src/${f}.js`, import.meta.url), 'utf8'), `${f}.js differs, run: npm run docs`);
});

test('the plugin runs the version that this repository is', async () => {
  const fs = await import('node:fs');
  const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  assert.equal(JSON.parse(read('plugin/.claude-plugin/plugin.json')).version, version);
  for (const s of ['worstuser', 'worstuser-walk']) {
    const calls = read(`plugin/skills/${s}/SKILL.md`).match(/npx --yes \S+/g);
    assert.ok(calls.length);
    for (const c of calls) assert.equal(c, `npx --yes worstuser@${version}`);
  }
});
