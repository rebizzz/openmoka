export interface Topic {
  slug: string;
  label: string;
  summary: string;
  guides: Array<{ title: string; summary: string; href: string }>;
}

export const TOPICS: Topic[] = [
  {
    slug: 'pomodoro',
    label: 'Pomodoro',
    summary: 'Session lengths, break intervals, presets, and pacing your day with the desk clock.',
    guides: [
      {
        title: 'Cat Pomodoro timer basics',
        summary: 'How the 25/5 rhythm works on the desktop clock and when to switch to 50/10 or 90/20.',
        href: '/cat-pomodoro-timer/',
      },
      {
        title: 'Configuring custom presets',
        summary: 'Set focus, short break, and long break lengths from the Timer panel.',
        href: '/features/',
      },
    ],
  },
  {
    slug: 'breaks',
    label: 'Breaks',
    summary: 'Short resets, long breaks, and full-screen nap overlays to step away from the keyboard.',
    guides: [
      {
        title: 'Using nap breaks',
        summary: 'Turn on full-screen break overlays so stepping away feels obvious.',
        href: '/features/',
      },
      {
        title: 'Ambient sound mixes for rest',
        summary: 'Blend rain, waves, birdsong, or noise locally between blocks.',
        href: '/#sounds',
      },
    ],
  },
  {
    slug: 'study',
    label: 'Study',
    summary: 'Lightweight task notes, up-next queues, and gentle tab reminders for reading and problem sets.',
    guides: [
      {
        title: 'Working from a single sticky note',
        summary: 'Keep one concrete goal beside the cat and promote the next to-do when it finishes.',
        href: '/features/',
      },
      {
        title: 'OpenMoka vs. Forest',
        summary: 'When a desktop companion fits laptop study better than a phone timer.',
        href: '/forest-for-mac-and-windows/',
      },
    ],
  },
  {
    slug: 'work',
    label: 'Work',
    summary: 'Keeping coding, writing, and review sessions on track without accounts or cloud trackers.',
    guides: [
      {
        title: 'Bongo Cat alternative for focused work',
        summary: 'Typing reactions paired with a real session timer and local Focus Guard.',
        href: '/bongo-cat-alternative/',
      },
      {
        title: 'Local stats and daily goals',
        summary: 'Track minutes, streaks, and time-of-day patterns from store.json.',
        href: '/privacy/',
      },
    ],
  },
  {
    slug: 'routines',
    label: 'Routines',
    summary: 'Simple routines for starting work, taking breaks and wrapping up.',
    guides: [
      {
        title: 'Keyboard shortcuts for faster blocks',
        summary: 'Start, pause, skip, reset, add a to-do, or toggle the cat from any app.',
        href: '/help/',
      },
      {
        title: 'Tuning Focus Guard strictness',
        summary: 'Choose between Gentle, Warn first, and Strict depending on your session.',
        href: '/#guard',
      },
    ],
  },
  {
    slug: 'setup',
    label: 'Setup',
    summary: 'Installing OpenMoka on Linux (Wayland & X11), Windows, and macOS, plus building from source.',
    guides: [
      {
        title: 'Download packages and installers',
        summary: 'Platform builds from GitHub Releases plus AUR packages for Arch Linux.',
        href: '/download/',
      },
      {
        title: 'Install & troubleshooting guide',
        summary: 'Permissions, compositor notes, and building with Bun and Rust.',
        href: '/help/',
      },
    ],
  },
  {
    slug: 'desktop-cat-guides',
    label: 'Desktop cat guides',
    summary: 'Customizing coats, hats, glasses, neckwear, keyboard themes, mouse styles, and clock faces.',
    guides: [
      {
        title: 'Coats and wardrobe options',
        summary: 'Coats and accessories are bundled locally with no paid packs.',
        href: '/#coats',
      },
      {
        title: 'OpenMoka 1.8.0 release notes',
        summary: 'Redesigned panel, first-run guide, patting and catnip, Paper default, and matching artwork.',
        href: '/blog/openmoka-1-8-0/',
      },
    ],
  },
];
