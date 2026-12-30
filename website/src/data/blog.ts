export interface Update {
  slug: string;
  title: string;
  version: string;
  date: string;
  description: string;
  changes: string[];
  paragraphs: string[];
}

export const UPDATES: Update[] = [
  {
    slug: 'openmoka-1-7-0',
    title: 'OpenMoka 1.7.0',
    version: '1.7.0',
    date: '2026-12-30',
    description:
      'New website, live cat demo, a faster Bun frontend build, restored cat art from the original release, and a Focus Guard overlay that actually shows up.',
    changes: [
      'The hand overlay now waits for the window to be visible before starting the reach animation, so the tab only closes after the paw actually extends.',
      'The reach arm and paw take their colors from the selected cat coat instead of falling back to black.',
      'Fixed the walk message echo that could make the overlay hide itself during a swat.',
      'Cat rig, coats and walk overlay art are back to the original release art.',
      'Frontend moved into feature folders under src/cat, src/panel, src/walk and src/shared.',
      'Frontend builds with Bun instead of Vite.',
      'New installer sidebar and header bitmaps at 2x resolution.',
      'Daily goal can be set from Stats in the panel.',
      'New website with interactive demo, release notes and download links.',
    ],
    paragraphs: [
      'OpenMoka 1.7.0 is the biggest cleanup since the first public release. The app is still free, local-only and AGPL-3.0-only, but the desktop cat now matches the original artwork and the Focus Guard flow works properly on Linux and Windows.',
      'The website source lives in website/ next to the app, so screenshots, downloads and release notes stay in sync. It is built with Astro and deploys from its own GitHub Actions workflow.',
    ],
  },
  {
    slug: 'focus-guard-fixes',
    title: 'Focus Guard: paw overlay and timing fixes',
    version: '1.7.0',
    date: '2026-12-30',
    description:
      'Focus Guard now shows the arm before the countdown starts, keeps the cat angry through the swat, and closes the tab only on the hit frame.',
    changes: [
      'Walk overlay is shown and painted before the arm timeline starts.',
      'Cat stays angry through the warning countdown and swat.',
      'Arm and paw colors come from the cat coat.',
      'Removed the old Done → Cancel echo loop between the walk window and Rust.',
      'Cat arm hides only when the overlay starts moving, not while the window is still hidden.',
    ],
    paragraphs: [
      'The guard starts with a warning: the cat meows and gets cross, you get a few seconds to leave the page yourself, and then the paw reaches out. If the site is still open, the tab closes after the hit frame.',
      'You can pick Gentle, Warn first or Strict in Settings → Focus guard, and edit the distraction site list from the same panel.',
    ],
  },
  {
    slug: 'aur-packages-live',
    title: 'OpenMoka packages on the AUR',
    version: '1.7.0',
    date: '2026-12-30',
    description:
      'openmoka and openmoka-git are both on the Arch User Repository and track the release and git builds.',
    changes: [
      'openmoka builds the tagged release.',
      'openmoka-git builds from the main branch and uses the repo version automatically.',
      'Package files live under aur/openmoka and aur/openmoka-git.',
    ],
    paragraphs: [
      'On Arch Linux or Manjaro, install the stable package with a helper such as yay or paru: yay -S openmoka. Use openmoka-git if you want the latest commits.',
      'The PKGBUILDs install the binary, desktop entry, AppStream metadata, icons and license files in the usual Arch locations.',
    ],
  },
  {
    slug: 'windows-focus-guard',
    title: 'Focus Guard on Windows',
    version: '1.7.0',
    date: '2026-12-30',
    description:
      'A walk through what changed on Windows: non-activating overlay windows, WebView2 painting flags and reliable foreground tab checks.',
    changes: [
      'Walk overlay uses WS_EX_NOACTIVATE and WS_EX_TOOLWINDOW and shows with SW_SHOWNOACTIVATE.',
      'WebView2 background throttling is disabled on the cat, panel and walk windows.',
      'Foreground window identity uses executable name, window class and title.',
      'Fullscreen detection uses SHQueryUserNotificationState and window style checks.',
    ],
    paragraphs: [
      'The overlay has to appear over the browser without taking focus from it. On Windows that means showing the window with raw Win32 calls and waiting until WebView2 has resumed painting before the arm starts.',
      'Tab closing is verified against the active browser window before the shortcut is sent, so the guard does not close a tab in another app if focus changes.',
    ],
  },
  {
    slug: 'installer-artwork',
    title: 'A sharper Windows installer',
    version: '1.7.0',
    date: '2026-12-30',
    description:
      'The NSIS installer sidebar and header images were redrawn at 2x resolution so Windows scaling does not blur them.',
    changes: [
      'sidebar.bmp is 328×628 at 2x.',
      'header.bmp is 300×114 at 2x.',
      'MUI FitControl scales the bitmaps for high-DPI displays.',
    ],
    paragraphs: [
      'The installer keeps the same current-user install flow, start menu shortcut, uninstall registry entry and custom finish page. Only the artwork and finish page copy changed.',
    ],
  },
  {
    slug: 'openmoka-1-6-2',
    title: 'OpenMoka 1.6.2',
    version: '1.6.2',
    date: '2026-12-30',
    description:
      'First public OpenMoka release under AGPL-3.0-only with Linux, Windows and macOS packages.',
    changes: [
      'Renamed the app to OpenMoka with org.openmoka.app bundle IDs.',
      'AGPL-3.0-only license with no external license gates or telemetry.',
      'Linux .deb, .rpm, tarball and AppImage builds.',
      'Windows MSI and NSIS installers.',
      'macOS DMG and app bundle.',
    ],
    paragraphs: [
      'OpenMoka started as a free rework of the original desktop cat idea. Version 1.6.2 was the first release published under the new name, with Linux, Windows and macOS builds attached to GitHub Releases.',
    ],
  },
];
