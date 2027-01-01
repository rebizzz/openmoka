export interface MenuSubItem {
  t: string;
  on?: boolean;
  en?: boolean;
  toggle?: boolean;
  sep?: boolean;
  sub?: MenuSubItem[];
  /** Active session length in seconds (carried on the first model item). */
  total?: number;
}

export type MenuItem = MenuSubItem;
export type MenuModel = MenuItem[];

export interface HistoryEntry {
  count: number;
  minutes: number;
}

export interface DoctorInfo {
  placement?: string;
  inputOk?: boolean;
  guard?: string;
  audioOk?: boolean;
}

export interface AboutInfo {
  version?: string;
  platform?: string;
  onboarded?: boolean;
  doctor?: DoctorInfo;
}

export interface LogEntry {
  at: number;
  d: string;
  h: number;
  m: number;
  t: string;
  ok?: boolean;
}

export interface TodoItem {
  id: string;
  t: string;
  done?: number;
}

export interface Diary {
  log: LogEntry[];
  task: string;
  ask: number | null;
  todos: TodoItem[];
  settings: Record<string, unknown>;
  guardSites: string[];
}

export interface PanelViewState {
  page: string;
  model: MenuModel;
  history: Record<string, HistoryEntry>;
  info: AboutInfo;
  diary: Diary;
  doneDay: number;
  calOff: number;
  wardTab: string;
  deskTab: string;
}
