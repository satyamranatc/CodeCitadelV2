import type { NextUp, StudentDay, TodayRow } from "@api";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import Svg, { G, Path, Polygon } from "react-native-svg";
import { citadel, FULL, progressOf, SIZE } from "@/lib/citadel";
import { dateTime, parts, plural } from "@/lib/format";
import { go } from "@/lib/go";
import { useNewest } from "@/lib/newest";
import { turnOn, useReminders } from "@/lib/reminders";
import { useColors } from "@/lib/theme";
import { LiveDot } from "./classes";
import { Bell, CalendarClock, Smartphone } from "./icons";
import { Badge, Button, Card, Cover, DateTile, List, Muted, Press, Row, Section, T, ui, useToast } from "./ui";

/** The one thing to do next, with something beside it. */
export function Hero({ next, children }: { next: NextUp; children: ReactNode }) {
  return (
    <Cover id="brand" style={{ padding: 0 }}>
      <View style={{ padding: 22, alignItems: "flex-start" }}>
        <View style={[ui.row, { gap: 8, backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 }]}>{next.live && <LiveDot color="#fff" />}<T size="small" weight="medium" color="#fff">{next.label}</T></View>
        <T size="h1" color="#fff" accessibilityRole="header" style={{ marginTop: 14 }}>{next.title}</T>
        {Boolean(next.text) && <T color="#fff" style={{ marginTop: 4 }}>{next.text}</T>}
        <Button kind="light" onPress={() => go(next.href)} style={{ marginTop: 18, alignSelf: "stretch" }}>{next.cta}</Button>
      </View>
      <View style={[ui.row, { gap: 16, borderTopWidth: 1, borderColor: "rgba(255,255,255,0.2)", paddingHorizontal: 22, paddingVertical: 14 }]}>{children}</View>
    </Cover>
  );
}

const W = 13, D = 7, H = 10;
const at = (x: number, y: number, z: number) => [(x - y) * W, (x + y) * D - z * H] as const, poly = (...p: (readonly [number, number])[]) => p.map(([a, b]) => `${a},${b}`).join(" ");
function MyCitadel({ count, width }: { count: number; width: number }) {
  const left = -SIZE * W - 4, high = SIZE * 2 * D + 62, [fx, fy] = at(2.5, 2.5, 7);
  return (
    <Svg width={width} height={(width * high) / (-left * 2)} viewBox={`${left} -54 ${-left * 2} ${high}`}>
      <Polygon points={poly(at(-0.35, -0.35, 0), at(SIZE + 0.35, -0.35, 0), at(SIZE + 0.35, SIZE + 0.35, 0), at(-0.35, SIZE + 0.35, 0))} fill="#fff" fillOpacity={0.09} stroke="#fff" strokeOpacity={0.28} strokeWidth={0.7} />
      {citadel(count).map(({ x, y, z }) => <G key={`${x}${y}${z}`} stroke="#312e81" strokeOpacity={0.22} strokeWidth={0.4}><Polygon points={poly(at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x, y + 1, z))} fill="#a5b4fc" /><Polygon points={poly(at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x + 1, y, z))} fill="#7c83f5" /><Polygon points={poly(at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1))} fill="#eef2ff" /></G>)}
      {count >= FULL && <><Path d={`M${fx} ${fy}v-17`} stroke="#eef2ff" strokeWidth={1.4} /><Path d={`M${fx} ${fy - 17}l13 3.6-13 4.4z`} fill="#fbbf24" /></>}
    </Svg>
  );
}
export function NextStep({ day }: { day: StudentDay }) {
  const p = progressOf(day.blocks);
  return <Hero next={day.next}><MyCitadel count={p.built} width={92} /><View style={{ flex: 1 }}><T weight="semi" color="#fff">{`${p.number > 1 ? `Citadel ${p.number}` : "Your citadel"}: ${p.built === FULL ? "complete" : `${p.built} of ${FULL} blocks`}`}</T><T size="small" color="#fff">Each class, exam and coding day adds one.</T></View></Hero>;
}

