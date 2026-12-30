import { resolve } from 'node:path';
import { buildFrontend } from './build';

const root = resolve(import.meta.dir, '..');
const distDir = resolve(root, 'dist');

await buildFrontend();

const server = Bun.serve({
  port: 1420,
  hostname: '0.0.0.0',
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);
    const isPage = pathname === '/' || pathname.endsWith('.html');

    if (isPage) {
      try {
        await buildFrontend();
      } catch (err) {
        console.error(err);
        return new Response(String(err), { status: 500 });
      }
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const file = resolve(distDir, relative);
    if (!file.startsWith(distDir + '/')) return new Response('Not found', { status: 404 });

    const blob = Bun.file(file);
    if (!(await blob.exists())) return new Response('Not found', { status: 404 });

    return new Response(blob, {
      headers: { 'Cache-Control': 'no-store' },
    });
  },
});

console.log(`OpenMoka dev server: http://localhost:${server.port}/`);
console.log(`  panel: http://localhost:${server.port}/panel.html`);
console.log(`  walk:  http://localhost:${server.port}/walk.html`);
