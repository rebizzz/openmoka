import type { APIRoute } from 'astro';
import { UPDATES } from '../data/blog';

const ORIGIN = 'https://rebizzz.github.io';

const staticPaths = [
  '/',
  '/bongo-cat-alternative/',
  '/forest-for-mac-and-windows/',
  '/cat-pomodoro-timer/',
  '/help/',
  '/privacy/',
  '/terms/',
  '/blog/',
];

export const GET: APIRoute = () => {
  const paths = [...staticPaths, ...UPDATES.map((post) => `/blog/${post.slug}/`)];
  const urls = paths.map((path) => `  <url><loc>${ORIGIN}${path}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
