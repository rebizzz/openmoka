export const SITE = {
  name: 'OpenMoka',
  tagline: 'A free, local-first desktop focus cat for Linux, Windows and macOS.',
  description:
    'OpenMoka is a free, open-source desktop focus cat with a Pomodoro timer, to-do list, sticky note, typing companion and distraction guard.',
  repo: 'https://github.com/rebizzz/openmoka',
  releases: 'https://github.com/rebizzz/openmoka/releases/latest',
  issues: 'https://github.com/rebizzz/openmoka/issues/new/choose',
  license: 'https://github.com/rebizzz/openmoka/blob/main/LICENSE',
  version: '1.7.0',
};

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function url(path = ''): string {
  const clean = path.replace(/^\//, '');
  return clean ? `${base}/${clean}` : `${base}/`;
}

export const paths = {
  home: '/',
  features: '/features/',
  download: '/download/',
  guard: '/#guard',
  sounds: '/#sounds',
  free: '/#free',
  faq: '/faq/',
  blog: '/blog/',
  help: '/help/',
  privacy: '/privacy/',
  terms: '/terms/',
  bongo: '/bongo-cat-alternative/',
  forest: '/forest-for-mac-and-windows/',
  pomodoro: '/cat-pomodoro-timer/',
};
