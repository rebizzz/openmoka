export interface Feature {
  title: string;
  kicker: string;
  copy: string;
  span: 'span-7' | 'span-5' | 'span-6' | 'span-4' | 'span-12';
}

export const FEATURES: Feature[] = [
  {
    title: 'Focus timer',
    kicker: 'Pomodoro',
    copy: 'Set focus, short break and long break lengths. Click the desk clock or use the panel to start.',
    span: 'span-7',
  },
  {
    title: 'To-do list',
    kicker: 'Tasks',
    copy: 'Add a few tasks, work on the first one, and check it off after a session.',
    span: 'span-5',
  },
  {
    title: 'Sticky note',
    kicker: 'Current task',
    copy: 'A note by the cat shows what you are working on. Choose a style and color.',
    span: 'span-6',
  },
  {
    title: 'Focus guard',
    kicker: 'Distractions',
    copy: 'Choose gentle, warn first or strict. The cat closes a distracting tab after the countdown.',
    span: 'span-6',
  },
  {
    title: 'Typing buddy',
    kicker: 'Keyboard',
    copy: 'The cat taps along as you type, with optional key sounds.',
    span: 'span-4',
  },
  {
    title: 'Dress up',
    kicker: 'Appearance',
    copy: 'Hats, glasses, neckwear, keyboard themes, mouse styles and clock faces.',
    span: 'span-4',
  },
  {
    title: 'Nap breaks',
    kicker: 'Break time',
    copy: 'Break mode shows a full-screen nap scene with a countdown and a way back.',
    span: 'span-4',
  },
];

export const FAQS = [
  {
    q: 'Is OpenMoka free?',
    a: 'Yes. It is free and open source under AGPL-3.0-only. There is no paid tier, account or license key.',
  },
  {
    q: 'Which platforms are supported?',
    a: 'Linux (Wayland and X11), Windows 10/11 and macOS. Download the installer for your platform from GitHub Releases or build it from source with Bun and Rust.',
  },
  {
    q: 'Does it send anything to the internet?',
    a: 'No. OpenMoka runs locally, keeps settings in a local JSON file, and has no telemetry. This website has no trackers either.',
  },
  {
    q: 'How does Focus Guard close tabs?',
    a: 'On Linux it uses ydotool, wtype, hyprctl, xdotool or XTest; on Windows and macOS it sends the browser shortcut through the native input API. It only runs during a focus session and only checks the sites in your list.',
  },
  {
    q: 'Can I turn Focus Guard off?',
    a: 'Yes. Turn it off and OpenMoka is a timer, task note, to-do list, sound mixer and desk cat.',
  },
  {
    q: 'Where are downloads hosted?',
    a: 'All builds are attached to GitHub Releases for the open-source repository. There are no mirrors or bundles.',
  },
  {
    q: 'Can I fork it or contribute?',
    a: 'Yes. The AGPL-3.0-only license lets you use, study, share and improve it. Issues and pull requests are welcome on GitHub.',
  },
  {
    q: 'Does it need an account?',
    a: 'No. Nothing to sign up for and no login screen.',
  },
];
