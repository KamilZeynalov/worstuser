import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { run } from './run.js';
import { personas } from './personas.js';
import { toHtml, toSiteHtml, sinceText } from './report.js';
import { findPages } from './crawl.js';
import { toMarkdown } from './markdown.js';
import { toGif } from './gif.js';
import { toBadge, toComment } from './badge.js';
import { walk, saveWalk } from './walk.js';

const HELP = `
  worstuser <url>            send fourteen difficult visitors to a page
  worstuser demo [--fixed]   try it on the built-in demo app

  worstuser walk <url> --as rose --do "click Buy now" --do "type Email = a@b.example"
                             do a task as one visitor (steps: click, type, press, see)

  --crawl 10            follow links and visit up to 10 pages of the site
  --click <css>         click this first, to test an open menu or dialog (repeatable)
  --fast                only find problems, skip breaking points and tested fixes

  --only klaus,kim      invite only these visitors
  --skip dan            leave these out
  --out <dir>           where the report goes (default: worstuser-report)
  --viewport 1440x900   use one screen size for everybody
  --wait-for <css>      wait for this element before testing
  --storage-state <f>   Playwright login state, for pages behind a login
  --ignore <text>       skip findings whose selector contains this (repeatable)
  --config <file>       your own visitors (default: worstuser.config.js if present)
  --ci                  exit with code 1 when anyone leaves
  --json                print the result as JSON
  --no-gif              skip the shareable GIF
  --open                open the report when done
  --list                who is coming?

  Exit codes: 0 done, 1 someone left (with --ci), 2 could not run.
`;

