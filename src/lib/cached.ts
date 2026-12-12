import "server-only";

/**
 * A short-lived memory of recent reads, per server instance. Vercel runs many requests on one
 * instance, so a whole class asking the same thing at once costs one database read. Requests that
 * arrive while a read is in flight share it. Never use it where a change must show immediately.
 */
const store = new Map<string, { until: number; value: Promise<unknown> }>();

export function cached<T>(key: string, ms: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now(), hit = store.get(key);
  if (hit && hit.until > now) return hit.value as Promise<T>;
  if (store.size > 2000) for (const [k, v] of store) if (v.until <= now) store.delete(k);
  // A Mongoose query runs again each time it is awaited. Resolving it here keeps the answer instead.
  const value = Promise.resolve(load());
  const entry = { until: now + ms, value };
  store.set(key, entry);
  const forget = () => { if (store.get(key) === entry) store.delete(key); };
  value.then((v) => { if (v === null || v === undefined) forget(); }, forget); // only remember real answers
  return value;
}
