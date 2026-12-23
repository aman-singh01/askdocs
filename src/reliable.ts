// Keeps a slow or failed model call from leaving a reader waiting, and stops repeat questions
// spending the daily allowance twice.
export async function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No reply within ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

// Workers AI error 4006: the day's free allowance is gone, so asking again cannot help.
export const spent = (error: unknown) => String(error).includes("4006");

// One more try: most faults from a shared model service pass at once.
export async function retry<T>(run: () => Promise<T>, ms: number): Promise<T> {
  try {
    return await within(run(), ms);
  } catch (error) {
    if (spent(error)) throw error;
    console.warn("retrying", error);
    return await within(run(), ms);
  }
}

// Kept in memory, so it is per server instance and empties when the instance stops.
export function cache<T>(size = 200, ms = 3_600_000) {
  const entries = new Map<string, { value: T; until: number }>();
  return {
    get(key: string): T | undefined {
      const entry = entries.get(key);
      if (!entry) return;
      entries.delete(key);
      if (entry.until < Date.now()) return;
      entries.set(key, entry); // most recently used goes last
      return entry.value;
    },
    set(key: string, value: T) {
      entries.delete(key);
      entries.set(key, { value, until: Date.now() + ms });
      if (entries.size > size) entries.delete(entries.keys().next().value!);
    },
    clear: () => entries.clear(),
  };
}
