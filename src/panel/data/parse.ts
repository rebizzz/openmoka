// Runtime validation/parsing for panel model payloads received from Rust.
import type { Diary, HistoryEntry, LogEntry, TodoItem } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function parseLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is LogEntry =>
      isRecord(entry) &&
      typeof entry.at === 'number' &&
      typeof entry.d === 'string' &&
      typeof entry.h === 'number' &&
      typeof entry.m === 'number' &&
      typeof entry.t === 'string'
  );
}

function parseTodos(raw: unknown): TodoItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is TodoItem => isRecord(item) && typeof item.id === 'string' && typeof item.t === 'string'
  );
}

export function parseDiary(raw: unknown, previous: Diary): Diary {
  if (!isRecord(raw)) return previous;
  return {
    log: parseLog(raw.log),
    task: typeof raw.task === 'string' ? raw.task : '',
    ask: typeof raw.ask === 'number' ? raw.ask : null,
    todos: parseTodos(raw.todos),
    settings: isRecord(raw.settings) ? raw.settings : {},
    guardSites: Array.isArray(raw.guardSites)
      ? raw.guardSites.filter((site): site is string => typeof site === 'string')
      : previous.guardSites,
  };
}

export function parseHistory(raw: unknown): Record<string, HistoryEntry> {
  if (!isRecord(raw)) return {};
  const out: Record<string, HistoryEntry> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    out[key] = {
      count: typeof value.count === 'number' ? value.count : 0,
      minutes: typeof value.minutes === 'number' ? value.minutes : 0,
    };
  }
  return out;
}
