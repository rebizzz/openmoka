export const SITE = {
  name: 'OpenMoka',
  description:
    'OpenMoka is a free, open-source desktop focus companion with a Pomodoro timer, task note, ambient mixer, typing cat and distraction guard.',
  repo: 'https://github.com/rebizzz/openmoka',
  releases: 'https://github.com/rebizzz/openmoka/releases/latest',
  issues: 'https://github.com/rebizzz/openmoka/issues/new/choose',
  license: 'https://github.com/rebizzz/openmoka/blob/main/LICENSE',
  email: 'guardiansofspartax@gmail.com',
};

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function url(path = ''): string {
  const clean = path.replace(/^\//, '');
  return clean ? `${base}/${clean}` : `${base}/`;
}
