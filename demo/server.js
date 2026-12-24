import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const house = {
  stats: [{ label: 'Spent', value: '$2,418' }, { label: 'Shared', value: '$604' }, { label: 'Open', value: '$187' }],
  people: [
    { name: 'Maya Cole', note: 'Rent, water', owes: '64.20', pic: 'a' },
    { name: 'Theo Park', note: 'Groceries', owes: '41.75', pic: 'b' },
    { name: 'Nina Ross', note: 'Internet', owes: '38.00', pic: 'c' },
    { name: 'Omar Diaz', note: 'Heating', owes: '43.05', pic: 'd' },
  ],
};
const part = {
  broken: { photo: '<img class="photo" src="/img/receipt.svg">', add: '<div class="add" onclick="this.textContent=\'Pick a photo\'">New receipt</div>' },
  fixed: { photo: '<img class="photo" src="/img/receipt.svg" width="600" height="400" alt="Grocery receipt on a kitchen table">', add: '<button class="add" type="button">New receipt</button>' },
};

/** Serve the demo app. Resolves to { url, close }. */
export async function serveDemo(variant = 'broken', port = 0) {
  const server = http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    try {
      if (path === '/api/house') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(house));
      if (path === '/') {
        const html = (await readFile(join(root, 'index.html'), 'utf8')).replaceAll('{{variant}}', variant).replace('{{photo}}', part[variant].photo).replace('{{add}}', part[variant].add);
        return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
      }
      const file = normalize(join(root, path));
      if (!file.startsWith(root) || !types[extname(file)]) throw 0;
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] }).end(data);
    } catch { res.writeHead(404).end('Not found'); }
  });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}
