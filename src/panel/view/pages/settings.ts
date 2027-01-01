import { esc, type PanelViewContext } from '../context';

const THEME_META: Record<string, [string, string, string]> = {
  Midnight: ['#0b0f15', '#141b26', '#ff7043'],
  Paper: ['#fffaf6', '#f5f0eb', '#ff7a3d'],
  Ocean: ['#061018', '#0d1d2a', '#38bdf8'],
};

export function renderSettingsPage(ctx: PanelViewContext): string {
  const { state, find, toggleRow } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  const { info } = state;
  const go =
    '<svg class="go" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  let h = '';
      const pm = find('Permissions');
      const ks = find('Keyboard shortcuts');
      h += `<h1>Settings</h1><p class="lead">How OpenMoka starts, permissions, and links.</p>`;
      h += `<div class="card row about"><img src="mark.webp" data-fallback="mark" alt=""><div class="lbl"><b>OpenMoka</b><span>Version ${esc(
        info.version || '1.8.0'
      )} (${esc(info.platform || 'desktop')}) · Open Source AGPL-3.0 · Free Forever</span></div></div>`;
      const themeField = find('Theme');
      if (themeField) {
        const options = (themeField.it.sub || [])
          .map((o, j) => ({ o, j }))
          .filter(({ o }) => !o.sep && o.en !== false);
        h += `<div class="sec">Appearance</div><div class="card"><div class="row theme-row"><div class="lbl"><b>Theme</b><span>Pick a palette for the panel and cat</span></div><div class="theme-picker" role="group" aria-label="Theme">${options
          .map(({ o, j }) => {
            const meta = THEME_META[o.t] || ['#1b2534', '#2a3546', '#ff8a5c'];
            return `<button class="theme-opt${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="Theme ${esc(
              o.t
            )}" ${P([...themeField.p, j])}><span class="theme-swatch" style="--sw-bg:${meta[0]};--sw-card:${meta[1]};--sw-accent:${meta[2]}" aria-hidden="true"></span><span class="theme-name">${esc(
              o.t
            )}</span></button>`;
          })
          .join('')}</div></div></div>`;
      }
      h += `<div class="sec">General</div><div class="card">${toggleRow(
        find('Open at login'),
        'Start with your computer',
        'OpenMoka opens when you sign in'
      )}</div>`;
      if (ks) {
        const MAC = /Mac/i.test(navigator.userAgent);
        const mods = MAC ? ['⌃', '⌥'] : ['Ctrl', 'Alt'];
        const KEYS = [
          ['P', 'Start / pause', 'Start or pause the timer'],
          ['N', 'Add a to-do', 'Add a to-do'],
          ['D', 'Finish task', 'Finish the current task'],
          ['S', 'Skip', 'Skip to the break or the next focus'],
          ['R', 'Reset timer', 'Reset the timer'],
          ['C', 'Show / hide cat', 'Show or hide the cat'],
          ['O', 'Open OpenMoka', 'Open OpenMoka'],
        ];
        h += `<div class="sec">Keyboard shortcuts</div><div class="card">${toggleRow(
          ks,
          'Keyboard shortcuts',
          `Hold ${MAC ? '⌃ Control + ⌥ Option' : 'Ctrl + Alt'} and press a letter, from any app`
        )}<div class="keys${ks.it.on ? '' : ' off'}">${KEYS.map(
          ([k, d, long]) =>
            `<div class="krow" title="${long}: ${mods.join(' + ')} + ${k}"><kbd>${k}</kbd><span>${d}</span></div>`
        ).join('')}</div></div>`;
      }
      if (pm) {
        const D = [
          ['Accessibility', 'Accessibility', 'Lets the cat tap along as you type and find the tab to swat.'],
          ['Browser control', 'Browser control', 'Lets the cat see which site is open and close distracting tabs.'],
        ];
        const pmSub = pm.it.sub || [];
        h += `<div class="sec">Permissions</div><div class="card">${D.map(([pre, t, d]) => {
          const j = pmSub.findIndex((o) => !o.sep && o.t.startsWith(pre));
          if (j < 0) return '';
          const o = pmSub[j];
          const hint = o.t.includes('(') ? o.t.slice(o.t.indexOf('(') + 1, -1) : '';
          const refused = hint === 'refused';
          const asked = hint === 'asked';
          const first = hint && !refused && !asked ? hint[0].toUpperCase() + hint.slice(1) + '.' : '';
          const mac = (info.platform || '') === 'macos';
          const note = refused
            ? mac
              ? 'You chose not to allow this earlier. Turn on OpenMoka under your browser in System Settings › Automation.'
              : 'You chose not to allow this earlier. Turn OpenMoka back on in your system privacy settings.'
            : asked
            ? mac
              ? 'Turn on OpenMoka in System Settings › Privacy & Security › Accessibility.'
              : 'Finish allowing OpenMoka in your system privacy settings.'
            : first
            ? d + ' ' + first
            : d;
          const label = refused || asked || /open your browser/.test(hint) ? 'Open Settings' : 'Allow';
          return `<div class="row"><div class="lbl"><b>${t}</b><span>${esc(note)}</span></div>${
            o.on
              ? `<span class="okpill">Allowed</span>`
              : `<button class="btn small primary" aria-label="${label} ${t}" ${P([...pm.p, j])}>${label}</button>`
          }</div>`;
        }).join('')}</div><p class="note">Nothing you type or browse is recorded or sent anywhere. OpenMoka is open-source, runs locally, and you can turn permissions off any time in your system settings.</p>`;
      }
      if (info && info.doctor) {
        const doc = info.doctor;
        const diag = (label: string, value: string, status = ''): string =>
          `<div class="row"><div class="lbl"><b>${label}</b><span class="diag-val${status ? ' ' + status : ''}">${esc(
            value
          )}</span></div></div>`;
        h += `<div class="sec">Diagnostics</div><div class="card">`;
        h += diag('Overlay placement', String(doc.placement || 'unknown'));
        h += diag('Global input', doc.inputOk ? 'Ready' : 'Limited / check permissions', doc.inputOk ? 'ok' : 'warn');
        h += diag('Window guard backend', String(doc.guard || 'unknown'));
        h += diag('Keystroke audio', doc.audioOk ? 'Output device ready' : 'Unavailable', doc.audioOk ? 'ok' : 'warn');
        h += `<div class="row"><div class="lbl"><b>Local diagnostics</b><span>No telemetry · copies version &amp; runtime capabilities</span></div><div class="diag-actions"><button class="btn small" data-refresh-doctor="1">Refresh</button><button class="btn small" data-copy-diag="1">Copy JSON</button></div></div>`;
        h += `</div>`;
      }
      h += `<div class="sec">Getting started</div><div class="card"><button class="row link" data-onboard="1"><span class="ico" style="background:linear-gradient(135deg,#ff9a5d,#e85d3d)"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.6 11.8 7l4.6 1.6-4.6 1.7L10 14.8l-1.8-4.5L3.6 8.6 8.2 7 10 2.6Z"/><path d="M15.8 13.1l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7Z"/></svg></span><div class="lbl"><b>Show welcome guide</b><span>Revisit themes, timer setup, and shortcuts</span></div>${go}</button></div>`;
      h += `<div class="sec">Updates</div><div class="card"><div class="row"><div class="lbl"><b>Version ${esc(
        info.version || ''
      )}</b><span class="diag-val" data-update-status>Check GitHub Releases for a newer installer</span></div><div class="diag-actions"><button class="btn small primary" data-check-updates="1">Check for updates</button><button class="btn small" data-open="releases" data-update-download="1" hidden>Download update</button></div></div></div>`;
      const ic = (bg: string, d: string): string =>
        `<span class="ico" style="background:${bg}"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
      const L = [
        [
          'feature',
          ic('#ff9a3d', '<path d="M10 2.8a5 5 0 0 0-3 9v1.7h6v-1.7a5 5 0 0 0-3-9Z"/><path d="M8 16.5h4"/>'),
          'Suggest a feature',
          'Open an enhancement issue on GitHub',
        ],
        [
          'bug',
          ic('#e5534b', '<path d="M10 3.2 2.8 16h14.4L10 3.2Z"/><path d="M10 8.3v3.4"/><path d="M10 13.9h.01"/>'),
          'Report a problem',
          'File a bug report on GitHub',
        ],
        [
          'help',
          ic('#4f86c6', '<circle cx="10" cy="10" r="7.2"/><path d="M8 8a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6 1v.4"/><path d="M10 13.9h.01"/>'),
          'Documentation & help',
          'Usage guide, shortcuts, and build docs on GitHub',
        ],
      ];
      h += `<div class="sec">Help &amp; GitHub</div><div class="card">${L.map(
        ([k, i, t, d]) => `<button class="row link" data-open="${k}">${i}<div class="lbl"><b>${t}</b><span>${d}</span></div>${go}</button>`
      ).join('')}</div>`;
      h += `<div class="foot"><button data-open="site">github.com/rebizzz/openmoka</button>·<button data-open="releases">Releases</button>·<button data-open="privacy">Privacy</button>·<button data-open="license">AGPL-3.0</button></div>`;
  return h;
}
