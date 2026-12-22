import type { Me } from "@api";
import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, BASE, call, clearCache, setToken, whenSignedOut } from "./api";
import { forgetReminders } from "./reminders";
import { clearToken, readToken, saveToken } from "./store";

type State = { phase: "loading" | "out" | "offline" } | { phase: "in"; me: Me };
interface Auth { state: State; signIn: () => Promise<string>; signOut: () => Promise<void>; reload: () => Promise<void> }
const Ctx = createContext<Auth>(null!);
/** Students, and the testers who see the app as one. */
export const learns = (role: Me["role"]) => role === "student" || role === "tester";
export const useAuth = () => useContext(Ctx);
export function useMe() { const { state } = useAuth(); if (state.phase !== "in") throw new Error("Not signed in"); return state.me; }

const BACK = "codecitadel://auth";
const url64 = (s: string) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = (n: number) => url64(btoa(String.fromCharCode(...Crypto.getRandomBytes(n))));

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ phase: "loading" });
  const forget = useCallback(async () => { setToken(null); await clearToken(); void forgetReminders(); clearCache(); setState({ phase: "out" }); }, []);
  const reload = useCallback(async () => {
    try { setState({ phase: "in", me: await call<Me>("/api/app/view/me") }); }
    catch (e) { if ((e as ApiError).status === 401) await forget(); else setState((s) => (s.phase === "in" ? s : { phase: "offline" })); }
  }, [forget]);

  useEffect(() => {
    whenSignedOut(() => void forget());
    void (async () => { const t = await readToken().catch(() => null); if (!t) return setState({ phase: "out" }); setToken(t); await reload(); })();
  }, [forget, reload]);

  /**
   * The website does the signing in, in a safe system browser window that this app can't look into. We send
   * the hash of a secret, and only someone holding the secret can use the code that comes back.
   */
  const signIn = useCallback(async () => {
    const verifier = random(32), nonce = random(16);
    const challenge = url64(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
    const r = await WebBrowser.openAuthSessionAsync(`${BASE}/app/connect?challenge=${challenge}&state=${nonce}`, BACK);
    if (r.type !== "success") return "";
    const q = new URLSearchParams(r.url.split("?")[1]?.split("#")[0] ?? ""), code = q.get("code");
    if (!code || q.get("state") !== nonce) return "That sign-in didn't match this phone. Try again.";
    try {
      const { token } = await call<{ token: string }>("/api/app/token", { body: { code, verifier } });
      clearCache(); setToken(token); await saveToken(token); await reload();
      return "";
    } catch (e) { return (e as Error).message; }
  }, [reload]);
  const signOut = useCallback(async () => { await call("/api/app/token", { method: "DELETE" }).catch(() => {}); await forget(); }, [forget]);
  return <Ctx.Provider value={{ state, signIn, signOut, reload }}>{children}</Ctx.Provider>;
}
