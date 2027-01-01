import {
  IS_DESKTOP,
  onPanelCommand,
  sendPanel,
  type PanelCommand,
  type PanelMessage,
} from '../shared/bridge';
import { focusTask, focusTodo, openSitesEditor } from './actions';
import type { AboutInfo, HistoryEntry, MenuModel } from './data';
import { createDemoController } from './demo/controller';
import './inputs';
import { showPermHelp } from './modal';
import { maybeShowOnboarding } from './onboarding';
import { DEMO, render, setDemo, setThemeOverride, state, themeOverride } from './runtime';

if (window.MOKA_SPRITES && typeof window.MOKA_SPRITES.mountDefs === 'function') {
  window.MOKA_SPRITES.mountDefs();
}

function showPermHelpFor(kind: string): void {
  showPermHelp(kind, state.info.platform || 'linux');
}

function handlePanelCommand(command: PanelCommand): void {
  switch (command.type) {
    case 'render':
      render(
        command.model as MenuModel,
        command.stats as Record<string, HistoryEntry>,
        command.about as AboutInfo,
        command.diary
      );
      maybeShowOnboarding();
      break;
    case 'focusTask':
      focusTask();
      break;
    case 'focusTodo':
      focusTodo();
      break;
    case 'openSitesEditor':
      openSitesEditor();
      break;
    case 'showPermHelp':
      showPermHelpFor(command.kind);
      break;
  }
}

if (DEMO) {
  const params = new URLSearchParams(location.search);
  state.page = params.get('page') || state.page;
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin) return;
    const data = event.data as { type?: unknown; theme?: unknown } | null;
    if (!data || data.type !== 'moka-theme' || typeof data.theme !== 'string') return;
    setThemeOverride(data.theme);
  });
  const demo = createDemoController(() => render(), openSitesEditor, showPermHelpFor);
  setDemo(demo);
  state.diary = demo.diary;
  render(demo.model, demo.history, demo.info, demo.diary);
  if (themeOverride.value) setThemeOverride(themeOverride.value);
  maybeShowOnboarding();
} else if (IS_DESKTOP) {
  let unlistenPanel: (() => void) | null = null;
  const requestReady = (): void => {
    const ready: PanelMessage = { type: 'ready' };
    sendPanel(ready);
  };
  void onPanelCommand(handlePanelCommand)
    .then((off) => {
      unlistenPanel = off;
      requestReady();
    })
    .catch((err: unknown) => {
      console.error('panel command listener failed', err);
      requestReady();
    });
  window.addEventListener('pagehide', () => unlistenPanel?.());
}
