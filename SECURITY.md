# Security Policy & Threat Model

OpenMoka runs locally on your desktop with zero telemetry, zero analytics, and zero outbound network requests. Because a global focus companion inspects input events and window titles, this document outlines the privileges it uses and how risks are constrained.

## Privilege Boundaries

### Linux (`input` group / `/dev/input/event*`)
- On native Wayland sessions, OpenMoka can read `/dev/input/event*` via `evdev` so the cat mirrors keystrokes, clicks, scrolling, and pointer motion outside its own window.
- **Privacy caveat:** Adding your user to the `input` group allows any process running under your user account to read raw kernel input events. Only add yourself if you want native Wayland global reaction; X11/XWayland sessions can use `XRecord` without `input` group membership.
- **Opt-in / warning:** `input`-group membership gives raw read access to all keyboard input, including passwords typed in other apps. Only grant it if you want native Wayland global reaction; it is optional and unnecessary on X11, Windows, or macOS.
- OpenMoka never writes keystrokes or pointer coordinates to disk or sends them over any network socket. Only visual animation triggers, scroll burst timing, and global hotkeys are processed in memory.

### Windows (low-level hooks)
- OpenMoka uses standard `WH_KEYBOARD_LL` / `WH_MOUSE_LL` hooks to mirror typing/click/scroll animations and detect the configured global hotkeys. It does not block or rewrite input, and ignores injected events so its own simulated `Ctrl+W` is never mirrored or re-triggered.
- Focus Guard reads only the foreground window's process executable basename, window class, and title to match configured distracting sites, then re-checks that foreground window before sending `Ctrl+W`. Distracting-site matching is token-based and never treats a general editor/terminal as a browser.
- Windows AltGr (Ctrl+Right Alt) is treated as text input, never as a shortcut; only Ctrl+Left Alt triggers hotkeys.

### macOS (Accessibility & Input Monitoring)
- Focus Guard (`osascript`/window metadata and simulated `Cmd+W` tab closing), fullscreen detection, and global event monitoring (`CGEventTap`) require macOS **Accessibility** (and **Input Monitoring** where applicable) permission in System Settings.
- OpenMoka only monitors key/pointer events for cat animations, hotkeys, and active-window Focus Guard checks.

### Desktop Overlay & IPC Surface
- The `cat`, `panel`, and `walk` WebViews only load bundled local assets compiled into the binary; arbitrary remote origins are not loaded. A strict Content Security Policy restricts scripts/styles/resources to local bundle and IPC origins.
- Frontend/native communication uses typed Tauri commands and typed Tauri events from `@tauri-apps/api`; native code never evaluates generated JavaScript strings in the WebViews.
- External URLs opened from the settings/footer links (`open_url`) are restricted to an explicit allowlist of repository URLs (`https://github.com/rebizzz/openmoka...`).
- Config files (`store.json`) are stored locally in the OS user config directory and written atomically with a `.bak` fallback; unreadable/corrupt files are preserved as backups rather than silently overwritten.
- Installers include standard OS uninstall entries (`uninstall.exe` + Settings → Apps on Windows, `.deb/.rpm` package removal on Linux, app deletion on macOS). App data is left in place unless the user explicitly chooses to delete it during Windows uninstall.

## Reporting a Vulnerability

If you discover a security issue (for example, arbitrary command execution, IPC escaping bypass, or unsafe privilege handling), please open an issue or security advisory on GitHub:

  https://github.com/rebizzz/openmoka/security/advisories

For complaints, takedown requests, license questions, or anything that needs a direct reply, contact the maintainer at **guardiansofspartax@gmail.com**.

For license compliance or corresponding-source requests under **AGPL-3.0-only**, see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
