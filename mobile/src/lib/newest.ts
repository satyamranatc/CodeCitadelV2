import type { NewestApp } from "@api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Updates from "expo-updates";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, Linking, Platform } from "react-native";
import { BASE, call, VERSION } from "./api";

/**
 * Screens and fixes arrive by themselves (see "Send a change to every phone" in the README). A new phone feature needs a
 * new app file, which a person has to install, so the app asks the website whether there is one.
 */
/** The copy from the Play Store. Google allows only itself to replace that one, so it never offers our own file. The channel is fixed when the app is built, so a screen update can't change it. */
const FROM_PLAY = Updates.channel === "play";
const LATER = "newest:later", HOUR = 3_600_000;

let newest: NewestApp | null = null, hidden = "", readAt = 0;
const hear = new Set<() => void>(), tell = () => hear.forEach((f) => f());
const subscribe = (f: () => void) => { hear.add(f); return () => { hear.delete(f); }; };
async function look() {
  // Only Android is given out as a file. iPhones get theirs from Apple.
  if (Platform.OS !== "android" || FROM_PLAY || Date.now() - readAt < HOUR) return;
  readAt = Date.now();
  try {
    const [found, later] = await Promise.all([call<NewestApp>(`/api/app/version?have=${VERSION}`), AsyncStorage.getItem(LATER)]), [version, until] = (later ?? "").split("|");
    hidden = version && Number(until) > Date.now() ? version : ""; newest = found; tell();
  } catch { readAt = 0; }
}
export function useNewest() {
  const found = useSyncExternalStore(subscribe, () => newest), skipped = useSyncExternalStore(subscribe, () => hidden), [busy, setBusy] = useState(false);
  useEffect(() => { void look(); const back = AppState.addEventListener("change", (s) => { if (s === "active") void look(); }); return () => back.remove(); }, []);
  const there = found?.newer ? found : null;
  return {
    newest: there, quiet: Boolean(there) && skipped === there?.version, busy,
    /** The phone's own browser downloads it and offers to install it. Only an address on our own website is opened. */
    get: async () => { if (!there?.url.startsWith("/") || there.url.startsWith("//")) return; setBusy(true); try { await Linking.openURL(BASE + there.url); } catch { /* No browser on this phone. */ } finally { setBusy(false); } },
    later: () => { if (!there) return; hidden = there.version; tell(); void AsyncStorage.setItem(LATER, `${there.version}|${Date.now() + 72 * HOUR}`); },
  };
}
