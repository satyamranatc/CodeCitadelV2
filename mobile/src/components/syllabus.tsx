import type { Syllabus } from "@api";
import { Check, ChevronDown, CirclePlay, FileText } from "./icons";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { useView } from "@/lib/api";
import { day, plural } from "@/lib/format";
import { openLink } from "@/lib/go";
import { useColors } from "@/lib/theme";
import { AddPlan, PlanBoard } from "./plan";
import { Badge, Button, Card, Empty, Field, Muted, Note, Press, Ready, Ring, Section, T, ui, useAct } from "./ui";

function Fold({ title, side, lead, children }: { title: string; side?: ReactNode; lead?: ReactNode; children: ReactNode }) {
  const c = useColors(), [open, setOpen] = useState(false);
  return <Card pad={false}><Press onPress={() => setOpen(!open)} label={`${title}, ${open ? "open" : "closed"}`} style={[ui.row, { gap: 12, padding: 14, minHeight: 60 }]}>{lead}<T weight="medium" style={{ flex: 1 }}>{title}</T>{side}<View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}><ChevronDown size={19} color={c.muted} /></View></Press>{open && <View style={{ borderTopWidth: 1, borderColor: c.line, padding: 16, gap: 12 }}>{children}</View>}</Card>;
}
function Tick({ label, done, onPress, busy }: { label: string; done: boolean; onPress: () => void; busy: boolean }) {
  const c = useColors();
  return <Press role="checkbox" selected={done} buzz disabled={busy} onPress={onPress} label={label} style={[ui.row, { gap: 12, minHeight: 44, alignItems: "flex-start", paddingVertical: 8 }]}><View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: done ? c.brand : c.lineStrong, backgroundColor: done ? c.brand : undefined, alignItems: "center", justifyContent: "center" }}>{done && <Check size={17} color={c.onBrand} />}</View><T style={{ flex: 1 }} color={done ? c.muted : c.ink}>{label}</T></Press>;
}

