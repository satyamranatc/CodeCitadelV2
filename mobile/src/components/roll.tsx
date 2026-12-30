import type { Live, Roll } from "@api";
import { usePathname } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, View } from "react-native";
import Animated, { FadeInDown, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { act, call, stale } from "@/lib/api";
import { plural, time } from "@/lib/format";
import { onPush } from "@/lib/reminders";
import { useColors } from "@/lib/theme";
import { Check, Hand, Lock, X } from "./icons";
import { Avatar, Badge, Button, Card, List, Muted, Press, Ring, Row, T, ui, useAct, useToast } from "./ui";

type Here = "offline" | "online";
const WHERE: Record<Here, string> = { offline: "in the classroom", online: "online" };
/** More often while a class of theirs is live, because the teacher waits for the answer. */
const EVERY = 60_000, LIVE_EVERY = 15_000, DONE_MS = 7000;
const ears = new Set<() => void>();
/** The live class has just heard that the teacher is asking, so the card shouldn't wait for its next look. */
export const lookForRoll = () => ears.forEach((f) => f());

/** The teacher is taking attendance: one card over every screen, and one tap. Put aside, it waits as a small button. Once tapped there is no way back, because the server has none. */
export function RollCall() {
  const c = useColors(), inset = useSafeAreaInsets(), toast = useToast(), path = usePathname(), [roll, setRoll] = useState<Roll>({ live: false, asks: [] }), [busy, setBusy] = useState(false);
  const [given, setGiven] = useState<string[]>([]), [aside, setAside] = useState(""), [mine, setMine] = useState<{ name: string; at: number; how: Here } | null>(null), writing = path.endsWith("/take");
  const look = useCallback(async () => { if (AppState.currentState === "active") await call<Roll>("/api/app/view/roll").then(setRoll).catch(() => {}); }, []);
  useEffect(() => {
    const now = () => void look(), back = AppState.addEventListener("change", (s) => { if (s === "active") now(); }), off = onPush(now);
    ears.add(now); queueMicrotask(now); return () => { back.remove(); off(); ears.delete(now); };
  }, [look]);
  useEffect(() => { const t = setInterval(() => void look(), roll.live ? LIVE_EVERY : EVERY); return () => clearInterval(t); }, [look, roll.live]);
  useEffect(() => { if (!mine) return; const t = setTimeout(() => setMine(null), DONE_MS); return () => clearTimeout(t); }, [mine]);
  const ask = mine ? undefined : roll.asks.find((a) => !given.includes(a.key));
  if (writing || (!ask && !mine)) return null;
  const mark = async () => {
    setBusy(true);
    try {
      const r = await act<{ at: number; how: Here }>("markMyAttendance", { id: ask!.classId });
      if (r.ok) { setGiven((l) => [...l, ask!.key]); if (r.data) setMine({ name: ask!.className, ...r.data }); stale("home"); stale(`classes/${ask!.classId}`); } else toast(r.message, true);
    } catch (e) { toast((e as Error).message, true); }
    setBusy(false); void look();
  };
  const place = { position: "absolute", left: 14, right: 14, top: inset.top + 58, alignItems: "center", zIndex: 90 } as const;
  if (ask && aside === ask.key) return <View pointerEvents="box-none" style={[place, { top: undefined, bottom: inset.bottom + 92 }]}><Press label="Mark my attendance" onPress={() => setAside("")} style={[ui.row, { gap: 8, minHeight: 46, paddingHorizontal: 20, borderRadius: 23, backgroundColor: c.brand, elevation: 8 }]}><Hand size={19} color={c.onBrand} /><T weight="semi" color={c.onBrand}>Mark my attendance</T></Press></View>;
  return (
    <View pointerEvents="box-none" style={place}>
      <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOutUp.duration(160)} accessibilityLiveRegion="assertive" style={{ width: "100%", maxWidth: 400, alignItems: "center", borderRadius: 26, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 22, paddingTop: 30, paddingBottom: 18, elevation: 16, boxShadow: "0 18px 44px rgba(15, 23, 42, 0.28)" }}>
        <View style={{ position: "absolute", top: 6, right: 6 }}><Press label={mine ? "Close" : "Later"} onPress={() => (mine ? setMine(null) : setAside(ask!.key))} style={ui.icon}><X size={20} color={c.muted} /></Press></View>
        <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: mine ? c.brand : c.brandSoft }}>{mine ? <Check size={38} color={c.onBrand} /> : <Hand size={36} color={c.brandStrong} />}</View>
        <T size="h2" accessibilityRole="header" style={{ marginTop: 16, textAlign: "center" }}>{mine ? "You're marked present" : "Are you in class?"}</T>
        <Muted style={{ marginTop: 4, textAlign: "center" }}>{mine ? `${mine.name}, ${time(mine.at)}, ${WHERE[mine.how]}` : `Your teacher is taking attendance in ${ask!.className}.`}</Muted>
        {!mine && <Button busy={busy} onPress={() => void mark()} style={{ alignSelf: "stretch", marginTop: 20, minHeight: 54, borderRadius: 16 }}>Mark my attendance</Button>}
        <View style={[ui.row, { gap: 6, marginTop: 12 }]}><Lock size={15} color={c.muted} /><Muted size="small" style={{ flexShrink: 1 }}>{mine ? "Locked. Only your teacher can change it." : "One tap, and only your teacher can change it."}</Muted></View>
      </Animated.View>
    </View>
  );
}