export function ComingUp({ items }: { items: StudentDay["soon"] }) {
  const c = useColors();
  return <Section title="Coming up"><List>{items.slice(0, 4).map((x) => <Row key={x.href} lead={<DateTile at={x.at} icon={<CalendarClock size={20} color={c.ink} />} />} title={x.title} sub={`${x.kind}${x.at ? `, ${x.what} ${dateTime(x.at)}` : ""}`} end={x.urgent ? <Badge tone={x.urgent === "Late" ? "danger" : "brand"}>{x.urgent}</Badge> : null} onPress={() => go(x.href)} />)}</List></Section>;
}
/** Coding in Labs over the last seven days, one bar a day. */
export function CodingWeek({ coding }: { coding: StudentDay["coding"] }) {
  const c = useColors(), top = Math.max(1, ...coding.days.map((d) => d.seconds));
  return (
    <Press label={`Coding this week: ${coding.total}. ${coding.compare}. Open Labs`} onPress={() => go("/labs")}><Card style={[ui.row, { gap: 18, alignItems: "flex-end" }]}>
      <View style={{ flex: 1 }}><T weight="medium">Coding this week</T>{coding.any ? <><T size="h1" style={{ marginTop: 6 }}>{coding.total}</T><Muted size="small">{coding.compare}</Muted></> : <Muted size="small" style={{ marginTop: 6 }}>Write your first program in Labs and it shows up here.</Muted>}</View>
      <View style={{ flexDirection: "row", gap: 6 }}>{coding.days.map((d, i) => <View key={d.day} style={{ alignItems: "center", gap: 4 }}><View style={{ height: 62, justifyContent: "flex-end" }}><View style={{ width: 12, height: d.seconds ? Math.max(4, (d.seconds / top) * 62) : 3, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: !d.seconds ? c.line : i === 6 ? c.brand : c.brandPale }} /></View><T size="small" weight={i === 6 ? "semi" : "regular"} color={i === 6 ? c.brandStrong : c.muted} maxFontSizeMultiplier={1}>{parts(d.at).weekday[0]}</T></View>)}</View>
    </Card></Press>
  );
}

const PHASE = { now: "Now", later: "", over: "Finished" } as const;
/** A teacher's classes for today. Attendance is one tap from here. */
export function TodayList({ items, showTeacher }: { items: TodayRow[]; showTeacher: boolean }) {
  const c = useColors();
  return <List>{items.map((x) => {
    const r = x.register, take = !r && x.students > 0 && x.phase !== "later";
    return <View key={x.key}><Row title={x.name} sub={[x.time, x.room && `Room ${x.room}`, showTeacher && x.teacher].filter(Boolean).join(", ")} lead={<View style={{ width: 5, height: 40, borderRadius: 5, backgroundColor: x.phase === "now" ? c.brand : c.line }} />} onPress={() => go(take || r ? `/classes/${x.id}/attendance` : `/classes/${x.id}`)}
      end={r ? <Badge tone={r.held ? "brand" : "neutral"}>{r.held ? `${r.here} of ${r.of} came` : "No class"}</Badge> : PHASE[x.phase] ? <Badge tone={x.phase === "now" ? "brand" : "neutral"}>{PHASE[x.phase]}</Badge> : null} />
      {take && <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}><Button small kind={x.phase === "now" ? "primary" : "secondary"} onPress={() => go(`/classes/${x.id}/attendance`)}>Take attendance</Button></View>}</View>;
  })}</List>;
}
export function TodayCount({ items, students }: { items: TodayRow[]; students: number }) {
  const done = items.filter((x) => x.register).length;
  return <><T size="big" color="#fff">{items.length}</T><View style={{ flex: 1 }}><T weight="semi" color="#fff">{items.length === 1 ? "class today" : "classes today"}</T><T size="small" color="#fff">{items.length ? `Attendance taken for ${done} of ${items.length}` : plural(students, "student")}</T></View></>;
}

/** Asked once, on the home screen, where it's clear what the reminders are for. */
/** Says that a newer app can be installed. It stays away for three days after "Later", and More always has it. */
export function NewApp() {
  const c = useColors(), { newest, quiet, busy, get, later } = useNewest();
  if (!newest || quiet) return null;
  return <Card style={{ gap: 14 }}><View style={[ui.row, { gap: 14 }]}><View style={{ width: 46, height: 46, borderRadius: 46, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><Smartphone size={22} filled color={c.brandStrong} /></View><View style={{ flex: 1 }}><T weight="semi">A new version is ready</T><Muted size="small">{`Version ${newest.version}. Download it, then open the file to install it. You stay signed in.`}</Muted></View></View><View style={[ui.row, { gap: 10 }]}><Button small busy={busy} onPress={() => void get()} style={{ flex: 1 }}>Update</Button><Button small kind="secondary" onPress={later} style={{ flex: 1 }}>Later</Button></View></Card>;
}
export function AskReminders({ staff }: { staff: boolean }) {
  const c = useColors(), { state, choose } = useReminders(), toast = useToast(), [busy, setBusy] = useState(false);
  if (state !== "ask") return null;
  const yes = async () => { setBusy(true); const ok = await turnOn(); setBusy(false); toast(ok ? "Notifications are on" : "Notifications are off for this app. You can allow them in your phone's settings.", !ok); };
  return <Card style={{ gap: 14 }}><View style={[ui.row, { gap: 14 }]}><View style={{ width: 46, height: 46, borderRadius: 46, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><Bell size={22} filled color={c.brandStrong} /></View><View style={{ flex: 1 }}><T weight="semi">Turn on notifications?</T><Muted size="small">{staff ? "Before each class, and when someone writes to you." : "Before class, when work is due, when your result is ready and when someone writes to you."}</Muted></View></View><View style={[ui.row, { gap: 10 }]}><Button small busy={busy} onPress={() => void yes()} style={{ flex: 1 }}>Turn on</Button><Button small kind="secondary" onPress={() => choose("off")} style={{ flex: 1 }}>Not now</Button></View></Card>;
}
