import { launch } from './run.js';

const LEAVE = /log-?out|sign-?out|delete|remove|unsubscribe|cancel/i; // never follow links that might do something
const FILE = /\.(pdf|zip|png|jpe?g|gif|svg|webp|mp4|mp3|xml|json|csv|dmg|exe|ics)$/i;

/** The start page plus the same-site pages it links to, nearest first. */
export async function findPages(url, limit, opts = {}) {
  const browser = await launch();
  try {
    const context = await browser.newContext({ storageState: opts.storageState, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    const clean = (u) => { const x = new URL(u); x.hash = ''; return x.href; };
    const pages = [clean(url)], shapes = new Set();
    const shape = (u) => new URL(u).pathname.replace(/\d+/g, '#'); // /post/1 and /post/2 are the same page
    shapes.add(shape(url));
    for (let k = 0; k < pages.length && pages.length < limit; k++) {
      await page.goto(pages[k], { waitUntil: 'load', timeout: opts.timeout || 30000 }).catch(() => {});
      await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
      if (k === 0 && new URL(page.url()).origin !== new URL(pages[0]).origin) pages[0] = clean(page.url());
      const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => [a.href, a.innerText])).catch(() => []);
      for (const [href, text] of links) {
        if (pages.length >= limit) break;
        let u; try { u = new URL(href); } catch { continue; }
        if (u.origin !== new URL(pages[0]).origin || !/^https?:$/.test(u.protocol) || LEAVE.test(u.pathname + u.search + text) || FILE.test(u.pathname) || shapes.has(shape(u.href))) continue;
        shapes.add(shape(u.href));
        pages.push(clean(u.href));
      }
    }
    return pages;
  } finally { await browser.close(); }
}
