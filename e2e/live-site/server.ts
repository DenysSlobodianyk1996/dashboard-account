import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const BASE_PATH = '/dashboard-account';
const SITE = join(import.meta.dirname, '../../dist/dashboard-account/browser');
const CONTENT_TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/** Serves the build as GitHub Pages does: unknown addresses get `404.html` with status 404. */
createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const page = await readSiteFile(pathname);
  const file = page ?? (await readSiteFile(`${BASE_PATH}/404.html`));
  response.writeHead(page ? 200 : 404, {
    'Content-Type': file?.contentType ?? 'text/plain',
  });
  response.end(file?.content);
}).listen(Number(process.env['PORT']));

async function readSiteFile(pathname: string) {
  if (!pathname.startsWith(`${BASE_PATH}/`)) {
    return null;
  }
  const path = normalize(pathname.slice(BASE_PATH.length));
  const name = path.endsWith('/') ? `${path}index.html` : path;
  try {
    return {
      content: await readFile(join(SITE, name)),
      contentType: CONTENT_TYPES[extname(name)] ?? 'application/octet-stream',
    };
  } catch {
    return null;
  }
}
