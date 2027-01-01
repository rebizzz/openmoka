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
    slug: 'openmoka-1-8-1',
    title: 'OpenMoka 1.8.1',
    version: '1.8.1',
    date: '2027-01-01',
    description:
      'A packaging and macOS build fix release: versioned installers on GitHub Releases, a corrected Linux AppImage, and the org.openmoka.desktop bundle ID.',
    changes: [
      'GitHub Releases now include versioned installers for Windows, macOS and Linux alongside the stable openmoka_latest.* download aliases.',
      'SHA256SUMS.txt covers both the versioned files and the openmoka_latest.* aliases.',
      'Fixed Linux AppImage packaging so the app image is selected instead of a nested linuxdeploy helper.',
      'Fixed the macOS CGEventTap build and Clippy warnings for core-graphics 0.25.',
      'Normalized the bundle identifier to org.openmoka.desktop and updated AppStream, LaunchAgent and packaging paths.',
      'GitHub release titles are versioned, such as OpenMoka 1.8.1, instead of a rolling Latest build name.',
      'Fixed the Windows cat disappearing on hover, taskbar overlap, and fullscreen break takeover after skipping focus.',
      'Focus Guard now matches site labels only as title segments, paused timer progress survives other length edits, and open to-dos are preserved.',
      'Fixed Linux AppImage autostart and fallback drag, Windows monitor memory, and pinned the AUR package checksum.',
    ],
    paragraphs: [
      'OpenMoka 1.8.1 includes everything from 1.8.0: the redesigned panel and welcome guide, patting and catnip, Paper as the default theme, matching app and installer artwork, and the manual update check in Settings.',
      'This release also cleans up publishing. Open the latest GitHub Release to grab either the versioned installer for your platform or the stable openmoka_latest.* file used by the website download links.',
    ],
  },
  {
    slug: 'openmoka-1-8-0',
    title: 'OpenMoka 1.8.0',
    version: '1.8.0',
    date: '2027-01-01',
    description:
      'A calmer redesigned panel with first-run onboarding, patting and catnip for your cat, Paper as the default look, and matching app and installer artwork.',
    changes: [
      'The panel has a new layout for Timer, Stats, Your cat, Sounds, Focus guard and Settings.',
      'A short first-run welcome guide helps pick a theme and timer rhythm, and can be reopened from Settings.',
      'Hold and pat the cat to hear it purr, drag to carry it, and use the Catnip button for a quick reaction.',
      'Paper is now the default theme across the app, cat and website, with Midnight and Ocean still available.',
      'App icon, tray icon, NSIS and MSI artwork and the macOS DMG background now match the website mark.',
      'Settings includes a manual update check that asks GitHub Releases for the newest version and links to the download.',
      'The cat wakes and naps more gently, with softened half-open eye frames.',
      'Rust input, Focus Guard and fullscreen handling got a round of fixes across Linux, Windows and macOS.',
      'The bundle identifier is now org.openmoka.desktop so macOS does not treat it as an app-bundle extension.',
      'Linux releases include fixed-name latest installers, and the Arch openmoka package now installs the prebuilt binary while openmoka-git builds from source.',
    ],
    paragraphs: [
      'OpenMoka 1.8.0 focuses on the everyday feel of the app. The redesigned panel puts the timer, task note, sounds, cat wardrobe and guard controls in a clearer order, and the new welcome guide makes the first minute less empty.',
      'The app still runs locally with no account, telemetry or license key. The update check in Settings is only there when you click it: it reads the latest GitHub release and points you at the installer for your platform.',
    ],
  },
  {
    slug: 'openmoka-1-7-0',
    title: 'OpenMoka 1.7.0',
    version: '1.7.0',
    date: '2026-12-30',
    description:
      'New website, live cat demo, faster Bun frontend build, refreshed cat artwork, and a Focus Guard overlay that stays visible through the swat.',
    changes: [
      'The hand overlay now waits for the window to be visible before starting the reach animation, so the tab only closes after the paw actually extends.',
      'The reach arm and paw take their colors from the selected cat coat instead of falling back to black.',
      'Fixed the walk message echo that could make the overlay hide itself during a swat.',
      'Refreshed cat rig, coats, and walk overlay artwork.',
      'Frontend moved into feature folders under src/cat, src/panel, src/walk and src/shared.',
      'Frontend builds with Bun instead of Vite.',
      'New installer sidebar and header bitmaps at 2x resolution.',
      'Daily goal can be set from Stats in the panel.',
      'New website with interactive demo, release notes and download links.',
    ],
    paragraphs: [
      'OpenMoka 1.7.0 is a broad cleanup and website refresh. The app stays free, local-only, and AGPL-3.0-only, with updated cat artwork and Focus Guard fixes across Linux and Windows.',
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
    title: 'Updated Windows installer artwork',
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
      'Renamed and packaged the app as OpenMoka with org.openmoka.desktop bundle IDs.',
      'AGPL-3.0-only license with no external license gates or telemetry.',
      'Linux .deb, .rpm, tarball and AppImage builds.',
      'Windows MSI and NSIS installers.',
      'macOS DMG and app bundle.',
    ],
    paragraphs: [
      'OpenMoka is a free, open-source desktop focus companion built with Rust, Tauri, and TypeScript. Version 1.6.2 was the first public release with Linux, Windows, and macOS builds attached to GitHub Releases.',
    ],
  },
];
