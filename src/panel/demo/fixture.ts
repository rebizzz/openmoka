// Static fixture data for the browser-only panel demo.
import {
  ACC_IDS,
  AMBG,
  DESK_COL,
  type AboutInfo,
  type Diary,
  type HistoryEntry,
  type LogEntry,
  type MenuModel,
  type MenuSubItem,
} from '../data';

export interface DemoData {
  model: MenuModel;
  history: Record<string, HistoryEntry>;
  info: AboutInfo;
  diary: Diary;
}

export function createDemoData(): DemoData {
  const coatNames = Object.keys(
    {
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
    }
  );
  const accNames = Object.keys(ACC_IDS);
  const subItems = (names: string[], active: string, none = false): MenuModel => [
    ...(none ? [{ t: 'None', on: !active, en: true }] : []),
    ...names.map((t) => ({ t, on: t === active, en: true })),
  ];
  const minutes = (values: number[], active: number): MenuModel =>
    values.map((v) => ({ t: `${v} minutes`, on: v === active, en: true }));
  const demoLevels: Record<string, number> = { rain: 35, ocean: 20 };

  const model: MenuModel = [
    { t: 'Focus · 25:00 · paused', total: 25 * 60, en: true },
    { t: 'Start', en: true },
    { t: 'Reset', en: true },
    { t: 'Skip to break', en: true },
    {
      t: 'Switch to',
      sub: [
        { t: 'Focus', on: true, en: true },
        { t: 'Short break', on: false, en: true },
        { t: 'Long break', on: false, en: true },
      ],
    },
    { t: 'Show cat on desktop', toggle: true, on: true, en: true },
    { t: 'Hide cat when an app is full screen', toggle: true, on: true, en: true },
    {
      t: 'Cat size: Medium',
      sub: [
        { t: 'Small', on: false, en: true },
        { t: 'Medium', on: true, en: true },
        { t: 'Large', on: false, en: true },
      ],
    },
    { t: 'Move cat to bottom-right corner', en: true },
    { t: 'Coat', sub: subItems(coatNames, 'Black') },
    { t: 'Headwear', sub: subItems(accNames.slice(0, 8), 'Honey crown', true) },
    { t: 'Eyewear', sub: subItems(accNames.slice(8, 16), 'Round glasses', true) },
    { t: 'Neckwear', sub: subItems(accNames.slice(16, 24), '', true) },
    { t: 'Remove all accessories', en: true },
    { t: 'Keyboard style', sub: subItems(Object.keys(DESK_COL.kb), 'Classic') },
    { t: 'Mouse style', sub: subItems(Object.keys(DESK_COL.mouse), 'Classic') },
    { t: 'Clock style', sub: subItems(Object.keys(DESK_COL.clock), 'Classic') },
    { t: '', sep: true },
    { t: 'Focus: 25 min', sub: minutes([15, 20, 25, 30, 45, 50, 60, 90], 25) },
    { t: 'Short break: 5 min', sub: minutes([3, 5, 10, 15], 5) },
    { t: 'Long break: 15 min', sub: minutes([10, 15, 20, 30], 15) },
    {
      t: 'Timer preset',
      sub: [
        { t: 'Classic · 25 / 5 min (long 15)', on: true, en: true },
        { t: 'Deep work · 50 / 10 min (long 20)', on: false, en: true },
        { t: 'Flow · 90 / 20 min (long 30)', on: false, en: true },
        { t: '', sep: true },
        { t: 'Save current lengths as preset', en: false },
      ],
    },
    {
      t: 'Long break every: 4 sessions',
      sub: [2, 3, 4, 5, 6].map((v) => ({ t: `${v} sessions`, on: v === 4, en: true })),
    },
    { t: 'Cat lies across the screen on breaks', toggle: true, on: true, en: true },
    { t: 'Start next focus on its own', toggle: true, on: false, en: true },
    { t: 'Cat sounds', toggle: true, on: true, en: true },
    {
      t: 'Keyboard Sound',
      sub: [
        { t: 'Off', on: false, en: true },
        { t: 'Classic', on: true, en: true },
        { t: 'Deep', on: false, en: true },
        { t: 'Crisp', on: false, en: true },
        { t: 'Soft', on: false, en: true },
        { t: 'Choose Audio File…', en: true },
      ],
    },
    {
      t: 'Background sounds',
      sub: [
        ...AMBG.map(([gname, entries]) => ({
          t: gname,
          sub: entries.map(([id, label]) => ({
            t: `${label}: ${demoLevels[id] ? `${demoLevels[id]}%` : 'off'}`,
            sub: [{ t: 'Off', en: true }],
          })),
        })),
        { t: '', sep: true },
        { t: 'Only during focus sessions', on: false, toggle: true, en: true },
        { t: 'Turn all off', en: true },
      ] as MenuSubItem[],
    },
    { t: 'Show the key the cat presses', toggle: true, on: true, en: true },
    { t: 'Keyboard shortcuts', toggle: true, on: true, en: true },
    {
      t: 'Doom-scroll guard',
      sub: [
        { t: 'Swat distracting tabs during focus', toggle: true, on: true, en: true },
        { t: '', sep: true },
        { t: 'Warn first, then close the tab', on: true, en: true },
        { t: 'Strict: close right away', on: false, en: true },
        { t: 'Gentle: warn only, close nothing', on: false, en: true },
        { t: '', sep: true },
        { t: 'Edit distracting sites…', en: true },
      ],
    },
    {
      t: 'Permissions',
      sub: [
        { t: 'Accessibility', on: true, en: true },
        { t: 'Browser control', on: false, en: true },
      ],
    },
    {
      t: 'Daily goal: 4 sessions',
      sub: [2, 3, 4, 5, 6, 8, 10, 12].map((v) => ({
        t: `${v} sessions`,
        on: v === 4,
        en: true,
      })),
    },
    { t: 'Open at login', toggle: true, on: false, en: true },
    {
      t: 'Theme',
      sub: [
        { t: 'Midnight', on: true, en: true },
        { t: 'Paper', on: false, en: true },
        { t: 'Ocean', on: false, en: true },
      ],
    },
    { t: '', sep: true },
    { t: 'Quit OpenMoka', en: true },
  ];

  const iso = (d: Date): string =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  const noon = new Date();
  noon.setHours(12, 0, 0, 0);
  const history: Record<string, HistoryEntry> = {};
  const counts = [
    2, 4, 3, 5, 1, 0, 4, 3, 5, 2, 3, 0, 4, 2, 5, 3, 1, 4, 2, 3, 0, 5, 4, 2, 3, 4, 1, 5, 3, 2,
    4, 0, 3, 5, 2, 4, 3,
  ];
  counts.forEach((count, i) => {
    if (!count) return;
    const d = new Date(noon);
    d.setDate(d.getDate() - i);
    history[iso(d)] = { count, minutes: Math.max(10, count * 25 - (i % 3) * 5) };
  });

  const today = new Date();
  const todayKey = iso(today);
  const yesterdayDate = new Date(today);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = iso(yesterdayDate);
  const log: LogEntry[] = [
    {
      at: today.getTime() - 3600000,
      d: todayKey,
      h: 10,
      m: 25,
      t: 'Draft the methods section',
      ok: true,
    },
    {
      at: today.getTime() - 1800000,
      d: todayKey,
      h: 11,
      m: 25,
      t: 'Outline the essay',
      ok: false,
    },
    {
      at: today.getTime() - 86400000,
      d: yesterdayKey,
      h: 15,
      m: 25,
      t: 'Read chapter 4',
      ok: true,
    },
    {
      at: today.getTime() - 90000000,
      d: yesterdayKey,
      h: 16,
      m: 25,
      t: 'Email the study group',
      ok: true,
    },
  ];

  const diary: Diary = {
    log,
    task: 'Draft the methods section',
    ask: null,
    todos: [
      { id: 'demo-1', t: 'Outline the essay' },
      { id: 'demo-2', t: 'Read chapter 4' },
      { id: 'demo-3', t: 'Email the study group', done: today.getTime() - 86400000 },
    ],
    settings: { note: 'classic', noteColor: 'yellow', taskNote: 'on' },
    guardSites: [
      'youtube.com',
      'instagram.com',
      'tiktok.com',
      'reddit.com',
      'x.com',
      'twitter.com',
      'facebook.com',
      'twitch.tv',
    ],
  };

  const info: AboutInfo = {
    version: '1.7.0',
    platform: 'linux',
    doctor: {
      placement: 'layer-shell',
      inputOk: true,
      guard: 'wlr-foreign-toplevel',
      audioOk: true,
    },
  };

  return { model, history, info, diary };
}
