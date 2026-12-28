import type { Format, ToolMeta, ToolResult } from '../../tools/types';

// What a tool remembers between visits: your inputs, any labels set by an import, and saved runs.

export interface ToolSession {
  inputs: Record<string, string>;
  labels: Record<string, string>;
}

export interface SavedRun {
  id: string;
  name: string;
  inputs: Record<string, string>;
  labels: Record<string, string>;
  headlineLabel: string;
  headlineValue: number;
  format: Format;
}

const MAX_RUNS = 6;

const sessionKey = (toolId: string): string => `meridianfi-tool-${toolId}`;

const runsKey = (toolId: string): string => `meridianfi-tool-runs-${toolId}`;

export const defaultsOf = (tool: ToolMeta): Record<string, string> =>
  Object.fromEntries(tool.fields.map((field) => [field.name, String(field.defaultValue)]));

const isStringRecord = (value: unknown): value is Record<string, string> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.values(value).every((item) => typeof item === 'string');

const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeJson = (key: string, value: unknown): void => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or unavailable */ }
};

/** Keeps only fields the tool still has, so an old save cannot break a newer version of the tool. */
const merged = (tool: ToolMeta, saved: Record<string, string>): Record<string, string> => {
  const base = defaultsOf(tool);
  Object.keys(base).forEach((name) => { if (saved[name] !== undefined) base[name] = saved[name]; });
  return base;
};

export const encodeShare = (tool: ToolMeta, inputs: Record<string, string>): string => {
  const defaults = defaultsOf(tool);
  const changed = Object.fromEntries(Object.entries(inputs).filter(([name, text]) => text !== defaults[name]));
  return btoa(encodeURIComponent(JSON.stringify(changed)));
};

const decodeShare = (text: string): Record<string, string> | null => {
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(atob(text)));
    return isStringRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const loadSession = (tool: ToolMeta, shared: string | null): ToolSession => {
  if (shared) {
    const fromLink = decodeShare(shared);
    if (fromLink) return { inputs: merged(tool, fromLink), labels: {} };
  }
  const stored = readJson(sessionKey(tool.id));
  if (typeof stored === 'object' && stored !== null) {
    const { inputs, labels } = stored as { inputs?: unknown; labels?: unknown };
    return {
      inputs: isStringRecord(inputs) ? merged(tool, inputs) : defaultsOf(tool),
      labels: isStringRecord(labels) ? labels : {},
    };
  }
  return { inputs: defaultsOf(tool), labels: {} };
};

export const saveSession = (toolId: string, session: ToolSession): void => writeJson(sessionKey(toolId), session);

export const clearSession = (toolId: string): void => {
  try { localStorage.removeItem(sessionKey(toolId)); } catch { /* storage unavailable */ }
};

export const loadRuns = (toolId: string): SavedRun[] => {
  const stored = readJson(runsKey(toolId));
  return Array.isArray(stored) ? (stored as SavedRun[]) : [];
};

export const saveRuns = (toolId: string, runs: SavedRun[]): void => writeJson(runsKey(toolId), runs.slice(0, MAX_RUNS));

export const MAX_SAVED_RUNS = MAX_RUNS;

export const headlineOf = (result: ToolResult): { label: string; value: number; format: Format } | null => {
  if (result.problem) return null;
  if (result.headline) return { label: result.headline.label, value: result.headline.value, format: result.headline.format };
  const first = result.rows[0];
  return first ? { label: first.label, value: first.value, format: first.format } : null;
};
