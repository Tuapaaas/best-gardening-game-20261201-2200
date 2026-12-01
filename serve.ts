// Sunpatch Hollow — a tiny development server for game/ (Node 22, standard library only).
// Usage: node serve.ts [--port 8080]
// Serves the static game on http://localhost:8080 so it can be played and
// screenshotted in a desktop browser. It only ever serves files inside game/.

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = resolve(fileURLToPath(new URL('./game', import.meta.url)));

const mimeByExtension: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
};

/** The port to listen on: --port N, or 8080. */
function chosenPort(): number {
  const flagAt = process.argv.indexOf('--port');
  const raw = flagAt === -1 ? NaN : Number(process.argv[flagAt + 1]);
  return Number.isInteger(raw) && raw > 0 && raw < 65536 ? raw : 8080;
}

/** Resolve a request path to a file inside game/, or null when it escapes or is missing. */
function resolveGameFile(pathname: string): string | null {
  const cleaned = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const target = resolve(join(gameRoot, normalize(cleaned)));
  if (target !== gameRoot && !target.startsWith(gameRoot + sep)) return null;
  try {
    if (!statSync(target).isFile()) return null;
  } catch {
    return null;
  }
  return target;
}

const port = chosenPort();
createServer((request, response) => {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end('bad request');
    return;
  }
  const file = resolveGameFile(pathname);
  if (!file) {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': mimeByExtension[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': statSync(file).size,
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`Sunpatch Hollow is on http://localhost:${port}`);
});
