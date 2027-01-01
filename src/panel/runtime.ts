import { IS_DESKTOP } from '../shared/bridge';
import {
  parseDiary,
  parseHistory,
  type AboutInfo,
  type HistoryEntry,
  type MenuModel,
  type PanelViewState,
} from './data';
import type { DemoController } from './demo/controller';
import { byId } from './dom';
import { morph } from './view/morph';
import { buildPanelHtml, fitAccessories } from './view/render';

export const state: PanelViewState = {
  page: new URLSearchParams(location.search).get('page') || 'timer',
  model: [],
  history: {},
  info: {},
  diary: {
    log: [],
    task: '',
    ask: null,
    todos: [],
    settings: {},
    guardSites: [],
  },
  doneDay: 0,
  calOff: 0,
  wardTab: 'Headwear',
  deskTab: 'Keyboard style',
};

export const DEMO = !IS_DESKTOP;

const THEMES = ['midnight', 'paper', 'ocean'];
const initialTheme = new URLSearchParams(location.search).get('theme');
export const themeOverride: { value: string | null } = {
  value: initialTheme && THEMES.includes(initialTheme) ? initialTheme : null,
};

export function setThemeOverride(theme: string | null): void {
  const normalized = theme && THEMES.includes(theme) ? theme : null;
  if (!normalized) return;
  themeOverride.value = normalized;
  const field = state.model.find((item) => !item.sep && item.t === 'Theme');
  field?.sub?.forEach((option) => {
    if (!option.sep) option.on = option.t.toLowerCase() === normalized;
  });
  render();
}

export const runtime = {
  demo: null as DemoController | null,
  sliding: false,
  pendingRender: false,
  redrawing: false,
  lastHTML: '',
  lastLv: {} as Record<string, number>,
};

export function setDemo(controller: DemoController): void {
  runtime.demo = controller;
}

export function render(
  model?: MenuModel,
  stats?: Record<string, HistoryEntry>,
  about?: AboutInfo,
  diary?: unknown
): void {
  if (model) state.model = model;
  if (stats) state.history = parseHistory(stats);
  if (about) state.info = about;
  if (diary !== undefined) state.diary = parseDiary(diary, state.diary);

  const html = buildPanelHtml(state);
  if (html === runtime.lastHTML) return;
  if (runtime.sliding) {
    runtime.pendingRender = true;
    return;
  }
  runtime.pendingRender = false;
  runtime.lastHTML = html;

  const root = byId('root');
  const oldMain = document.querySelector('main') as HTMLElement | null;
  const samePage = !!oldMain && oldMain.dataset.view === state.page;
  const keepScroll = samePage ? oldMain!.scrollTop : 0;
  const active = document.activeElement;
  const keepEl = active && ['taskIn', 'todoIn'].includes(active.id) ? active : null;

  runtime.redrawing = true;
  if (!oldMain) {
    root.innerHTML = html;
  } else {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    morph(root, tmp, keepEl);
  }
  runtime.redrawing = false;

  const mainEl = document.querySelector('main') as HTMLElement | null;
  if (mainEl) mainEl.scrollTop = !samePage || mainEl !== oldMain ? 0 : keepScroll;
  if (state.page === 'cat') fitAccessories();
}

export function stopSliding(): void {
  if (!runtime.sliding) return;
  runtime.sliding = false;
  if (runtime.pendingRender) {
    runtime.pendingRender = false;
    render();
  }
}
