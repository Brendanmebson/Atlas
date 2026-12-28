import { supabase } from '../lib/supabase';
import type { TrackerEntry } from './tracker';

const isEntry = (value: unknown): value is TrackerEntry => {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Partial<TrackerEntry>;
  return typeof entry.id === 'string' && typeof entry.coinId === 'string' && typeof entry.date === 'string'
    && (entry.type === 'buy' || entry.type === 'sell') && typeof entry.amount === 'number' && typeof entry.price === 'number';
};

/** Combines two entry lists by id, so nothing recorded on either side is lost. Newest first. */
export const mergeEntries = (local: TrackerEntry[], remote: TrackerEntry[]): TrackerEntry[] => {
  const byId = new Map<string, TrackerEntry>();
  [...remote, ...local].forEach((entry) => byId.set(entry.id, entry));
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date));
};

export const fetchRemoteEntries = async (userId: string): Promise<TrackerEntry[]> => {
  if (!supabase) return [];
  const { data, error } = await supabase.from('tracker_state').select('entries').eq('user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  const entries: unknown = data?.entries ?? [];
  return Array.isArray(entries) ? entries.filter(isEntry) : [];
};

export const pushRemoteEntries = async (userId: string, entries: TrackerEntry[]): Promise<void> => {
  if (!supabase) return;
  const { error } = await supabase
    .from('tracker_state')
    .upsert({ user_id: userId, entries, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
};
