(() => {
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const send = (msg) => {
    try {
      window.webkit.messageHandlers.panel.postMessage(msg);
    } catch (err) {
      console.log('panel msg', msg, err);
    }
  };

  const PAGES = [
    ['timer', 'Timer'],
    ['stats', 'Stats'],
    ['cat', 'Your cat'],
    ['sound', 'Sounds'],
    ['guard', 'Focus guard'],
    ['settings', 'Settings'],
  ];

  const NAV_ICONS = {
    timer: ['#ff7a3d', '<circle cx="12" cy="13" r="7.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 9v4.2l2.6 1.5M9.5 3.5h5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'],
    stats: ['#3aa76d', '<rect x="5" y="13" width="3" height="6" rx="1" fill="#fff"/><rect x="10.5" y="9" width="3" height="10" rx="1" fill="#fff"/><rect x="16" y="5" width="3" height="14" rx="1" fill="#fff"/>'],
    cat: ['#a972e8', '<path d="M5 17c0-4 2.5-7 7-7s7 3 7 7H5zm2.5-8L6.5 4.5l3.5 2m4 0 3.5-2L16.5 9" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'],
    sound: ['#4f86c6', '<path d="M5 10h3.5l4.5-3.8v11.6L8.5 14H5z" fill="#fff"/><path d="M16 9a4 4 0 0 1 0 6M18.3 6.8a7 7 0 0 1 0 10.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'],
    guard: ['#e5534b', '<path d="M12 3.5 5.5 6.3v5.4c0 4.2 2.8 7.5 6.5 8.8 3.7-1.3 6.5-4.6 6.5-8.8V6.3L12 3.5z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'],
    settings: ['#7a6d66', '<circle cx="12" cy="12" r="3" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2M6.7 6.7l1.4 1.4M15.9 15.9l1.4 1.4M17.3 6.7l-1.4 1.4M8.1 15.9l-1.4 1.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'],
  };

  const COAT_IMG = {
    Black: 'cat',
    Ginger: 'ginger',
    'Grey tabby': 'tabby',
    Tuxedo: 'tuxedo',
    White: 'white',
    Siamese: 'siamese',
    'Russian Blue': 'blue',
    Calico: 'calico',
    Tortoiseshell: 'tortoiseshell',
    'Fluffy longhair': 'longhair',
  };

  const COAT_FALLBACK = {
    Black: '#18161C',
    Tuxedo: '#18161C',
    Ginger: '#E58A3A',
    'Grey tabby': '#8C939E',
    White: '#F6F3EE',
    Siamese: '#EFE3D2',
    'Russian Blue': '#7D8B9E',
    Calico: '#FFF5EB',
    Tortoiseshell: '#2B211E',
    'Fluffy longhair': '#9BA3AF',
  };

  const ACC_IDS = {
    'Berry beret': 'beret',
    'Daisy clip': 'flower',
    'Honey crown': 'crown',
    'Tiny top hat': 'tophat',
    'Cable-knit beanie': 'beanie',
    'Bucket hat': 'bucket',
    'Chef hat': 'chef',
    'Straw sunhat': 'sunhat',
    'Round glasses': 'glasses',
    'Tortoiseshell frames': 'square',
    'Ink sunglasses': 'shades',
    'Cherry cat-eyes': 'catseye',
    'Lilac hex frames': 'hexframes',
    'Brass monocle': 'monocle',
    'Aviator goggles': 'goggles',
    'Pirate eyepatch': 'eyepatch',
    'Rose bow': 'bow',
    'Denim bandana': 'bandana',
    'Striped scarf': 'scarf',
    'Bell collar': 'bell',
    'Pinstripe tie': 'tie',
    'Pearl necklace': 'pearls',
    'Crescent pendant': 'moon',
    'Sailor collar': 'sailor',
  };

  const DESK_COL = {
    kb: {
      Classic: ['#38353C', '#F3EEE4', '#F2B347'],
      Snow: ['#E2E6EC', '#FFFFFF', '#5C9FE8'],
      Sakura: ['#EC93A9', '#FFE4EA', '#DE5C7E'],
      Matcha: ['#7FA26A', '#E9F2DF', '#557F40'],
      Ocean: ['#2E4A72', '#CFE3F7', '#EE6A48'],
      Retro: ['#DCD2B8', '#BDB4A0', '#B83B37'],
      Carbon: ['#1F1E24', '#4A4850', '#3CC796'],
      Lavender: ['#A891DE', '#F1EBFC', '#8668D6'],
    },
    mouse: {
      Classic: ['#F2EEE6', '#9C9185', '#8F887D'],
      Black: ['#45434B', '#121115', '#77727F'],
      Pink: ['#FFD3DD', '#B66B7E', '#B86A7E'],
      Mint: ['#CDEFDD', '#5E9E7D', '#5E9E7D'],
      Blue: ['#CFE2FA', '#5C7FB1', '#55779F'],
      Lilac: ['#E6DAF7', '#8670B2', '#7D67A8'],
      Navy: ['#9FB4D3', '#25385A', '#2E4468'],
      Peach: ['#FFDCC6', '#B8735A', '#B36F55'],
    },
    clock: {
      Classic: ['#F3ECDF', '#BFB3A0', '#B9C4A4', '#2F3A2A'],
      Ocean: ['#3B5A86', '#1B2F4D', '#DCEBFA', '#23395B'],
      'Alarm clock': ['#EAE3D7', '#9C9284', '#2B2A30', '#FFB547'],
      Wooden: ['#B88258', '#7A4E30', '#3A2618', '#FFB066'],
      Night: ['#2F2D36', '#111015', '#0F0E12', '#FF5A4E'],
      Mint: ['#A9E0C6', '#5FA888', '#1F3B32', '#7CF2C0'],
      Lavender: ['#D6C8F3', '#9A84C7', '#FBF8FF', '#6B55A6'],
      'Cat ears': ['#FBD2DC', '#D38A9E', '#FFF8FA', '#B5506B'],
    },
  };

  const NOTE_STYLES = [
    ['classic', 'Classic'],
    ['hand', 'Handwritten'],
    ['pin', 'Pushpin'],
    ['progress', 'Progress'],
    ['stack', 'Stack'],
  ];

  const NOTE_COLORS = {
    yellow: ['#FFEC9E', '#FFE27A', '#F5D262', '#EDC54F', '#4A3B12'],
    pink: ['#FFD6E0', '#FFB8C9', '#F7A6B9', '#EE93A8', '#5E2232'],
    mint: ['#D4F5E2', '#B5EBCB', '#A1DEBB', '#8ED1AA', '#1F4A33'],
    blue: ['#D8E9FF', '#BCD8FB', '#A9CAF2', '#95BAE8', '#1E3756'],
    peach: ['#FFE1CC', '#FFC9A3', '#F7B88C', '#EEA676', '#5A2E12'],
  };

  const CLOUD = '<path d="M7 15.5a4 4 0 0 1-.4-8A5.2 5.2 0 0 1 16.6 8 3.8 3.8 0 0 1 17 15.5z"/>';
  const AMBG: Array<[string, Array<[string, string, string]>]> = [
    [
      'Nature',
      [
        ['rain', 'Rain', CLOUD + '<path d="M9 18.5 8 21M12.5 18.5l-1 2.5M16 18.5l-1 2.5"/>'],
        ['thunder', 'Thunder', CLOUD + '<path d="m12.5 16-2 3h3l-2 3"/>'],
        ['ocean', 'Ocean waves', '<path d="M3 8.5c1.5 0 1.5-1.5 3-1.5s1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5M3 13c1.5 0 1.5-1.5 3-1.5s1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5 1.5-1.5 3-1.5 1.5 1.5 3 1.5"/>'],
        ['birds', 'Birdsong', '<path d="M2.5 9.5c1.6-1.6 3.2-1.6 4.8 0 1.6-1.6 3.2-1.6 4.8 0M11.5 15.5c1.6-1.6 3.2-1.6 4.8 0 1.6-1.6 3.2-1.6 4.8 0"/>'],
        ['grass', 'Grassland', '<path d="M3 20h18M5 20c.5-4 0-7-1.5-10M8.5 20c0-5 1.5-8.5 4.5-11M12 20c0-3.5-1-6.5-3-9M15.5 20c0-4.5 1-7.5 4-9.5"/>'],
        ['paddy', 'Paddy field', '<path d="M3 19c2 0 2-1 4.5-1s2.5 1 4.5 1 2-1 4.5-1 2.5 1 4.5 1M9 16V5M9 8 7 6.5M9 11.5l2-1.5M15 16V7M15 10l-2-1.5"/>'],
        ['stream', 'Stream', '<path d="M8 3c-1.5 4 5 5 3.5 9S6 17 7.5 21M14 3c-1.5 4 5 5 3.5 9S12 17 13.5 21"/>'],
        ['fire', 'Fireplace', '<path d="M12 21c-3.5 0-6-2.4-6-5.6 0-3 2-4.4 3-7 .8 1.6 1.8 2.4 2.6 2.6C11.8 8 12.6 5 15 3c0 3.5 3 5.5 3 9.8 0 4.6-2.5 8.2-6 8.2z"/>'],
      ],
    ],
    [
      'Noise',
      [
        ['white', 'White noise', '<path d="M3 12h2l1.3-5 2 10 2-12 2 14 2-10 2 7 1.2-4H21"/>'],
        ['brown', 'Brown noise', '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>'],
      ],
    ],
  ];
  const AMBI = Object.fromEntries(AMBG.flatMap(([, l]) => l.map(([id, n, ic]) => [id, { n, ic }])));
  const MIXES: Array<[string, Record<string, number>]> = [
    ['Rainy night', { rain: 50, thunder: 30, fire: 25 }],
    ['Deep focus', { brown: 45, rain: 40 }],
    ['Seaside', { ocean: 55, birds: 15 }],
    ['Countryside', { birds: 40, grass: 40, paddy: 20 }],
    ['By the fire', { fire: 55, rain: 20 }],
    ['Evening fields', { paddy: 50, grass: 25 }],
  ];

  let page = new URLSearchParams(location.search).get('page') || 'timer';
  let model: any[] = [];
  let history: Record<string, any> = {};
  let info: Record<string, any> = {};
  let diary: {
    log: any[];
    task: string;
    ask: any;
    todos: any[];
    settings: Record<string, any>;
    guardSites: string[];
  } = { log: [], task: '', ask: null, todos: [], settings: {}, guardSites: [] };
  let doneDay = 0;
  let calOff = 0;
  let sliding = false;
  let lastHTML = '';
  let wardTab = 'Headwear';
  let deskTab = 'Keyboard style';
  const lastLv: Record<string, number> = {};

  if (window.MOKA_SPRITES && typeof window.MOKA_SPRITES.mountDefs === 'function') {
    window.MOKA_SPRITES.mountDefs();
  }

  const find = (pre, list = model, base = []) => {
    for (let i = 0; i < list.length; i++) {
      if (!list[i].sep && list[i].t && list[i].t.startsWith(pre)) return { it: list[i], p: [...base, i] };
    }
    return null;
  };
  const sub = (f, pre) => {
    if (!f || !f.it.sub) return null;
    const i = f.it.sub.findIndex((o) => !o.sep && o.t.startsWith(pre));
    return i < 0 ? null : { it: f.it.sub[i], p: [...f.p, i] };
  };
  const P = (p) => `data-p="${p.join('.')}"`;

  const toggleRow = (f, title, subText = '') =>
    f
      ? `<button class="row" role="switch" aria-checked="${!!f.it.on}" ${P(f.p)}><div class="lbl"><b>${esc(title || f.it.t)}</b>${
          subText ? `<span>${esc(subText)}</span>` : ''
        }</div><span class="switch${f.it.on ? ' on' : ''}"></span></button>`
      : '';

  const lengthRow = (pre, title, subText) => {
    const f = find(pre);
    if (!f) return '';
    return `<div class="row"><div class="lbl"><b>${esc(title)}</b><span>${esc(subText)}</span></div><div class="pills">${f.it.sub
      .map((o, j) => `<button class="${o.on ? 'on' : ''}" ${P([...f.p, j])}>${parseInt(o.t, 10)}</button>`)
      .join('')}</div></div>`;
  };

  const pillRow = (f, title, subText, label = (t) => t) =>
    f
      ? `<div class="row"><div class="lbl"><b>${esc(title)}</b>${
          subText ? `<span>${esc(subText)}</span>` : ''
        }</div><div class="pills">${f.it.sub
          .map((o, j) =>
            o.sep || !o.en || o.toggle || /…$|^(Save|Remove|Turn all)/.test(o.t)
              ? ''
              : `<button class="${o.on ? 'on' : ''}" ${P([...f.p, j])}>${esc(label(o.t))}</button>`
          )
          .join('')}</div></div>`
      : '';

  const tile = (k) => {
    const [bg, svg] = NAV_ICONS[k];
    return `<span class="tile" style="background:${bg}"><svg viewBox="0 0 24 24">${svg}</svg></span>`;
  };

  const aicon = (id, cls = '') => `<span class="aico${cls}"><svg viewBox="0 0 24 24">${AMBI[id].ic}</svg></span>`;

  const deskSvg = (kind, name) => {
    const c = DESK_COL[kind] && DESK_COL[kind][name];
    if (!c) return '';
    if (kind === 'kb') {
      return (
        `<rect x="2" y="7" width="40" height="19" rx="3.5" fill="${c[0]}"/>` +
        [10.5, 15, 19.5]
          .map((y, r) =>
            Array.from(
              { length: 6 },
              (_, i) => `<rect x="${5 + i * 6}" y="${y}" width="5" height="3.4" rx="1" fill="${r === 2 && i === 5 ? c[2] : c[1]}"/>`
            ).join('')
          )
          .join('')
      );
    }
    if (kind === 'mouse') {
      const padFill = name === 'Classic' ? '#E2553F' : c[1];
      return `<ellipse cx="22" cy="18" rx="18" ry="9" fill="${padFill}" opacity=".45"/><ellipse cx="22" cy="16" rx="9" ry="11" fill="${c[1]}"/><ellipse cx="22" cy="14" rx="8.5" ry="10" fill="${c[0]}"/><rect x="20.5" y="7" width="3" height="5.5" rx="1.5" fill="${c[2]}"/>`;
    }
    return `<rect x="5" y="5" width="34" height="22" rx="4" fill="${c[0]}" stroke="${c[1]}" stroke-width="1"/><rect x="9" y="8.5" width="26" height="11" rx="2" fill="${c[2]}"/><text x="22" y="17.4" text-anchor="middle" font-size="8.5" font-weight="800" fill="${c[3]}">25</text>`;
  };

  function fitAccessories() {
    const accBox: Record<string, string> = {};
    document.querySelectorAll<SVGSVGElement>('svg.accart').forEach((svg) => {
      const id = svg.dataset.acc;
      const g = id && document.getElementById(id);
      if (!g) return;
      if (!accBox[id]) {
        const defs = document.getElementById('catDefs')!;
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
        accBox[id] = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h].map((v) => +v.toFixed(1)).join(' ');
      }
      svg.setAttribute('viewBox', accBox[id]);
    });
  }

  function render(m?: any[], stats?: any, about?: any, d?: any) {
    model = m || model;
    if (stats) history = stats;
    if (about) info = about;
    if (d) {
      diary = {
        log: Array.isArray(d.log) ? d.log : [],
        task: typeof d.task === 'string' ? d.task : '',
        ask: d.ask ?? null,
        todos: Array.isArray(d.todos) ? d.todos.filter((x) => x && x.id && x.t) : [],
        settings: d.settings && typeof d.settings === 'object' ? d.settings : {},
        guardSites: Array.isArray(d.guardSites) ? d.guardSites : diary.guardSites,
      };
    }

    const [modeName = 'Focus', time = '25:00', extra = ''] = (model[0] ? model[0].t : '').split(' · ');
    document.body.className = /short/i.test(modeName) ? 'short' : /long/i.test(modeName) ? 'long' : '';

    const go = model[1];
    const reset = find('Reset');
    const skip = find('Skip to');
    const sw = find('Switch to');
    const activeCoatName = find('Coat')?.it.sub.find((o) => o.on)?.t || '';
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
          )}">${
            diary.task
              ? `<button class="tback" data-todo-park="1" title="Back to the list">↩</button><button class="tdone" data-task-done="1" title="Done">✓</button>`
              : ''
          }</label>`;

      const open = diary.todos.filter((x) => !x.done);
      const shut = diary.todos.filter((x) => x.done).sort((a, b) => a.done - b.done);
      const todoList =
        `<div class="todos"><span class="k">${open.length ? 'Up next' : 'To-dos'}</span>` +
        open
          .map(
            (x) =>
              `<div class="td" data-todo-pick="${esc(x.id)}"><button class="tck" data-todo-done="${esc(x.id)}">✓</button><span class="tt">${esc(
                x.t
              )}</span><span class="wk">Work on it</span><button class="tx" data-todo-del="${esc(x.id)}">×</button></div>`
          )
          .join('') +
        shut
          .map(
            (x) =>
              `<div class="td ticked"><button class="tck" data-todo-undo="${esc(x.id)}">✓</button><span class="tt">${esc(
                x.t
              )}</span><button class="tx" data-todo-del="${esc(x.id)}">×</button></div>`
          )
          .join('') +
        `<input id="todoIn" type="text" maxlength="120" autocomplete="off" spellcheck="false" placeholder="${
          diary.task || open.length ? 'Add a to-do…' : 'Add a to-do… the first one is what you’re working on'
        }"></div>`;

      h += `<div class="card timer"><div class="dial"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="${R}" fill="var(--white)" stroke="var(--line)" stroke-width="10"/><circle cx="85" cy="85" r="${R}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(
        C * frac
      ).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 85 85)"/></svg><div class="c"><div class="mode">${esc(
        modeName
      )}</div><div class="time">${esc(time)}</div><div class="state">${esc(extra)}</div></div></div><div class="ctrl">`;

      if (sw) {
        h += `<div class="pills">${sw.it.sub
          .map((o, j) => `<button class="${o.on ? 'on' : ''}" ${P([...sw.p, j])}>${esc(o.t.replace(' break', ''))}</button>`)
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
      const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const day = (n) => {
        const d = new Date();
        d.setHours(12, 0, 0, 0);
        d.setDate(d.getDate() - n);
        return d;
      };
      const rec = (d) => history[iso(d)] || { count: 0, minutes: 0 };
      let streak = 0;
      for (let n = rec(day(0)).count ? 0 : 1; rec(day(n)).count; n++) streak++;
      let best = 0;
      let run = 0;
      let prev = null;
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
      const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}` : `${m}m`);
      const diff = wkMin - lastWk;
      const vs = !lastWk
        ? { text: `${wkCount} session${wkCount === 1 ? '' : 's'}`, cls: '' }
        : !diff
        ? { text: 'Same as last week', cls: '' }
        : { text: `${diff > 0 ? '▲' : '▼'} ${hm(Math.abs(diff))} vs last week`, cls: diff > 0 ? ' up' : '' };

      const frac = Math.min(1, t.count / goal);
      const R = 22;
      const C = 2 * Math.PI * R;
      h += `<h1>Your stats</h1><p class="lead">${
        streak >= 2 ? `You’re on a ${streak}-day streak!` : t.count ? 'Nice start! Come back tomorrow to build a streak.' : 'Finish a focus session today to start a streak.'
      }</p>`;
      h += `<div class="tiles3">
        <div class="tile3"><span class="k">Streak</span><b>${streak}<small> day${streak === 1 ? '' : 's'}</small></b><span class="s">Best: ${best} day${best === 1 ? '' : 's'}</span></div>
        <div class="tile3 goal"><div><span class="k">Today</span><b>${t.count}<small> / ${goal}</small></b><span class="s">${t.minutes ? hm(t.minutes) + ' focused' : 'Toward your goal'}</span></div><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="${R}" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="27" cy="27" r="${R}" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(
        C * frac
      ).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 27 27)"/></svg></div>
        <div class="tile3"><span class="k">This week</span><b>${hm(wkMin)}</b><span class="s${vs.cls}">${vs.text}</span></div></div>`;

      const top = Math.max(goal, ...week.map((x) => x.r.count), 1);
      h += `<div class="card chart"><div class="chead"><b>Last 7 days</b><span><i></i>Daily goal: ${goal}</span></div><div class="bars">${week
        .map(
          ({ d, r }, i) =>
            `<div class="bar${i === 6 ? ' today' : ''}"><div class="track"><i style="height:${r.count ? Math.max(6, (r.count / top) * 100) : 3}%"><em>${
              r.count || ''
            }</em></i></div><span>${i === 6 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })}</span></div>`
        )
        .join('')}<div class="goalline" style="bottom:${22 + (goal / top) * 104}px"></div></div></div>`;

      h += `<div class="sec">Daily goal</div><div class="card">${lengthRow('Daily goal', 'Daily goal', 'Focus sessions a day')}</div>`;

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
      h += `<div class="sec">When you focus best</div><div class="card chart">${
        bi < 0
          ? `<div class="empty-note">Finish a few focus sessions and your cat will show when you focus best.</div>`
          : `<div class="chead"><b>You focus best in the ${PARTS[bi][0].toLowerCase()}</b><span>Last 30 days</span></div><div class="tod">${PARTS.map(
              ([n, r], i) =>
                `<div class="${i === bi ? 'best' : ''}"><div class="trk"><i style="height:${pm[i] ? Math.max(8, (pm[i] / pmax) * 100) : 4}%"></i></div><b>${n}</b><span>${
                  pm[i] ? hm(pm[i]) : r
                }</span></div>`
            ).join('')}</div>`
      }</div>`;

      const wk = iso(day(6));
      const tasks = diary.log.filter((e) => e && e.t && e.d >= wk).sort((a, b) => b.at - a.at);
      const nDone = tasks.filter((e) => e.ok === true).length;
      let doneHtml = `<div class="sec">What you got done</div><div class="card">`;
      if (!tasks.length) {
        doneHtml += `<div class="empty-note">Type what you’re working on above the timer to track finished tasks.</div>`;
      } else {
        doneHtml += `<div class="gd-top"><b>This week</b><span>${nDone} of ${tasks.length} done</span></div><div class="gd-week">`;
        for (let n = 6; n >= 0; n--) {
          const d = day(n);
          const k = iso(d);
          const list = tasks.filter((e) => e.d === k);
          const ok = list.filter((e) => e.ok === true).length;
          const pct = list.length ? Math.round((ok / list.length) * 100) : 0;
          doneHtml += `<button class="gd-day${n === doneDay ? ' on' : ''}" data-doneday="${n}"><small>${
            n === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })
          }</small><b>${d.getDate()}</b><i style="--p:${pct}%"></i><em>${list.length ? ok : '–'}</em></button>`;
        }
        doneHtml += `</div>`;
        const k = iso(day(doneDay));
        const list = tasks.filter((e) => e.d === k);
        doneHtml += `<div class="dh"><span>${doneDay === 0 ? 'Today' : doneDay === 1 ? 'Yesterday' : day(doneDay).toLocaleDateString()}</span><span>${
          list.filter((e) => e.ok === true).length
        } done</span></div><div class="gd-list">`;
        if (!list.length) doneHtml += `<div class="gd-empty">Nothing logged.</div>`;
        for (const e of list) {
          const at = new Date(e.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
          const cls = e.ok === true ? 'y' : e.ok === false ? 'n' : 'u';
          const mark = e.ok === true ? '✓' : e.ok === false ? '…' : '·';
          doneHtml += `<div class="ti ${cls}"><em>${mark}</em><span>${esc(e.t)}</span><small>${at}</small></div>`;
        }
        doneHtml += `</div>`;
      }
      doneHtml += `</div>`;

      // Calendar heatmap
      const nowD = new Date();
      const calM = new Date(nowD.getFullYear(), nowD.getMonth() + calOff, 1);
      const yr = calM.getFullYear();
      const mo = calM.getMonth();
      const daysInMo = new Date(yr, mo + 1, 0).getDate();
      const firstDow = (calM.getDay() + 6) % 7;
      const todayIso = iso(day(0));
      let calCells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l) => `<em>${l}</em>`).join('');
      for (let i = 0; i < firstDow; i++) calCells += `<i></i>`;
      let moCount = 0;
      let moMin = 0;
      for (let d = 1; d <= daysInMo; d++) {
        const key = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const r = history[key];
        const c = r ? r.count || 0 : 0;
        moCount += c;
        moMin += r ? r.minutes || 0 : 0;
        const lv = c >= 6 ? 'l4' : c >= 4 ? 'l3' : c >= 2 ? 'l2' : c >= 1 ? 'l1' : '';
        calCells += `<i class="d${lv ? ' ' + lv : ''}${key === todayIso ? ' today' : ''}" title="${c} session${
          c === 1 ? '' : 's'
        }">${d}</i>`;
      }
      const calHtml = `<div class="sec">Calendar</div><div class="card cal"><div class="calhead"><button class="ibtn" data-cal="-1">‹</button><div><b>${calM.toLocaleDateString(
        undefined,
        { month: 'long', year: 'numeric' }
      )}</b><span>${moCount} sessions · ${hm(moMin)}</span></div><button class="ibtn" data-cal="1"${
        calOff >= 0 ? ' disabled' : ''
      }>›</button></div><div class="grid">${calCells}</div><div class="calkey"><span>Less</span><i class="d"></i><i class="d l1"></i><i class="d l2"></i><i class="d l3"></i><i class="d l4"></i><span>More</span></div></div>`;

      // All-time totals
      const allKeys = Object.keys(history).filter((k) => history[k] && history[k].count > 0);
      const totCount = allKeys.reduce((a, k) => a + (history[k].count || 0), 0);
      const totMin = allKeys.reduce((a, k) => a + (history[k].minutes || 0), 0);
      const totDays = allKeys.length;
      const avg = totDays ? (totCount / totDays).toFixed(1) : '0';
      const totalsHtml = `<div class="sec">All time</div><div class="card totals"><div><b>${totCount}</b><span>Sessions</span></div><div><b>${hm(
        totMin
      )}</b><span>Focused</span></div><div><b>${totDays}</b><span>Active days</span></div><div><b>${avg}</b><span>Avg / day</span></div></div>`;

      h = h.replace('<div class="tiles3">', doneHtml + '<div class="sec">Focus</div><div class="tiles3">');
      h += calHtml + totalsHtml;
    } else if (page === 'cat') {
      const coat = find('Coat');
      h += `<h1>Your cat</h1><p class="lead">Pick a coat, dress your cat up, and choose how it behaves.</p><div class="sec">Coat</div>`;
      if (coat) {
        h += `<div class="card"><div class="coats">${coat.it.sub
          .map((o, j) => {
            const img = COAT_IMG[o.t] || 'cat';
            const fill = COAT_FALLBACK[o.t] || '#18161C';
            return `<button class="coat${o.on ? ' on' : ''}" ${P([...coat.p, j])}><img src="coats/${img}.webp" alt="" onerror="this.outerHTML='<svg class=coat-fallback viewBox=\\'0 0 64 56\\'><circle cx=32 cy=32 r=18 fill=\\'${fill}\\' stroke=\\'#2b232022\\'/><polygon points=18,22 20,8 29,18 fill=\\'${fill}\\'/><polygon points=46,22 44,8 35,18 fill=\\'${fill}\\'/></svg>'"><span>${esc(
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
      const groups = SLOTS.map(([t, short]) => ({ t, short, g: find(t) })).filter((x) => x.g);
      if (groups.length) {
        if (!groups.some((x) => x.t === wardTab)) wardTab = groups[0].t;
        const clearAcc = find('Remove all accessories');
        const hasAnyAcc = groups.some((x) => x.g.it.sub.some((o) => o.on && o.t !== 'None'));
        h += `<div class="sec">Accessories</div><div class="card ward"><div class="ward-top"><div class="pills">${groups
          .map((x) => `<button class="${x.t === wardTab ? 'on' : ''}" data-ward="${x.t}">${x.short}</button>`)
          .join('')}</div>${
          clearAcc && hasAnyAcc ? `<button class="btn small" ${P(clearAcc.p)}>Take all off</button>` : ''
        }</div>`;
        for (const x of groups) {
          const noneJ = x.g.it.sub.findIndex((o) => o.t === 'None');
          h += `<div class="ward-pane${x.t === wardTab ? ' show' : ''}">${x.g.it.sub
            .map((o, j) => {
              if (j === noneJ) return '';
              const path = o.on && noneJ >= 0 ? [...x.g.p, noneJ] : [...x.g.p, j];
              const aid = ACC_IDS[o.t] || '';
              return `<button class="acc${o.on ? ' on' : ''}" ${P(path)}><svg class="accart" data-acc="${aid}"><use href="#${aid}"/></svg><span>${esc(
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
        .filter((x) => x.g);
      if (DESKS.length) {
        if (!DESKS.some((x) => x.t === deskTab)) deskTab = DESKS[0].t;
        h += `<div class="sec">Desk</div><div class="card ward"><div class="ward-top"><div class="pills">${DESKS.map(
          (x) => `<button class="${x.t === deskTab ? 'on' : ''}" data-desk="${x.t}">${x.short}</button>`
        ).join('')}</div></div>`;
        for (const x of DESKS) {
          h += `<div class="ward-pane${x.t === deskTab ? ' show' : ''}">${x.g.it.sub
            .map(
              (o, j) =>
                `<button class="acc${o.on ? ' on' : ''}" ${P([...x.g.p, j])}><svg class="deskart" viewBox="0 0 44 30">${deskSvg(
                  x.k,
                  o.t
                )}</svg><span>${esc(o.t)}</span></button>`
            )
            .join('')}</div>`;
        }
        h += `</div>`;
      }

      const nst = NOTE_STYLES.some(([k]) => k === diary.settings.note) ? diary.settings.note : 'classic';
      const ncol = NOTE_COLORS[diary.settings.noteColor] ? diary.settings.noteColor : 'yellow';
      const nc = NOTE_COLORS[ncol];
      const nvars = `--p1:${nc[0]};--p2:${nc[1]};--p3:${nc[2]};--p4:${nc[3]};--nink:${nc[4]}`;
      const tnOn = diary.settings.taskNote !== 'off';
      h += `<div class="sec">Task note</div><div class="card"><button class="row" data-tasknote="${
        tnOn ? 'off' : 'on'
      }"><div class="lbl"><b>Task note</b><span>A sticky note by the cat with what you’re working on</span></div><span class="switch${
        tnOn ? ' on' : ''
      }"></span></button>${
        tnOn
          ? `<div class="notes" style="${nvars}">${NOTE_STYLES.map(
              ([k, n]) =>
                `<button class="nt${k === nst ? ' on' : ''}" data-note="${k}"><span class="stage"><span class="mn v-${k}${
                  k === 'classic' ? '' : ' hd'
                }"><b>Working on</b>Finish slides</span></span>${n}</button>`
            ).join('')}</div><div class="ncolors"><span>Colour</span>${Object.entries(NOTE_COLORS)
              .map(([k, c]) => `<button class="${k === ncol ? 'on' : ''}" data-notecolor="${k}" style="background:${c[1]}"></button>`)
              .join('')}</div>`
          : ''
      }</div>`;

      h += `<div class="sec">Desktop</div><div class="card">${toggleRow(
        find('Show cat on desktop'),
        'Show the cat on your desktop'
      )}${toggleRow(
        find('Hide cat when an app is full screen'),
        'Hide during full screen',
        'Steps aside for full-screen videos and games'
      )}${toggleRow(find('Show the key'), 'Show the key the cat presses', 'A little key pops up as you type')}${pillRow(
        find('Cat size'),
        'Size',
        'How big the cat is on your desktop'
      )}<div class="row"><div class="lbl"><b>Lost your cat?</b><span>Bring it back to the bottom-right corner</span></div><button class="btn small" ${P(
        find('Move cat').p
      )}>Move to corner</button></div></div>`;
    } else if (page === 'sound') {
      h += `<h1>Sounds</h1><p class="lead">Cat sounds, keyboard clicks and background mixes.</p><div class="card">${toggleRow(
        find('Sounds'),
        'Cat sounds',
        'Purrs, chimes and soft meows'
      )}</div>`;

      const kb = find('Keyboard Sound');
      if (kb) {
        const KS = {
          Off: ['Off', 'Silent keys'],
          Classic: ['Classic', 'A real keyboard, as recorded'],
          Deep: ['Deep', 'Lower and warmer'],
          Crisp: ['Crisp', 'Brighter and snappier'],
          Soft: ['Soft', 'Muffled, for late nights'],
        };
        const pickJ = kb.it.sub.findIndex((o) => o.t.endsWith('…'));
        const own = kb.it.sub.find((o) => !o.sep && !o.en && o.on);
        h += `<div class="sec">Keyboard sound</div><div class="card"><div class="sounds">${kb.it.sub
          .map((o, j) => (KS[o.t] ? `<button class="snd${o.on ? ' on' : ''}" ${P([...kb.p, j])}><b>${KS[o.t][0]}</b><span>${KS[o.t][1]}</span></button>` : ''))
          .join('')}${
          pickJ >= 0
            ? `<button class="snd${own ? ' on' : ''}" ${P([...kb.p, pickJ])}><b>Your own…</b><span>${own ? esc(own.t) : 'Pick an audio file'}</span></button>`
            : ''
        }</div></div>`;
      }

      const bg = find('Background sounds');
      if (bg) {
        const lv = {};
        for (const g of bg.it.sub) {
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
                    )}</b></div><div class="vol"><input type="range" class="vol" min="0" max="100" value="${
                      lv[id]
                    }" data-amb="${id}" style="--v:${lv[id]}%"><output>${lv[id]}%</output></div><button class="x" data-ambt="${id}">×</button></div>`
                )
                .join('')
            : `<div class="row"><div class="lbl"><b>Nothing playing</b><span>Pick a mix or tap sounds below</span></div></div>`
        }${toggleRow(sub(bg, 'Only during focus'), 'Only during focus sessions', 'Quiet on breaks and while paused')}${
          on.length && off ? `<div class="row"><div class="lbl"><b>${on.length} playing</b></div><button class="btn small" ${P(off.p)}>Turn all off</button></div>` : ''
        }</div>`;

        h += `<div class="sec">Mixes</div><div class="mixes">${MIXES.map(([n, mix], j) => {
          const cur = on.length === Object.keys(mix).length && on.every((id) => lv[id] === mix[id]);
          return `<button class="mix${cur ? ' on' : ''}" data-mix="${j}"><span class="ics">${Object.keys(mix)
            .map((id) => `<svg viewBox="0 0 24 24">${AMBI[id].ic}</svg>`)
            .join('')}</span><b>${esc(n)}</b></button>`;
        }).join('')}</div>`;

        h += `<div class="sec">All sounds</div><div class="card agroups"><div class="atiles">${AMBG.flatMap(([, list]) => list)
          .map(([id, n]) => `<button class="atile${lv[id] ? ' on' : ''}" data-ambt="${id}">${aicon(id)}<b>${esc(n)}</b></button>`)
          .join('')}</div></div>`;
      }
    } else if (page === 'guard') {
      const g = find('Doom-scroll guard');
      const on = sub(g, 'Swat');
      const edit = sub(g, 'Edit');
      const live = on && on.it.on;
      const STYLES = [
        ['Warn', 'Warn first', 'A warning, then the tab closes.'],
        ['Strict', 'Strict', 'The tab closes right away.'],
        ['Gentle', 'Gentle', 'Your cat warns you, nothing closes.'],
      ];
      const cur = STYLES.map(([pre, t, d]) => ({ s: sub(g, pre), t, d })).filter((x) => x.s);
      const sel = cur.find((x) => x.s.it.on) || cur[0];
      h += `<h1>Focus guard</h1><p class="lead">While a focus session runs, your cat keeps distractions away.</p><div class="card">${toggleRow(
        on,
        'Close distracting tabs',
        'YouTube, Instagram, TikTok and other sites you pick'
      )}<div class="gbody${live ? '' : ' dim'}"><div class="row"><div class="lbl"><b>How strict</b><span>${esc(
        sel ? sel.d : ''
      )}</span></div><div class="pills">${cur
        .map((x) => `<button class="${x.s.it.on ? 'on' : ''}" ${P(x.s.p)}>${x.t}</button>`)
        .join('')}</div></div>${
        edit
          ? `<div class="row"><div class="lbl"><b>Distracting sites</b><span>${esc(
              (diary.guardSites || []).join(', ')
            )}</span></div><button class="btn small" ${P(edit.p)}>Edit…</button></div>`
          : ''
      }</div></div>`;
    } else if (page === 'settings') {
      const pm = find('Permissions');
      const ks = find('Keyboard shortcuts');
      const KEYS = [
        ['P', 'Start / pause'],
        ['N', 'Add a to-do'],
        ['D', 'Finish task'],
        ['S', 'Skip'],
        ['R', 'Reset timer'],
        ['C', 'Show / hide cat'],
        ['O', 'Open MokaTaps'],
      ];
      h += `<h1>Settings</h1><p class="lead">Cross-platform open-source MokaTaps — completely free, zero locks.</p>`;
      h += `<div class="card row about"><img src="mark.webp" onerror="this.src='mark.svg'" alt=""><div class="lbl"><b>MokaTaps</b><span>Version ${esc(
        info.version || '1.6.2'
      )} (${esc(info.platform || 'desktop')}) · Open Source MIT</span></div></div>`;
      h += `<div class="sec">General</div><div class="card">${toggleRow(
        find('Open at login'),
        'Start with your computer',
        'MokaTaps opens when you sign in'
      )}</div>`;
      if (ks) {
        h += `<div class="sec">Keyboard shortcuts</div><div class="card">${toggleRow(
          ks,
          'Keyboard shortcuts',
          'Hold Ctrl + Alt and press a letter, from any app'
        )}<div class="keys${ks.it.on ? '' : ' off'}">${KEYS.map(([k, d]) => `<div class="krow"><kbd>${k}</kbd><span>${d}</span></div>`).join('')}</div></div>`;
      }
      if (pm) {
        h += `<div class="sec">Permissions</div><div class="card">${pm.it.sub
          .map((o, j) => {
            const label = o.t.startsWith('Accessibility') ? 'Input monitoring' : 'Browser control';
            const desc = o.t.startsWith('Accessibility')
              ? o.on
                ? 'Active — cat taps with every keystroke.'
                : 'Needs input group on Wayland (or X11/XWayland).'
              : 'Checks active browser window titles to swat distractions.';
            return `<div class="row"><div class="lbl"><b>${label}</b><span>${desc}</span></div>${
              o.on ? `<span class="okpill">Allowed</span>` : `<button class="btn small primary" ${P([...pm.p, j])}>Setup</button>`
            }</div>`;
          })
          .join('')}</div>`;
      }
    }

    const perm = find('Permissions');
    const needsAccess = !!(perm && perm.it.sub.some((o) => !o.sep && !o.on));
    const quit = find('Quit');
    const paused = (extra || '').includes('paused');

    if (sliding) return;

    const fullHtml =
      `<aside><div class="brand"><img src="mark.webp" onerror="this.src='mark.svg'" alt="">MokaTaps</div><nav>${PAGES.map(
        ([k, n]) =>
          `<button class="${page === k ? 'on' : ''}" data-page="${k}">${tile(k)}${n}${
            k === 'settings' && needsAccess ? '<i class="attn"></i>' : ''
          }</button>`
      ).join('')}</nav><div class="now${paused ? ' paused' : ''}"><span class="dot"></span><div><b>${esc(time)}</b><span>${esc(modeName)}${
        extra ? ' · ' + esc(extra) : ''
      }</span></div></div>${quit ? `<button class="quit" ${P(quit.p)}>Quit MokaTaps</button>` : ''}</aside><main data-view="${page}">${h}</main>`;

    if (fullHtml === lastHTML) return;

    const activeId = document.activeElement?.id;
    const oldMain = document.querySelector('main') as HTMLElement | null;
    if (oldMain && oldMain.dataset.view === page && (activeId === 'taskIn' || activeId === 'todoIn')) {
      const nowB = document.querySelector('.now b');
      const nowS = document.querySelector('.now span');
      const nowBox = document.querySelector('.now');
      if (nowB) nowB.textContent = time;
      if (nowS) nowS.textContent = `${modeName}${extra ? ' · ' + extra : ''}`;
      if (nowBox) nowBox.classList.toggle('paused', paused);
      const dialTime = document.querySelector('.dial .time');
      const dialState = document.querySelector('.dial .state');
      if (dialTime) dialTime.textContent = time;
      if (dialState) dialState.textContent = extra;
      return;
    }

    lastHTML = fullHtml;
    const prevScroll = oldMain ? oldMain.scrollTop : 0;
    document.getElementById('root')!.innerHTML = fullHtml;

    const mainEl = document.querySelector('main');
    if (mainEl) mainEl.scrollTop = prevScroll;
    if (page === 'cat') fitAccessories();
  }

  function openModal(html) {
    document.getElementById('modalCard').innerHTML = html;
    document.getElementById('modalBackdrop').classList.add('open');
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
  }

  function openSitesEditor() {
    const cur = (diary.guardSites || []).join(', ');
    openModal(`
      <h3>Distracting sites</h3>
      <p>During focus, keep scrolling on any of these sites and your cat will swat the tab. Separate sites with commas.</p>
      <textarea id="sitesArea" spellcheck="false">${esc(cur)}</textarea>
      <div class="modal-actions">
        <button class="btn small" id="sitesReset">Reset defaults</button>
        <button class="btn small" id="sitesCancel">Cancel</button>
        <button class="btn small primary" id="sitesSave">Save</button>
      </div>
    `);
    document.getElementById('sitesCancel').onclick = closeModal;
    document.getElementById('sitesReset')!.onclick = () => {
      (document.getElementById('sitesArea') as HTMLTextAreaElement).value =
        'youtube.com, instagram.com, tiktok.com, reddit.com, x.com, twitter.com, facebook.com, twitch.tv';
    };
    document.getElementById('sitesSave')!.onclick = () => {
      const list = (document.getElementById('sitesArea') as HTMLTextAreaElement).value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      send({ guardSites: list });
      closeModal();
    };
  }

  function showPermHelp(kind: string) {
    const plat = info.platform || 'linux';
    if (kind === 'input') {
      if (plat === 'windows') {
        openModal(`
          <h3>Input monitoring on Windows</h3>
          <p>MokaTaps uses standard Windows low-level hooks and works automatically without extra permissions.</p>
          <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
        `);
      } else if (plat === 'macos') {
        openModal(`
          <h3>Accessibility on macOS</h3>
          <p>Grant MokaTaps Accessibility permission in System Settings › Privacy &amp; Security › Accessibility for global keystrokes and tab control.</p>
          <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
        `);
      } else {
        openModal(`
          <h3>Global keystroke access on Linux Wayland</h3>
          <p>On Wayland, apps are isolated from other apps' keystrokes for security. To let MokaTaps see keystrokes globally across every Wayland app, add your user to the <code>input</code> group (or on NixOS, add <code>"input"</code> to <code>extraGroups</code>) and log out/in:</p>
          <pre>sudo usermod -aG input $USER</pre>
          <p>X11 and XWayland apps already work automatically without extra setup.</p>
          <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
        `);
      }
    } else {
      openModal(`
        <h3>Browser control</h3>
        <p>MokaTaps checks active browser window titles (${
          plat === 'linux' ? 'Umbriel, Hyprland, Sway, or X11' : plat === 'windows' ? 'Windows foreground window' : 'macOS front window'
        }) and closes distracting tabs with ${plat === 'macos' ? 'Cmd+W' : 'Ctrl+W'}.</p>
        <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
      `);
    }
    document.getElementById('permOk')!.onclick = closeModal;
  }

  document.getElementById('modalBackdrop')!.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'modalBackdrop') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  document.addEventListener('click', (e) => {
    const tgt = e.target as HTMLElement;
    const pg = tgt.closest('[data-page]') as HTMLElement | null;
    if (pg) {
      page = pg.dataset.page!;
      render();
      return;
    }
    const wt = tgt.closest('[data-ward]') as HTMLElement | null;
    if (wt) {
      wardTab = wt.dataset.ward!;
      render();
      return;
    }
    const dt = tgt.closest('[data-desk]') as HTMLElement | null;
    if (dt) {
      deskTab = dt.dataset.desk!;
      render();
      return;
    }
    const dd = tgt.closest('[data-doneday]') as HTMLElement | null;
    if (dd) {
      doneDay = Number(dd.dataset.doneday) || 0;
      render();
      return;
    }
    const cal = tgt.closest('[data-cal]') as HTMLElement | null;
    if (cal) {
      calOff = Math.min(0, calOff + (Number(cal.dataset.cal) || 0));
      render();
      return;
    }
    const nt = tgt.closest('[data-note]') as HTMLElement | null;
    if (nt) {
      send({ set: 'note', value: nt.dataset.note });
      return;
    }
    const nc = tgt.closest('[data-notecolor]') as HTMLElement | null;
    if (nc) {
      send({ set: 'noteColor', value: nc.dataset.notecolor });
      return;
    }
    const tn = tgt.closest('[data-tasknote]') as HTMLElement | null;
    if (tn) {
      send({ set: 'taskNote', value: tn.dataset.tasknote });
      return;
    }
    const tdDone = tgt.closest('[data-task-done]') as HTMLElement | null;
    if (tdDone) {
      send({ taskDone: tdDone.dataset.taskDone === '1' });
      return;
    }
    const park = tgt.closest('[data-todo-park]') as HTMLElement | null;
    if (park) {
      send({ todo: { op: 'park' } });
      return;
    }
    const tdone = tgt.closest('[data-todo-done]') as HTMLElement | null;
    if (tdone) {
      send({ todo: { op: 'done', id: tdone.dataset.todoDone } });
      return;
    }
    const tundo = tgt.closest('[data-todo-undo]') as HTMLElement | null;
    if (tundo) {
      send({ todo: { op: 'undo', id: tundo.dataset.todoUndo } });
      return;
    }
    const tdel = tgt.closest('[data-todo-del]') as HTMLElement | null;
    if (tdel) {
      send({ todo: { op: 'del', id: tdel.dataset.todoDel } });
      return;
    }
    const tpick = tgt.closest('[data-todo-pick]') as HTMLElement | null;
    if (tpick && !tgt.closest('button')) {
      send({ todo: { op: 'pick', id: tpick.dataset.todoPick } });
      return;
    }
    const ambt = tgt.closest('[data-ambt]') as HTMLElement | null;
    if (ambt) {
      const id = ambt.dataset.ambt!;
      const cur = (document.querySelector(`input[data-amb="${id}"]`) as HTMLInputElement | null)?.value || 0;
      const next = Number(cur) > 0 ? 0 : lastLv[id] || 50;
      send({ ambient: id, level: next });
      return;
    }
    const mx = tgt.closest('[data-mix]') as HTMLElement | null;
    if (mx) {
      send({ ambientMix: MIXES[Number(mx.dataset.mix)][1] });
      return;
    }
    const pBtn = tgt.closest('[data-p]') as HTMLElement | null;
    if (pBtn) {
      send({ path: pBtn.dataset.p!.split('.').map(Number) });
    }
  });

  document.addEventListener('input', (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.matches('input.vol[data-amb]')) {
      sliding = true;
      const v = Number(inp.value);
      const id = inp.dataset.amb!;
      lastLv[id] = v || lastLv[id] || 50;
      inp.style.setProperty('--v', v + '%');
      const out = inp.parentElement?.querySelector('output');
      if (out) out.textContent = v + '%';
      send({ ambient: id, level: v });
    }
  });
  document.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.matches('input.vol[data-amb]')) sliding = false;
    if (inp.id === 'taskIn') send({ task: inp.value.trim() });
  });
  document.addEventListener('keydown', (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.id === 'todoIn' && e.key === 'Enter') {
      e.preventDefault();
      const t = inp.value.replace(/\s+/g, ' ').trim();
      inp.value = '';
      if (t) send({ todo: { op: 'add', t } });
    } else if (inp.id === 'taskIn' && e.key === 'Enter') {
      inp.blur();
    }
  });

  window.PANEL = {
    render,
    openSitesEditor,
    showPermHelp,
    focusTask() {
      page = 'timer';
      render();
      const el = document.getElementById('taskIn') as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.select();
      }
    },
    focusTodo() {
      page = 'timer';
      render();
      const el = document.getElementById('todoIn') as HTMLInputElement | null;
      if (el) el.focus();
    },
    get model() {
      return model;
    },
  };

  send({ ready: true });
})();