export async function main(argv) {
  const { values: o, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: { as: { type: 'string' }, do: { type: 'string', multiple: true }, crawl: { type: 'string' }, click: { type: 'string', multiple: true }, fast: { type: 'boolean' }, only: { type: 'string' }, skip: { type: 'string' }, out: { type: 'string', default: 'worstuser-report' }, viewport: { type: 'string' }, 'wait-for': { type: 'string' }, 'storage-state': { type: 'string' }, ignore: { type: 'string', multiple: true }, config: { type: 'string' }, ci: { type: 'boolean' }, json: { type: 'boolean' }, 'no-gif': { type: 'boolean' }, open: { type: 'boolean' }, list: { type: 'boolean' }, fixed: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } },
  });
  const tty = process.stdout.isTTY && !process.env.NO_COLOR;
  const paint = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s);
  const red = paint(31), yellow = paint(33), green = paint(32), dim = paint(2), bold = paint(1);
  const say = o.json ? () => {} : (s) => console.log(s);

  if (o.version) { const { default: p } = await import('../package.json', { with: { type: 'json' } }); return console.log(p.version); }
  if (o.list) return personas.forEach((p) => console.log(`  ${p.id.padEnd(8)} ${p.name}, ${p.trait}`));
  if (o.help || !positionals.length) return console.log(HELP);

  const extra = [];
  const file = resolve(o.config || 'worstuser.config.js');
  if (existsSync(file)) extra.push(...((await import(pathToFileURL(file))).default?.personas || []));
  else if (o.config) throw new Error(`No config at ${file}`);

  const list = (s) => s?.split(',').map((x) => x.trim()).filter(Boolean);
  const everyone = [...personas, ...extra].map((p) => p.id);
  for (const id of [...(list(o.only) || []), ...(list(o.skip) || [])]) if (!everyone.includes(id)) throw new Error(`Nobody here is called "${id}". Known: ${everyone.join(', ')}`);
  const size = o.viewport?.match(/^(\d{2,4})x(\d{2,4})$/);
  if (o.viewport && !size) throw new Error('--viewport looks like 1280x800');

  const walking = positionals[0] === 'walk';
  if (walking) positionals.shift();
  if (walking && !positionals.length) throw new Error('walk needs a page: worstuser walk <url> --as rose --do "click Buy now"');
  let demo, url = positionals[0];
  if (url === 'demo') { const { serveDemo } = await import('../demo/server.js'); demo = await serveDemo(o.fixed ? 'fixed' : 'broken'); url = demo.url; }
  else if (/^\d+$/.test(url)) url = `http://localhost:${url}`;
  else if (!/^(https?|file):/.test(url)) url = (/^(localhost|127\.|\[::1\])/.test(url) ? 'http://' : 'https://') + url;

  if (walking) {
    const who = (list(o.as) || []).map((id) => [...personas, ...extra].find((p) => p.id === id) || id);
    try {
      if (!who.length || who.some((p) => typeof p === 'string')) throw new Error(`--as needs a visitor: ${everyone.join(', ')}`);
      let stuck = 0;
      const all = [];
      for (const p of who) {
        const dir = resolve(o.out === 'worstuser-report' ? 'worstuser-walk' : o.out, who.length > 1 ? p.id : '.');
        const r = await walk(url, p, o.do || [], { storageState: o['storage-state'], waitFor: o['wait-for'], ...(size ? { viewport: { width: +size[1], height: +size[2] } } : {}) });
        await saveWalk(r, dir);
        all.push({ ...r, log: r.log.map(({ you, them, ...s }) => s) });
        say(`\n  ${bold(p.name)} ${dim(p.trait)}\n`);
        for (const [k, s] of r.log.entries()) {
          say(`  ${s.ok ? green('✓') : red('✗')} ${s.step}${s.why ? red(`  ${s.why}`) : ''}  ${dim(`${k}-${p.id}.png`)}`);
          for (const i of s.problems) say(dim(`      ${i.title}: ${i.selector}${i.count > 1 ? ` ×${i.count}` : ''}`));
        }
        say(`\n  ${r.stuck ? bold(`Stuck. "${r.stuck.step}" works for you and not for ${p.name}.`) : bold('Got to the end.')}\n  Pictures and notes: ${dir}`);
        if (r.stuck) stuck++;
      }
      if (o.json) console.log(JSON.stringify(all, null, 2));
      else say(`\n  On the page now:\n${all[0].names.split('\n').map((l) => '    ' + l).join('\n')}\n`);
      if (stuck) process.exitCode = 1;
    } catch (e) { if (e.names) console.error(`\n${e.names}`); throw e; } finally { await demo?.close(); }
    return;
  }

  const pages = o.crawl === undefined ? 1 : +o.crawl;
  if (!Number.isInteger(pages) || pages < 1 || pages > 200) { await demo?.close(); throw new Error('--crawl takes a number of pages, 1 to 200'); }
  const root = resolve(o.out);
  const options = {
    only: list(o.only), skip: list(o.skip) || [], ignore: o.ignore || [], click: o.click || [], explore: !o.fast, extra, waitFor: o['wait-for'], storageState: o['storage-state'],
    viewport: size ? { width: +size[1], height: +size[2] } : null,
  };
  const slim = (r) => ({ ...r, visitors: r.visitors.map(({ before, after, ...v }) => v) });
  const read = async (f) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return null; } };

  /** Write one page's report and compare it with the one it replaces. */
  const save = async (result, dir) => {
    await mkdir(dir, { recursive: true });
    const last = await read(join(dir, 'result.json'));
    if (last?.url === result.url && Array.isArray(last.visitors)) {
      const was = Object.fromEntries(last.visitors.map((v) => [v.id, v.mood]));
      const both = result.visitors.filter((v) => was[v.id] && was[v.id] !== 'skipped' && v.mood !== 'skipped');
      result.since = { back: both.filter((v) => was[v.id] === 'left' && v.mood !== 'left').map((v) => v.name), left: both.filter((v) => was[v.id] !== 'left' && v.mood === 'left').map((v) => v.name) };
    }
    await writeFile(join(dir, 'index.html'), await toHtml(result));
    await writeFile(join(dir, 'fixes.md'), toMarkdown(result));
    await writeFile(join(dir, 'patch.css'), result.patch ? result.patch.css + '\n' : '/* No tested CSS fix this time. */\n');
    await writeFile(join(dir, 'result.json'), JSON.stringify(slim(result), null, 2));
    await writeFile(join(dir, 'badge.svg'), toBadge(result.summary));
    await writeFile(join(dir, 'comment.md'), toComment(result, process.env.WORSTUSER_REPORT_URL));
  };
  const share = async (result) => {
    if (o['no-gif'] || !result.summary.came) return false;
    await writeFile(join(root, 'worstuser.gif'), await toGif(result));
    return true;
  };
  const files = (gif, patch) => `\n  Report   ${join(root, 'index.html')}\n  For AI   ${join(root, 'fixes.md')}${patch ? `\n  Patch    ${join(root, 'patch.css')}` : ''}${gif ? `\n  Share    ${join(root, 'worstuser.gif')}` : ''}\n`;

  try {
    say(`\n  ${bold('worstuser')} ${dim(demo ? 'demo app' : url)}\n`);
    let left = 0;
    if (pages > 1) {
      const urls = await findPages(url, pages, options);
      const results = [];
      for (const [k, u] of urls.entries()) {
        try {
          const r = await run(u, options);
          const dir = `pages/${String(k + 1).padStart(2, '0')}-${(new URL(u).pathname.replace(/\.\w+$/, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'home').slice(0, 40)}`;
          await save(r, join(root, dir));
          results.push({ r, dir });
          const gone = r.visitors.filter((v) => v.mood === 'left').map((v) => v.name);
          say(`  ${gone.length ? red('✗') : green('✓')} ${new URL(u).pathname.padEnd(28)} ${r.summary.stayed} of ${r.summary.came} stayed${gone.length ? dim(`  without ${gone.join(', ')}`) : ''}`);
        } catch (e) { say(`  ${dim('-')} ${new URL(u).pathname.padEnd(28)} ${dim(e.message.split('\n')[0])}`); }
      }
      if (!results.length) throw new Error('None of the pages could be opened.');
      left = results.reduce((n, { r }) => n + r.summary.left, 0);
      await writeFile(join(root, 'index.html'), await toSiteHtml(results));
      await writeFile(join(root, 'fixes.md'), results.map(({ r }) => toMarkdown(r)).join('\n---\n\n'));
      await writeFile(join(root, 'result.json'), JSON.stringify({ pages: results.map(({ r, dir }) => ({ dir, ...slim(r) })) }, null, 2));
      const gif = await share([...results].sort((a, b) => b.r.summary.left - a.r.summary.left)[0].r);
      if (o.json) console.log(JSON.stringify({ pages: results.map(({ r, dir }) => ({ dir, ...slim(r) })) }, null, 2));
      say(`\n  ${bold(`${results.filter(({ r }) => !r.summary.left).length} of ${results.length} pages kept everybody.`)}\n${files(gif)}`);
    } else {
      const result = await run(url, {
        ...options,
        onVisitor: (v) => say(`  ${{ left: red('✗ left   '), annoyed: yellow('~ annoyed'), happy: green('✓ stayed '), skipped: dim('- skipped') }[v.mood]}  ${v.name.padEnd(17)} ${v.issues[0] ? v.issues[0].title + dim(`${v.issues.length > 1 ? ` and ${v.issues.length - 1} more` : ''}${v.limit ? `. ${v.limit.text}` : ''}`) : dim(v.skipped || v.limit?.text || '')}`),
      });
      if (demo) result.url = o.fixed ? 'demo app (fixed)' : 'demo app';
      await save(result, root);
      const gif = await share(result);
      const s = result.summary, p = result.patch;
      left = s.left;
      if (o.json) console.log(JSON.stringify(slim(result), null, 2));
      say(`\n  ${bold(`${s.stayed} of ${s.came} stayed.`)} ${s.problems} new ${s.problems === 1 ? 'problem' : 'problems'}${result.already.length ? `, plus ${result.already.length} that were there before anyone came` : ''}.${result.since ? `\n  ${sinceText(result.since)}` : ''}${p?.back.length ? `\n  ${green(`patch.css brings ${p.back.length} back`)}, tested on the page: ${p.stayed} of ${p.came} would stay.` : ''}\n${files(gif, p)}`);
    }
    if (o.open) spawn({ darwin: 'open', win32: 'explorer' }[process.platform] || 'xdg-open', [join(root, 'index.html')], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
    if (o.ci && left) process.exitCode = 1;
  } finally { await demo?.close(); }
}
