import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { run } from './run.js';
import { personas } from './personas.js';
import { toHtml } from './report.js';
import { toMarkdown } from './markdown.js';
import { toGif } from './gif.js';

const HELP = `
  worstuser <url>            send ten difficult visitors to a page
  worstuser demo [--fixed]   try it on the built-in demo app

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
    options: { only: { type: 'string' }, skip: { type: 'string' }, out: { type: 'string', default: 'worstuser-report' }, viewport: { type: 'string' }, 'wait-for': { type: 'string' }, 'storage-state': { type: 'string' }, ignore: { type: 'string', multiple: true }, config: { type: 'string' }, ci: { type: 'boolean' }, json: { type: 'boolean' }, 'no-gif': { type: 'boolean' }, open: { type: 'boolean' }, list: { type: 'boolean' }, fixed: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } },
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

  let demo, url = positionals[0];
  if (url === 'demo') { const { serveDemo } = await import('../demo/server.js'); demo = await serveDemo(o.fixed ? 'fixed' : 'broken'); url = demo.url; }
  else if (/^\d+$/.test(url)) url = `http://localhost:${url}`;
  else if (!/^(https?|file):/.test(url)) url = (/^(localhost|127\.|\[::1\])/.test(url) ? 'http://' : 'https://') + url;

  try {
    say(`\n  ${bold('worstuser')} ${dim(url)}\n`);
    const result = await run(url, {
      only: list(o.only), skip: list(o.skip) || [], ignore: o.ignore || [], extra, waitFor: o['wait-for'], storageState: o['storage-state'],
      viewport: size ? { width: +size[1], height: +size[2] } : null,
      onVisitor: (v) => say(`  ${{ left: red('✗ left   '), annoyed: yellow('~ annoyed'), happy: green('✓ stayed '), skipped: dim('- skipped') }[v.mood]}  ${v.name.padEnd(17)} ${v.issues[0] ? v.issues[0].title + dim(v.issues.length > 1 ? ` and ${v.issues.length - 1} more` : '') : dim(v.skipped || '')}`),
    });
    if (demo) result.url = o.fixed ? 'demo app (fixed)' : 'demo app';
    const dir = resolve(o.out);
    await mkdir(dir, { recursive: true });
    const gif = !o['no-gif'] && result.summary.came ? await toGif(result) : null;
    if (gif) await writeFile(join(dir, 'worstuser.gif'), gif);
    await writeFile(join(dir, 'index.html'), await toHtml(result));
    await writeFile(join(dir, 'fixes.md'), toMarkdown(result));
    const slim = { ...result, visitors: result.visitors.map(({ before, after, ...v }) => v) };
    await writeFile(join(dir, 'result.json'), JSON.stringify(slim, null, 2));
    const s = result.summary;
    if (o.json) console.log(JSON.stringify(slim, null, 2));
    say(`\n  ${bold(`${s.stayed} of ${s.came} stayed.`)} ${s.problems} new ${s.problems === 1 ? 'problem' : 'problems'}${result.already.length ? `, plus ${result.already.length} that were there before anyone came` : ''}.\n\n  Report   ${join(dir, 'index.html')}\n  For AI   ${join(dir, 'fixes.md')}${gif ? `\n  Share    ${join(dir, 'worstuser.gif')}` : ''}\n`);
    if (o.open) spawn({ darwin: 'open', win32: 'explorer' }[process.platform] || 'xdg-open', [join(dir, 'index.html')], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
    if (o.ci && s.left) process.exitCode = 1;
  } finally { await demo?.close(); }
}
