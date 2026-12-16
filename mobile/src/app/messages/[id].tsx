import type { Chat, ChatLine, Chats } from "@api";
import * as Clipboard from "expo-clipboard";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, FlatList, KeyboardAvoidingView, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ellipsis, Send } from "@/components/icons";
import { Rich } from "@/components/posts";
import { Avatar, BAR, Button, confirm, Link, Muted, Press, Ready, Sheet, T, ui, useAct, useToast } from "@/components/ui";
import { act, call, patch, stale, useView } from "@/lib/api";
import { day, dayKey, first, time } from "@/lib/format";
import { setOpenChat } from "@/lib/open-chat";
import { font, useColors } from "@/lib/theme";

/** New lines go under the old ones, and the ones taken back disappear. */
const join = (old: Chat, d: Chat, older = false): Chat => { const all = new Map([...(older ? d.messages : old.messages), ...(older ? old.messages : d.messages)].map((m) => [m.id, m])); for (const g of d.gone) all.delete(g); return { ...old, ...d, messages: [...all.values()], more: older ? d.more : old.more }; };

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), path = `messages/${id}`, view = useView<Chat>(path), d = view.data, { set } = view, c = useColors(), [menu, setMenu] = useState(false);
  const last = d?.messages.at(-1), lastId = last?.id ?? "", waiting = Boolean(last && !last.mine);
  useFocusEffect(useCallback(() => { setOpenChat(id); return () => setOpenChat(""); }, [id]));
  // Asks only for what is new, every few seconds while the chat is on the screen.
  useFocusEffect(useCallback(() => {
    const t = setInterval(() => { if (AppState.currentState === "active") void call<Chat>(`/api/app/view/${path}${lastId ? `?after=${lastId}` : ""}`).then((n) => set((o) => join(o, n))).catch(() => {}); }, 4000);
    return () => clearInterval(t);
  }, [path, lastId, set]));
  useEffect(() => {
    if (!waiting) return;
    void act("readChat", { id }).then(() => { patch("messages", (v) => { const x = v as Partial<Chats>; return x.rows ? { ...x, rows: x.rows.map((r) => (r.person.id === id ? { ...r, unread: 0 } : r)) } : v; }); stale("community/around"); }).catch(() => {});
  }, [id, waiting, lastId]);
  return <><Stack.Screen options={{ headerTitle: () => d ? <Press label={`${d.person.name}'s profile`} onPress={() => router.push(`/community/people/${id}`)} style={[ui.row, { gap: 10 }]}><Avatar name={d.person.name} photo={d.person.photo} size={34} /><View><T weight="semi" numberOfLines={1} maxFontSizeMultiplier={1.2}>{d.person.name}</T>{d.ai && <Muted size="small" maxFontSizeMultiplier={1.1}>AI friend</Muted>}</View></Press> : null, headerRight: () => <Press label="More" onPress={() => setMenu(true)} style={ui.icon}><Ellipsis size={22} color={c.ink} /></Press> }} />
    {d ? <Talk key={id} d={d} id={id} set={set} menu={menu} onMenu={setMenu} reload={() => void view.load()} /> : <View style={{ flex: 1, backgroundColor: c.bg, padding: 16 }}><Ready view={view}>{() => null}</Ready></View>}</>;
}
function Talk({ d, id, set, menu, onMenu, reload }: { d: Chat; id: string; set: (f: (o: Chat) => Chat) => void; menu: boolean; onMenu: (v: boolean) => void; reload: () => void }) {
  const c = useColors(), inset = useSafeAreaInsets(), toast = useToast(), { busy, run } = useAct(), [text, setText] = useState(""), [pick, setPick] = useState<ChatLine | null>(null), [loading, setLoading] = useState(false), name = first(d.person.name), lines = d.messages.filter((m) => !d.gone.includes(m.id)).reverse();
  const older = async () => { const top = d.messages[0]; if (!d.more || loading || !top) return; setLoading(true); try { const p = await call<Chat>(`/api/app/view/messages/${id}?before=${top.id}`); set((o) => join(o, p, true)); } catch (e) { toast((e as Error).message, true); } setLoading(false); };
  const send = async () => { const t = text.trim(); if (!t || busy) return; setText(""); const ok = await run<Chat>("sendMessage", { id, text: t, ...(d.messages.length && { after: d.messages.at(-1)!.id }) }, (n) => { if (n) set((o) => join(o, n)); stale("messages"); }); if (!ok) setText((now) => now || t); };
  return <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={inset.top + BAR} style={{ flex: 1, backgroundColor: c.bg }}>
    <FlatList inverted data={lines} keyExtractor={(m) => m.id} onEndReached={() => void older()} onEndReachedThreshold={0.4} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 6, flexGrow: 1 }} renderItem={({ item: m, index: i }) => {
      const before = lines[i + 1], newDay = !before || dayKey(before.at) !== dayKey(m.at);
      return <View style={{ gap: 6 }}>{newDay && <Muted size="small" center style={{ paddingVertical: 10 }}>{dayKey(m.at) === dayKey(new Date()) ? "Today" : day(m.at)}</Muted>}<Pressable accessibilityRole="text" accessibilityLabel={`${m.mine ? "You" : name}: ${m.text}`} accessibilityActions={[{ name: "longpress", label: "More" }]} onAccessibilityAction={() => setPick(m)} onLongPress={() => setPick(m)} style={{ maxWidth: "82%", alignSelf: m.mine ? "flex-end" : "flex-start", backgroundColor: m.mine ? c.brandSoft : c.surface, borderWidth: 1, borderColor: m.mine ? c.brandPale : c.line, borderRadius: 20, borderBottomRightRadius: m.mine ? 6 : 20, borderBottomLeftRadius: m.mine ? 20 : 6, paddingHorizontal: 14, paddingVertical: 9 }}><Rich text={m.text} /><Muted size="small" style={{ alignSelf: "flex-end", fontSize: 12, lineHeight: 16 }}>{time(m.at)}</Muted></Pressable></View>;
    }} />
    {!lines.length && <View style={{ position: "absolute", left: 24, right: 24, top: 60, alignItems: "center", gap: 10 }}><Avatar name={d.person.name} photo={d.person.photo} size={84} /><T size="h2" center>{d.person.name}</T><Muted center>{d.ai ? "Aethria is an AI. Tell it about your day, or ask it anything about your studies." : "Say hello. Only the two of you can read this."}</Muted></View>}
    <View style={{ borderTopWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 12, paddingTop: 10, paddingBottom: inset.bottom + 10, gap: 10 }}>
      {d.asking && <Muted size="small" center>{name} wrote to you for the first time. Answer to keep talking, or block them from the menu.</Muted>}
      {d.shut ? <View style={{ gap: 10, alignItems: "center", paddingVertical: 4 }}><Muted center>{d.shut}</Muted>{d.follow && !d.follow.mine && <Button small busy={busy} onPress={() => void run("follow", { id, on: true }, () => { stale("community"); reload(); })}>{`Follow ${name}`}</Button>}{d.blocked && <Link onPress={() => void run("setBlock", { id, on: false }, reload)}>Unblock</Link>}</View>
        : <View style={[ui.row, { gap: 8, alignItems: "flex-end" }]}><TextInput accessibilityLabel={`Message ${name}`} placeholder="Message" placeholderTextColor={c.muted} selectionColor={c.brand} value={text} onChangeText={setText} multiline maxLength={1000} style={{ flex: 1, maxHeight: 130, minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.bg, color: c.ink, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 16, fontFamily: font.regular }} /><Press label="Send" disabled={!text.trim() || busy} onPress={() => void send()} style={{ width: 46, height: 46, borderRadius: 46, backgroundColor: c.brand, alignItems: "center", justifyContent: "center", opacity: text.trim() && !busy ? 1 : 0.45 }}><Send size={21} filled color={c.onBrand} /></Press></View>}
    </View>
    <Sheet open={Boolean(pick)} onClose={() => setPick(null)} title="Message">{pick && <><Muted numberOfLines={4}>{pick.text}</Muted><Button kind="secondary" onPress={() => { void Clipboard.setStringAsync(pick.text); setPick(null); toast("Copied"); }}>Copy</Button>{pick.mine ? <Button kind="danger" onPress={() => { const m = pick; setPick(null); void run("takeBack", { id: m.id }, () => { set((o) => ({ ...o, messages: o.messages.filter((x) => x.id !== m.id) })); stale("messages"); }); }}>Take it back for both</Button> : <Button kind="secondary" onPress={() => { const m = pick; setPick(null); confirm("Report this message?", "A teacher sees it and the five before it. Nothing else from your chat is shown.", "Report", () => void run("reportMessage", { id: m.id })); }}>Report to a teacher</Button>}</>}</Sheet>
    <Sheet open={menu} onClose={() => onMenu(false)} title={d.person.name}><Button kind="secondary" onPress={() => { onMenu(false); router.push(`/community/people/${id}`); }}>See profile</Button><Button kind="secondary" onPress={() => { onMenu(false); confirm("Delete this chat?", `It goes only for you. ${name} keeps theirs.`, "Delete", () => void run("clearChat", { id }, () => { set((o) => ({ ...o, messages: [], more: false })); stale("messages"); })); }}>Delete chat for me</Button><Button kind="danger" onPress={() => { onMenu(false); if (d.blocked) void run("setBlock", { id, on: false }, reload); else confirm(`Block ${name}?`, "You won't see each other's posts or messages. They aren't told.", "Block", () => void run("setBlock", { id, on: true }, () => { stale("community"); stale("messages"); reload(); })); }}>{d.blocked ? "Unblock" : "Block"}</Button></Sheet>
  </KeyboardAvoidingView>;
}
