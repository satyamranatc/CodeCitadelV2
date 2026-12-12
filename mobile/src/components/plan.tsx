import type { DayMark, DayState, PlanChoice, PlanDayView, PlanView } from "@api";
import { memo, useState } from "react";
import { View } from "react-native";
import { act } from "@/lib/api";
import { day as onDay, plural } from "@/lib/format";
import { openLink } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { LiveDot } from "./classes";
import { Check, ChevronDown, HelpCircle } from "./icons";
import { Avatar, Badge, Button, Card, Link, List, Meter, Muted, Press, Ring, Row, Section, Sheet, T, ui, useAct, useToast } from "./ui";

type Put = (f: (p: PlanView) => PlanView) => void;

/** The class's syllabus. The screen around it asks for changes every few seconds, so a class that starts shows up by itself. */
export function PlanBoard({ id, plan, put }: { id: string; plan: PlanView; put: Put }) {
  const c = useColors(), toast = useToast(), { busy, run } = useAct(), [pick, setPick] = useState<string | null>(null), [open, setOpen] = useState<string | null>(null);
  const { days, canTeach, isStudent } = plan, done = days.filter((d) => d.state === "done"), taught = days.filter((d) => d.state !== "todo"), now = days.find((d) => d.state === "now"), focus = now ?? days.find((d) => d.state === "todo"), last = done.at(-1), left = days.length - done.length;
  const parts = [...new Set(days.map((d) => d.part))], shown = open ?? (focus ?? last)?.part, chosen = days.find((d) => d.id === pick), stuck = taught.filter((d) => d.mark === "stuck"), hard = days.filter((d) => d.stuck.length).sort((a, b) => b.stuck.length - a.stuck.length).slice(0, 5);
  const no = (d: PlanDayView) => days.indexOf(d) + 1;
  const set = (d: PlanDayView, state: DayState) => void run<PlanView>("markDay", { id, day: d.id, state }, (next) => { if (next) put(() => next); });
  const answer = async (d: PlanDayView, mark: DayMark) => {
    const show = (m: DayMark) => put((p) => ({ ...p, days: p.days.map((x) => (x.id === d.id ? { ...x, mark: m } : x)) }));
    show(mark);
    try { const r = await act("answerDay", { id, day: d.id, mark }); if (!r.ok) { show(d.mark); toast(r.message, true); } } catch (e) { show(d.mark); toast((e as Error).message, true); }
  };
  return <>
    <Card pad={false}>
      <View style={[ui.row, { gap: 18, padding: 18, paddingBottom: 0 }]}><Ring size={84} value={days.length ? (done.length / days.length) * 100 : 0} /><View style={{ flex: 1 }}><T size="h2">{plan.name}</T><T>{done.length} of {plural(days.length, "class", "classes")} done</T><Muted size="small">{!left ? "The whole syllabus is complete." : plan.finish ? `${left} to go. At this speed it ends around ${onDay(plan.finish)}.` : `${left} to go, 45 minutes each.`}</Muted>{isStudent && taught.length > 0 && <T size="small" weight="medium" color={c.brandStrong}>You understood {taught.filter((d) => d.mark === "clear").length} of {taught.length}</T>}</View></View>
      <Climb states={days.map((d) => d.state).join()} />
    </Card>

    {focus && <Card style={[{ gap: 14 }, now && { borderWidth: 2, borderColor: c.brand }]}>
      <View style={[ui.row, { gap: 8 }]}>{now && <LiveDot color={c.danger} />}<T weight="semi" color={now ? c.danger : c.brandStrong}>{now ? "Happening now" : no(focus) === 1 ? "First class" : "Next class"}</T><Muted>Class {no(focus)}</Muted></View>
      <T size="h1" style={{ fontSize: 24, lineHeight: 30, marginTop: -6 }}>{focus.title}</T>
      <Details d={focus} />
      {canTeach && (now ? <View style={{ gap: 8 }}><Button busy={busy} onPress={() => set(now, "done")}>Finish this class</Button><Muted center>{now.clear + now.stuck.length ? `${now.clear} understood, ${now.stuck.length} need help${now.stuck.length ? `: ${now.stuck.join(", ")}` : ""}` : "Students' answers show up here by themselves."}</Muted></View> : <View style={{ gap: 8 }}><Button busy={busy} onPress={() => set(focus, "now")}>Start this class</Button><Button kind="quiet" disabled={busy} onPress={() => set(focus, "done")}>Already taught</Button></View>)}
      {now && isStudent && <><T weight="semi">Are you following?</T><Answer d={now} answer={answer} /></>}
    </Card>}
    {!now && isStudent && last && !last.mark && <Card style={{ gap: 12 }}><View><Muted>Last class: {last.title}</Muted><T size="h3">Did you understand it?</T></View><Answer d={last} answer={answer} /></Card>}
    {isStudent && stuck.length > 0 && <Section title="Classes to look at again"><List>{stuck.map((d) => <Row key={d.id} title={d.title} sub={`Class ${no(d)}`} onPress={() => setPick(d.id)} />)}</List></Section>}
    {canTeach && hard.length > 0 && <Section title="Worth teaching again"><List>{hard.map((d) => <Row key={d.id} title={d.title} sub={d.stuck.join(", ")} end={<Badge tone="warn">{`${d.stuck.length} need help`}</Badge>} chevron={false} onPress={() => setPick(d.id)} />)}</List></Section>}

    <Section title="The full path"><View style={{ gap: 10 }}>{parts.map((part) => {
      const list = days.filter((d) => d.part === part), n = list.filter((d) => d.state === "done").length, on = shown === part;
      return <Card key={part} pad={false}>
        <Press label={`${part || "Classes"}, ${n} of ${list.length} done`} onPress={() => setOpen(on ? "" : part)} style={[ui.row, { gap: 12, padding: 16, minHeight: 66 }]}><View style={{ flex: 1 }}><T weight="semi">{part || "Classes"}</T><Muted size="small">{n === list.length ? `All ${plural(n, "class", "classes")} done` : n ? `${n} of ${list.length} done` : plural(list.length, "class", "classes")}</Muted></View>{n === list.length && <Check size={24} filled color={c.brand} />}<View style={{ transform: [{ rotate: on ? "180deg" : "0deg" }] }}><ChevronDown size={19} color={c.muted} /></View></Press>
        {on && list.map((d) => <View key={d.id} style={{ borderTopWidth: 1, borderColor: c.line }}><Press label={`Class ${no(d)}, ${d.title}${d.state === "done" ? ", done" : ""}`} onPress={() => setPick(d.id)} style={[ui.row, { gap: 14, paddingHorizontal: 16, paddingVertical: 10, minHeight: 58 }]}>
          <View style={{ width: 34, height: 34, borderRadius: 34, borderWidth: 2, alignItems: "center", justifyContent: "center", borderColor: d.state === "done" || d === focus ? (d.state === "now" ? c.goldMark : c.brand) : c.line, backgroundColor: d.state === "done" ? c.brand : d.state === "now" ? c.goldSoft : undefined }}><T size="small" weight="semi" allowFontScaling={false} color={d.state === "done" ? c.onBrand : d.state === "now" ? c.gold : d === focus ? c.brandStrong : c.muted}>{no(d)}</T></View>
          <View style={{ flex: 1 }}><T weight={d === focus ? "semi" : "regular"}>{d.title}</T>{d.state !== "todo" && d.at && <Muted size="small">{d.state === "now" ? "Happening now" : onDay(d.at)}{canTeach && d.clear + d.stuck.length > 0 ? `, ${d.clear} understood` : ""}</Muted>}</View>{d.mark === "clear" && <Check size={20} filled color={c.brand} />}{d.mark === "stuck" && <Badge tone="warn">Need help</Badge>}
        </Press></View>)}
      </Card>;
    })}</View></Section>
    {canTeach && plan.students.length > 0 && <Section title="Students"><Card style={{ gap: 18 }}>{[...plan.students].sort((a, b) => b.stuck - a.stuck || a.clear - b.clear).map((s) => <View key={s.id} style={[ui.row, { gap: 12 }]}><Avatar name={s.name} photo={s.photo} size={40} /><View style={{ flex: 1, gap: 6 }}><View style={[ui.row, { gap: 10 }]}><T weight="medium" numberOfLines={1} style={{ flex: 1 }}>{s.name}</T><Muted size="small">{s.clear} of {taught.length}</Muted></View><Meter value={taught.length ? (s.clear / taught.length) * 100 : 0} />{s.stuck > 0 && <T size="small" color={c.gold}>Needs help in {s.stuck}</T>}</View></View>)}<Muted size="small">The numbers are classes each student says they understood.</Muted></Card></Section>}

    <Sheet open={Boolean(chosen)} onClose={() => setPick(null)} title={chosen ? `Class ${no(chosen)}` : ""}>{chosen && <><T size="h1" style={{ fontSize: 24, lineHeight: 30 }}>{chosen.title}</T><Details d={chosen} />
      {isStudent && chosen.state !== "todo" && <Answer d={chosen} answer={answer} />}
      {canTeach && chosen.stuck.length > 0 && <T><T weight="semi">Need help: </T>{chosen.stuck.join(", ")}</T>}
      {canTeach && <View style={{ gap: 10 }}>{chosen.state !== "now" && <Button busy={busy} onPress={() => set(chosen, "now")}>{chosen.state === "done" ? "Teach again" : "Start this class"}</Button>}<Button kind="secondary" disabled={busy} onPress={() => set(chosen, chosen.state === "todo" ? "done" : "todo")}>{chosen.state === "todo" ? "Mark as done" : "Mark as not done"}</Button></View>}
    </>}</Sheet>
  </>;
}

