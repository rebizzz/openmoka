import { esc, type PanelViewContext } from '../context';

export function renderSettingsPage(ctx: PanelViewContext): string {
  const { state, modeName, time, extra, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  void P;
  const { diary, history, info } = state;
  let { doneDay, calOff, wardTab, deskTab } = state;
  void [modeName, time, extra, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg, diary, history, info, doneDay, calOff, wardTab, deskTab];
  let h = '';
      const pm = find('Permissions');
      const ks = find('Keyboard shortcuts');
      h += `<h1>Settings</h1><p class="lead">How OpenMoka starts, permissions, and links.</p>`;
      h += `<div class="card row about"><img src="mark.webp" onerror="this.src='mark.svg'" alt=""><div class="lbl"><b>OpenMoka</b><span>Version ${esc(
        info.version || '1.7.0'
      )} (${esc(info.platform || 'desktop')}) · Open Source AGPL-3.0 · Free Forever</span></div></div>`;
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
        }).join('')}</div><p class="note">Nothing you type or browse is recorded or sent anywhere — OpenMoka is open-source, runs locally, and you can turn permissions off any time in your system settings.</p>`;
      }
      if (info && info.doctor) {
        const doc = info.doctor;
        h += `<div class="sec">Diagnostics</div><div class="card">`;
        h += `<div class="row"><div class="lbl"><b>Overlay placement</b><span>${esc(String(doc.placement || 'unknown'))}</span></div></div>`;
        h += `<div class="row"><div class="lbl"><b>Global input</b><span>${doc.inputOk ? 'Ready' : 'Limited / check permissions'}</span></div></div>`;
        h += `<div class="row"><div class="lbl"><b>Window guard backend</b><span>${esc(String(doc.guard || 'unknown'))}</span></div></div>`;
        h += `<div class="row"><div class="lbl"><b>Keystroke audio</b><span>${doc.audioOk ? 'Output device ready' : 'Unavailable'}</span></div></div>`;
        h += `<div class="row"><div class="lbl"><b>Local diagnostics</b><span>No telemetry · copies version &amp; runtime capabilities</span></div><div style="display:flex;gap:8px"><button class="btn small" data-refresh-doctor="1">Refresh</button><button class="btn small" data-copy-diag="1">Copy JSON</button></div></div>`;
        h += `</div>`;
      }
      const go =
        '<svg class="go" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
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
  state.doneDay = doneDay;
  state.calOff = calOff;
  state.wardTab = wardTab;
  state.deskTab = deskTab;
  return h;
}
