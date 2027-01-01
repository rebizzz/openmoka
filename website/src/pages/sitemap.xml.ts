import type { APIRoute } from 'astro';
import { UPDATES } from '../data/blog';
import { TOPICS } from '../data/topics';

const staticPaths = [
  '/',
  '/features/',
  '/download/',
  '/faq/',
  '/bongo-cat-alternative/',
  '/forest-for-mac-and-windows/',
  '/cat-pomodoro-timer/',
  '/help/',
  '/privacy/',
  '/terms/',
  '/blog/',
];

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL('https://rebizzz.github.io')).origin;
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
  const paths = [
    ...staticPaths,
    ...TOPICS.map((topic) => `/blog/topics/${topic.slug}/`),
    ...UPDATES.map((post) => `/blog/${post.slug}/`),
  ];
  const urls = paths
    .map((path) => `  <url><loc>${origin}${basePath}${path}</loc></url>`)
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
