import { esc, type PanelViewContext } from '../context';

export function renderTimerPage(ctx: PanelViewContext): string {
  const { state, modeName, time, extra, go, reset, skip, sw, find, toggleRow, lengthRow, pillRow } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  const { diary } = state;
  let h = '';
      const [mm, ss] = time.split(':').map(Number);
      const left = (mm || 0) * 60 + (ss || 0);
      const total = ctx.total || left || 1;
      const frac = Math.max(0, Math.min(1, left / total));
      const R = 76;
      const C = 2 * Math.PI * R;

      h += `<h1>Timer</h1><p class="lead">Click the cat’s clock or start here.</p>`;
      const asked = diary.ask != null && diary.log.find((e) => e.at === diary.ask);
      const taskLine = asked
        ? `<div class="taskline"><span class="k">Last session</span><span class="q">Did you finish “${esc(asked.t)}”?</span><div class="ask"><button class="btn small okbtn" data-task-done="1">Done</button><button class="btn small" data-task-done="0">Not yet</button></div></div>`
        : `<label class="taskline"><span class="k">Working on</span><input id="taskIn" type="text" maxlength="120" autocomplete="off" spellcheck="false" placeholder="Add a task…" value="${esc(
            diary.task
          )}" aria-label="This session's task">${
            diary.task
              ? `<button class="tback" data-todo-park="1" title="Back to the list" aria-label="Put the task back on the list">↩</button><button class="tdone" data-task-done="1" title="Done: mark it finished now" aria-label="Mark the task done">✓</button>`
              : ''
          }</label>`;

      const open = diary.todos.filter((x) => !x.done);
      const shut = diary.todos
        .filter((x) => x.done)
        .sort((a, b) => (a.done || 0) - (b.done || 0));
      const todoList =
        `<div class="todos"><span class="k">${open.length ? 'Up next' : 'To-dos'}</span>` +
        open
          .map(
            (x) =>
              `<div class="td" role="button" tabindex="0" data-todo-pick="${esc(x.id)}" aria-label="Work on ${esc(x.t)} now" title="Work on this now"><button class="tck" data-todo-done="${esc(
                x.id
              )}" title="Done" aria-label="Mark “${esc(x.t)}” done">✓</button><span class="tt">${esc(x.t)}</span><span class="wk">Work on it</span><button class="tx" data-todo-del="${esc(
                x.id
              )}" title="Remove" aria-label="Remove “${esc(x.t)}”">×</button></div>`
          )
          .join('') +
        shut
          .map(
            (x) =>
              `<div class="td ticked"><button class="tck" data-todo-undo="${esc(x.id)}" title="Not done yet" aria-label="Put “${esc(
                x.t
              )}” back on the list">✓</button><span class="tt">${esc(x.t)}</span><button class="tx" data-todo-del="${esc(
                x.id
              )}" title="Remove" aria-label="Remove “${esc(x.t)}”">×</button></div>`
          )
          .join('') +
        `<input id="todoIn" type="text" maxlength="120" autocomplete="off" spellcheck="false" placeholder="${
          diary.task || open.length ? 'Add a to-do…' : 'Add a to-do… the first one is what you’re working on'
        }" aria-label="Add a to-do"></div>`;

      const live = /running/i.test(extra);
      h += `<div class="card timer"><div class="dial"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="${R}" fill="var(--white)" stroke="var(--line)" stroke-width="10"/><circle cx="85" cy="85" r="${R}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(
        C * frac
      ).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 85 85)" style="transition:stroke-dasharray .6s"/></svg><div class="c"><div class="mode">${esc(
        modeName
      )}</div><div class="time">${esc(time)}</div><div class="state${live ? ' live' : ''}">${
        extra ? `<i aria-hidden="true"></i>${esc(extra)}` : ''
      }</div></div></div><div class="ctrl">`;

      if (sw) {
        h += `<div class="pills">${(sw.it.sub || [])
          .map(
            (o, j) =>
              `<button class="${o.on ? 'on' : ''}" aria-pressed="${!!o.on}" aria-label="Switch to ${esc(o.t)}" ${P([
                ...sw.p,
                j,
              ])}>${esc(o.t.replace(' break', ''))}</button>`
          )
          .join('')}</div>`;
      }
      if (go) {
        const pause = /pause/i.test(go.it.t);
        const goIcon = pause
          ? '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor"/>'
          : '<path d="M7.5 4.8v14.4a1 1 0 0 0 1.5.86l11.5-7.2a1 1 0 0 0 0-1.72L9 3.94a1 1 0 0 0-1.5.86Z" fill="currentColor"/>';
        h += `<button class="btn primary" ${P(go.p)}><svg class="btn-ico" viewBox="0 0 24 24" aria-hidden="true">${goIcon}</svg><span>${esc(
          go.it.t
        )}</span></button>`;
      }
      h += `<div class="two">${reset ? `<button class="btn" ${P(reset.p)}>Reset</button>` : ''}${
        skip ? `<button class="btn" ${P(skip.p)}>${esc(skip.it.t)}</button>` : ''
      }</div></div>${taskLine}${todoList}</div>`;

      const pre = find('Timer preset');
      h += `<div class="sec">Session lengths</div><div class="card">`;
      if (pre) {
        h += pillRow(pre, 'Preset', 'Pick a ready-made rhythm', (t) => t.split(' · ')[0]);
        const actions = (pre.it.sub || [])
          .map((o, j) => ({ o, j }))
          .filter(({ o }) => !o.sep && /^(Save|Remove)/.test(o.t));
        if (actions.length) {
          h += `<div class="row"><div class="lbl"><b>Custom presets</b><span>Save or clear your own lengths</span></div><div class="pills">${actions
            .map(
              ({ o, j }) =>
                `<button class="${o.en ? '' : 'off'}"${o.en ? '' : ' disabled'} aria-label="${esc(o.t)}" ${P([
                  ...pre.p,
                  j,
                ])}>${esc(o.t.replace(' current lengths as preset', '').replace(' saved presets', ''))}</button>`
            )
            .join('')}</div></div>`;
        }
      }
      h += lengthRow('Focus:', 'Focus', 'Minutes per session');
      h += lengthRow('Short break:', 'Short break', 'Minutes');
      h += lengthRow('Long break:', 'Long break', 'Minutes');
      h += lengthRow('Long break every', 'Long break after', 'Focus sessions') + `</div>`;

      h += `<div class="sec">Breaks</div><div class="card">${toggleRow(
        find('Cat lies across'),
        'Nap breaks take over the screen',
        'The cat lies across your screen so you step away'
      )}${toggleRow(find('Start next focus'), 'Start the next focus on its own', 'No click needed when a break ends')}</div>`;
  return h;
}
