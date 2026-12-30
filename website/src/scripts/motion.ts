// Lightweight scroll-reveal choreography respecting prefers-reduced-motion.
export function initScrollReveals(): void {
  const targets = Array.from(
    document.querySelectorAll<HTMLElement>(
      '.section-head, .coatstage, .panel-showcase, .feature-card, .swat-copy, .swat-scene, .sound-panel, .free-panel, .cta-inner, .bento-card, .dl-card, .post-card'
    )
  );
  if (!targets.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  targets.forEach((el) => el.classList.add('reveal'));
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
  );
  targets.forEach((el) => observer.observe(el));
}

/** Smooth slide-open / slide-close animation for FAQ <details> accordions. */
export function initAccordions(): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  const items = Array.from(document.querySelectorAll<HTMLDetailsElement>('.faq-grid details'));
  for (const details of items) {
    const summary = details.querySelector<HTMLElement>('summary');
    const body = details.querySelector<HTMLElement>('p');
    if (!summary || !body) continue;

    let anim: Animation | null = null;
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      anim?.cancel();

      const startH = details.offsetHeight;
      if (details.open) {
        details.classList.add('is-closing');
        const endH = summary.offsetHeight + 32; // matches 16px top/bottom padding
        details.style.overflow = 'hidden';
        anim = details.animate(
          { height: [`${startH}px`, `${endH}px`] },
          { duration: 220, easing: 'cubic-bezier(.4, 0, .2, 1)' }
        );
        body.animate({ opacity: [1, 0], transform: ['translateY(0)', 'translateY(-4px)'] }, { duration: 150, easing: 'ease-out' });
        anim.onfinish = () => {
          details.open = false;
          details.classList.remove('is-closing');
          details.style.height = '';
          details.style.overflow = '';
          anim = null;
        };
      } else {
        details.style.overflow = 'hidden';
        details.style.height = `${startH}px`;
        details.open = true;
        const endH = details.scrollHeight;
        anim = details.animate(
          { height: [`${startH}px`, `${endH}px`] },
          { duration: 280, easing: 'cubic-bezier(.22, 1.15, .36, 1)' }
        );
        body.animate({ opacity: [0, 1], transform: ['translateY(-6px)', 'translateY(0)'] }, { duration: 240, easing: 'ease-out' });
        anim.onfinish = () => {
          details.style.height = '';
          details.style.overflow = '';
          anim = null;
        };
      }
    });
  }
}
