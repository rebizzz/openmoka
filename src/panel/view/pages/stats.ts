import type { HistoryEntry } from '../../data';
import { esc, type PanelViewContext } from '../context';

export function renderStatsPage(ctx: PanelViewContext): string {
  const { state, modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  void P;
  const { diary, history, info } = state;
  let { doneDay, calOff, wardTab, deskTab } = state;
  void [modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg, diary, history, info, doneDay, calOff, wardTab, deskTab];
  let h = '';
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
  state.doneDay = doneDay;
  state.calOff = calOff;
  state.wardTab = wardTab;
  state.deskTab = deskTab;
  return h;
}
