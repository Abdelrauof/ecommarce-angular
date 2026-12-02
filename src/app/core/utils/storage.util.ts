export function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJsonStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota failures when running in restricted storage environments.
  }
}

export function removeStorageKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors.
  }
}
