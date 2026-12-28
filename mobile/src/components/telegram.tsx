import type { TelegramAsk as Asked } from "@api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { usePathname } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";
import { AppState, BackHandler, Keyboard, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { call } from "@/lib/api";
import { FIRST_MS, mayAskHere, waitFor } from "@/lib/telegram-ask";
import { useColors } from "@/lib/theme";
import { Check, Send, X } from "./icons";
import { Button, Muted, Press, T, ui, useToast } from "./ui";

const KEY = "telegram:closed", BUSY_MS = 5000, MISSED_MS = 60_000;
/** How often it asks whether Start was pressed, and for how long at a stretch. Coming back to the app starts it again. */
const EVERY_MS = 4000, FOR_MS = 5 * 60_000;
const STEPS = ["Press Connect Telegram.", "In the chat that opens, press Start.", "Come back here. This closes for good once you're connected."];
const closedAt = async () => Number(await AsyncStorage.getItem(KEY).catch(() => null)) || 0;
/** Null when nobody could be asked, such as without a connection. */
const ask = () => call<Asked>("/api/telegram").catch(() => null);

/** Asks a student to connect Telegram, again and again, until they have. The server knows whether they have, and says no while an exam runs. */
export function TelegramAsk() {
  const may = mayAskHere(usePathname()), [url, setUrl] = useState(""), [done, setDone] = useState(false);
  useEffect(() => {
    if (done || url || !may) return;
    let off = false, timer: ReturnType<typeof setTimeout> | undefined;
    const later = (ms: number) => { if (!off) timer = setTimeout(() => void look(), ms); }, busy = () => AppState.currentState !== "active" || Keyboard.isVisible();
    const look = async () => {
      if (busy()) return later(BUSY_MS);
      const left = waitFor(await closedAt(), Date.now()); if (left) return later(left);
      const now = await ask(); if (off) return;
      if (now?.connected) return setDone(true);
      if (!now?.url) return later(MISSED_MS);
      if (busy()) return later(BUSY_MS);
      setUrl(now.url);
    };
    later(FIRST_MS);
    return () => { off = true; clearTimeout(timer); };
  }, [may, url, done]);
  // Closed first and written down before it may look again, or it would be back at once.
  const close = async (connected: boolean) => { if (connected) setDone(true); await AsyncStorage.setItem(KEY, String(Date.now())).catch(() => {}); setUrl(""); };
  return url && may ? <TelegramWindow url={url} onClose={(connected) => void close(connected)} /> : null;
}

function TelegramWindow({ url, onClose }: { url: string; onClose: (connected: boolean) => void }) {
  const c = useColors(), inset = useSafeAreaInsets(), toast = useToast(), [connected, setConnected] = useState(false), [share, setShare] = useState(false), [went, setWent] = useState(false);
  const close = () => onClose(connected), back = useEffectEvent(() => { close(); return true; });
  const check = useEffectEvent(async () => { if (AppState.currentState !== "active") return; const now = await ask(); if (now?.connected) { setShare(Boolean(now.share)); setConnected(true); } });
  useEffect(() => { const b = BackHandler.addEventListener("hardwareBackPress", () => back()); return () => b.remove(); }, []);
  useEffect(() => {
    if (connected) return;
    let until = Date.now() + FOR_MS;
    const t = setInterval(() => { if (Date.now() < until) void check(); }, EVERY_MS), on = AppState.addEventListener("change", (s) => { if (s === "active") { until = Date.now() + FOR_MS; void check(); } });
    return () => { clearInterval(t); on.remove(); };
  }, [connected]);
  // The phone hands the address to the Telegram app, or to its browser, which offers the app.
  const connect = () => { setWent(true); Linking.openURL(url).catch(() => toast("Telegram didn't open. Install it first, then try again.", true)); };
  // Over every screen, but under the attendance card, which can't wait.
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} accessibilityViewIsModal style={[StyleSheet.absoluteFill, { zIndex: 80, elevation: 14, justifyContent: "flex-end", alignItems: "center", backgroundColor: "rgba(2, 6, 23, 0.5)" }]}>
      <Pressable accessible={false} importantForAccessibility="no" onPress={close} style={StyleSheet.absoluteFill} />
      <Animated.View entering={FadeInDown.duration(260)} accessibilityLiveRegion="polite" style={{ width: "100%", maxWidth: 520, maxHeight: "88%", borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: c.surface }}>
        <ScrollView bounces={false} contentContainerStyle={{ padding: 22, paddingBottom: inset.bottom + 18, gap: 18 }}>
          <View style={[ui.row, { gap: 14 }]}>
            <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: connected ? c.brand : c.brandSoft }}>{connected ? <Check size={30} color={c.onBrand} /> : <Send size={26} color={c.brandStrong} />}</View>
            <T size="h2" accessibilityRole="header" style={{ flex: 1 }}>{connected ? "Telegram is connected" : "Urgent: connect your Telegram"}</T>
            <View style={{ alignSelf: "flex-start", marginTop: -8, marginRight: -10 }}><Press label="Close" onPress={close} style={ui.icon}><X size={20} color={c.muted} /></Press></View>
          </View>
          <Muted>{connected ? "Thank you! When a class moves or is cancelled, you'll hear about it on Telegram." + (share ? " One more step: tap Share my number there, and we also ring you when your class is off for the day." : "") : "When a class moves or is cancelled, we tell you on Telegram. You haven't connected it yet, so you can miss that message."}</Muted>
          {connected ? <Button onPress={close}>Done</Button> : <>
            <View style={{ gap: 12 }}>{STEPS.map((s, i) => <View key={s} style={[ui.row, { gap: 12, alignItems: "flex-start" }]}><View style={{ width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: c.brandSoft }}><T size="small" weight="semi" color={c.brandStrong}>{i + 1}</T></View><T style={{ flex: 1 }}>{s}</T></View>)}</View>
            <View style={{ gap: 6 }}><Button onPress={connect}>{went ? "Open Telegram again" : "Connect Telegram"}</Button><Button kind="quiet" onPress={close}>Remind me soon</Button></View>
            <Muted size="small" center>{went ? "Waiting for you to press Start in Telegram." : "It's free. No Telegram yet? Install it first."}</Muted>
          </>}
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}
