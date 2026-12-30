// Panel HTML renderer, kept DOM-mutation-free so panel.ts owns all patching/state.
import {
  ACC_IDS,
  AMBG,
  AMBI,
  COAT_FALLBACK,
  COAT_IMG,
  DESK_COL,
  MIXES,
  NAV_ICONS,
  NOTE_COLORS,
  NOTE_STYLES,
  PAGES,
} from './panel-assets';
import type {
  HistoryEntry,
  MenuSubItem,
  PanelViewState,
} from './panel-types';

export const esc = (value: unknown): string =>
  String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });

export function fitAccessories(): void {
  const accBox: Record<string, string> = {};
  document.querySelectorAll<SVGSVGElement>('svg.accart').forEach((svg) => {
    const id = svg.dataset.acc;
    const g = id && document.getElementById(id);
    if (!g || !id) return;
    if (!accBox[id]) {
      const defs = document.getElementById('catDefs');
      if (!defs) return;
      let probe = document.getElementById('accProbe') as unknown as SVGUseElement | null;
      if (!probe) {
        probe = document.createElementNS('http://www.w3.org/2000/svg', 'use') as SVGUseElement;
        probe.id = 'accProbe';
        defs.appendChild(probe);
      }
      probe.setAttribute('href', '#' + id);
      const b = probe.getBBox();
      if (!b.width) return;
      const r = 64 / 46;
      const w = Math.max(b.width, b.height * r) * 1.5;
      const h = w / r;
      accBox[id] = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h]
        .map((v) => +v.toFixed(1))
        .join(' ');
    }
    svg.setAttribute('viewBox', accBox[id]);
  });
}

