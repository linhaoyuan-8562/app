import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const dist = resolve('dist');
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};
let upgrade = false;

createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1:4173').pathname;
  if (pathname === '/upgrade-fixture' && request.method === 'POST') {
    upgrade = true;
    response.writeHead(204).end();
    return;
  }
  const nested = pathname.startsWith('/subpath/');
  let relativePath = nested ? pathname.slice('/subpath/'.length) : pathname.slice(1);
  if (relativePath === '') relativePath = 'index.html';
  const file = resolve(dist, relativePath);
  if (!file.startsWith(dist + sep)) { response.writeHead(404).end(); return; }
  try {
    let content = await readFile(file);
    if (nested && upgrade && relativePath === 'sw.js') {
      content = Buffer.from(content.toString().replace(/const version = "([^"]+)"/, 'const version = "$1-new"'));
    }
    if (nested && upgrade && relativePath === 'index.html') {
      content = Buffer.from(content.toString().replace('<html ', '<html data-fixture-version="updated" '));
    }
    response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(content);
  } catch {
    response.writeHead(404).end();
  }
}).listen(4173, '127.0.0.1');
