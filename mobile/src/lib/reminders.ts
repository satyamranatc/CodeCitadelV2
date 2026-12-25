import type { Reminders } from "@api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { useEffect, useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";
import { act, call, setToken } from "./api";
import { go } from "./go";
import { isOpenChat } from "./open-chat";
import { readToken } from "./store";

/**
 * The server says what to remind about and when. The phone keeps the next ones itself, so they arrive without
 * internet, and asks again whenever the app opens and about once an hour while it is closed. What just happened, such as
 * a new message, is pushed by the server at once. Where that isn't set up, the hourly question finds class news instead.
 */
export type Choice = "on" | "off" | "ask";
const TASK = "reminders", CHANNEL = "reminders", CHOICE = "reminders:choice", SEEN = "reminders:seen", PUSH = "reminders:push";

let state: Choice | "loading" = "loading", stateless = false;
const hear = new Set<() => void>();
const set = (v: typeof state) => { state = v; hear.forEach((f) => f()); };
void AsyncStorage.getItem(CHOICE).then((v) => set(v === "on" || v === "off" ? v : "ask")).catch(() => set("off"));
export function useReminders() {
  return { state: useSyncExternalStore((f) => { hear.add(f); return () => { hear.delete(f); }; }, () => state), choose };
}

Notifications.setNotificationHandler({ handleNotification: async (n) => { const show = !isOpenChat(n.request.content.data?.href); return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false }; } });

/** One at a time, so opening the app twice quickly can't leave two copies of a reminder. */
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(f: () => Promise<T>) => { const next = queue.then(f, f); queue = next.catch(() => {}); return next; };

const allowed = async () => { const p = await Notifications.getPermissionsAsync(); return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL; };
/** `quiet` is for when the person is looking at the app: what is new is already on the screen. */
const sync = (quiet: boolean) => inTurn(async () => {
  if ((await AsyncStorage.getItem(CHOICE)) !== "on" || !(await allowed())) return;
  const { later, news } = await call<Reminders>("/api/app/view/reminders");
  if (stateless) return; // Signed out while this was loading.
  const keep = new Set(later.map((r) => r.key));
  // The same key replaces the old one, so nothing is lost if the phone stops the app half way.
  for (const r of later) if (r.at > Date.now()) await Notifications.scheduleNotificationAsync({ identifier: r.key, content: { title: r.title, body: r.body, data: { href: r.href }, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL } });
  for (const old of await Notifications.getAllScheduledNotificationsAsync()) if (!keep.has(old.identifier)) await Notifications.cancelScheduledNotificationAsync(old.identifier);
  const saved = await AsyncStorage.getItem(SEEN), seen = new Set<string>(saved ? (JSON.parse(saved) as string[]) : []);
  // The first time there is nothing to compare with, so old results aren't announced.
  if (saved && !quiet && !(await AsyncStorage.getItem(PUSH))) for (const n of news.filter((x) => !seen.has(x.key)).slice(0, 4)) await Notifications.scheduleNotificationAsync({ identifier: n.key, content: { title: n.title, body: n.body, data: { href: n.href }, sound: true }, trigger: Platform.OS === "android" ? { channelId: CHANNEL } : null });
  await AsyncStorage.setItem(SEEN, JSON.stringify([...new Set([...news.map((n) => n.key), ...seen])].slice(0, 300)));
});

TaskManager.defineTask(TASK, async () => {
  try { const token = await readToken(); if (!token) return BackgroundTask.BackgroundTaskResult.Success; setToken(token); await sync(AppState.currentState === "active"); return BackgroundTask.BackgroundTaskResult.Success; }
  catch { return BackgroundTask.BackgroundTaskResult.Failed; }
});

/** Each kind has its own switch in the phone's settings. */
const channels = () => Promise.all(([[CHANNEL, "Classes, exams and results"], ["messages", "Messages"], ["community", "Community and courses"]] as const).map(([id, name]) => Notifications.setNotificationChannelAsync(id, { name, importance: Notifications.AndroidImportance.HIGH })));
/** Gives the server this phone's address. Without Google's keys in the app there is none, and the hourly question does the work. */
async function connect() {
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId as string });
    if (stateless || (await AsyncStorage.getItem(CHOICE)) !== "on") return;
    if ((await act("setPhone", { token: data, on: true })).ok) await AsyncStorage.setItem(PUSH, data);
  } catch { /* Offline, or push isn't set up. It is tried again the next time the app starts. */ }
}
async function choose(v: "on" | "off") {
  await AsyncStorage.setItem(CHOICE, v); set(v);
  if (v === "on") return start();
  const phone = await AsyncStorage.getItem(PUSH);
  await clear();
  if (phone) await act("setPhone", { token: phone, on: false }).catch(() => {});
}
const clear = () => inTurn(async () => { await Notifications.cancelAllScheduledNotificationsAsync(); await AsyncStorage.multiRemove([SEEN, PUSH]); if (await TaskManager.isTaskRegisteredAsync(TASK)) await BackgroundTask.unregisterTaskAsync(TASK); });
async function start() {
  await channels();
  void connect();
  if (!(await TaskManager.isTaskRegisteredAsync(TASK))) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 }).catch(() => {});
  await sync(true).catch(() => {});
}
/** Asks the phone for permission. False means the person said no, now or before. */
export async function turnOn() {
  await channels();
  const ok = (await allowed()) || (await Notifications.requestPermissionsAsync()).granted;
  await choose(ok ? "on" : "off");
  return ok;
}
/** The next person to sign in on this phone must not get these. */
export async function forgetReminders() { stateless = true; await clear().catch(() => {}); await Notifications.dismissAllNotificationsAsync().catch(() => {}); }

/** Tells when something arrives while the app is open. */
export function onPush(f: () => void) { const s = Notifications.addNotificationReceivedListener(f); return () => s.remove(); }

/** Keeps reminders fresh while signed in, and opens the right screen when one is tapped. */
export function ReminderLink() {
  const tapped = Notifications.useLastNotificationResponse(), { state: now } = useReminders();
  useEffect(() => {
    stateless = false;
    if (now !== "on") return;
    void start();
    const back = AppState.addEventListener("change", (s) => { if (s !== "inactive") void sync(true).catch(() => {}); });
    return () => back.remove();
  }, [now]);
  useEffect(() => {
    if (!tapped) return;
    const href = tapped.notification.request.content.data?.href;
    void Notifications.clearLastNotificationResponseAsync();
    if (typeof href === "string" && href.startsWith("/")) go(href);
  }, [tapped]);
  return null;
}
