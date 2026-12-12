import type { Feedback, FeedbackView } from "@api";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { act } from "@/lib/api";
import { plural } from "@/lib/format";
import { useColors } from "@/lib/theme";
import { Button, Card, Meter, Muted, T, ui } from "./ui";

/** Feedback starts being written when the result is first opened, then stays saved with the exam. */
export function ExamFeedback({ attemptId, view, staff, reload }: { attemptId: string; view: FeedbackView; staff: boolean; reload: () => Promise<void> }) {
  const { state, content } = view, [problem, setProblem] = useState("");
  const start = useCallback(async () => {
    setProblem("");
    try { const r = await act("startFeedback", { attemptId }); if (r.ok) await reload(); else setProblem(r.message); } catch (e) { setProblem((e as Error).message); }
  }, [attemptId, reload]);
  useEffect(() => { if (state === "todo") queueMicrotask(() => void start()); }, [state, start]);
  if (state === "none" && !content) return null;
  const say = problem || (state === "marking" ? "Your feedback comes here once all your answers are marked." : state === "later" ? "Your feedback comes here after the exam closes."
    : state === "failed" ? "We couldn't write your feedback this time. Your marks are safe, and they are all below." : state === "busy" ? "Many students are getting feedback right now. Yours will appear here by itself. You can also leave and come back later."
    : state === "todo" || state === "working" ? (content ? "Your marks changed, so this is being written again." : "Reading your answers and writing your feedback. This takes about 10 seconds.") : "");
  return <Card style={{ gap: 18 }}><View accessibilityLiveRegion="polite" style={{ gap: 6 }}><T size="h2" accessibilityRole="header">{staff ? "Feedback the student sees" : "Your feedback"}</T>{Boolean(say) && <Muted>{say}</Muted>}</View>{(Boolean(problem) || state === "failed") && <Button kind="secondary" onPress={() => void start()}>Try again</Button>}{content && <Body f={content} teacher={view.teacher} />}</Card>;
}

export const TopicRow = ({ name, right, total }: { name: string; right: number; total: number }) => <View accessible accessibilityLabel={`${name}, ${right} of ${total} right`} style={{ gap: 6 }}><View style={[ui.row, { justifyContent: "space-between", gap: 12 }]}><T weight="medium" style={{ flex: 1 }}>{name}</T><Muted>{right} of {total} right</Muted></View><Meter value={(right / total) * 100} /></View>;

function Body({ f, teacher }: { f: Feedback; teacher?: string }) {
  const c = useColors();
  return <>
    <T size="lead">{f.summary}</T>
    {f.goodAt.length > 0 && <View style={{ gap: 8 }}><T size="h3">What you did well</T>{f.goodAt.map((g) => <View key={g} style={{ flexDirection: "row", gap: 10 }}><View style={{ width: 6, height: 6, borderRadius: 6, backgroundColor: c.brand, marginTop: 9 }} /><T style={{ flex: 1 }}>{g}</T></View>)}</View>}
    {f.topics.length > 0 && <View style={{ gap: 14 }}><T size="h3">How you did in each topic</T>{f.topics.map((t) => <TopicRow key={t.name} {...t} />)}</View>}
    {f.mistakes.length > 0 && <View style={{ gap: 14 }}><T size="h3">Look at these again</T>{f.mistakes.map((m) => <View key={m.question} style={{ gap: 2 }}><T weight="semi">Question {m.question}</T><T>{m.whatHappened}</T><Muted>{m.remember}</Muted></View>)}</View>}
    <View style={{ gap: 18 }}><T size="h3">Your plan</T>{f.roadmap.map((s, i) => <View key={i} style={{ flexDirection: "row", gap: 12 }}><View style={{ width: 32, height: 32, borderRadius: 32, backgroundColor: c.brandSoft, alignItems: "center", justifyContent: "center" }}><T weight="semi" color={c.brandStrong} maxFontSizeMultiplier={1}>{i + 1}</T></View><View style={{ flex: 1, gap: 6, paddingTop: 4 }}><T weight="semi">{s.title}<Muted size="small">{`  ${plural(s.days, "day")}`}</Muted></T>{Boolean(s.what) && <T>{s.what}</T>}<View style={{ backgroundColor: c.sunken, borderRadius: 12, padding: 12 }}><T><T weight="medium">Try this: </T>{s.practice}</T></View></View></View>)}</View>
    {Boolean(f.nextGoal) && <T><T weight="semi">Goal before your next exam: </T>{f.nextGoal}</T>}
    <Muted size="small">Written by AI from your answers, so it can be wrong. Ask {teacher || "your teacher"} if something doesn&apos;t look right.</Muted>
  </>;
}
