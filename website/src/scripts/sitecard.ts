import type { DemoSitePage } from './sitedata';

export function createSiteCardElement(page: DemoSitePage, guardActive: boolean): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'swat-insta';

  const top = document.createElement('div');
  top.className = 'insta-top';

  const logo = document.createElement('span');
  logo.className = 'insta-logo';
  logo.style.background = page.bg;
  logo.style.color = page.fg;
  logo.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${page.icon}</svg>`;

  const name = document.createElement('b');
  name.textContent = page.label;
  top.append(logo, name);

  if (page.guarded && guardActive) {
    const chip = document.createElement('span');
    chip.className = 'insta-chip';
    chip.textContent = 'Focus guard';
    top.append(chip);
  }
  wrap.append(top);

  if (page.showStories) {
    const stories = document.createElement('div');
    stories.className = 'insta-stories';
    for (let i = 0; i < 5; i++) stories.append(document.createElement('span'));
    wrap.append(stories);
  }

  const post = document.createElement('div');
  post.className = 'insta-post';
  const head = document.createElement('div');
  head.className = 'insta-post-head';
  head.append(document.createElement('i'));
  const handle = document.createElement('span');
  handle.textContent = page.handle;
  head.append(handle);

  const media = document.createElement('div');
  media.className = 'insta-post-media';
  media.style.background = page.mediaBg;
  media.style.color = page.mediaFg;
  media.textContent = page.mediaText;

  post.append(head, media);
  wrap.append(post);
  return wrap;
}