export function SyllabusTab({ id }: { id: string }) {
  const c = useColors(), view = useView<Syllabus>(`classes/${id}/syllabus`, 10_000), { busy, run } = useAct();
  /** Ticks at once, and unticks if the server says no. */
  const tick = (kind: "step" | "lecture" | "task", item: string, done: boolean) => {
    const apply = (on: boolean) => view.set((s) => ({ ...s, lectures: s.lectures.map((l) => (kind === "lecture" && l.id === item ? { ...l, done: on } : l)), modules: s.modules.map((m) => ({ ...m, steps: m.steps.map((x) => (kind === "step" && x.text === item ? { ...x, done: on } : x)) })), practice: s.practice.map((a) => ({ ...a, parts: a.parts.map((p) => ({ ...p, tasks: p.tasks.map((t) => (kind === "task" && t.key === item ? { ...t, done: on } : t)) })) })) }));
    apply(done);
    void run("setProgress", { id, kind, item, done }).then((ok) => { if (!ok) apply(!done); });
  };
  return (
    <Ready view={view}>{(s) => {
      const all = s.modules.flatMap((m) => m.steps), done = all.filter((x) => x.done).length;
      const staffOnly = !s.student && s.choices.length > 0;
      return <>
        {s.plan ? <PlanBoard id={id} plan={s.plan} put={(f) => view.set((old) => (old.plan ? { ...old, plan: f(old.plan) } : old))} /> : staffOnly && <AddPlan id={id} choices={s.choices} onDone={() => void view.load()} />}
        <Section title="Lectures">{s.lectures.length ? <View style={{ gap: 10 }}>{s.lectures.map((l) => <Fold key={l.id} title={l.title} side={<Muted size="small">{day(l.at)}</Muted>}>{Boolean(l.description) && <T>{l.description}</T>}<View style={[ui.wrap, { gap: 10 }]}>{Boolean(l.video) && <Button small icon={<CirclePlay size={18} color={c.onBrand} />} onPress={() => openLink(l.video)}>Watch</Button>}{Boolean(l.notes) && <Button small kind="secondary" icon={<FileText size={18} color={c.ink} />} onPress={() => openLink(l.notes)}>Notes</Button>}</View>{s.student && <Tick label="I've watched this" done={l.done} busy={busy} onPress={() => tick("lecture", l.id, !l.done)} />}</Fold>)}</View> : <Card><Muted>No lectures added yet.</Muted></Card>}</Section>
        {s.plan ? null : !s.subject ? !staffOnly && <Empty title="No syllabus yet">Your teacher hasn&apos;t added a syllabus to this class.</Empty> : <View style={{ gap: 14 }}>
          <View style={[ui.row, { gap: 18 }]}>{s.student && <Ring size={76} value={all.length ? (done / all.length) * 100 : 0} />}<View style={{ flex: 1 }}><T size="h2">{s.subject} roadmap</T><Muted>{s.student ? `${done} of ${all.length} topics done` : `${plural(s.modules.length, "module")}, ${plural(all.length, "topic")}`}</Muted></View></View>
          {s.modules.map((m, i) => { const n = m.steps.filter((x) => x.done).length, full = s.student && m.steps.length > 0 && n === m.steps.length; return <Fold key={m.id} title={m.title} side={<Muted size="small">{s.student ? `${n} of ${m.steps.length}` : plural(m.steps.length, "topic")}</Muted>} lead={<View style={{ width: 36, height: 36, borderRadius: 36, borderWidth: 2, borderColor: n || full ? c.brand : c.line, backgroundColor: full ? c.brand : undefined, alignItems: "center", justifyContent: "center" }}>{full ? <Check size={18} color={c.onBrand} /> : <T weight="semi" color={n ? c.brandStrong : c.muted}>{i + 1}</T>}</View>}>{Boolean(m.description) && <Muted>{m.description}</Muted>}{m.steps.map((x) => s.student ? <Tick key={x.text} label={x.text} done={x.done} busy={busy} onPress={() => tick("step", x.text, !x.done)} /> : <View key={x.text} style={[ui.row, { gap: 12 }]}><T style={{ flex: 1 }}>{x.text}</T><Muted size="small">{x.classDone} of {s.classSize}</Muted></View>)}</Fold>; })}
        </View>}
        {s.practice.length > 0 && <Section title="Practice assignments"><View style={{ gap: 10 }}>{s.practice.map((a) => <Fold key={a.code} title={a.title} side={a.result ? <Badge tone="brand">{`${a.result.percentage}%`}</Badge> : a.submitted ? <Badge tone="warn">In review</Badge> : <Muted size="small">{a.level}</Muted>}>
          {Boolean(a.objective) && <T>{a.objective}</T>}{a.parts.map((p) => <View key={p.title}><T size="h3">{p.title}</T>{p.tasks.map((t) => s.student ? <Tick key={t.key} label={t.text} done={t.done} busy={busy} onPress={() => tick("task", t.key, !t.done)} /> : <T key={t.key}>• {t.text}</T>)}</View>)}{Boolean(a.bonus) && <T><T weight="semi">Bonus. </T>{a.bonus}</T>}
          {a.result && <Note>{[a.result.summary, ...(a.result.improvements.length ? ["Work on next:", ...a.result.improvements.map((x) => `• ${x}`)] : [])].join("\n")}</Note>}{s.student && <Submit id={id} code={a.code} again={a.submitted} onDone={() => void view.load()} />}
        </Fold>)}</View></Section>}
      </>;
    }}</Ready>
  );
}
function Submit({ id, code, again, onDone }: { id: string; code: string; again: boolean; onDone: () => void }) {
  const [text, setText] = useState(""), [link, setLink] = useState(""), { busy, run } = useAct();
  return <View style={{ gap: 12 }}><Field label="Your answer" multiline value={text} onChangeText={setText} maxLength={50_000} /><Field label="Or a project link" value={link} onChangeText={setLink} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" /><Button kind="secondary" busy={busy} disabled={!text.trim() && !link.trim()} onPress={() => void run("submitSyllabusAssignment", { id, code, answerText: text, link: link.trim() }, () => { setText(""); setLink(""); onDone(); })}>{again ? "Submit again" : "Submit"}</Button></View>;
}