export function buildPanelHtml(state: PanelViewState): string {
  const { diary, history, info, page, model } = state;
  let { doneDay, calOff, wardTab, deskTab } = state;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  type MenuField = { it: MenuSubItem; p: number[] };
  const find = (
    prefix: string,
    list: MenuSubItem[] = model,
    base: number[] = []
  ): MenuField | null => {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item.sep && item.t && item.t.startsWith(prefix)) return { it: item, p: [...base, i] };
    }
    return null;
  };
  const sub = (field: MenuField | null, prefix: string): MenuField | null => {
    if (!field?.it.sub) return null;
    const i = field.it.sub.findIndex((o) => !o.sep && o.t.startsWith(prefix));
    return i < 0 ? null : { it: field.it.sub[i], p: [...field.p, i] };
  };
  const toggleRow = (
    field: MenuField | null,
    title: string,
    subText = ''
  ): string =>
    field
      ? `<button class="row" role="switch" aria-checked="${!!field.it.on}" aria-label="${esc(
          title || field.it.t
        )}" ${P(field.p)}><div class="lbl"><b>${esc(title || field.it.t)}</b>${
          subText ? `<span>${esc(subText)}</span>` : ''
        }</div><span class="switch${field.it.on ? ' on' : ''}"></span></button>`
      : '';
  const lengthRow = (prefix: string, title: string, subText: string): string => {
    const field = find(prefix);
    if (!field) return '';
    return `<div class="row"><div class="lbl"><b>${esc(title)}</b><span>${esc(
      subText
    )}</span></div><div class="pills">${(field.it.sub || [])
      .map(
        (o, j) =>
          `<button class="${o.on ? 'on' : ''}" aria-pressed="${!!o.on}" aria-label="${esc(
            title
          )} ${esc(o.t)}" ${P([...field.p, j])}>${parseInt(o.t, 10)}</button>`
      )
      .join('')}</div></div>`;
  };
  const pillRow = (
    field: MenuField | null,
    title: string,
    subText: string,
    label: (value: string) => string = (value) => value
  ): string =>
    field
      ? `<div class="row"><div class="lbl"><b>${esc(title)}</b>${
          subText ? `<span>${esc(subText)}</span>` : ''
        }</div><div class="pills">${(field.it.sub || [])
          .map((o, j) =>
            o.sep || !o.en || o.toggle || /…$|^(Save|Remove|Turn all)/.test(o.t)
              ? ''
              : `<button class="${o.on ? 'on' : ''}" aria-pressed="${!!o.on}" aria-label="${esc(
                  title
                )} ${esc(o.t)}" ${P([...field.p, j])}>${esc(label(o.t))}</button>`
          )
          .join('')}</div></div>`
      : '';
  const tile = (key: string): string => {
    const [bg, svg] = NAV_ICONS[key];
    return `<span class="tile" style="background:${bg}"><svg viewBox="0 0 24 24">${svg}</svg></span>`;
  };
  const aicon = (id: string, cls = ''): string =>
    `<span class="aico${cls}"><svg viewBox="0 0 24 24">${AMBI[id].ic}</svg></span>`;
  const TOMATO_PAD =
    '<ellipse cx="0" cy="7" rx="26" ry="9" fill="#B83E2C"/><ellipse cx="0" cy="4" rx="26" ry="9" fill="#E2553F"/><ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/><path d="M-24 0 C-22 -5 -17 -6 -14 -3 C-17 0 -21 1 -24 0Z" fill="#3F8C4D"/>';
  const miniPadSvg = (pad: unknown): string =>
    Array.isArray(pad) && pad.length >= 2
      ? `<ellipse cx="0" cy="7" rx="26" ry="9" fill="${String(
          pad[1]
        )}"/><ellipse cx="0" cy="4" rx="26" ry="9" fill="${String(
          pad[0]
        )}"/><ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/>`
      : TOMATO_PAD;
  const deskSvg = (kind: string, name: string, idx = 0): string => {
    const col = DESK_COL[kind]?.[name];
    if (!col) return '';
    if (kind === 'kb') {
      return (
        `<rect x="2" y="7" width="40" height="19" rx="3.5" fill="${String(col[0])}"/>` +
        [10.5, 15, 19.5]
          .map((y, r) =>
            Array.from({ length: 6 }, (_, i) => {
              const fill = r === 2 && i === 5 ? col[2] : col[1];
              return `<rect x="${5 + i * 6}" y="${y}" width="5" height="3.4" rx="1" fill="${String(
                fill
              )}"/>`;
            }).join('')
          )
          .join('')
      );
    }
    if (kind === 'mouse') {
      const [shell, base, seam, well, wheel, pad] = col;
      const id = 'mg' + idx;
      return (
        `<defs><radialGradient id="${id}" cx="34%" cy="29%" r="77%">${(shell as string[])
          .map(
            (color, k) =>
              `<stop offset="${[0, 0.53, 0.83, 1][k]}" stop-color="${String(color)}"/>`
          )
          .join('')}</radialGradient></defs>` +
        miniPadSvg(pad) +
        `<g transform="translate(1 -3)"><ellipse cx="1.5" cy="8" rx="10.6" ry="5.1" fill="#55291D" opacity=".22"/><g transform="rotate(8)">` +
        `<path d="M0 -11 C6 -11 9.5 -6 10 .8 C11 9 7.5 13.3 .5 13.3 C-6 13.3 -10.5 9.6 -10 2 C-9.5 -5 -6 -11 0 -11Z" fill="${String(
          base
        )}"/>` +
        `<path d="M0 -12.8 C6 -12.8 9 -7.6 9.7 -1 C10.8 6.6 7.3 10.9 .5 11.1 C-6.3 11.3 -10.5 7.2 -9.9 0 C-9.5 -7.5 -6 -12.8 0 -12.8Z" fill="url(#${id})"/>` +
        `<g transform="translate(0 -1.6) rotate(180)"><path d="M0 -12.4 V.5 M-9.6 -.4 Q0 2.4 9.5 -.8" fill="none" stroke="${String(
          seam
        )}" stroke-width=".6"/><rect x="-2" y="-9.8" width="4" height="7.7" rx="2" fill="${String(
          well
        )}"/><rect x="-1.25" y="-8.5" width="2.5" height="4.8" rx="1.25" fill="${String(
          wheel
        )}"/></g></g></g>`
      );
    }
    return (
      String(col[4] || '') +
      `<rect x="5" y="5" width="34" height="22" rx="4" fill="${String(
        col[0]
      )}" stroke="${String(col[1])}" stroke-width=".8"/>` +
      `<rect x="9" y="8.5" width="26" height="11" rx="2" fill="${String(col[2])}"/>` +
      `<text x="22" y="17.4" text-anchor="middle" font-size="8.5" font-weight="800" fill="${String(
        col[3]
      )}" font-family="ui-rounded, system-ui, sans-serif">25</text>` +
      `<rect x="9" y="22" width="26" height="2" rx="1" fill="${String(
        col[3]
      )}" opacity=".8"/>`
    );
  };
    const [modeName = 'Focus', time = '25:00', extra = ''] = (model[0]?.t || '').split(' · ');
    document.body.className = /short/i.test(modeName) ? 'short' : /long/i.test(modeName) ? 'long' : '';

    const go = model[1];
    const reset = find('Reset');
    const skip = find('Skip to');
    const sw = find('Switch to');
    const activeCoatName = (find('Coat')?.it.sub || []).find((o) => o.on)?.t || '';
    const activeCoat = COAT_IMG[activeCoatName] || 'cat';
    document.documentElement.dataset.coat = activeCoat === 'cat' ? 'black' : activeCoat;
    document.documentElement.dataset.cursor = 'mochi';
    let h = '';

    if (page === 'timer') {
      const len = find(modeName + ':');
      const [mm, ss] = time.split(':').map(Number);
      const left = (mm || 0) * 60 + (ss || 0);
      const total = len ? (parseInt(len.it.t.split(':')[1], 10) || 25) * 60 : left || 1;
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
              `<div class="td" data-todo-pick="${esc(x.id)}" title="Work on this now"><button class="tck" data-todo-done="${esc(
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

      h += `<div class="card timer"><div class="dial"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="${R}" fill="var(--white)" stroke="var(--line)" stroke-width="10"/><circle cx="85" cy="85" r="${R}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(
        C * frac
      ).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 85 85)" style="transition:stroke-dasharray .6s"/></svg><div class="c"><div class="mode">${esc(
        modeName
      )}</div><div class="time">${esc(time)}</div><div class="state">${esc(extra)}</div></div></div><div class="ctrl">`;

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
      if (go) h += `<button class="btn primary" data-p="1">${esc(go.t)}</button>`;
      h += `<div class="two">${reset ? `<button class="btn" ${P(reset.p)}>Reset</button>` : ''}${
        skip ? `<button class="btn" ${P(skip.p)}>${esc(skip.it.t)}</button>` : ''
      }</div></div>${taskLine}${todoList}</div>`;

      const pre = find('Timer preset');
      h += `<div class="sec">Session lengths</div><div class="card">`;
      if (pre) h += pillRow(pre, 'Preset', 'Pick a ready-made rhythm', (t) => t.split(' · ')[0]);
      h += lengthRow('Focus:', 'Focus', 'Minutes per session');
      h += lengthRow('Short break:', 'Short break', 'Minutes');
      h += lengthRow('Long break:', 'Long break', 'Minutes');
      h += lengthRow('Long break every', 'Long break after', 'Focus sessions') + `</div>`;

      h += `<div class="sec">Breaks</div><div class="card">${toggleRow(
        find('Cat lies across'),
        'Nap breaks take over the screen',
        'The cat lies across your screen so you step away'
      )}${toggleRow(find('Start next focus'), 'Start the next focus on its own', 'No click needed when a break ends')}</div>`;
    } else if (page === 'stats') {
      const iso = (d: Date): string =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
      const day = (n: number): Date => {
        const d = new Date();
        d.setHours(12, 0, 0, 0);
        d.setDate(d.getDate() - n);
        return d;
      };
      const rec = (d: Date): HistoryEntry => history[iso(d)] || { count: 0, minutes: 0 };
      let streak = 0;
      for (let n = rec(day(0)).count ? 0 : 1; rec(day(n)).count; n++) streak++;
      let best = 0;
      let run = 0;
      let prev: Date | null = null;
      for (const k of Object.keys(history)
        .filter((k) => history[k].count)
        .sort()) {
        const d = new Date(k + 'T12:00:00');
        run = prev && Math.round((d.getTime() - prev.getTime()) / 864e5) === 1 ? run + 1 : 1;
        best = Math.max(best, run);
        prev = d;
      }
      const gf = find('Daily goal');
      const goal = gf ? parseInt(gf.it.t.split(':')[1], 10) || 4 : 4;
      const t = rec(day(0));
      const week = [...Array(7)].map((_, i) => ({ d: day(6 - i), r: rec(day(6 - i)) }));
      const wkMin = week.reduce((a, x) => a + x.r.minutes, 0);
      const wkCount = week.reduce((a, x) => a + x.r.count, 0);
      const lastWk = [...Array(7)].reduce((a, _, i) => a + rec(day(7 + i)).minutes, 0);
      const hm = (m: number): string =>
        m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}` : `${m}m`;
      const diff = wkMin - lastWk;
      const vs = !lastWk
        ? { text: `${wkCount} session${wkCount === 1 ? '' : 's'}`, cls: '' }
        : !diff
        ? { text: 'Same as last week', cls: '' }
        : { text: `${diff > 0 ? '▲' : '▼'} ${hm(Math.abs(diff))} vs last week`, cls: diff > 0 ? ' up' : ' down' };

      const lead =
        streak >= 2
          ? `You’re on a ${streak}-day streak. Keep it going!`
          : t.count
          ? 'Nice start! Come back tomorrow to build a streak.'
          : 'Finish a focus session today to start a streak.';
      const frac = Math.min(1, t.count / goal);
      const R = 22;
      const C = 2 * Math.PI * R;
      h += `<h1>Your stats</h1><p class="lead">${lead}</p>`;
      h += `<div class="sec">Focus</div><div class="tiles3">
        <div class="tile3"><span class="k">Streak</span><b>${streak}<small> day${streak === 1 ? '' : 's'}</small></b><span class="s">${
        streak && streak >= best ? '🔥 Your best yet' : `Best: ${best} day${best === 1 ? '' : 's'}`
      }</span></div>
        <div class="tile3 goal"><div><span class="k">Today</span><b>${t.count}<small> / ${goal}</small></b><span class="s">${
        t.count >= goal ? 'Goal reached 🎉' : t.minutes ? hm(t.minutes) + ' focused' : 'Sessions toward your goal'
      }</span></div><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="${R}" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="${R}" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(
        C * frac
      ).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 27 27)"/></svg></div>
        <div class="tile3"><span class="k">This week</span><b>${hm(wkMin)}</b><span class="s${vs.cls}">${vs.text}</span></div></div>`;

      const top = Math.max(goal, ...week.map((x) => x.r.count), 1);
      const sWeek =
        `<div class="card chart"><div class="chead"><b>Last 7 days</b><span><i></i>Daily goal: ${goal}</span></div><div class="bars">${week
          .map(
            ({ d, r }, i) =>
              `<div class="bar${i === 6 ? ' today' : ''}" title="${r.count} session${r.count === 1 ? '' : 's'}, ${hm(
                r.minutes
              )}"><div class="track"><i style="height:${r.count ? Math.max(6, (r.count / top) * 100) : 3}%"><em>${
                r.count || ''
              }</em></i></div><span>${i === 6 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })}</span></div>`
          )
          .join('')}<div class="goalline" style="bottom:${22 + (goal / top) * 104}px"></div></div></div>`;

      const sGoal = `<div class="sec">Daily goal</div><div class="card">${lengthRow('Daily goal', 'Daily goal', 'Focus sessions a day')}</div>`;

      const since = iso(day(29));
      const recent = diary.log.filter((e) => e && e.d >= since);
      const PARTS: Array<[string, string, (x: number) => boolean]> = [
        ['Morning', '5–12', (x) => x >= 5 && x < 12],
        ['Afternoon', '12–5', (x) => x >= 12 && x < 17],
        ['Evening', '5–10', (x) => x >= 17 && x < 22],
        ['Night', '10–5', (x) => x >= 22 || x < 5],
      ];
      const pm = PARTS.map(([, , fn]) => recent.filter((e) => fn(e.h)).reduce((a, e) => a + (e.m || 0), 0));
      const pmax = Math.max(...pm);
      const bi = pmax ? pm.indexOf(pmax) : -1;
      const sBest = `<div class="sec">When you focus best</div><div class="card chart">${
        bi < 0
          ? `<div class="empty-note">Finish a few focus sessions and your cat will tell you which part of the day works best for you.</div>`
          : `<div class="chead"><b>You focus best in the ${PARTS[bi][0].toLowerCase()}</b><span>Last 30 days</span></div><div class="tod">${PARTS.map(
              ([n, r], i) =>
                `<div class="${i === bi ? 'best' : ''}" title="${hm(pm[i])} in the ${n.toLowerCase()}"><div class="trk"><i style="height:${pm[i] ? Math.max(8, (pm[i] / pmax) * 100) : 4}%"></i></div><b>${n}</b><span>${
                  pm[i] ? hm(pm[i]) : r
                }</span></div>`
            ).join('')}</div>`
      }</div>`;

      const wk = iso(day(6));
      const tasks = diary.log.filter((e) => e && e.t && e.d >= wk).sort((a, b) => b.at - a.at);
      const nDone = tasks.filter((e) => e.ok === true).length;
      let doneHtml = `<div class="sec">What you got done</div><div class="card done">`;
      if (!tasks.length) {
        doneHtml += `<div class="empty-note">Type what you’re working on above the timer. After each session your cat asks if you finished it, and it shows up here.</div>`;
      } else {
        doneHtml += `<div class="gd-top"><b>This week</b><span>${nDone} of ${tasks.length} done</span></div><div class="gd-week" role="tablist">`;
        for (let n = 6; n >= 0; n--) {
          const d = day(n);
          const k = iso(d);
          const list = tasks.filter((e) => e.d === k);
          const ok = list.filter((e) => e.ok === true).length;
          const pct = list.length ? Math.round((ok / list.length) * 100) : 0;
          doneHtml += `<button role="tab" aria-selected="${n === doneDay}" class="gd-day${n === doneDay ? ' on' : ''}${list.length ? '' : ' none'}" data-doneday="${n}" title="${list.length ? `${ok} of ${list.length} done` : 'Nothing logged'}"><small>${
            n === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })
          }</small><b>${d.getDate()}</b><i style="--p:${pct}%"></i><em>${list.length ? ok : '–'}</em></button>`;
        }
        doneHtml += `</div>`;
        const k = iso(day(doneDay));
        const list = tasks.filter((e) => e.d === k);
        const minsDone = list.reduce((a, e) => a + (e.m || 0), 0);
        const label =
          doneDay === 0
            ? 'Today'
            : doneDay === 1
            ? 'Yesterday'
            : day(doneDay).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
        doneHtml += `<div class="dh"><span>${label}</span>${
          list.length
            ? `<span>${list.filter((e) => e.ok === true).length} done${
                minsDone
                  ? ` · ${
                      minsDone >= 60
                        ? `${Math.floor(minsDone / 60)} h${minsDone % 60 ? ` ${minsDone % 60} min` : ''}`
                        : `${minsDone} min`
                    } focused`
                  : ''
              }</span>`
            : ''
        }</div><div class="gd-list">`;
        if (!list.length) doneHtml += `<div class="gd-empty">Nothing logged ${doneDay === 0 ? 'yet today' : 'this day'}.</div>`;
        for (const e of list) {
          const at = new Date(e.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
          const cls = e.ok === true ? 'y' : e.ok === false ? 'n' : 'u';
          const mark = e.ok === true ? '✓' : e.ok === false ? '…' : '·';
          doneHtml += `<div class="ti ${cls}" title="${e.ok === true ? 'Done' : e.ok === false ? 'Not finished yet' : 'Not answered'}${e.m ? ` · ${e.m} min` : ''}"><em>${mark}</em><span>${esc(e.t)}</span><small>${at}</small></div>`;
        }
        doneHtml += `</div>`;
      }
      doneHtml += `</div>`;

      // Calendar heatmap: minute-based shading with Monday-first weekday labels
      const nowD = new Date();
      const allKeys = Object.keys(history).filter((k) => history[k] && history[k].count > 0);
      const firstDay = allKeys.length ? new Date(allKeys.sort()[0] + 'T12:00:00') : nowD;
      const minOff = (firstDay.getFullYear() - nowD.getFullYear()) * 12 + firstDay.getMonth() - nowD.getMonth();
      calOff = Math.max(minOff, Math.min(0, calOff));
      const calM = new Date(nowD.getFullYear(), nowD.getMonth() + calOff, 1, 12);
      const yr = calM.getFullYear();
      const mo = calM.getMonth();
      const daysInMo = new Date(yr, mo + 1, 0).getDate();
      const firstDow = (calM.getDay() + 6) % 7;
      const todayIso = iso(day(0));
      const wd = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'narrow' }));
      const shade = (m: number) => (!m ? '' : m < 30 ? ' l1' : m < 60 ? ' l2' : m < 120 ? ' l3' : ' l4');
      let calCells = wd.map((l) => `<em>${l}</em>`).join('');
      for (let i = 0; i < firstDow; i++) calCells += `<i></i>`;
      let moMin = 0;
      for (let d = 1; d <= daysInMo; d++) {
        const key = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const r = history[key] || { count: 0, minutes: 0 };
        const c = r.count || 0;
        const m = r.minutes || 0;
        moMin += m;
        calCells += `<i class="d${shade(m)}${key === todayIso ? ' today' : ''}" title="${
          c ? `${c} session${c === 1 ? '' : 's'}, ${hm(m)}` : 'No focus'
        }">${d}</i>`;
      }
      const calHtml = `<div class="sec">Calendar</div><div class="card cal"><div class="calhead"><button class="ibtn" data-cal="-1" aria-label="Previous month"${
        calOff <= minOff ? ' disabled' : ''
      }>‹</button><div><b>${calM.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><span>${
        moMin ? `${hm(moMin)} focused` : 'No focus yet'
      }</span></div><button class="ibtn" data-cal="1" aria-label="Next month"${
        calOff >= 0 ? ' disabled' : ''
      }>›</button></div><div class="grid">${calCells}</div><div class="calkey">Less <i class="d"></i><i class="d l1"></i><i class="d l2"></i><i class="d l3"></i><i class="d l4"></i> More</div></div>`;

      // All-time totals
      const totCount = allKeys.reduce((a, k) => a + (history[k].count || 0), 0);
      const totMin = allKeys.reduce((a, k) => a + (history[k].minutes || 0), 0);
      const totDays = allKeys.length;
      const totalsHtml = `<div class="sec">All time</div><div class="card totals"><div><b>${hm(totMin)}</b><span>Focus time</span></div><div><b>${totCount}</b><span>Sessions</span></div><div><b>${totDays}</b><span>Days focused</span></div><div><b>${best} day${
        best === 1 ? '' : 's'
      }</b><span>Best streak</span></div></div>`;

      h = h.replace('<div class="sec">Focus</div><div class="tiles3">', doneHtml + sWeek + calHtml + sBest + totalsHtml + sGoal + '<div class="sec">Focus</div><div class="tiles3">');
    } else if (page === 'cat') {
      const coat = find('Coat');
      h += `<h1>Your cat</h1><p class="lead">Pick a coat, dress your cat up, and choose how it behaves.</p><div class="sec" style="margin-top:4px">Coat</div>`;
      if (coat) {
        h += `<div class="card"><div class="coats">${(coat.it.sub || [])
          .map((o, j) => {
            const img = COAT_IMG[o.t] || 'cat';
            const fill = COAT_FALLBACK[o.t] || '#18161C';
            return `<button class="coat${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="Coat ${esc(o.t)}" ${P([
              ...coat.p,
              j,
            ])}><img src="coats/${img}.webp" alt="" onerror="this.outerHTML='<svg class=coat-fallback viewBox=\\'0 0 64 56\\'><circle cx=32 cy=32 r=18 fill=\\'${fill}\\' stroke=\\'#2b232022\\'/><polygon points=18,22 20,8 29,18 fill=\\'${fill}\\'/><polygon points=46,22 44,8 35,18 fill=\\'${fill}\\'/></svg>'"><span>${esc(
              o.t
            )}</span></button>`;
          })
          .join('')}</div></div>`;
      }

      const SLOTS = [
        ['Headwear', 'Hats'],
        ['Eyewear', 'Glasses'],
        ['Neckwear', 'Neck'],
      ];
      const groups = SLOTS.map(([t, short]) => ({ t, short, g: find(t) })).filter(
        (x): x is { t: string; short: string; g: MenuField } => x.g !== null
      );
      if (groups.length) {
        if (!groups.some((x) => x.t === wardTab)) wardTab = groups[0].t;
        const clearAcc = find('Remove all accessories');
        const hasAnyAcc = groups.some((x) =>
          (x.g.it.sub || []).some((o) => o.on && o.t !== 'None')
        );
        h += `<div class="sec">Accessories</div><div class="card ward"><div class="ward-top"><div class="pills" role="tablist">${groups
          .map(
            (x) =>
              `<button role="tab" aria-selected="${x.t === wardTab}" class="${
                x.t === wardTab ? 'on' : ''
              }" data-ward="${x.t}">${x.short}</button>`
          )
          .join('')}</div>${
          clearAcc && hasAnyAcc
            ? `<button class="btn small" aria-label="Remove all accessories" ${P(clearAcc.p)}>Take all off</button>`
            : ''
        }</div>`;
        for (const x of groups) {
          const subItems = x.g.it.sub || [];
          const noneJ = subItems.findIndex((o) => o.t === 'None');
          h += `<div class="ward-pane${x.t === wardTab ? ' show' : ''}">${subItems
            .map((o, j) => {
              if (j === noneJ) return '';
              const path = o.on && noneJ >= 0 ? [...x.g.p, noneJ] : [...x.g.p, j];
              const aid = ACC_IDS[o.t] || '';
              return `<button class="acc${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="${x.t} ${esc(o.t)}${
                o.on ? ' (click to take off)' : ''
              }" title="${esc(o.t)}${o.on ? ' · click to take off' : ''}" ${P(path)}><svg class="accart" data-acc="${aid}" aria-hidden="true"><use href="#${aid}"/></svg><span>${esc(
                o.t
              )}</span></button>`;
            })
            .join('')}</div>`;
        }
        h += `</div>`;
      }

      const DESKS = [
        ['Keyboard style', 'Keyboard', 'kb'],
        ['Mouse style', 'Mouse', 'mouse'],
        ['Clock style', 'Clock', 'clock'],
      ]
        .map(([t, short, k]) => ({ t, short, k, g: find(t) }))
        .filter((x): x is { t: string; short: string; k: string; g: MenuField } => x.g !== null);
      if (DESKS.length) {
        if (!DESKS.some((x) => x.t === deskTab)) deskTab = DESKS[0].t;
        h += `<div class="sec">Desk</div><div class="card ward"><div class="ward-top"><div class="pills" role="tablist">${DESKS.map(
          (x) =>
            `<button role="tab" aria-selected="${x.t === deskTab}" class="${
              x.t === deskTab ? 'on' : ''
            }" data-desk="${x.t}">${x.short}</button>`
        ).join('')}</div></div>`;
        for (const x of DESKS) {
          h += `<div class="ward-pane${x.t === deskTab ? ' show' : ''}">${(x.g.it.sub || [])
            .map(
              (o, j) =>
                `<button class="acc${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="${x.short} ${esc(o.t)}" title="${esc(
                  o.t
                )}" ${P([...x.g.p, j])}><svg class="deskart" viewBox="${
                  x.k === 'mouse' ? '-27 -16 54 34' : '0 0 44 30'
                }" aria-hidden="true">${deskSvg(x.k, o.t, j)}</svg><span>${esc(o.t)}</span></button>`
            )
            .join('')}</div>`;
        }
        h += `</div>`;
      }

      const noteSetting = diary.settings.note;
      const noteColorSetting = diary.settings.noteColor;
      const nst =
        typeof noteSetting === 'string' && NOTE_STYLES.some(([k]) => k === noteSetting)
          ? noteSetting
          : 'classic';
      const ncol =
        typeof noteColorSetting === 'string' && NOTE_COLORS[noteColorSetting]
          ? noteColorSetting
          : 'yellow';
      const nc = NOTE_COLORS[ncol];
      const nvars = `--p1:${nc[0]};--p2:${nc[1]};--p3:${nc[2]};--p4:${nc[3]};--nink:${nc[4]}`;
      const tnOn = diary.settings.taskNote !== 'off';
      h += `<div class="sec">Task note</div><div class="card"><button class="row" role="switch" aria-checked="${tnOn}" aria-label="Task note" data-tasknote="${
        tnOn ? 'off' : 'on'
      }"><div class="lbl"><b>Task note</b><span>A sticky note by the cat with what you’re working on</span></div><span class="switch${
        tnOn ? ' on' : ''
      }"></span></button>${
        tnOn
          ? `<div class="notes" style="${nvars}">${NOTE_STYLES.map(
              ([k, n]) =>
                `<button class="nt${k === nst ? ' on' : ''}" aria-pressed="${
                  k === nst
                }" aria-label="Task note ${n}" data-note="${k}"><span class="stage"><span class="mn v-${k}${
                  k === 'classic' ? '' : ' hd'
                }"><b>Working on</b>Finish the slides</span></span>${n}</button>`
            ).join('')}</div><div class="ncolors"><span>Colour</span>${Object.entries(NOTE_COLORS)
              .map(
                ([k, c]) =>
                  `<button class="${k === ncol ? 'on' : ''}" aria-pressed="${
                    k === ncol
                  }" aria-label="Note colour ${k}" title="${k[0].toUpperCase() + k.slice(1)}" data-notecolor="${k}" style="background:${
                    c[1]
                  }"></button>`
              )
              .join('')}</div>`
          : ''
      }</div>`;

      h += `<div class="sec">Desktop</div><div class="card">${toggleRow(
        find('Show cat on desktop'),
        'Show the cat on your desktop'
      )}${toggleRow(
        find('Hide cat when an app is full screen'),
        'Hide during full screen',
        'Steps aside for full-screen videos, games and slideshows'
      )}${toggleRow(find('Show the key'), 'Show the key the cat presses', 'A little key pops up as you type')}${pillRow(
        find('Cat size'),
        'Size',
        'How big the cat is on your desktop'
      )}`;
      const mv = find('Move cat');
      if (mv)
        h += `<div class="row"><div class="lbl"><b>Lost your cat?</b><span>Bring it back to the bottom-right corner</span></div><button class="btn small" ${P(
          mv.p
        )}>Move to corner</button></div>`;
      h += `</div>`;
    } else if (page === 'sound') {
      h += `<h1>Sounds</h1><p class="lead">Cat sounds, keyboard clicks and background mixes.</p><div class="card">${toggleRow(
        find('Sounds'),
        'Cat sounds',
        'Purrs, chimes and soft meows'
      )}</div>`;

      const kb = find('Keyboard Sound');
      if (kb) {
        const KS: Record<string, [string, string]> = {
          Off: ['Off', 'Silent keys'],
          Classic: ['Classic', 'A real keyboard, as recorded'],
          Deep: ['Deep', 'Lower and warmer'],
          Crisp: ['Crisp', 'Brighter and snappier'],
          Soft: ['Soft', 'Muffled, for late nights'],
        };
        const kbSub = kb.it.sub || [];
        const pickJ = kbSub.findIndex((o) => o.t.endsWith('…'));
        const own = kbSub.find((o) => !o.sep && !o.en && o.on);
        h += `<div class="sec">Keyboard sound</div><div class="card"><div class="sounds">${kbSub
          .map((o, j) =>
            KS[o.t]
              ? `<button class="snd${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="Keyboard sound ${esc(
                  o.t
                )}" ${P([...kb.p, j])}><b>${KS[o.t][0]}</b><span>${KS[o.t][1]}</span></button>`
              : ''
          )
          .join('')}${
          pickJ >= 0
            ? `<button class="snd${own ? ' on' : ''}" aria-label="Keyboard sound from your own file" ${P([
                ...kb.p,
                pickJ,
              ])}><b>Your own…</b><span>${own ? esc(own.t) : 'Pick an audio file'}</span></button>`
            : ''
        }</div></div>`;
      }

      const bg = find('Background sounds');
      if (bg) {
        const lv: Record<string, number> = {};
        for (const g of bg.it.sub || []) {
          for (const o of g.sub || []) {
            const [n, v] = o.t.split(': ');
            const id = Object.keys(AMBI).find((k) => AMBI[k].n === n);
            if (id) lv[id] = parseInt(v, 10) || 0;
          }
        }
        const on = Object.keys(AMBI).filter((id) => lv[id] > 0);
        const off = sub(bg, 'Turn all off');
        h += `<div class="sec">Background sounds</div><div class="card">${
          on.length
            ? on
                .map(
                  (id) =>
                    `<div class="row mixrow">${aicon(id, ' on')}<div class="lbl"><b>${esc(
                      AMBI[id].n
                    )}</b></div><div class="vol"><input type="range" class="vol" min="0" max="100" step="1" value="${
                      lv[id]
                    }" data-amb="${id}" aria-label="${esc(AMBI[id].n)} volume" style="--v:${
                      lv[id]
                    }%"><output>${lv[id]}%</output></div><button class="x" data-ambt="${id}" aria-label="Turn off ${esc(
                      AMBI[id].n
                    )}">×</button></div>`
                )
                .join('')
            : `<div class="row"><div class="lbl"><b>Nothing playing</b><span>Pick a mix or tap sounds below to layer your own</span></div></div>`
        }${toggleRow(sub(bg, 'Only during focus'), 'Only during focus sessions', 'Quiet on breaks and while paused')}${
          on.length && off
            ? `<div class="row"><div class="lbl"><b>${on.length} sound${
                on.length > 1 ? 's' : ''
              } playing</b></div><button class="btn small" ${P(off.p)}>Turn all off</button></div>`
            : ''
        }</div>`;

        h += `<div class="sec">Mixes</div><div class="mixes">${MIXES.map(([n, mix], j) => {
          const cur = on.length === Object.keys(mix).length && on.every((id) => lv[id] === mix[id]);
          return `<button class="mix${cur ? ' on' : ''}" data-mix="${j}" aria-pressed="${cur}"><span class="ics">${Object.keys(mix)
            .map((id) => `<svg viewBox="0 0 24 24">${AMBI[id].ic}</svg>`)
            .join('')}</span><b>${esc(n)}</b></button>`;
        }).join('')}</div>`;

        h += `<div class="sec">All sounds</div><div class="card agroups"><div class="atiles">${AMBG.flatMap(([, list]) => list)
          .map(
            ([id, n]) =>
              `<button class="atile${lv[id] ? ' on' : ''}" data-ambt="${id}" aria-pressed="${
                lv[id] > 0
              }">${aicon(id)}<b>${esc(n)}</b></button>`
          )
          .join('')}</div></div>`;
      }
    } else if (page === 'guard') {
      const g = find('Doom-scroll guard');
      h += `<h1>Focus guard</h1><p class="lead">While a focus session runs, your cat keeps distractions away.</p>`;
      if (g) {
        const on = sub(g, 'Swat');
        const edit = sub(g, 'Edit');
        const live = on && on.it.on;
        const STYLES = [
          ['Gentle', 'Gentle', 'Your cat warns you, nothing closes.'],
          ['Warn', 'Warn first', 'A warning, then the tab closes.'],
          ['Strict', 'Strict', 'The tab closes right away.'],
        ];
        const cur = STYLES.map(([pre, t, d]) => ({ s: sub(g, pre), t, d })).filter(
          (x): x is { s: MenuField; t: string; d: string } => x.s !== null
        );
        const sel = cur.find((x) => x.s.it.on) || cur[1] || cur[0];
        h += `<div class="card gcard">${toggleRow(
          on,
          'Close distracting tabs',
          'YouTube, Instagram, TikTok and other sites you pick'
        )}<div class="gbody${live ? '' : ' dim'}"><div class="row"><div class="lbl"><b>How strict</b><span>${esc(
          sel ? sel.d : ''
        )}</span></div><div class="pills">${cur
          .map(
            (x) =>
              `<button class="${x.s.it.on ? 'on' : ''}"${x.s.it.en ? '' : ' disabled'} aria-pressed="${
                !!x.s.it.on
              }" aria-label="Strictness ${x.t}" ${P(x.s.p)}>${x.t}</button>`
          )
          .join('')}</div></div>${
          edit
            ? `<div class="row"><div class="lbl"><b>Distracting sites</b><span>The sites your cat closes</span></div><button class="btn small" ${P(
                edit.p
              )}>Edit…</button></div>`
            : ''
        }</div></div>`;
      }
    } else if (page === 'settings') {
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
    }

    const perm = find('Permissions');
    const needsAccess = !!(perm && (perm.it.sub || []).some((o) => !o.sep && !o.on));
    const quit = find('Quit');
    const paused = !/running/.test(extra) && (extra || '').includes('paused');

    const fullHtml =
      `<aside><div class="brand"><img src="mark.webp" onerror="this.src='mark.svg'" alt="">OpenMoka</div><nav>${PAGES.map(
        ([k, n]) =>
          `<button class="${page === k ? 'on' : ''}" data-page="${k}">${tile(k)}${n}${
            k === 'settings' && needsAccess ? '<i class="attn"></i>' : ''
          }</button>`
      ).join('')}</nav><div class="now${paused ? ' paused' : ''}"><span class="dot"></span><div><b>${esc(time)}</b><span>${esc(modeName)}${
        extra ? ' · ' + esc(extra) : ''
      }</span></div></div>${quit ? `<button class="quit" ${P(quit.p)}>Quit OpenMoka</button>` : ''}</aside><main data-view="${page}">${h}</main>`;

  state.doneDay = doneDay;
  state.calOff = calOff;
  state.wardTab = wardTab;
  state.deskTab = deskTab;
  return fullHtml;
}
