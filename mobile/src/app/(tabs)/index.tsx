import type { Home, WeekItem } from "@api";
import { router } from "expo-router";
import { CalendarClock } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { ClassTile, JoinClass, LiveDot } from "@/components/classes";
import { Badge, Button, Card, Cover, DateTile, Empty, Link, List, Muted, Page, Press, Ready, Ring, Row, Section, T, ui } from "@/components/ui";
import { useView } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { dateTime, dayKey, first, greeting, parts, plural } from "@/lib/format";
import { go } from "@/lib/go";
import { font, useColors } from "@/lib/theme";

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

export default function HomeScreen() {
  const me = useMe(), view = useView<Home>("home", 60_000), c = useColors(), [join, setJoin] = useState(false), staff = me.role !== "student";
  return (
    <Page top view={view} title={`${greeting()}, ${first(me.name)}`} lead={view.data?.kind === "student" ? (view.data.todo.length ? `You have ${plural(view.data.todo.length, "thing")} to do.` : "You're all caught up.") : view.data?.review.length ? `${plural(view.data.review.reduce((n, r) => n + r.count, 0), "item")} waiting for you.` : undefined}>
      <Ready view={view}>{(h) => {
        const live = h.classes.find((k) => k.live), classes = <Section title="Your classes" action={!staff && <Link onPress={() => setJoin(true)}>Join a class</Link>}>{h.classes.length ? <View style={{ gap: 14 }}>{h.classes.slice(0, 4).map((k) => <ClassTile key={k.id} c={k} staff={staff} />)}{h.classes.length > 4 && <Button kind="secondary" onPress={() => router.navigate("/classes")}>All classes</Button>}</View> : staff ? <Empty title="No classes yet">Create your first class on the website. It appears here straight away.</Empty> : <Empty title="Join your first class" action={<Button onPress={() => setJoin(true)}>Enter class code</Button>}>Ask your teacher for the code.</Empty>}</Section>;
        if (h.kind === "student") {
          const next = h.todo[0];
          return <>
            {live ? <Focus live id={live.id} title={live.name} text={`${live.teacher} is teaching.`} cta="Join live class" href={`/classes/${live.id}/live`} /> : next && <Focus title={next.title} text={next.urgent === "In progress" ? "Your timer is running." : `${next.kind}${next.due ? `, due ${dateTime(next.due)}` : `, ${next.where}`}`} cta={next.kind === "Assignment" ? "Open assignment" : `Go to ${next.kind.toLowerCase()}`} href={next.href} />}
            {h.week.length > 0 && <Section title="This week"><Week items={h.week} /></Section>}
            {h.todo.length > 0 && <Section title="To do"><List>{h.todo.slice(0, 8).map((t) => <Row key={t.key} lead={<DateTile at={t.due} icon={<CalendarClock size={20} color={c.ink} />} />} title={t.title} sub={`${t.kind} in ${t.where}`} end={t.urgent ? <Badge tone={t.urgent === "Late" ? "danger" : "warn"}>{t.urgent}</Badge> : null} onPress={() => go(t.href)} />)}</List></Section>}
            {h.scores.length > 0 && <Section title="Your scores" action={<Link onPress={() => router.push("/results")}>All results</Link>}><Card style={[ui.row, { gap: 20 }]}><Ring size={84} value={h.scores.reduce((n, s) => n + s.percentage, 0) / h.scores.length} /><View style={{ flex: 1 }}><T weight="medium">{h.scores.length === 1 ? "From your first result" : `Average of your last ${h.scores.length}`}</T><Muted size="small">Latest: {h.scores[0]!.title}, {h.scores[0]!.percentage}%</Muted></View></Card></Section>}
            {classes}
          </>;
        }
        const run = h.running.find((r) => r.working > 0);
        return <>
          {live ? <Focus live id={live.id} title={live.name} text="Your class is running." cta="Open live class" href={`/classes/${live.id}/live`} /> : run && <Focus title={run.title} text={`${plural(run.working, "student is", "students are")} writing right now.`} cta="Open monitor" href={`/exams/${run.id}`} />}
          <Card pad={false} style={ui.row}>{([["Students", h.students], ["Classes", h.classes.length], ["Waiting", h.review.reduce((n, r) => n + r.count, 0)]] as const).map(([k, v], i) => <View key={k} style={{ flex: 1, padding: 16, borderLeftWidth: i ? 1 : 0, borderColor: c.line }}><T size="h1" style={{ fontFamily: font.semi }}>{v}</T><Muted size="small">{k}</Muted></View>)}</Card>
          {h.week.length > 0 && <Section title="This week"><Week items={h.week} /></Section>}
          {h.review.length > 0 && <Section title="Waiting for you"><List>{h.review.map((r) => <Row key={r.href} lead={<View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: c.warnSoft, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={c.warn}>{r.count}</T></View>} title={r.title} sub={r.href.startsWith("/admin") ? "Opens on the website" : "To mark"} onPress={() => go(r.href)} />)}</List></Section>}
          {h.running.length > 0 && <Section title="Open exams"><List>{h.running.map((r) => <Row key={r.id} lead={<DateTile at={r.end} icon={<CalendarClock size={20} color={c.ink} />} />} title={r.title} sub={r.end ? `Closes ${dateTime(r.end)}` : "No closing time"} end={r.working ? <Badge tone="brand">{`${r.working} writing`}</Badge> : null} onPress={() => go(`/exams/${r.id}`)} />)}</List></Section>}
          {classes}
        </>;
      }}</Ready>
      <JoinClass open={join} onClose={() => setJoin(false)} onDone={() => void view.load()} />
    </Page>
  );
}
