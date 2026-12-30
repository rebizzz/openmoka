import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const srcDir = join(root, 'src');
const distDir = join(root, 'dist');
const publicDir = join(root, 'public');

const HTML_PAGES = ['index.html', 'panel.html', 'walk.html'];
const PUBLIC_CURSOR_LINK = '<link rel="stylesheet" href="./cursors/style.css">';

const stripPublicLink = (html: string): string =>
  html.replace(/\s*<link\s+rel="stylesheet"\s+href="\.?\/cursors\/style\.css"\s*>/i, '');

export async function buildFrontend(): Promise<void> {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  await cp(publicDir, distDir, { recursive: true });

  const result = await Bun.build({
    entrypoints: HTML_PAGES.map((page) => join(srcDir, page)),
    outdir: distDir,
    minify: true,
    splitting: true,
    plugins: [
      {
        name: 'public-cursor-stylesheet',
        setup(build) {
          build.onLoad({ filter: /\.html$/ }, async (args) => ({
            contents: stripPublicLink(await readFile(args.path, 'utf8')),
            loader: 'html',
          }));
        },
      },
    ],
    naming: {
      chunk: 'assets/[name]-[hash].[ext]',
      asset: 'assets/[name]-[hash].[ext]',
    },
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error('frontend bundle failed');
  }

  for (const page of HTML_PAGES) {
    const file = join(distDir, page);
    const html = await readFile(file, 'utf8');
    const withLink =
      page === 'walk.html' ? html : html.replace('</head>', `  ${PUBLIC_CURSOR_LINK}\n</head>`);
    await writeFile(file, withLink.replace(/ crossorigin/g, ''));
  }
}

if (import.meta.main) {
  await buildFrontend();
  console.log('Built dist/ with Bun');
}
