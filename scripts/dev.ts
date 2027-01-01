import { readdir, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { buildFrontend } from './build';

const root = resolve(import.meta.dir, '..');
const distDir = resolve(root, 'dist');
const watchDirs = [resolve(root, 'src'), resolve(root, 'public')];
const watchFiles = [resolve(root, 'scripts/build.ts')];

async function newestMtime(path: string): Promise<number> {
  try {
    const info = await stat(path);
    if (!info.isDirectory()) return info.mtimeMs;
    const entries = await readdir(path, { withFileTypes: true });
    const times = await Promise.all(entries.map((entry) => newestMtime(join(path, entry.name))));
    return Math.max(info.mtimeMs, ...times);
  } catch {
    return 0;
  }
}

async function sourceStamp(): Promise<number> {
  const times = await Promise.all([
    ...watchDirs.map((dir) => newestMtime(dir)),
    ...watchFiles.map((file) => newestMtime(file)),
  ]);
  return Math.max(0, ...times);
}

let lastBuiltStamp = 0;
let buildPromise: Promise<void> | null = null;

async function rebuild(): Promise<void> {
  const stamp = await sourceStamp();
  await buildFrontend();
  lastBuiltStamp = stamp;
}

async function ensureFresh(): Promise<void> {
  if ((await sourceStamp()) <= lastBuiltStamp) return;
  if (!buildPromise) {
    buildPromise = rebuild().finally(() => {
      buildPromise = null;
    });
  }
  await buildPromise;
}

await rebuild();

const server = Bun.serve({
  port: 1420,
  hostname: '0.0.0.0',
  async fetch(request) {
    const url = new URL(request.url);
    let pathname: string;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Bad request', { status: 400 });
    }
    const isPage = pathname === '/' || pathname.endsWith('.html');

    if (isPage) {
      try {
        await ensureFresh();
      } catch (err) {
        console.error(err);
        return new Response(String(err), { status: 500 });
      }
    }

    const requestedPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const file = resolve(distDir, requestedPath);
    const rel = relative(distDir, file);
    if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
      return new Response('Not found', { status: 404 });
    }

    const blob = Bun.file(file);
    if (!(await blob.exists())) return new Response('Not found', { status: 404 });

    return new Response(blob, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': blob.type || 'application/octet-stream',
      },
    });
  },
});

console.log(`OpenMoka dev server: http://localhost:${server.port}/`);
console.log(`  panel: http://localhost:${server.port}/panel.html`);
console.log(`  walk:  http://localhost:${server.port}/walk.html`);
