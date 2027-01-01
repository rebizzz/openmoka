export interface DemoSitePage {
  id: string;
  label: string;
  url: string;
  guarded: boolean;
  bg: string;
  fg: string;
  mediaBg: string;
  mediaFg: string;
  mediaText: string;
  handle: string;
  showStories?: boolean;
  icon: string;
  tokens: string[];
}

export const SITE_PAGES: Record<string, DemoSitePage> = {
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    url: 'instagram.com',
    guarded: true,
    bg: 'linear-gradient(135deg, #f58529, #dd2a7b 55%, #8134af)',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #fde2d4, #f8d2df 55%, #e6d7f4)',
    mediaFg: '#6f5560',
    mediaText: 'Reels · five more minutes…',
    handle: '@daily.scroll',
    showStories: true,
    icon: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/>',
    tokens: ['instagram.com', 'instagram', 'insta'],
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    url: 'tiktok.com',
    guarded: true,
    bg: '#111015',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #1b1d28, #2b2135)',
    mediaFg: '#f5f2f8',
    mediaText: 'For You · one more clip…',
    handle: '@fyp.loop',
    icon: '<path fill="currentColor" d="M16 4v7.5a3.5 3.5 0 1 1-2.5-3.35V11a1.5 1.5 0 1 0 1 1.4V4h1.5Zm1.5 1c.5 1.4 1.6 2.3 3 2.5V9c-1.2-.1-2.2-.6-3-1.5V5Z"/>',
    tokens: ['tiktok.com', 'tiktok'],
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    url: 'youtube.com',
    guarded: true,
    bg: '#ff0000',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #2b2323, #4a1e1e)',
    mediaFg: '#fff4f2',
    mediaText: '▶ Recommended · one more video…',
    handle: 'Up next · 18:42',
    icon: '<path fill="currentColor" d="M10 8.5v7l6-3.5-6-3.5Z"/>',
    tokens: ['youtube.com', 'youtube', 'youtu.be'],
  },
  x: {
    id: 'x',
    label: 'X',
    url: 'x.com',
    guarded: true,
    bg: '#111015',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #f3f4f6, #e5e7eb)',
    mediaFg: '#27272a',
    mediaText: 'Trending · a 47-reply thread…',
    handle: '@timeline',
    icon: '<path fill="currentColor" d="M7 6h2.2l3 4.2L15.6 6H17l-4 5 4.4 7h-2.2l-3.3-4.8L8.1 18H6.6l4.4-5.4L7 6Z"/>',
    tokens: ['x.com', 'twitter.com', 'twitter'],
  },
  reddit: {
    id: 'reddit',
    label: 'Reddit',
    url: 'reddit.com',
    guarded: true,
    bg: '#ff4500',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #fff1eb, #fde1d5)',
    mediaFg: '#7c2d12',
    mediaText: 'r/todayilearned · just one thread…',
    handle: 'r/popular · 1.2k comments',
    icon: '<circle cx="12" cy="13" r="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="12.5" r="1" fill="currentColor"/><circle cx="14" cy="12.5" r="1" fill="currentColor"/>',
    tokens: ['reddit.com', 'reddit'],
  },
  netflix: {
    id: 'netflix',
    label: 'Netflix',
    url: 'netflix.com',
    guarded: true,
    bg: '#141414',
    fg: '#e50914',
    mediaBg: 'linear-gradient(135deg, #161618, #3b1215)',
    mediaFg: '#ffe4e6',
    mediaText: 'Continue watching · next episode…',
    handle: 'Season 2 · Ep 4',
    icon: '<path fill="currentColor" d="M7 5h3l4 9V5h3v14h-3l-4-9v9H7V5Z"/>',
    tokens: ['netflix.com', 'netflix'],
  },
  wikipedia: {
    id: 'wikipedia',
    label: 'Wikipedia',
    url: 'wikipedia.org',
    guarded: false,
    bg: '#f7f4ef',
    fg: '#1a1a1a',
    mediaBg: 'linear-gradient(135deg, #f9f7f2, #ece6dc)',
    mediaFg: '#3f3734',
    mediaText: 'From Wikipedia · nine tabs later…',
    handle: 'Featured article',
    icon: '<path fill="currentColor" d="M5 7h3l2 6 2-5h1l2 5 2-6h2l-3.4 10H14l-2-4.6L10 17H8.4L5 7Z"/>',
    tokens: ['wikipedia.org', 'wikipedia', 'wiki'],
  },
  khanacademy: {
    id: 'khanacademy',
    label: 'Khan Academy',
    url: 'khanacademy.org',
    guarded: false,
    bg: '#14bf96',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #e7faf4, #ccefe4)',
    mediaFg: '#134e4a',
    mediaText: 'Practice set · 4 questions left',
    handle: 'Continue learning',
    icon: '<path fill="currentColor" d="M12 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-5 8c2.6 0 4.5 1.8 5 4 .5-2.2 2.4-4 5-4 0 3.3-2.1 6-5 6s-5-2.7-5-6Z"/>',
    tokens: ['khanacademy.org', 'khan'],
  },
  spotify: {
    id: 'spotify',
    label: 'Spotify',
    url: 'spotify.com',
    guarded: false,
    bg: '#1db954',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #163022, #1d4a30)',
    mediaFg: '#ecfdf5',
    mediaText: '♪ Focus playlist · low piano & rain',
    handle: 'Now playing',
    icon: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M7 9.5c3.5-1 7-.8 10 .6M7.5 12.8c3-.8 6-.6 8.5.6M8.2 16c2.4-.6 4.8-.5 6.8.4"/>',
    tokens: ['spotify.com', 'spotify'],
  },
};

const EXTRA_GUARDED_TOKENS = ['facebook.com', 'facebook', 'twitch.tv', 'twitch'];

function matchesToken(lower: string, tok: string): boolean {
  return (
    lower === tok ||
    lower.startsWith(`${tok}/`) ||
    lower.includes(`.${tok}`) ||
    lower.includes(`//${tok}`) ||
    lower.split(/[^a-z0-9.]+/).includes(tok)
  );
}

export function matchSiteId(raw: string): string | null {
  const lower = raw.trim().toLowerCase();
  if (!lower) return null;
  for (const page of Object.values(SITE_PAGES)) {
    if (page.tokens.some((tok) => matchesToken(lower, tok))) return page.id;
  }
  return null;
}

export function isExtraGuardedQuery(raw: string): boolean {
  const lower = raw.trim().toLowerCase();
  return EXTRA_GUARDED_TOKENS.some((tok) => matchesToken(lower, tok));
}
