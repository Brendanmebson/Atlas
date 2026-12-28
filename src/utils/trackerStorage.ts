import type { TrackerEntry } from './tracker';

const STORAGE_KEY = 'meridianfi-tracker-entries';

export const loadEntries = (): TrackerEntry[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as TrackerEntry[]) : [];
  } catch {
    return [];
  }
};

export const saveEntries = (entries: TrackerEntry[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
};
