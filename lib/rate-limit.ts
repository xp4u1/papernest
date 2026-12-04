const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;

const store = new Map<string, number[]>();

export function isRateLimited(identifier: string): boolean {
  const now = Date.now();
  const timestamps = store.get(identifier) ?? [];
  const recent = timestamps.filter((t) => now - t < WINDOW_MS);

  if (recent.length >= MAX_REQUESTS) {
    store.set(identifier, recent);
    return true;
  }

  recent.push(now);
  store.set(identifier, recent);
  return false;
}
