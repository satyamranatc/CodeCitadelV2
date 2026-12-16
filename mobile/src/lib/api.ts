import type { Result } from "@api";
import * as Application from "expo-application";
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";

export const BASE = (process.env.EXPO_PUBLIC_API || "https://www.codecitadel.in").replace(/\/$/, "");
/** The version of the installed app itself, which stays the same when only its screens are updated. */
export const VERSION = Application.nativeApplicationVersion ?? "";
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

let token: string | null = null, onSignedOut = () => {};
export const setToken = (t: string | null) => { token = t; };
export const whenSignedOut = (f: () => void) => { onSignedOut = f; };
export const authHeader = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});
export const photoSource = (id: string) => ({ uri: `${BASE}/api/community/image/${id}`, headers: authHeader() });

export async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const used = token, stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30_000);
  let res: Response;
  try {
    res = await fetch(BASE + path, { method: init.method ?? (init.body ? "POST" : "GET"), credentials: "omit", signal: stop.signal, headers: { ...authHeader(), "X-App-Version": VERSION, ...(init.body ? { "Content-Type": "application/json" } : {}) }, body: init.body ? JSON.stringify(init.body) : undefined });
  } catch { throw new ApiError("Can't reach CodeCitadel. Check your connection.", 0); }
  finally { clearTimeout(timer); }
  const body = (await res.json().catch(() => null)) as (T & { message?: string }) | null;
  if (res.ok && body !== null) return body;
  // 401 can also mean "not for your role", so ask who we are before signing anyone out.
  if (res.status === 401 && used && used === token && path !== "/api/app/view/me") {
    await call("/api/app/view/me").catch((e: ApiError) => { if (e.status === 401 && used === token) onSignedOut(); });
  }
  throw new ApiError(body?.message ?? "Something went wrong. Try again.", res.status);
}
export const act = <T = unknown>(name: string, input: unknown) => call<Result<T>>("/api/app/do", { body: { name, input } });

/* ---- Screens keep what they last showed, so going back is instant and a refresh happens quietly. ---- */
const cache = new Map<string, unknown>(), readAt = new Map<string, number>(), listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const clearCache = () => { cache.clear(); readAt.clear(); tell(); };
export const put = (path: string, value: unknown) => { cache.set(path, value); tell(); };
/** Changes one thing everywhere it is shown, such as a like on a post that is in two lists. */
export const patch = (prefix: string, f: (value: unknown) => unknown) => { for (const [k, v] of cache) if (k.startsWith(prefix) && v) cache.set(k, f(v)); tell(); };
export const stale = (prefix: string) => { for (const k of readAt.keys()) if (k.startsWith(prefix)) readAt.delete(k); };
export const peek = <T>(path: string) => cache.get(path) as T | undefined;

/** Reads one screen's data. It refreshes when the screen comes into view, on a timer if `every` is set, and not again within `keep` ms of the last read. */
export function useView<T>(path: string | null, every = 0, keep = 0) {
  const data = useSyncExternalStore(subscribe, () => (path ? (cache.get(path) as T | undefined) : undefined), () => undefined);
  const [error, setError] = useState(""), [refreshing, setRefreshing] = useState(false), focused = useIsFocused();
  const load = useCallback(async () => {
    if (!path) return;
    try { const fresh = await call<T>(path.startsWith("/") ? path : `/api/app/view/${path}`); readAt.set(path, Date.now()); put(path, fresh); setError(""); }
    catch (e) { setError((e as Error).message); }
  }, [path]);
  useEffect(() => {
    if (!focused || !path) return;
    if (Date.now() - (readAt.get(path) ?? 0) >= keep) queueMicrotask(() => void load());
    const timer = every ? setInterval(() => { if (AppState.currentState === "active") void load(); }, every) : undefined;
    const back = AppState.addEventListener("change", (s) => { if (s === "active" && Date.now() - (readAt.get(path) ?? 0) >= keep) void load(); });
    return () => { clearInterval(timer); back.remove(); };
  }, [focused, path, load, every, keep]);
  const refresh = useCallback(async () => { setRefreshing(true); await load(); setRefreshing(false); }, [load]);
  const set = useCallback((f: (old: T) => T) => { if (path && cache.has(path)) put(path, f(cache.get(path) as T)); }, [path]);
  return { data, error, refreshing, refresh, load, set };
}