/** Every class is one step, and the stairs fill as the class climbs. */
const Climb = memo(function Climb({ states }: { states: string }) {
  const c = useColors(), list = states ? states.split(",") : [];
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", alignItems: "flex-end", gap: list.length > 70 ? 1 : 2, height: 84, marginTop: 16, paddingHorizontal: 18 }}>{list.map((s, i) => <View key={i} style={{ flex: 1, height: `${14 + (86 * (i + 1)) / list.length}%`, borderTopLeftRadius: 2, borderTopRightRadius: 2, backgroundColor: s === "done" ? c.brand : s === "now" ? c.goldMark : c.brandSoft }} />)}</View>;
});
function Details({ d }: { d: PlanDayView }) {
  const c = useColors();
  return <>
    {Boolean(d.goal) && <T size="lead">{d.goal}</T>}
    {d.points.length > 0 && <View style={{ gap: 10 }}>{d.points.map((p, i) => <View key={i} style={{ flexDirection: "row", gap: 12 }}><View style={{ width: 26, height: 26, borderRadius: 26, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><T size="small" weight="semi" color={c.brandStrong} allowFontScaling={false}>{i + 1}</T></View><T style={{ flex: 1 }}>{p}</T></View>)}</View>}
    {Boolean(d.practice) && <View style={{ backgroundColor: c.sunken, borderRadius: 14, padding: 14 }}><T><T weight="semi">Try at home: </T>{d.practice}</T></View>}
    {Boolean(d.note) && <T>{d.note}</T>}{Boolean(d.link) && <Link onPress={() => openLink(d.link)}>Open notes or video</Link>}
  </>;
}
function Answer({ d, answer }: { d: PlanDayView; answer: (d: PlanDayView, mark: DayMark) => Promise<void> }) {
  const c = useColors();
  return <View style={[ui.row, { gap: 10 }]}>{([["clear", "I understood", Check, c.brand, c.brand, c.onBrand], ["stuck", "I need help", HelpCircle, c.goldMark, c.goldSoft, c.gold]] as const).map(([mark, label, Icon, edge, bg, ink]) => { const on = d.mark === mark; return <Press key={mark} buzz selected={on} label={label} onPress={() => void answer(d, on ? "" : mark)} style={[ui.row, { flex: 1, minHeight: 48, justifyContent: "center", gap: 8, borderRadius: 48, borderWidth: 1, borderColor: on ? edge : c.lineStrong, backgroundColor: on ? bg : c.surface }]}><Icon size={20} filled={on} color={on ? ink : c.ink} /><T weight="medium" color={on ? ink : c.ink} maxFontSizeMultiplier={1.2}>{label}</T></Press>; })}</View>;
}

/** For a teacher's class without a syllabus. */
export function AddPlan({ id, choices, onDone }: { id: string; choices: PlanChoice[]; onDone: () => void }) {
  const { busy, run } = useAct(), [pick, setPick] = useState<PlanChoice | null>(null);
  return <Section title="Add a syllabus"><Muted>Planned class by class, 45 minutes at a time, for complete beginners.</Muted><List>{choices.map((k) => <Row key={k.key} title={k.name} sub={`${k.days} classes. ${k.about}`} onPress={() => setPick(k)} />)}</List>
    <Sheet open={Boolean(pick)} onClose={() => setPick(null)} title={pick?.name ?? ""}>{pick && <><Button busy={busy} onPress={() => void run("startPlan", { id, key: pick.key }, () => { setPick(null); onDone(); })}>{`Add these ${pick.days} classes`}</Button>{pick.parts.map((p) => <View key={p.name} style={{ gap: 4 }}><T size="h3">{p.name}</T>{p.titles.map((t) => <Muted key={t}>{t}</Muted>)}</View>)}</>}</Sheet></Section>;
}
