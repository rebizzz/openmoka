(() => {
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';

  const catEl = $('cat') as unknown as SVGSVGElement;
  const lyingEl = $('lyingCat') as unknown as SVGSVGElement;
  window.MOKA_SPRITES.mountCatStage(catEl, lyingEl);

  const DESKTOP = !!(
    window.__PC_DESKTOP &&
    window.webkit &&
    window.webkit.messageHandlers &&
    window.webkit.messageHandlers.pc
  );
  const native = (o) => {
    try {
      window.webkit.messageHandlers.pc.postMessage(o);
    } catch {}
  };
  if (DESKTOP) document.documentElement.classList.add('desktop');

  const store = {
    get(k, d) {
      try {
        if (DESKTOP) {
          const s = window.__PC_STORE || {};
          return k in s ? JSON.parse(s[k]) : d;
        }
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        const j = JSON.stringify(v);
        if (DESKTOP) {
          (window.__PC_STORE = window.__PC_STORE || {})[k] = j;
          native({ type: 'save', key: k, value: j });
          return;
        }
        localStorage.setItem(k, j);
      } catch {}
    },
  };

  const COATS = {
    black: { name: 'Black', sheen: 'rgba(255,255,255,.14)', leg: '#141318', irisLight: '#F1FFA8', irisDark: '#5E8A0C', earin: '#3A2A30', coat: '#141318', belly: '#141318', mask: '#141318', paw: '#141318', earout: '#141318', tail: '#141318', iris: '#C6EE3A', pupil: '#0B0A0D', nose: '#2A2830', line: '#F2EFE9', stripe: '#141318', stripeO: 0 },
    tuxedo: { name: 'Tuxedo', sheen: 'rgba(255,255,255,.14)', leg: '#141318', irisLight: '#F1FFA8', irisDark: '#5E8A0C', earin: '#E9A8B2', coat: '#141318', belly: '#F7F5F0', mask: '#F7F5F0', paw: '#F7F5F0', earout: '#141318', tail: '#141318', iris: '#C6EE3A', pupil: '#0B0A0D', nose: '#F29BA9', line: '#F2EFE9', stripe: '#141318', stripeO: 0 },
    ginger: { name: 'Ginger', sheen: 'rgba(255,236,210,.5)', leg: '#E58A3A', irisLight: '#E4F7A6', irisDark: '#4E7A1A', earin: '#F5A9A0', coat: '#E58A3A', belly: '#FFF1E0', mask: '#FFF1E0', paw: '#E58A3A', earout: '#E58A3A', tail: '#E58A3A', iris: '#A6D84A', pupil: '#2A1A0E', nose: '#F08C98', line: '#FFF6EA', stripe: '#C26A22', stripeO: 0.85 },
    tabby: { name: 'Grey tabby', sheen: 'rgba(255,255,255,.4)', leg: '#8C939E', irisLight: '#FFF4A8', irisDark: '#8C7A12', earin: '#F0B2BC', coat: '#8C939E', belly: '#E9ECF0', mask: '#E9ECF0', paw: '#8C939E', earout: '#8C939E', tail: '#8C939E', iris: '#E8D64A', pupil: '#1E1F22', nose: '#E88E9C', line: '#FFFFFF', stripe: '#5C626C', stripeO: 0.8 },
    white: { name: 'White', sheen: 'rgba(140,125,110,.3)', leg: '#F6F3EE', irisLight: '#D4EEFF', irisDark: '#2E6FA8', earin: '#F7B3C0', coat: '#F6F3EE', belly: '#F6F3EE', mask: '#F6F3EE', paw: '#F6F3EE', earout: '#F6F3EE', tail: '#F6F3EE', iris: '#7CC3F2', pupil: '#1C2B3A', nose: '#F4A0AE', line: '#A69C92', stripe: '#F6F3EE', stripeO: 0 },
    siamese: { name: 'Siamese', sheen: 'rgba(255,255,255,.35)', leg: '#4E3A2F', irisLight: '#D2EDFF', irisDark: '#2563A0', earin: '#7A5A4A', coat: '#EFE3D2', belly: '#F8F1E6', mask: '#4E3A2F', paw: '#4E3A2F', earout: '#4E3A2F', tail: '#4E3A2F', iris: '#79C1F5', pupil: '#14202C', nose: '#2E2019', line: '#8A7362', stripe: '#EFE3D2', stripeO: 0 },
    blue: { name: 'Russian Blue', sheen: 'rgba(255,255,255,.32)', leg: '#7D8B9E', irisLight: '#D6FFE2', irisDark: '#1D7A45', earin: '#C7A2AD', coat: '#7D8B9E', belly: '#7D8B9E', mask: '#7D8B9E', paw: '#7D8B9E', earout: '#7D8B9E', tail: '#7D8B9E', iris: '#5FD38C', pupil: '#131920', nose: '#56606F', line: '#E9EEF3', stripe: '#7D8B9E', stripeO: 0 },
  };
  Object.assign(COATS, {
    calico: { ...COATS.white, name: 'Calico', iris: '#BACE72' },
    tortoiseshell: { ...COATS.black, name: 'Tortoiseshell', iris: '#D5AF55' },
    longhair: { ...COATS.tabby, name: 'Fluffy longhair' },
  });

  const DESK = {
    kb: {
      classic: null,
      snow: [['#FFFFFF', '#E9EDF2'], '#B9C1CC', '#7D8896', ['#8EC5FF', '#5C9FE8'], '#3E78B8', ['#FFFFFF', '#F1F3F6', '#E2E6EC'], ['#D5DAE1', '#BFC5CE', '#A7AEB9'], '#C9CFD8'],
      sakura: [['#FFE4EA', '#F9CCD7'], '#E39AAE', '#B4566F', ['#F27A98', '#DE5C7E'], '#A8405C', ['#F4A9BB', '#EC93A9', '#E07F98'], ['#D27089', '#BE5F78', '#A44F66'], '#E89AAE'],
      matcha: [['#E9F2DF', '#D6E5C6'], '#A7BF92', '#55703F', ['#6E9A55', '#557F40'], '#3E5F2D', ['#93B37E', '#7FA26A', '#6D9058'], ['#62824F', '#557344', '#466038'], '#87A872'],
      ocean: [['#EAF4FF', '#CFE3F7'], '#8FAAC8', '#4F6A8A', ['#FF8A6B', '#EE6A48'], '#B6462B', ['#3B5A86', '#2E4A72', '#233B5E'], ['#253D61', '#1B2F4D', '#121F35'], '#4A6A96'],
      retro: [['#EDE6D6', '#D9D0BC'], '#A79D86', '#6E6656', ['#D9534F', '#B83B37'], '#82231F', ['#E8DFC8', '#DCD2B8', '#CBBFA2'], ['#BDB197', '#A89C82', '#91866D'], '#B5AA90'],
      carbon: [['#4A4850', '#36343B'], '#1E1D22', '#B9B4C2', ['#6EE7B7', '#3CC796'], '#1F8A63', ['#2A2930', '#1F1E24', '#16151A'], ['#141317', '#0D0C10', '#060608'], '#3A3842'],
      lavender: [['#F1EBFC', '#E1D6F7'], '#B9A7E0', '#6B55A6', ['#9F84E6', '#8668D6'], '#5E43A8', ['#B8A3E8', '#A891DE', '#9680D2'], ['#8670C2', '#7660B0', '#634F98'], '#AE99E2'],
    },
    mouse: {
      classic: null,
      black: [['#6B6873', '#45434B', '#2E2C33', '#1B1A1F'], '#121115', '#18171B', '#3A3840', '#77727F', ['#55525C', '#2E2C33']],
      pink: [['#FFF4F6', '#FFD3DD', '#F4AFC0', '#D98A9E'], '#B66B7E', '#D58FA0', '#EAB0BF', '#B86A7E', ['#F4A9BB', '#CF7F95']],
      mint: [['#F4FFF9', '#CDEFDD', '#A8DCC0', '#82C2A0'], '#5E9E7D', '#7FB898', '#A4D6BA', '#5E9E7D', ['#8FCFAE', '#629F82']],
      blue: [['#F2F8FF', '#CFE2FA', '#A8C6EE', '#7FA4D6'], '#5C7FB1', '#7F9FCC', '#A7C2E8', '#55779F', ['#8DB2E3', '#6286B8']],
      lilac: [['#FBF7FF', '#E6DAF7', '#CDB9EE', '#AE97D8'], '#8670B2', '#A28DCB', '#CDB9EE', '#7D67A8', ['#B9A3E6', '#8E77C2']],
      navy: [['#E6EEF9', '#9FB4D3', '#5C77A0', '#3A527A'], '#25385A', '#4A628A', '#8BA2C6', '#2E4468', ['#3F5880', '#253A5C']],
      peach: [['#FFF8F2', '#FFDCC6', '#F7BC9C', '#DE9A78'], '#B8735A', '#D9997C', '#F0BFA6', '#B36F55', ['#F4A882', '#CF8160']],
    },
    clock: {
      classic: null,
      ocean: [['#3B5A86', '#23395B'], '#1B2F4D', '#DCEBFA', '#23395B', '#EE6A48'],
      alarm: [['#EAE3D7', '#C9BFAF'], '#9C9284', '#2B2A30', '#FFB547', '#FFB547'],
      wood: [['#C99566', '#A7714A'], '#7A4E30', '#3A2618', '#FFB066', '#FFB066'],
      night: [['#3A3842', '#24232A'], '#111015', '#0F0E12', '#FF5A4E', '#FF5A4E'],
      mint: [['#BFEBD6', '#93D6B6'], '#5FA888', '#1F3B32', '#7CF2C0', '#2E8C66'],
      lavender: [['#E3D8F8', '#C9B8EE'], '#9A84C7', '#FBF8FF', '#6B55A6', '#8668D6'],
      cat: [['#FFE1E8', '#F7C3D0'], '#D38A9E', '#FFF8FA', '#B5506B', '#E8728F'],
    },
  };

  const NOTE_STYLES = ['classic', 'hand', 'pin', 'progress', 'stack'];
  const NOTE_COLORS = {
    yellow: ['#FFEC9E', '#FFE27A', '#F5D262', '#EDC54F', '#4A3B12'],
    pink: ['#FFD6E0', '#FFB8C9', '#F7A6B9', '#EE93A8', '#5E2232'],
    mint: ['#D4F5E2', '#B5EBCB', '#A1DEBB', '#8ED1AA', '#1F4A33'],
    blue: ['#D8E9FF', '#BCD8FB', '#A9CAF2', '#95BAE8', '#1E3756'],
    peach: ['#FFE1CC', '#FFC9A3', '#F7B88C', '#EEA676', '#5A2E12'],
  };
  const SIZES = { small: 0.8, medium: 1, large: 1.25 };
  const LINES = {
    ready: 'Click the clock to start.',
    focus: ['Typing with you.', "I'm guarding the timer.", 'Eyes on your work, not me.', "You're doing great. Mrrp.", "Click click. We're working."],
    paused: 'Paused. Click the clock to carry on.',
    lastMin: 'One more minute… then we nap.',
    breakSmall: 'Break! Stretch with me.',
    breakOver: "Break's over. Ready when you are.",
    pat: 'prrrr…',
    tap: 'Mrrp?',
    sleepy: 'zzz…',
  };

  const settings = Object.assign(
    {
      focus: 25, short: 5, long: 15, every: 4,
      size: 'medium', coat: 'black', kb: 'classic', mouse: 'classic', clock: 'classic',
      takeover: true, sound: true, auto: false, keypop: false, taskNote: 'on',
      note: 'classic', noteColor: 'yellow', headwear: '', eyewear: '', neckwear: '',
    },
    store.get('pc-settings', {})
  );

  const dayISO = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayKey = new Date().toDateString();
  let today = store.get('pc-today', null);
  if (!today || today.date !== todayKey) today = { date: todayKey, count: 0, minutes: 0 };
  let history = store.get('pc-history', {});
  let log = store.get('pc-log', []);
  let task = store.get('pc-task', '') || '';
  let ask = store.get('pc-ask', null);
  let todos = store.get('pc-todos', []);

  const saveKey = (k: string) => {
    const map: Record<string, unknown> = {
      'pc-settings': settings,
      'pc-today': today,
      'pc-history': history,
      'pc-log': log,
      'pc-task': task,
      'pc-ask': ask,
      'pc-todos': todos,
    };
    if (k in map) store.set(k, map[k]);
  };

  // Build whiskers
  document.querySelectorAll<SVGGElement>('.whiskers').forEach((g) => {
    const items = (g.dataset.w || '').trim().split(/\s+/);
    g.innerHTML = items
      .map((s) => {
        const [x1, y1, x2, y2, c] = s.split(',').map(Number);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 + c;
        return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`;
      })
      .join('');
  });

  // Build miniature keyboard keys & coordinates
  const KEY_POS: Record<string, { x: number; y: number; left: boolean; ch: string }> = {};
  (() => {
    const keysG = $('keys');
    const kbEdge = $('kbEdge');
    const kbBase = $('kbBase');
    kbEdge.setAttribute('d', 'M70 258 L250 258 L258 290 L62 290 Z');
    kbBase.setAttribute('d', 'M72 250 L248 250 L256 284 L64 284 Z');

    const rows = [
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
      ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
      ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
      ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
    ];
    let html = '';
    rows.forEach((row, r) => {
      const y = 252 + r * 6.5;
      const startX = 76 + r * 3.5;
      row.forEach((ch, c) => {
        const x = startX + c * 15.6;
        const accent = (r === 1 && c === 0) || (r === 3 && c === row.length - 1);
        const code = r === 0 ? 'Digit' + ch : 'Key' + ch;
        KEY_POS[code] = { x: x + 6, y: y + 2.8, left: c < row.length / 2, ch };
        html += `<rect class="kcap" data-code="${code}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="12.2" height="5.0" rx="1.4" fill="${
          accent ? 'url(#gAccentKey)' : 'url(#gKey)'
        }"/>`;
      });
    });
    KEY_POS.Space = { x: 160, y: 279, left: false, ch: '␣' };
    KEY_POS.Enter = { x: 236, y: 266, left: false, ch: '↵' };
    KEY_POS.Backspace = { x: 238, y: 254, left: false, ch: '⌫' };
    KEY_POS.Escape = { x: 76, y: 254, left: true, ch: 'Esc' };
    html += `<rect class="kcap" data-code="Space" x="122" y="278" width="76" height="4.8" rx="1.4" fill="url(#gKey)"/>`;
    keysG.innerHTML = html;
  })();

  function applyCoat(k) {
    if (!COATS[k]) k = 'black';
    settings.coat = k;
    const c = COATS[k];
    const root = document.documentElement.style;
    root.setProperty('--c-coat', c.coat);
    root.setProperty('--c-belly', c.belly);
    root.setProperty('--c-mask', c.mask);
    root.setProperty('--c-paw', c.paw);
    root.setProperty('--c-earout', c.earout);
    root.setProperty('--c-earin', c.earin);
    root.setProperty('--c-tail', c.tail);
    root.setProperty('--c-leg', c.leg);
    root.setProperty('--c-iris', c.iris);
    root.setProperty('--c-iris-light', c.irisLight);
    root.setProperty('--c-iris-dark', c.irisDark);
    root.setProperty('--c-pupil', c.pupil);
    root.setProperty('--c-nose', c.nose);
    root.setProperty('--c-line', c.line);
    root.setProperty('--c-stripe', c.stripe);
    root.setProperty('--c-stripe-o', c.stripeO);
    root.setProperty('--c-sheen', c.sheen);

    document.documentElement.dataset.coat = k;
    document.documentElement.dataset.cursor = 'mochi';
    document.documentElement.classList.toggle('longhair', k === 'longhair');
    document.documentElement.classList.toggle('patched', k === 'calico' || k === 'tortoiseshell');
    if (k === 'calico') {
      root.setProperty('--patch-warm', '#D18B4D');
      root.setProperty('--patch-dark', '#30282B');
    } else if (k === 'tortoiseshell') {
      root.setProperty('--patch-warm', '#B87545');
      root.setProperty('--patch-dark', '#885339');
    }
  }

  function applyAccessory(slot, val) {
    settings[slot] = val || '';
    const map = { headwear: '.acc-head', eyewear: '.acc-eyes', neckwear: '.acc-neck' };
    const host = document.querySelector(map[slot]);
    if (host) {
      host.innerHTML = val ? `<use href="#${val}"/>` : '';
    }
    if (slot === 'eyewear') {
      document.documentElement.classList.toggle('shades-on', val === 'shades');
    }
  }

  function applyDesk() {
    const kb = DESK.kb[settings.kb];
    const kbCase = kb ? kb[5][1] : '#38353C';
    const kbEdge = kb ? kb[6][1] : '#211F24';
    const kbKey = kb ? kb[0][0] : '#FFFEF8';
    const kbAcc = kb ? kb[3][0] : '#FFCD67';
    $('kbBase').setAttribute('fill', kb ? kbCase : 'url(#gKb)');
    $('kbEdge').setAttribute('fill', kb ? kbEdge : 'url(#gKbEdge)');
    document.querySelectorAll('.kcap').forEach((el, idx) => {
      const acc = idx === 0 || idx === 25;
      el.setAttribute('fill', kb ? (acc ? kbAcc : kbKey) : acc ? 'url(#gAccentKey)' : 'url(#gKey)');
    });

    const ms = DESK.mouse[settings.mouse];
    $('mouseShell').setAttribute('fill', ms ? ms[0][1] : 'url(#gMouse)');
    $('mouseBase').setAttribute('fill', ms ? ms[1] : '#9C9185');
    $('mouseSeam').setAttribute('stroke', ms ? ms[2] : '#B6ADA1');
    $('wheelWell').setAttribute('fill', ms ? ms[3] : '#C8BFB2');
    $('wheel').setAttribute('fill', ms ? ms[4] : '#8F887D');
    const padEllipses = $('pad').querySelectorAll('ellipse');
    if (padEllipses.length >= 2) {
      const padColors = ms && ms[5] ? ms[5] : ['#E2553F', '#B83E2C'];
      padEllipses[0].setAttribute('fill', padColors[1]);
      padEllipses[1].setAttribute('fill', padColors[0]);
    }

    const ck = DESK.clock[settings.clock];
    $('tomatoSkin').setAttribute('fill', ck ? ck[0][0] : 'url(#gClockCream)');
    $('tomatoSkin').setAttribute('stroke', ck ? ck[1] : '#BFB3A0');
    $('clockLcd').setAttribute('fill', ck ? ck[2] : '#B9C4A4');
    $('clockText').setAttribute('fill', ck ? ck[3] : '#2F3A2A');
    $('clockBar').setAttribute('fill', ck ? ck[4] : '#E2553E');
    $('clockLed').setAttribute('fill', ck ? ck[4] : '#E2553E');
    $('clockExtra').innerHTML =
      settings.clock === 'cat'
        ? '<path d="M6 7 L9 -4 L19 5Z M50 7 L47 -4 L37 5Z" fill="#F7C3D0" stroke="#D38A9E" stroke-width=".8"/>'
        : settings.clock === 'alarm'
        ? '<path d="M6 7 A7 7 0 0 1 16 1 Z M50 7 A7 7 0 0 0 40 1 Z" fill="#C9BFAF"/>'
        : '';
  }

  function applySize() {
    document.documentElement.style.setProperty('--catScale', SIZES[settings.size] || 1);
  }

  function applyNoteLook() {
    const st = NOTE_STYLES.includes(settings.note) ? settings.note : 'classic';
    const col = NOTE_COLORS[settings.noteColor] || NOTE_COLORS.yellow;
    for (const el of [$('taskMini'), $('taskNote')]) {
      el.dataset.style = st;
      el.style.setProperty('--p1', col[0]);
      el.style.setProperty('--p2', col[1]);
      el.style.setProperty('--p3', col[2]);
      el.style.setProperty('--p4', col[3]);
      el.style.setProperty('--nink', col[4]);
    }
  }

  // Audio helpers (bell chime, gentle purr, meow/nono)
  let actx = null;
  function getAudioCtx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }

  function chime() {
    if (!settings.sound) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.6);
    });
  }

  let purrNodes = null;
  function purrStart() {
    if (!settings.sound || purrNodes) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const master = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 28;
    lfo.frequency.value = 4.2;
    lfoGain.gain.value = 0.04;
    master.gain.value = 0.05;
    lfo.connect(lfoGain);
    lfoGain.connect(master.gain);
    osc.connect(master);
    master.connect(ctx.destination);
    osc.start();
    lfo.start();
    purrNodes = { osc, lfo, master };
  }

  function purrStop() {
    if (!purrNodes) return;
    try {
      purrNodes.osc.stop();
      purrNodes.lfo.stop();
      purrNodes.master.disconnect();
    } catch {}
    purrNodes = null;
  }

  function noNoSound() {
    if (!settings.sound) return;
    const synthFallback = () => {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [440, 349.23].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + i * 0.14 + 0.11);
        g.gain.setValueAtTime(0.001, now + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.15);
      });
    };
    try {
      const a = new Audio('nono.mp3');
      a.volume = 0.7;
      a.play().catch(synthFallback);
    } catch {
      synthFallback();
    }
  }

  // Speech bubble
  let bubbleTimer = 0;
  function say(text, ms = 2600) {
    const b = $('bubble');
    b.textContent = text;
    b.classList.add('show');
    clearTimeout(bubbleTimer);
    if (ms > 0) {
      bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
    }
  }

  // Cat animation kinematics
  const P = {
    L: { x: 138, y: 256, tx: 138, ty: 256, lift: 0 },
    R: { x: 184, y: 256, tx: 184, ty: 256, lift: 0 },
  };
  let pointer = { x: 160, y: 220 };
  let eyeOff = { x: 0, y: 0 };
  let swatLook = null;
  let swatSide = 'reach';
  let busyUntil = 0;
  let lookUntil = 0;
  let tomatoGazeUntil = 0;
  let sleepAt = performance.now() + 35000;
  let nipUntil = 0;
  let nipBuf = '';
  let patting = false;
  let lifted = false;
  let keyPopTimer = 0;

  const poke = () => {
    const now = performance.now();
    busyUntil = now + 2200;
    sleepAt = now + 45000;
    document.documentElement.classList.remove('sleepy');
  };
  const pokeLook = () => {
    lookUntil = performance.now() + 2600;
  };

  function drawArm(armId, sheenId, pawId, sx, sy, px, py) {
    const dx = px - sx;
    const dy = py - sy;
    const cx = sx + dx * 0.4;
    const cy = sy + dy * 0.55 + 10;
    const path = `M${sx - 7.5} ${sy} Q${cx - 7.5} ${cy} ${px - 7} ${py} L${px + 7} ${py} Q${cx + 7.5} ${cy} ${sx + 7.5} ${sy} Z`;
    $(armId).setAttribute('d', path);
    $(sheenId).setAttribute('d', `M${sx - 3} ${sy + 4} Q${cx - 3} ${cy} ${px - 2} ${py - 4}`);
    $(pawId).setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`);
  }

  let tickT = 0;
  function frame() {
    tickT += 0.016;
    const now = performance.now();

    if (now > sleepAt && !patting && !lifted && now > nipUntil && !S.running) {
      document.documentElement.classList.add('sleepy');
    }

    // Spring paws back to rest
    const lerp = (a, b, k) => a + (b - a) * k;
    P.L.tx = lerp(P.L.tx, 138, 0.14);
    P.L.ty = lerp(P.L.ty, 256, 0.14);
    P.R.tx = lerp(P.R.tx, 184, 0.14);
    P.R.ty = lerp(P.R.ty, 256, 0.14);
    P.L.lift *= 0.8;
    P.R.lift *= 0.8;

    P.L.x = lerp(P.L.x, P.L.tx, 0.35);
    P.L.y = lerp(P.L.y, P.L.ty - P.L.lift, 0.35);
    P.R.x = lerp(P.R.x, P.R.tx, 0.35);
    P.R.y = lerp(P.R.y, P.R.ty - P.R.lift, 0.35);

    const reachL = document.documentElement.classList.contains('reachL');
    const reachR = document.documentElement.classList.contains('reach');
    $('armL').style.opacity = reachL ? '0' : '1';
    $('pawL').style.opacity = reachL ? '0' : '1';
    $('armR').style.opacity = reachR ? '0' : '1';
    $('pawR').style.opacity = reachR ? '0' : '1';

    drawArm('armL', 'armLo', 'pawL', 139, 158, P.L.x, P.L.y);
    drawArm('armR', 'armRo', 'pawR', 181, 158, P.R.x, P.R.y);

    // Tail sway
    const sway = Math.sin(tickT * (now < nipUntil ? 4.2 : 1.7)) * (now < nipUntil ? 14 : 6);
    const tailD = `M212 262 C 248 270, ${260 + sway} 248, ${262 + sway} 228 C ${262 + sway} 210, ${274 + sway * 1.2} 200, ${
      288 + sway * 1.3
    } 208`;
    $('tailShape').setAttribute('d', tailD);
    $('tailShape').setAttribute('stroke', 'var(--c-tail)');
    $('tailShape').setAttribute('stroke-width', '18');
    $('tailShape').setAttribute('stroke-linecap', 'round');
    $('tailShape').setAttribute('fill', 'none');

    // Nap basket tail
    const napTail = $('napTailShape');
    if (napTail && !overlay.hidden) {
      const nsway = Math.sin(tickT * 1.3) * 8;
      napTail.setAttribute(
        'd',
        `M340 202 C 370 212, ${392 + nsway} 195, ${396 + nsway} 170`
      );
      napTail.setAttribute('stroke', 'var(--c-tail)');
      napTail.setAttribute('stroke-width', '18');
      napTail.setAttribute('stroke-linecap', 'round');
      napTail.setAttribute('fill', 'none');
    }

    // Eye tracking
    const target = swatLook || (now < tomatoGazeUntil ? { x: 288, y: 266 } : pointer);
    const dx = target.x - 159;
    const dy = target.y - 96;
    const dist = Math.hypot(dx, dy) || 1;
    const m = Math.min(5, dist / 28);
    if (!(swatLook && swatLook.front)) {
      eyeOff.x += ((dx / dist) * m * 0.85 - eyeOff.x) * 0.25;
      eyeOff.y += ((dy / dist) * m * 0.65 - eyeOff.y) * 0.25;
    } else {
      eyeOff.x *= 0.8;
      eyeOff.y *= 0.8;
    }
    document.querySelectorAll('.look').forEach((el) => {
      el.setAttribute('transform', `translate(${eyeOff.x.toFixed(2)} ${eyeOff.y.toFixed(2)})`);
    });

    // Head bob on typing or catnip
    const typingBob = now < busyUntil ? Math.sin(tickT * 18) * 1.2 : 0;
    const nipRot = now < nipUntil ? Math.sin(tickT * 6) * 5 : 0;
    $('head').setAttribute('transform', `translate(0 ${typingBob.toFixed(2)}) rotate(${nipRot.toFixed(2)} 159 110)`);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Blinking & ear twitches
  function scheduleBlink() {
    setTimeout(() => {
      if (!document.documentElement.classList.contains('sleepy')) {
        document.documentElement.classList.add('patting');
        setTimeout(() => {
          if (!patting) document.documentElement.classList.remove('patting');
        }, 130);
      }
      scheduleBlink();
    }, 2600 + Math.random() * 3800);
  }
  function scheduleTwitch() {
    setTimeout(() => {
      const ear = Math.random() < 0.5 ? $('earL') : $('earR');
      ear.setAttribute('transform', 'rotate(-7 159 60)');
      setTimeout(() => ear.removeAttribute('transform'), 180);
      scheduleTwitch();
    }, 3200 + Math.random() * 5000);
  }
  scheduleBlink();
  scheduleTwitch();

  // Key, click, scroll reactions
  function catKey(code) {
    const k = KEY_POS[code] || KEY_POS.KeyF;
    const hand = k.left ? P.L : P.R;
    hand.tx = k.x;
    hand.ty = k.y;
    hand.lift = 7;

    if (DESKTOP) native({ type: 'keyboardSound' });

    const capEl = document.querySelector(`.kcap[data-code="${code}"]`) as SVGElement | null;
    if (capEl) {
      capEl.style.transform = 'translateY(1px)';
      setTimeout(() => {
        capEl.style.transform = '';
      }, 90);
    }

    if (settings.keypop) {
      $('keyPopText').textContent = k.ch || '•';
      $('keyPop').setAttribute('transform', `translate(${k.x} ${k.y - 22})`);
      $('keyPop').setAttribute('opacity', '1');
      clearTimeout(keyPopTimer);
      keyPopTimer = setTimeout(() => $('keyPop').setAttribute('opacity', '0'), 260);
    }

    const ch = (code || '').replace('Key', '').toLowerCase();
    if (ch.length === 1) {
      nipBuf = (nipBuf + ch).slice(-6);
      if (nipBuf === 'catnip') {
        nipStart();
      } else if (nipBuf.endsWith('catni')) {
        say('?!', 900);
      } else if (nipBuf.endsWith('catn')) {
        say('!', 700);
      }
    }
  }

  function catClick(btn) {
    P.R.tx = btn === 2 ? 39 : 30;
    P.R.ty = 272;
    P.R.lift = 6;
    const el = btn === 2 ? $('mouseR') : $('mouseL');
    el.setAttribute('opacity', '0.9');
    setTimeout(() => el.setAttribute('opacity', '0'), 140);
  }

  function catScroll(dir) {
    P.R.tx = 34;
    P.R.ty = 271;
    P.R.lift = dir > 0 ? 4 : 7;
    $('wheel').setAttribute('fill', '#FF9A5C');
    setTimeout(() => applyDesk(), 160);
  }

  function nipStart() {
    nipUntil = performance.now() + 7000;
    document.documentElement.classList.add('catnip');
    say('Catnip!! *purrs wildly*', 3000);
    const layer = $('nipLayer');
    layer.innerHTML = '';
    for (let i = 0; i < 8; i++) {
      const el = document.createElementNS(SVGNS, 'text');
      el.textContent = i % 2 === 0 ? '🌿' : '💗';
      el.setAttribute('x', String(95 + Math.random() * 125));
      el.setAttribute('y', String(45 + Math.random() * 75));
      el.setAttribute('font-size', '16');
      layer.appendChild(el);
    }
    setTimeout(() => {
      document.documentElement.classList.remove('catnip');
      layer.innerHTML = '';
    }, 7000);
  }

  function catSwat(stage) {
    if (stage === 'leave') {
      document.documentElement.classList.add(swatSide === 'reachL' ? 'reachL' : 'reach');
      document.documentElement.classList.add('ahh');
    } else if (stage === 'nono' || stage === 'back') {
      document.documentElement.classList.remove('reach', 'reachL');
      document.documentElement.classList.add('ahh');
      swatLook = { x: 159, y: 96, front: true };
      noNoSound();
      say('Hey! Stay focused!', 2200);
      setTimeout(() => {
        document.documentElement.classList.remove('ahh');
        swatLook = null;
      }, 1000);
    } else {
      document.documentElement.classList.remove('ahh', 'reach', 'reachL');
      swatLook = null;
    }
  }

  // Pomodoro state machine
  const S = { mode: 'focus', running: false, remaining: 25 * 60000, length: 25 * 60000, endAt: 0, round: 0 };
  const dur = (m) => (m === 'focus' ? settings.focus : m === 'short' ? settings.short : settings.long) * 60000;
  const left = () => (S.running ? Math.max(0, S.endAt - Date.now()) : S.remaining);
  const fmt = (ms) => {
    const sec = Math.ceil(ms / 1000);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  let tickTimer = 0;
  let lastState = '';
  const overlay = $('overlay');

  function setMode(m) {
    S.mode = m;
    S.running = false;
    clearInterval(tickTimer);
    S.remaining = S.length = dur(m);
    render();
  }

  function start() {
    if (S.running) return;
    S.running = true;
    S.endAt = Date.now() + S.remaining;
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 250);
    if (S.mode === 'focus' && !task && settings.taskNote !== 'off') {
      say("What are we working on? Click the note!", 2600);
    } else {
      say(S.mode === 'focus' ? LINES.focus[Math.floor(Math.random() * LINES.focus.length)] : LINES.breakSmall);
    }
    render();
  }

  function pause() {
    if (!S.running) return;
    S.remaining = left();
    S.running = false;
    clearInterval(tickTimer);
    say(LINES.paused);
    render();
  }

  function finishSession() {
    S.running = false;
    clearInterval(tickTimer);
    chime();
    if (S.mode === 'focus') {
      S.round += 1;
      const mins = Math.round(S.length / 60000);
      today.count += 1;
      today.minutes += mins;
      const iso = dayISO();
      const rec = history[iso] || { count: 0, minutes: 0 };
      rec.count += 1;
      rec.minutes += mins;
      history[iso] = rec;

      const at = Date.now();
      log.push({ at, d: iso, h: new Date().getHours(), m: mins, t: task, ok: task ? undefined : true });
      if (log.length > 500) log = log.slice(-500);
      if (task) ask = at;
      saveKey('pc-today');
      saveKey('pc-history');
      saveKey('pc-log');
      saveKey('pc-ask');

      const next = S.round % settings.every === 0 ? 'long' : 'short';
      if (next === 'long') S.round = 0;
      setMode(next);
      start();
    } else {
      setMode('focus');
      say(LINES.breakOver, 4000);
      if (settings.auto) start();
    }
  }

  function tick() {
    if (!S.running) return;
    if (left() <= 0) {
      finishSession();
    } else {
      render();
    }
  }

  function render() {
    const ms = left();
    $('time').textContent = fmt(ms);
    $('clockText').textContent = fmt(ms);
    $('clockBar').setAttribute('width', (Math.max(0, Math.min(1, ms / dur(S.mode))) * 44).toFixed(2));
    $('ovTime').textContent = fmt(ms);
    $('ovBar').style.width = (Math.max(0, Math.min(1, ms / dur(S.mode))) * 100).toFixed(2) + '%';
    $('ovTitle').textContent = S.mode === 'long' ? 'Long break' : 'Short break';
    $('ovToggle').textContent = S.running ? 'Pause' : 'Resume';

    if (settings.note === 'progress') {
      const pct = ((1 - ms / dur(S.mode)) * 100).toFixed(1) + '%';
      $('taskMiniBar').style.width = pct;
      $('taskBar').style.width = pct;
    }

    const showOv = S.mode !== 'focus' && S.running && settings.takeover;
    if (showOv && overlay.hidden) {
      overlay.hidden = false;
      document.documentElement.classList.add('expanded');
      if (DESKTOP) native({ type: 'expand' });
    } else if (!showOv && !overlay.hidden) {
      overlay.hidden = true;
      document.documentElement.classList.remove('expanded');
      if (DESKTOP) native({ type: 'compact' });
    }

    if (DESKTOP) {
      const st = {
        type: 'state',
        time: fmt(ms),
        mode: S.mode,
        running: S.running,
        fresh: !S.running && ms === dur(S.mode),
      };
      const j = JSON.stringify(st);
      if (j !== lastState) {
        lastState = j;
        native(st);
      }
    }
  }

  // Task & Todo helpers
  let editing = false;
  function renderTask() {
    const mini = $('taskMini');
    const note = $('taskNote');
    if (!DESKTOP || settings.taskNote === 'off') {
      mini.hidden = true;
      note.classList.remove('open', 'asking', 'editing');
      return;
    }
    const asked = ask != null && log.find((e) => e.at === ask);
    mini.hidden = editing || note.classList.contains('open');
    mini.classList.toggle('asking', !!asked);
    mini.classList.toggle('prompt', !task && !asked);
    $('taskMiniText').textContent = asked ? 'Done?' : task || '+ Task';
    $('taskText').textContent = asked ? `Finished “${asked.t}”?` : task || '+ Add a task';
    note.classList.toggle('asking', !!asked);
    const openTodos = todos.filter((x) => !x.done);
    note.classList.toggle('has-picks', editing && openTodos.length > 0);
    $('taskPicks').innerHTML = openTodos
      .slice(0, 4)
      .map((x) => `<button data-pick="${x.id}">${x.t}</button>`)
      .join('');
  }

  function setTask(t) {
    task = (t || '').trim();
    saveKey('pc-task');
    renderTask();
  }

  function answerTask(done) {
    if (ask != null) {
      const e = log.find((x) => x.at === ask);
      if (e) e.ok = !!done;
      if (done) {
        task = '';
        saveKey('pc-task');
        const nextTodo = todos.find((x) => !x.done);
        if (nextTodo) {
          task = nextTodo.t;
          todos = todos.filter((x) => x.id !== nextTodo.id);
          saveKey('pc-todos');
          saveKey('pc-task');
        }
      }
      ask = null;
      saveKey('pc-log');
      saveKey('pc-ask');
      renderTask();
    } else if (done && task) {
      const note = $('taskNote');
      note.classList.add('finished');
      setTimeout(() => note.classList.remove('finished'), 900);
      task = '';
      const nextTodo = todos.find((x) => !x.done);
      if (nextTodo) {
        task = nextTodo.t;
        todos = todos.filter((x) => x.id !== nextTodo.id);
        saveKey('pc-todos');
      }
      saveKey('pc-task');
      renderTask();
    }
  }

  function todo(op) {
    if (!op || !op.op) return;
    if (op.op === 'add' && op.t) {
      if (!task && !todos.some((x) => !x.done)) {
        task = op.t;
      } else {
        todos.push({ id: 'td' + Date.now(), t: op.t, done: 0 });
      }
    } else if (op.op === 'done') {
      const item = todos.find((x) => x.id === op.id);
      if (item) item.done = Date.now();
    } else if (op.op === 'undo') {
      const item = todos.find((x) => x.id === op.id);
      if (item) item.done = 0;
    } else if (op.op === 'del') {
      todos = todos.filter((x) => x.id !== op.id);
    } else if (op.op === 'pick') {
      const idx = todos.findIndex((x) => x.id === op.id);
      if (idx >= 0) {
        const [picked] = todos.splice(idx, 1);
        if (task) todos.unshift({ id: 'td' + Date.now(), t: task, done: 0 });
        task = picked.t;
      }
    } else if (op.op === 'park' && task) {
      todos.unshift({ id: 'td' + Date.now(), t: task, done: 0 });
      task = '';
    }
    saveKey('pc-task');
    saveKey('pc-todos');
    renderTask();
  }

  function startEdit() {
    editing = true;
    $('taskNote').classList.add('open', 'editing');
    ($('taskInput') as HTMLTextAreaElement).value = task;
    native({ type: 'typing', on: true });
    renderTask();
    setTimeout(() => $('taskInput').focus(), 20);
  }

  function stopEdit(saveIt) {
    if (!editing) return;
    editing = false;
    if (saveIt) setTask(($('taskInput') as HTMLTextAreaElement).value);
    $('taskNote').classList.remove('open', 'editing');
    native({ type: 'typing', on: false });
    renderTask();
  }

  $('taskMini').addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('#taskMiniDone')) {
      answerTask(true);
      say('Nice work!!', 2200);
      return;
    }
    if (ask != null) {
      $('taskNote').classList.add('open');
      renderTask();
      return;
    }
    startEdit();
  });

  $('taskEdit').addEventListener('click', () => startEdit());
  $('taskYes').addEventListener('click', () => {
    answerTask(true);
    $('taskNote').classList.remove('open');
  });
  $('taskNo').addEventListener('click', () => {
    answerTask(false);
    $('taskNote').classList.remove('open');
  });
  $('taskInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      stopEdit(true);
    } else if (e.key === 'Escape') {
      stopEdit(false);
    }
  });
  $('taskInput').addEventListener('blur', () => setTimeout(() => stopEdit(true), 120));
  $('taskPicks').addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('[data-pick]') as HTMLElement | null;
    if (btn) {
      todo({ op: 'pick', id: btn.dataset.pick });
      stopEdit(false);
    }
  });

  // Clock interactions (click, double-click, drag wind, wheel)
  let wind = null;
  $('tomato').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    wind = { y: e.clientY, moved: false, startMin: Math.round(left() / 60000) };
    tomatoGazeUntil = performance.now() + 1200;
  });
  window.addEventListener('pointermove', (e) => {
    if (!wind) return;
    const dy = wind.y - e.clientY;
    if (Math.abs(dy) > 4) wind.moved = true;
    if (!wind.moved) return;
    const mins = Math.max(1, Math.min(120, wind.startMin + Math.round(dy / 8)));
    if (S.running) pause();
    applySetting(S.mode === 'focus' ? 'focus' : S.mode === 'short' ? 'short' : 'long', mins);
  });
  // Patting / dragging the cat
  const releaseDragAndPat = () => {
    wind = null;
    if (lifted) {
      lifted = false;
      document.documentElement.classList.remove('carrying', 'grabbing');
      native({ type: 'drag', on: false });
    }
    if (patting) {
      patting = false;
      document.documentElement.classList.remove('patting');
      purrStop();
    }
  };
  window.addEventListener('pointerup', () => {
    if (wind && !wind.moved) {
      S.running ? pause() : start();
    }
    releaseDragAndPat();
  });
  window.addEventListener('pointercancel', releaseDragAndPat);
  window.addEventListener('blur', releaseDragAndPat);
  $('tomato').addEventListener('dblclick', () => {
    setMode(S.mode);
    say('Reset!', 1500);
  });
  $('tomato').addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1;
    const cur = Math.round(left() / 60000);
    const next = Math.max(1, Math.min(120, cur + delta));
    if (S.running) pause();
    applySetting(S.mode === 'focus' ? 'focus' : S.mode === 'short' ? 'short' : 'long', next);
  });

  const dampenStep = (delta: number) => {
    if (delta === 0) return 0;
    const scaled = Math.round(delta * 0.75);
    return scaled !== 0 ? scaled : Math.sign(delta);
  };
  let lastDragSentAt = 0;
  const sendDragDelta = (rawDx: number, rawDy: number) => {
    const now = performance.now();
    // Gate Wayland dragDelta updates until the compositor has committed the surface margin move.
    if (now - lastDragSentAt < 38) return;
    const dx = dampenStep(rawDx);
    const dy = dampenStep(rawDy);
    if (dx !== 0 || dy !== 0) {
      lastDragSentAt = now;
      native({ type: 'dragDelta', dx, dy });
    }
  };

  catEl.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('#tomato')) return;
    const startX = e.clientX;
    const startY = e.clientY;
    lastDragSentAt = 0;
    try {
      catEl.setPointerCapture(e.pointerId);
    } catch {}
    patting = true;
    document.documentElement.classList.add('patting', 'grabbing');
    purrStart();
    say(LINES.pat, 1800);

    const onMove = (ev: PointerEvent) => {
      if (!lifted && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
        lifted = true;
        patting = false;
        purrStop();
        document.documentElement.classList.remove('patting');
        document.documentElement.classList.add('carrying');
        native({ type: 'drag', on: true });
      }
      if (lifted) {
        sendDragDelta(ev.clientX - startX, ev.clientY - startY);
      }
    };
    catEl.addEventListener('pointermove', onMove);
    const doneMove = () => {
      catEl.removeEventListener('pointermove', onMove);
      releaseDragAndPat();
    };
    catEl.addEventListener('pointerup', doneMove, { once: true });
    catEl.addEventListener('lostpointercapture', doneMove, { once: true });
  });

  $('time').addEventListener('pointerdown', (e) => {
    lifted = true;
    const startX = e.clientX;
    const startY = e.clientY;
    lastDragSentAt = 0;
    try {
      $('time').setPointerCapture(e.pointerId);
    } catch {}
    document.documentElement.classList.add('carrying');
    native({ type: 'drag', on: true });
    const onMove = (ev: PointerEvent) => {
      if (!lifted) return;
      sendDragDelta(ev.clientX - startX, ev.clientY - startY);
    };
    $('time').addEventListener('pointermove', onMove);
    const done = () => {
      $('time').removeEventListener('pointermove', onMove);
      releaseDragAndPat();
    };
    $('time').addEventListener('pointerup', done, { once: true });
    $('time').addEventListener('lostpointercapture', done, { once: true });
  });

  // Overlay break controls (two-stage confirm when skipping early)
  let skipConfirmUntil = 0;
  $('ovToggle').addEventListener('click', () => (S.running ? pause() : start()));
  $('ovSkip').addEventListener('click', () => {
    const now = Date.now();
    if (left() > 10000 && now > skipConfirmUntil) {
      skipConfirmUntil = now + 3500;
      $('ovSkip').textContent = 'End break anyway';
      $('ovNote').textContent = 'You still have break time left — click again to skip.';
      setTimeout(() => {
        if (Date.now() > skipConfirmUntil) $('ovSkip').textContent = 'Skip break';
      }, 3600);
      return;
    }
    skipConfirmUntil = 0;
    $('ovSkip').textContent = 'Skip break';
    setMode('focus');
    say(LINES.breakOver);
  });
  lyingEl.addEventListener('pointerdown', () => {
    purrStart();
    $('ovNote').textContent = 'prrrr… enjoying the nap!';
  });

  // Click-through helper
  const onCatEl = (el) =>
    !!(
      el &&
      (el.closest('#catG') ||
        el.closest('#keyboard') ||
        el.closest('#mouse') ||
        el.closest('#pad') ||
        el.closest('#tomato') ||
        el.closest('#time') ||
        el.closest('#taskMini') ||
        el.closest('#taskNote'))
    );

  let throughSent = null;
  function updateThrough(x, y, inside) {
    if (!DESKTOP) return;
    if (!overlay.hidden || editing || lifted) {
      if (throughSent !== false) {
        throughSent = false;
        native({ type: 'through', on: false });
      }
      return;
    }
    const el = inside ? document.elementFromPoint(x, y) : null;
    const through = !inside || !onCatEl(el);
    if (through !== throughSent) {
      throughSent = through;
      native({ type: 'through', on: through });
    }
  }

  function applySetting(key, value) {
    if (key === 'note') {
      if (NOTE_STYLES.includes(value)) settings.note = value;
      applyNoteLook();
      renderTask();
      saveKey('pc-settings');
      return;
    }
    if (key === 'taskNote') {
      settings.taskNote = value === 'off' ? 'off' : 'on';
      renderTask();
      saveKey('pc-settings');
      return;
    }
    if (key === 'noteColor') {
      if (NOTE_COLORS[value]) settings.noteColor = value;
      applyNoteLook();
      saveKey('pc-settings');
      return;
    }
    if (key === 'size') {
      if (SIZES[value]) {
        settings.size = value;
        applySize();
        saveKey('pc-settings');
      }
      return;
    }
    if (key in DESK) {
      if (value in DESK[key]) {
        settings[key] = value;
        applyDesk();
        saveKey('pc-settings');
      }
      return;
    }
    if (['focus', 'short', 'long', 'every'].includes(key)) {
      const fresh = !S.running && S.remaining === S.length;
      settings[key] = Math.max(1, Math.min(120, Math.round(Number(value) || settings[key])));
      if (fresh && key !== 'every') S.remaining = S.length = dur(S.mode);
      saveKey('pc-settings');
      render();
      return;
    }
    if (['takeover', 'sound', 'auto', 'keypop'].includes(key)) {
      settings[key] = !!value;
      if (key === 'sound' && !value) purrStop();
      saveKey('pc-settings');
      render();
    }
  }

  window.PC = {
    toggle() {
      S.running ? pause() : start();
    },
    reset() {
      setMode(S.mode);
    },
    skip() {
      if (S.mode === 'focus') {
        const next = (S.round + 1) % settings.every === 0 ? 'long' : 'short';
        setMode(next);
      } else {
        setMode('focus');
      }
    },
    mode(m) {
      setMode(m);
      say(m === 'focus' ? LINES.ready : 'Press Start for your break.');
    },
    accessory(slot, value) {
      if (slot === 'clear') {
        ['headwear', 'eyewear', 'neckwear'].forEach((s) => applyAccessory(s, ''));
      } else {
        applyAccessory(slot, value);
      }
      saveKey('pc-settings');
      render();
    },
    coat(k) {
      applyCoat(k);
      saveKey('pc-settings');
      render();
    },
    set: applySetting,
    setTask,
    answerTask,
    todo,
    quickAdd() {
      if (DESKTOP) startEdit();
    },
    done() {
      if (ask != null) answerTask(true);
      else if (task) answerTask(true);
      else say('No task to finish yet.', 2200);
    },
    look(x, y, inside) {
      pokeLook();
      const sc = SIZES[settings.size] || 1;
      pointer = { x: (x / sc) * 1.4, y: (y / sc) * 1.4 };
      updateThrough(x, y, inside);
    },
    key(code) {
      poke();
      catKey(code);
    },
    click(btn) {
      poke();
      catClick(btn);
    },
    scroll(dir) {
      poke();
      catScroll(dir);
    },
    catnip() {
      poke();
      nipStart();
    },
    swat: catSwat,
    swatAim(dx, dy) {
      const d = Math.hypot(dx, dy) || 1;
      swatLook = { x: 159 + (dx / d) * 300, y: 96 + (dy / d) * 300 };
      swatSide = dx < 0 ? 'reachL' : 'reach';
    },
    walkKit() {
      const r = catEl.getBoundingClientRect();
      return {
        vars: document.documentElement.getAttribute('style') || '',
        coat: settings.coat,
        rect: { x: r.left, y: r.top, w: r.width, h: r.height },
        paws: { L: { x: P.L.x, y: P.L.y }, R: { x: P.R.x, y: P.R.y } },
      };
    },
  };

  // Fallback local mouse hover when window has focus
  window.addEventListener('pointermove', (e) => {
    window.PC.look(e.clientX, e.clientY, true);
  });

  applyCoat(settings.coat);
  applyAccessory('headwear', settings.headwear);
  applyAccessory('eyewear', settings.eyewear);
  applyAccessory('neckwear', settings.neckwear);
  applyDesk();
  applySize();
  applyNoteLook();
  S.remaining = S.length = dur('focus');
  renderTask();
  render();
})();
