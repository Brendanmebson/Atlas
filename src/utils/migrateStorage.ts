const OLD_PREFIX = 'meridianfi-';
const NEW_PREFIX = 'meridianfi-';

/** One-time move of localStorage keys from the old "meridianfi-" prefix to "meridianfi-". Never overwrites a new key. */
export const migrateStorage = () => {
  try {
    const oldKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(OLD_PREFIX)) oldKeys.push(key);
    }
    oldKeys.forEach((oldKey) => {
      const newKey = NEW_PREFIX + oldKey.slice(OLD_PREFIX.length);
      const value = localStorage.getItem(oldKey);
      if (value !== null && localStorage.getItem(newKey) === null) localStorage.setItem(newKey, value);
      localStorage.removeItem(oldKey);
    });
  } catch { /* storage unavailable */ }
};
