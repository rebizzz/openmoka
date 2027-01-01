// Typed Tauri v2 bridge shared by the cat, panel, and walk views.
import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';

export const IS_DESKTOP = isTauri();

export interface WalkPoint {
  x: number;
  y: number;
}

export interface WalkKit {
  svg?: string;
  vars?: string;
  coat?: string;
  rect?: { x: number; y: number; w: number; h: number };
  paws?: { L: WalkPoint; R: WalkPoint };
}

export type PcMessage =
  | { type: 'log'; level?: string; msg?: unknown }
  | {
      type: 'state';
      time: string;
      mode: 'focus' | 'short' | 'long';
      running: boolean;
      fresh: boolean;
      total: number;
    }
  | { type: 'save'; key: string; value: string }
  | { type: 'keyboardSound' }
  | { type: 'openPanel'; focus?: 'task' | 'todo' }
  | { type: 'through'; on: boolean }
  | { type: 'drag'; on: boolean }
  | { type: 'dragDelta'; dx: number; dy: number }
  | { type: 'expand' }
  | { type: 'compact' }
  | { type: 'walkKit'; kit: WalkKit }
  | { type: 'typing'; on: boolean }
  | { type: 'pointerLocal'; x?: number; y?: number; over?: boolean };

export interface TodoOp {
  op: 'park' | 'add' | 'pick' | 'done' | 'undo' | 'del';
  id?: string;
  t?: string;
}

export type PanelMessage =
  | { type: 'ready' }
  | { type: 'path'; path: number[] }
  | { type: 'set'; key: string; value: unknown }
  | { type: 'task'; task: string }
  | { type: 'taskDone'; done: boolean }
  | { type: 'todo'; todo: TodoOp }
  | { type: 'ambient'; ambient: string; level: number }
  | { type: 'ambientMix'; ambientMix: Record<string, number> }
  | { type: 'guardSites'; guardSites: string[] }
  | { type: 'refreshDoctor' }
  | { type: 'open'; target: string }
  | { type: 'catnip' }
  | { type: 'onboarded' };

export type WalkMessage = { type: 'left' | 'hit' | 'back' | 'done' };

export type CatCommand =
  | { type: 'toggleTimer' }
  | { type: 'resetTimer' }
  | { type: 'skipTimer' }
  | { type: 'setMode'; mode: 'focus' | 'short' | 'long' }
  | { type: 'quickAdd' }
  | { type: 'done' }
  | { type: 'set'; key: string; value: unknown }
  | { type: 'coat'; coat: string }
  | { type: 'accessory'; slot: string; value: string }
  | { type: 'preset'; focus: number; short: number; long: number }
  | { type: 'setTask'; task: string }
  | { type: 'answerTask'; done: boolean }
  | { type: 'todo'; todo: TodoOp }
  | { type: 'swat'; stage: SwatStage }
  | { type: 'swatAim'; dx: number; dy: number }
  | { type: 'ambient'; levels: Record<string, number>; play: boolean }
  | { type: 'catnip' };

export type SwatStage = 'warn' | 'nono' | 'hit' | 'leave' | 'back' | 'done';

export type CatInput =
  | { type: 'key'; code: string }
  | { type: 'click'; btn: number }
  | { type: 'scroll'; dir: number }
  | { type: 'look'; x: number; y: number; inside: boolean; nx: number; ny: number };

export type PanelCommand =
  | {
      type: 'render';
      model: unknown[];
      stats: unknown;
      about: unknown;
      diary: unknown;
    }
  | { type: 'focusTask' }
  | { type: 'focusTodo' }
  | { type: 'openSitesEditor' }
  | { type: 'showPermHelp'; kind: string };

export type WalkCommand =
  | {
      type: 'go';
      from: WalkPoint;
      target: WalkPoint;
      kit: WalkKit;
      gentle: boolean;
      win: WalkPoint;
      fast?: boolean;
    }
  | { type: 'cancel' };

const reportFailure = (command: string, err: unknown): void => {
  console.error(`bridge invoke failed: ${command}`, err);
};

const post = <T>(command: string, msg: T): void => {
  if (!IS_DESKTOP) return;
  void invoke(command, { msg }).catch((err: unknown) => reportFailure(command, err));
};

export const sendPc = (msg: PcMessage): void => post('pc_message', msg);
export const sendPanel = (msg: PanelMessage): void => post('panel_message', msg);
export const sendWalk = (msg: WalkMessage): void => post('walk_message', msg);

export async function loadStore(): Promise<Record<string, string>> {
  try {
    const data = await invoke<{ store?: Record<string, string> }>('bootstrap');
    return data.store || {};
  } catch (err) {
    console.error('bootstrap failed', err);
    return {};
  }
}

function onEvent<T>(name: string, handler: (payload: T) => void): Promise<UnlistenFn> {
  if (!IS_DESKTOP) return Promise.resolve(() => {});
  return listen<T>(name, (event) => handler(event.payload));
}

export const onCatCommand = (handler: (payload: CatCommand) => void): Promise<UnlistenFn> =>
  onEvent('cat-command', handler);
export const onCatInput = (handler: (batch: CatInput[]) => void): Promise<UnlistenFn> =>
  onEvent('cat-input', handler);
export const onPanelCommand = (handler: (payload: PanelCommand) => void): Promise<UnlistenFn> =>
  onEvent('panel-command', handler);
export const onWalkCommand = (handler: (payload: WalkCommand) => void): Promise<UnlistenFn> =>
  onEvent('walk-command', handler);

if (IS_DESKTOP) {
  window.addEventListener('error', (event) => {
    sendPc({
      type: 'log',
      level: 'error',
      msg: String(event.message || event.error),
    });
  });
  window.addEventListener('unhandledrejection', (event) => {
    sendPc({ type: 'log', level: 'rejection', msg: String(event.reason) });
  });
}
