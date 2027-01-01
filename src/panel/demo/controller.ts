// Browser-only demo controller that mimics the native panel model.
import { AMBI, MIXES, type AboutInfo, type Diary, type HistoryEntry, type MenuModel, type MenuSubItem } from '../data';
import { createDemoData } from './fixture';

export interface DemoController {
  model: MenuModel;
  history: Record<string, HistoryEntry>;
  info: AboutInfo;
  diary: Diary;
  action: (path: number[]) => void;
  ambientToggle: (id: string) => void;
  setAmbientLevel: (id: string, value: number) => void;
  mix: (index: number) => void;
  refreshDoctor: () => void;
}

export function createDemoController(
  onUpdate: () => void,
  onOpenSitesEditor: () => void,
  onShowPermHelp: (kind: string) => void = () => {}
): DemoController {
  let demoAction: (path: number[]) => void = () => {};
  let demoAmbientToggle: (id: string) => void = () => {};
  let demoSetAmbientLevel: (id: string, value: number) => void = () => {};
  let demoMix: (index: number) => void = () => {};
  let demoRefreshDoctor: () => void = () => {};
  const render = onUpdate;
  const openSitesEditor = onOpenSitesEditor;
  const showPermHelp = onShowPermHelp;
  const { model, history, info, diary } = createDemoData();

  let running = false;
  let mode: 'focus' | 'short' | 'long' = 'focus';
  let focusLen = 25;
  let shortLen = 5;
  let longLen = 15;
  const builtinPresets: Array<[string, number, number, number]> = [
    ['Classic', 25, 5, 15],
    ['Deep work', 50, 10, 20],
    ['Flow', 90, 20, 30],
  ];
  let customPresets: Array<[string, number, number, number]> = [];

  const syncPresetMenu = (): void => {
    const opts: MenuSubItem[] = builtinPresets.map(([name, f, s, l]) => ({
      t: `${name} · ${f} / ${s} min (long ${l})`,
      on: f === focusLen && s === shortLen && l === longLen,
      en: true,
    }));
    opts.push({ t: '', sep: true });
    for (const [name, f, s, l] of customPresets) {
      opts.push({
        t: `${name} · ${f} / ${s} min (long ${l})`,
        on: f === focusLen && s === shortLen && l === longLen,
        en: true,
      });
    }
    const matches = [...builtinPresets, ...customPresets].some(
      ([, f, s, l]) => f === focusLen && s === shortLen && l === longLen
    );
    opts.push({ t: 'Save current lengths as preset', en: !matches });
    if (customPresets.length) opts.push({ t: 'Remove saved presets', en: true });
    if (model[21]) model[21].sub = opts;
  };
  syncPresetMenu();
  let secondsLeft = focusLen * 60;
  let sessionLen = secondsLeft;
  let tickId: number | null = null;
  const modeName = (): string => (mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break');
  const activeLength = (): number => (mode === 'focus' ? focusLen : mode === 'short' ? shortLen : longLen);
  const formatTime = (secs: number): string => {
    const safe = Math.max(0, secs);
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  };
  const stopTick = (): void => {
    if (tickId !== null) {
      window.clearInterval(tickId);
      tickId = null;
    }
  };
  const syncTick = (): void => {
    stopTick();
    if (!running) return;
    tickId = window.setInterval(() => {
      if (!running) {
        stopTick();
        return;
      }
      if (secondsLeft > 1) secondsLeft -= 1;
      else {
        sessionLen = activeLength() * 60;
        secondsLeft = sessionLen;
      }
      refreshStatus();
      render();
    }, 1000);
  };
  const resetTime = (): void => {
    sessionLen = activeLength() * 60;
    secondsLeft = sessionLen;
  };
  const refreshStatus = (): void => {
    model[0].t = `${modeName()} · ${formatTime(secondsLeft)} · ${running ? 'running' : 'paused'}`;
    model[0].total = sessionLen;
    model[1].t = running ? 'Pause' : 'Start';
    if (model[3]) model[3].t = mode === 'focus' ? 'Skip to break' : 'Skip to focus';
  };
  const field = (prefix: string): MenuSubItem | null =>
    model.find((item) => !item.sep && item.t.startsWith(prefix)) ?? null;
  const choose = (item: MenuSubItem | null, index: number): void => {
    item?.sub?.forEach((option, i) => {
      if (!option.sep) option.on = i === index;
    });
  };
  const setModes = (): void => {
    const sw = field('Switch to');
    sw?.sub?.forEach((option, i) => {
      if (!option.sep) option.on = i === (mode === 'focus' ? 0 : mode === 'short' ? 1 : 2);
    });
  };
  const applyLength = (
    kind: 'focus' | 'short' | 'long' | 'every' | 'goal',
    index: number
  ): boolean => {
    const prefix =
      kind === 'focus'
        ? 'Focus:'
        : kind === 'short'
        ? 'Short break:'
        : kind === 'long'
        ? 'Long break:'
        : kind === 'every'
        ? 'Long break every'
        : 'Daily goal';
    const f = field(prefix);
    const option = f?.sub?.[index];
    if (!f || !option || option.sep) return false;
    const value = parseInt(option.t, 10) || 0;
    choose(f, index);
    if (kind === 'focus') {
      focusLen = value;
      f.t = `Focus: ${value} min`;
    } else if (kind === 'short') {
      shortLen = value;
      f.t = `Short break: ${value} min`;
    } else if (kind === 'long') {
      longLen = value;
      f.t = `Long break: ${value} min`;
    } else if (kind === 'every') {
      f.t = `Long break every: ${value} sessions`;
    } else {
      f.t = `Daily goal: ${value} sessions`;
    }
    if (kind === 'focus' || kind === 'short' || kind === 'long') syncPresetMenu();
    return true;
  };
  const setLengthValue = (kind: 'focus' | 'short' | 'long', value: number): void => {
    const prefix = kind === 'focus' ? 'Focus:' : kind === 'short' ? 'Short break:' : 'Long break:';
    const f = field(prefix);
    const index = f?.sub?.findIndex((o) => !o.sep && parseInt(o.t, 10) === value) ?? -1;
    if (index >= 0) applyLength(kind, index);
  };
  const ambientEntries = (): Array<{ item: MenuSubItem; id: string }> => {
    const bg = field('Background sounds');
    const out: Array<{ item: MenuSubItem; id: string }> = [];
    for (const group of bg?.sub ?? []) {
      for (const item of group.sub ?? []) {
        const [label] = item.t.split(': ');
        const id = Object.keys(AMBI).find((key) => AMBI[key].n === label);
        if (id) out.push({ item, id });
      }
    }
    return out;
  };
  const setAmbientLabel = (item: MenuSubItem, id: string, value: number): void => {
    item.t = `${AMBI[id].n}: ${value ? `${value}%` : 'off'}`;
  };
  const ambientValue = (item: MenuSubItem): number => parseInt(item.t.split(': ')[1], 10) || 0;

  demoAction = (path) => {
    const [a, b] = path;
    if (a === 1) {
      running = !running;
      syncTick();
      refreshStatus();
      render();
      return;
    }
    if (a === 2) {
      running = false;
      stopTick();
      resetTime();
      refreshStatus();
      render();
      return;
    }
    if (a === 3) {
      mode = mode === 'focus' ? 'short' : 'focus';
      running = false;
      stopTick();
      resetTime();
      setModes();
      refreshStatus();
      render();
      return;
    }
    if (a === 4 && typeof b === 'number') {
      mode = b === 0 ? 'focus' : b === 1 ? 'short' : 'long';
      running = false;
      stopTick();
      resetTime();
      setModes();
      refreshStatus();
      render();
      return;
    }
    if ([5, 6, 23, 24, 25, 28, 29, 33].includes(a)) {
      const item = model[a];
      if (item) item.on = !item.on;
      render();
      return;
    }
    if (a === 26 && typeof b === 'number') {
      const option = model[26]?.sub?.[b];
      if (!option || option.t.endsWith('…')) return;
      choose(model[26] ?? null, b);
      render();
      return;
    }
    if (a === 27 && typeof b === 'number') {
      const bg = model[27];
      if (b === 3) {
        const focusOnly = bg?.sub?.[3];
        if (focusOnly) focusOnly.on = !focusOnly.on;
      } else if (b === 4) {
        for (const entry of ambientEntries()) setAmbientLabel(entry.item, entry.id, 0);
      }
      render();
      return;
    }
    if ((a === 7 || a === 9 || a === 14 || a === 15 || a === 16) && typeof b === 'number') {
      choose(model[a] ?? null, b);
      render();
      return;
    }
    if ((a === 10 || a === 11 || a === 12) && typeof b === 'number') {
      const item = model[a];
      const chosen = item?.sub?.[b];
      if (!item || !chosen) return;
      item.sub?.forEach((option, i) => {
        if (!option.sep) option.on = i === b;
      });
      render();
      return;
    }
    if (a === 13) {
      for (const idx of [10, 11, 12]) {
        model[idx]?.sub?.forEach((option) => {
          if (!option.sep) option.on = option.t === 'None';
        });
      }
      render();
      return;
    }
    if (a === 18 || a === 19 || a === 20 || a === 22 || a === 32) {
      if (typeof b !== 'number') return;
      const kind = a === 18 ? 'focus' : a === 19 ? 'short' : a === 20 ? 'long' : a === 22 ? 'every' : 'goal';
      if (applyLength(kind, b) && (kind === 'focus' || kind === 'short' || kind === 'long')) {
        if (!running) resetTime();
        refreshStatus();
      }
      render();
      return;
    }
    if (a === 21 && typeof b === 'number') {
      const option = model[21]?.sub?.[b];
      if (!option || option.sep) return;
      if (option.t.startsWith('Save current')) {
        if (!option.en) return;
        const name = `Custom ${customPresets.length + 1}`;
        customPresets.push([name, focusLen, shortLen, longLen]);
        syncPresetMenu();
        render();
        return;
      }
      if (option.t.startsWith('Remove saved')) {
        customPresets = [];
        syncPresetMenu();
        render();
        return;
      }
      const preset =
        customPresets.find(([name]) => option.t.startsWith(`${name} · `)) ||
        builtinPresets.find(([name]) => option.t.startsWith(`${name} · `));
      if (!preset) return;
      setLengthValue('focus', preset[1]);
      setLengthValue('short', preset[2]);
      setLengthValue('long', preset[3]);
      syncPresetMenu();
      running = false;
      stopTick();
      resetTime();
      refreshStatus();
      render();
      return;
    }
    if (a === 34 && typeof b === 'number') {
      const item = model[34];
      if (item?.sub) {
        item.sub.forEach((option, i) => {
          if (!option.sep) option.on = i === b;
        });
      }
      render();
      return;
    }
    if (a === 30 && typeof b === 'number') {
      const guard = model[30];
      if (b === 0 && guard?.sub?.[0]) guard.sub[0].on = !guard.sub[0].on;
      else if (b === 2 || b === 3 || b === 4) {
        [2, 3, 4].forEach((i) => {
          const option = guard?.sub?.[i];
          if (option) option.on = i === b;
        });
      } else if (b === 6) {
        openSitesEditor();
        return;
      }
      render();
      return;
    }
    if (a === 31 && typeof b === 'number') {
      const option = model[31]?.sub?.[b];
      if (option) {
        option.on = true;
        showPermHelp(b === 0 ? 'input' : 'browser');
      }
      render();
    }
  };
  demoAmbientToggle = (id) => {
    const entry = ambientEntries().find((item) => item.id === id);
    if (!entry) return;
    setAmbientLabel(entry.item, id, ambientValue(entry.item) ? 0 : 50);
    render();
  };
  demoSetAmbientLevel = (id, value) => {
    const entry = ambientEntries().find((item) => item.id === id);
    if (entry) setAmbientLabel(entry.item, id, value);
  };
  demoMix = (index) => {
    const mix = MIXES[index];
    if (!mix) return;
    for (const entry of ambientEntries()) setAmbientLabel(entry.item, entry.id, mix[1][entry.id] ?? 0);
    render();
  };
  demoRefreshDoctor = () => {
    info.doctor = {
      ...(info.doctor || {}),
      placement: info.doctor?.placement || 'layer-shell',
      inputOk: info.doctor?.inputOk ?? true,
      guard: info.doctor?.guard || 'wlr-foreign-toplevel',
      audioOk: info.doctor?.audioOk ?? true,
    };
  };

  return {
    model,
    history,
    info,
    diary,
    action: (path) => demoAction(path),
    ambientToggle: (id) => demoAmbientToggle(id),
    setAmbientLevel: (id, value) => demoSetAmbientLevel(id, value),
    mix: (index) => demoMix(index),
    refreshDoctor: () => demoRefreshDoctor(),
  };
}
