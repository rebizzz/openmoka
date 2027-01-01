# Security Policy and Threat Model

OpenMoka runs locally on your desktop with no telemetry, analytics or background network traffic. The only outbound request is when you click Check for updates in Settings, which fetches release metadata from `https://api.github.com/repos/rebizzz/openmoka/releases/latest`; the app does not download or install anything by itself. Because a focus companion inspects input events and window titles, this document explains the privileges it uses and how they are constrained.

## Privilege boundaries

### Linux (`input` group / `/dev/input/event*`)

- On native Wayland sessions, OpenMoka reads `/dev/input/event*` via `evdev` so the cat can mirror keystrokes, clicks, scrolling, and pointer motion outside its own window.
- Adding your user to the `input` group lets any process running as your user read raw kernel input events, including passwords typed in other apps. Only grant it if you want native Wayland global reaction. It is optional and unnecessary on X11, Windows, or macOS; X11 and XWayland sessions can use `XRecord` without `input` group membership.
- OpenMoka never writes keystrokes or pointer coordinates to disk or sends them over a network socket. Only animation triggers, scroll burst timing, and global hotkeys are processed in memory.

### Windows (low-level hooks)

- OpenMoka uses standard `WH_KEYBOARD_LL` and `WH_MOUSE_LL` hooks to mirror typing, click, and scroll animations and to detect configured global hotkeys. It does not block or rewrite input, and it ignores injected events so its own simulated `Ctrl+W` is never mirrored or re-triggered.
- Focus Guard reads only the foreground window's process executable basename, window class, and title to match distracting sites, then re-checks that window before sending `Ctrl+W`. Distracting-site matching is token-based and never treats a general editor or terminal as a browser.
- Windows AltGr (`Ctrl+Right Alt`) is treated as text input, never as a shortcut. Only `Ctrl+Left Alt` triggers hotkeys.

### macOS (Accessibility and Input Monitoring)

- Focus Guard (`osascript`/window metadata and simulated `Cmd+W` tab closing), fullscreen detection, and global event monitoring (`CGEventTap`) require macOS **Accessibility** (and **Input Monitoring** where applicable) permission in System Settings.
- OpenMoka only monitors key and pointer events for cat animations, hotkeys, and active-window Focus Guard checks.

### Desktop overlay and IPC surface

- The `cat`, `panel`, and `walk` WebViews load only bundled local assets compiled into the binary; arbitrary remote origins are not loaded. A strict Content Security Policy restricts scripts, styles, and resources to local bundle and IPC origins, with `https://api.github.com` allowed only for the manual update check.
- Frontend and native communication uses typed Tauri commands and typed Tauri events from `@tauri-apps/api`. Native code never evaluates generated JavaScript strings in the WebViews.
- External URLs opened from panel links (`open_url`) are restricted to an explicit allowlist of repository URLs under `https://github.com/rebizzz/openmoka`.
- Config lives in `store.json` in the OS user config directory. Writes are atomic (temp file plus rename) and keep a `.bak` of the previous version; if `store.json` is corrupt or unreadable, loading falls back to `.bak`.
- Installers include standard OS uninstall entries (`uninstall.exe` and Settings > Apps on Windows, `.deb`/`.rpm` package removal on Linux, app deletion on macOS). App data is left in place unless the user explicitly chooses to delete it during Windows uninstall.

## Reporting a vulnerability

If you discover a security issue, for example arbitrary command execution, an IPC escape, or unsafe privilege handling, please open an issue or security advisory on GitHub:

https://github.com/rebizzz/openmoka/security/advisories

For complaints, takedown requests, license questions, or anything that needs a direct reply, contact the maintainer at **guardiansofspartax@gmail.com**.

For license compliance or corresponding-source requests under **AGPL-3.0-only**, see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
