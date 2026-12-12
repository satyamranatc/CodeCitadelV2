import type { Home, WeekItem } from "@api";
import { router } from "expo-router";
import { CalendarClock } from "@/components/icons";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ClassRow, ClassTile, JoinClass, LiveDot } from "@/components/classes";
import { DayBars, FeedCard } from "@/components/home";
import { Feed } from "@/components/posts";
import { Avatar, Badge, Button, Card, Cover, DateTile, Empty, Link, List, Meter, Muted, Note, Page, Press, Ready, Row, Section, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { ago, dateTime, dayKey, first, greeting, parts, plural } from "@/lib/format";
import { go } from "@/lib/go";
import { useColors } from "@/lib/theme";

function Focus({ id = "brand", title, text, cta, href, live }: { id?: string; title: string; text: string; cta: string; href: string; live?: boolean }) {
  return <Cover id={id} style={{ minHeight: 176, justifyContent: "flex-end", gap: 4 }}>{live && <View style={[ui.row, { gap: 8, marginBottom: 6 }]}><LiveDot color="#fff" /><T color="#fff" weight="medium">Live now</T></View>}<T size="h1" color="#fff">{title}</T><T size="lead" color="#fff">{text}</T><Button kind="light" onPress={() => go(href)} style={{ marginTop: 16 }}>{cta}</Button></Cover>;
}
function Week({ items }: { items: WeekItem[] }) {
  const c = useColors(), [pick, setPick] = useState<string | null>(null), [today] = useState(() => Date.now()), days = Array.from({ length: 7 }, (_, i) => today + i * 86_400_000), on = (k: string) => items.filter((x) => dayKey(x.at) === k);
  const shown = pick ? on(pick) : [];
  return (
    <Card pad={false}><View style={[ui.row, { padding: 6 }]}>{days.map((d, i) => {
      const p = parts(d), k = dayKey(d), n = on(k).length, sel = pick === k;
      return <Press key={k} disabled={!n} selected={sel} onPress={() => setPick(sel ? null : k)} label={`${p.weekday} ${p.day}${n ? `, ${plural(n, "item")}` : ""}`} style={{ flex: 1, alignItems: "center", paddingVertical: 10, gap: 5, borderRadius: 12, backgroundColor: sel ? c.sunken : undefined }}><T size="small" weight={i ? "regular" : "semi"} color={i ? c.muted : c.brandStrong} numberOfLines={1} maxFontSizeMultiplier={1.1}>{i ? p.weekday : "Today"}</T><View style={{ width: 34, height: 34, borderRadius: 34, backgroundColor: i ? undefined : c.brand, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={i ? c.ink : c.onBrand} maxFontSizeMultiplier={1.1}>{p.day}</T></View><View style={[ui.row, { gap: 3, height: 6 }]}>{Array.from({ length: Math.min(3, n) }, (_, j) => <View key={j} style={{ width: 6, height: 6, borderRadius: 6, backgroundColor: c.brand }} />)}</View></Press>;
    })}</View>{shown.map((x) => <View key={x.href + x.what} style={{ borderTopWidth: 1, borderColor: c.line }}><Row title={x.title} sub={`${x.what} ${dateTime(x.at)}`} onPress={() => go(x.href)} /></View>)}</Card>
  );
}

type Student = Extract<Home, { kind: "student" }>;
type Teacher = Extract<Home, { kind: "teacher" }>;

export default function HomeScreen() {
  const me = useMe(), view = useView<Home>("home", 60_000), h = view.data;
  if (h?.kind === "student") return <StudentHome h={h} closed={me.inExam || h.todo.some((t) => t.urgent === "In progress")} reload={() => void view.load()} />;
  const waiting = h?.review.reduce((n, r) => n + r.count, 0) ?? 0;
  return <Page top view={view} title={`${greeting()}, ${first(me.name)}`} lead={h ? (waiting ? `${plural(waiting, "item")} waiting for you.` : "Nothing is waiting for you.") : undefined}><Ready view={view}>{(d) => d.kind === "teacher" ? <TeacherHome h={d} waiting={waiting} /> : null}</Ready></Page>;
}

/** Exams, results, class news and community posts in one stream. */
function StudentHome({ h, closed, reload }: { h: Student; closed: boolean; reload: () => void }) {
  const me = useMe(), inset = useSafeAreaInsets(), [join, setJoin] = useState(false);
  return <View style={{ flex: 1 }}>
    <Feed top={inset.top} path="community?tab=all" off={closed} onRefresh={reload} empty="Share something you built, or ask a question." cards={h.cards.map((card) => ({ key: card.key, node: <FeedCard card={card} /> }))} header={<View style={{ gap: 18 }}>
      <View style={{ gap: 2 }}><T size="h1" accessibilityRole="header">{`${greeting()}, ${first(me.name)}`}</T><Muted>{h.todo.length ? `You have ${plural(h.todo.length, "thing")} to do.` : "You're all caught up."}</Muted></View>
      <ClassRow classes={h.classes} onJoin={() => setJoin(true)} />
      {h.week.length > 0 && <Week items={h.week} />}
      {closed && <Note>Community posts come back as soon as you submit your exam.</Note>}
    </View>} />
    <JoinClass open={join} onClose={() => setJoin(false)} onDone={reload} />
  </View>;
}

function TeacherHome({ h, waiting }: { h: Teacher; waiting: number }) {
  const c = useColors(), n = h.insights, live = h.classes.find((k) => k.live), run = h.running.find((r) => r.working > 0);
  const stats = [["Students", h.students], ["Waiting for you", waiting], ["Exams taken, 30 days", n.taken], ["Average score", n.average === null ? "None yet" : `${n.average}%`]] as const;
  return <>
    {live ? <Focus live id={live.id} title={live.name} text="Your class is running." cta="Open live class" href={`/classes/${live.id}/live`} /> : run && <Focus title={run.title} text={`${plural(run.working, "student is", "students are")} writing right now.`} cta="Open monitor" href={`/exams/${run.id}`} />}
    <Card pad={false} style={{ flexDirection: "row", flexWrap: "wrap" }}>{stats.map(([k, v], i) => <View key={k} style={{ width: "50%", padding: 16, borderColor: c.line, borderLeftWidth: i % 2, borderTopWidth: i > 1 ? 1 : 0 }}><T size="h1" style={{ fontSize: 26 }}>{v}</T><Muted size="small">{k}</Muted></View>)}</Card>
    {h.review.length > 0 && <Section title="Waiting for you"><List>{h.review.map((r) => <Row key={r.href} lead={<View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: c.warnSoft, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={c.warn}>{r.count}</T></View>} title={r.title} sub={r.href.startsWith("/admin") ? "Opens on the website" : "To mark"} onPress={() => go(r.href)} />)}</List></Section>}
    <Section title="Exams handed in"><Card><DayBars days={n.days} /></Card></Section>
    {n.exams.length > 0 && <Section title="How exams are going"><Card style={{ gap: 18 }}>{n.exams.map((e) => <Press key={e.id} label={`${e.title}, ${e.average} percent average`} onPress={() => go(`/exams/${e.id}`)} style={{ gap: 7 }}><View style={[ui.row, { gap: 12 }]}><T weight="medium" numberOfLines={1} style={{ flex: 1 }}>{e.title}</T><T weight="semi">{e.average}%</T></View><Meter value={e.average} /><Muted size="small">{plural(e.count, "student")}</Muted></Press>)}</Card></Section>}
    {n.help.length > 0 && <Section title="Students who may need help"><List>{n.help.map((s) => <Row key={s.id} lead={<Avatar name={s.name} />} title={s.name} sub={`${plural(s.count, "exam")} in 30 days`} end={<Badge tone="danger">{`${s.average}%`}</Badge>} onPress={() => go(`/attempts/${s.attemptId}`)} />)}</List></Section>}
    {h.week.length > 0 && <Section title="This week"><Week items={h.week} /></Section>}
    <Section title="Your classes">{h.classes.length ? <View style={{ gap: 14 }}>{h.classes.slice(0, 4).map((k) => <ClassTile key={k.id} c={k} staff />)}{h.classes.length > 4 && <Button kind="secondary" onPress={() => router.navigate("/classes")}>All classes</Button>}</View> : <Empty title="No classes yet">Create your first class on the website. It appears here straight away.</Empty>}</Section>
    {h.running.length > 0 && <Section title="Open exams"><List>{h.running.map((r) => <Row key={r.id} lead={<DateTile at={r.end} icon={<CalendarClock size={20} color={c.ink} />} />} title={r.title} sub={r.end ? `Closes ${dateTime(r.end)}` : "No closing time"} end={r.working ? <Badge tone="brand">{`${r.working} writing`}</Badge> : null} onPress={() => go(`/exams/${r.id}`)} />)}</List></Section>}
    {n.posts.length > 0 && <Section title="In the community" action={n.reported > 0 ? <Link onPress={() => router.push("/community/reports")}>{`${n.reported} reported`}</Link> : undefined}><List>{n.posts.map((p) => <Row key={p.id} lead={<Avatar name={p.author} />} title={p.author} sub={`${p.text.slice(0, 80) || (p.photo ? "Shared a photo" : "Shared some code")}\n${ago(p.at)}`} onPress={() => go(`/community/${p.id}`)} />)}</List></Section>}
  </>;
}
