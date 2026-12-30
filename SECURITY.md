# Security Policy & Threat Model

OpenMoka runs locally on your desktop with zero telemetry, zero analytics, and zero outbound network requests. Because a global focus companion inspects input events and window titles, this document outlines the privileges it uses and how risks are constrained.

## Privilege Boundaries

### Linux (`input` group / `/dev/input/event*`)
- On native Wayland sessions, OpenMoka can read `/dev/input/event*` via `evdev` so the cat mirrors keystrokes, clicks, scrolling, and pointer motion outside its own window.
- **Privacy caveat:** Adding your user to the `input` group allows any process running under your user account to read raw kernel input events. Only add yourself if you want native Wayland global reaction; X11/XWayland sessions can use `XRecord` without `input` group membership.
- OpenMoka never writes keystrokes or pointer coordinates to disk or sends them over any network socket. Only visual animation triggers, scroll burst timing, and global hotkeys are processed in memory.

### macOS (Accessibility & Input Monitoring)
- Focus Guard (`osascript`/window metadata and simulated `Cmd+W` tab closing) and global event monitoring (`CGEventTap`) require macOS **Accessibility** (and **Input Monitoring** where applicable) permission in System Settings.
- OpenMoka only monitors key/pointer events for cat animations, hotkeys, and active-window Focus Guard checks.

### Desktop Overlay & IPC Surface
- The `cat`, `panel`, and `walk` WebViews only load bundled local assets compiled into the binary; arbitrary remote origins are not loaded.
- External URLs opened from the settings/footer links (`open_url`) are restricted to an explicit allowlist of repository URLs (`https://github.com/rebizzz/openmoka...`).
- Config files (`store.json`) are stored locally in the OS user config directory.

## Reporting a Vulnerability

If you discover a security issue (for example, arbitrary command execution, IPC escaping bypass, or unsafe privilege handling), please open an issue or security advisory on GitHub:

  https://github.com/rebizzz/openmoka/security/advisories

For license compliance or corresponding-source requests under **AGPL-3.0-only**, see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
