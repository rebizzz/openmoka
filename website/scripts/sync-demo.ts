import { cp, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

const websiteRoot = join(import.meta.dir, '..');
const repoRoot = join(websiteRoot, '..');
const distDir = join(repoRoot, 'dist');
const targetDir = join(websiteRoot, 'public', 'cat-demo');

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function ensureRootDist(): Promise<void> {
  if (await exists(join(distDir, 'index.html'))) return;
  const proc = Bun.spawn(['bun', 'run', 'build'], {
    cwd: repoRoot,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`Root frontend build failed with exit code ${code}`);
}

await ensureRootDist();
await rm(targetDir, { recursive: true, force: true });
await cp(distDir, targetDir, { recursive: true });
console.log('Synced dist/ -> website/public/cat-demo/');