type Room = Extract<Live, { live: true }>;
/** For the teacher: asks everyone who is here, and counts them as they tap. */
export function RollDesk({ classId, room, reload }: { classId: string; room: Room; reload: () => void }) {
  const c = useColors(), { busy, run } = useAct(), [names, setNames] = useState(false), roll = room.roll, of = room.roster.length, left = room.roster.filter((s) => !s.marked && !s.away), done = room.roster.filter((s) => s.marked).length;
  if (!of) return null;
  const ask = () => void run("askAttendance", { id: classId }, reload);
  if (!roll) return <Card style={{ gap: 12 }}><T size="h3">Attendance</T><Muted>A card comes up for {of === 1 ? "your student" : `all ${of} students`}, in the room and online. One tap marks them present, and after that only you can change it.{room.rollDue ? ` It starts by itself at ${time(room.rollDue)}.` : ""}</Muted><Button kind="secondary" busy={busy} icon={<Hand size={18} color={c.ink} />} onPress={ask}>Ask for attendance</Button></Card>;
  return (
    <Card style={{ gap: 14 }}>
      <View style={[ui.row, { gap: 16 }]}><Ring size={76} value={(done / of) * 100} label={`${done}/${of}`} /><View style={{ flex: 1 }}><T size="h3">{!left.length ? "Everyone is marked" : roll.open ? "Asking your class now" : roll.byItself ? "Attendance is done" : "You stopped asking"}</T><Muted size="small">{roll.open ? (roll.until ? `It closes at ${time(roll.until)}, and whoever didn't answer is marked absent.` : `Since ${time(roll.at)}. The card stays up until you stop.`) : left.length ? `${plural(left.length, "student")} didn't answer${roll.byItself ? " and were marked absent" : ""}.` : "All answers are in the register."}</Muted></View></View>
      <View style={[ui.row, { gap: 10 }]}>{roll.open ? <Button style={{ flex: 1 }} small kind="secondary" busy={busy} onPress={() => void run("stopAttendance", { id: classId }, reload)}>Stop asking</Button> : left.length > 0 && <Button style={{ flex: 1 }} small busy={busy} onPress={ask}>Ask them again</Button>}<Button style={{ flex: 1 }} small kind="quiet" onPress={() => setNames(!names)}>{names ? "Hide names" : "See names"}</Button></View>
      {names && <List>{[...room.roster].sort((a, b) => Number(Boolean(a.marked)) - Number(Boolean(b.marked))).map((s) => <Row key={s.id} lead={<Avatar name={s.name} photo={s.photo} size={34} />} title={s.name} sub={s.marked ? time(s.marked.at) : undefined} end={s.marked ? <Badge tone="brand">{s.marked.how === "online" ? "Online" : "In the room"}</Badge> : <Muted size="small">{s.away ? "Not here" : "Not yet"}</Muted>} />)}</List>}
      <Muted size="small">To change someone&apos;s mark, open the class&apos;s Attendance tab.</Muted>
    </Card>
  );
}
