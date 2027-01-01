import { cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const websiteRoot = join(import.meta.dir, '..');
const repoRoot = join(websiteRoot, '..');
const distDir = join(repoRoot, 'dist');
const targetDir = join(websiteRoot, 'public', 'cat-demo');
const TEXT_FILE = /\.(html|js|css|txt|svg|json)$/i;

async function buildRootFrontend(): Promise<void> {
  const proc = Bun.spawn(['bun', 'run', 'build'], {
    cwd: repoRoot,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`Root frontend build failed with exit code ${code}`);
}

async function stripEmDashes(dir: string): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await stripEmDashes(path);
      continue;
    }
    if (!entry.isFile() || !TEXT_FILE.test(entry.name)) continue;
    const text = await readFile(path, 'utf8');
    if (!text.includes('\u2014')) continue;
    await writeFile(path, text.replaceAll('\u2014', '-'));
  }
}

await buildRootFrontend();
await rm(targetDir, { recursive: true, force: true });
await cp(distDir, targetDir, { recursive: true });
await stripEmDashes(targetDir);
console.log('Synced fresh dist/ -> website/public/cat-demo/');
