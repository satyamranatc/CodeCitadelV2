import type { ExamLobby, ExamStaff, Paper } from "@api";
import { Image } from "expo-image";
import { useKeepAwake } from "expo-keep-awake";
import { router, useLocalSearchParams } from "expo-router";
import * as ScreenCapture from "expo-screen-capture";
import { Bookmark, Check, CloudOff, LayoutGrid, RefreshCw } from "@/components/icons";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import Animated, { FadeInRight } from "react-native-reanimated";
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Code, CodeField, Meter, Muted, Note, Option, Page, Press, Sheet, T, ui, Waiting } from "@/components/ui";
import { act, put, useView } from "@/lib/api";
import { deviceId, MAX_LEAVES, unsaved, useExam, type Patch } from "@/lib/exam";
import { clock, plural } from "@/lib/format";
import { useColors } from "@/lib/theme";

export default function Take() {
  const { id } = useLocalSearchParams<{ id: string }>(), lobby = useView<ExamLobby | ExamStaff>(`exams/${id}`).data;
  const [room, setRoom] = useState<{ paper: Paper; device: string; kept: Record<string, Patch>; offset: number } | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  const start = async () => {
    setBusy(true); setProblem("");
    try {
      const device = await deviceId(), r = await act<Paper>("beginAttempt", { examId: id, deviceId: device });
      if (!r.ok || !r.data) setProblem(r.ok ? "The exam couldn't start. Try again." : r.message);
      else {
        // Answers written while offline before the app closed are newer than the server's copy.
        const offset = r.data.serverNow - Date.now(), kept = await unsaved.read(r.data.attemptId);
        setRoom({ device, kept, offset, paper: { ...r.data, questions: r.data.questions.map((q) => { const p = kept[q.id]; return p ? { ...q, selected: p.selected !== undefined ? p.selected : q.selected, answerCode: p.code ?? q.answerCode, marked: p.marked ?? q.marked } : q; }) } });
      }
    } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  };
  if (room) return <Room key={room.paper.attemptId + room.paper.serverNow} {...room} examId={id} restart={() => { setRoom(null); void start(); }} />;
  const e = lobby?.kind === "lobby" ? lobby : null;
  return <Page top title={e?.title ?? "Exam"} lead={e?.working ? "Your timer is already running. Your saved answers are waiting." : e ? `Your ${e.minutes} minutes start when you press the button.` : undefined}>{e && e.monitoring !== "off" && <Note>Stay in the app until you submit. You get a warning each time you leave, and leaving more than {MAX_LEAVES} times ends the exam.</Note>}{Boolean(problem) && <Note tone="danger">{problem}</Note>}<View style={{ gap: 10 }}><Button busy={busy} onPress={() => void start()}>{e?.working ? "Continue exam" : "Start exam"}</Button><Button kind="quiet" onPress={() => router.back()}>Go back</Button></View></Page>;
}

function Room({ paper, device, kept, offset, examId, restart }: { paper: Paper; device: string; kept: Record<string, Patch>; offset: number; examId: string; restart: () => void }) {
  useKeepAwake();
  const c = useColors(), inset = useSafeAreaInsets(), x = useExam(paper, device, kept, offset), [map, setMap] = useState(false), [asking, setAsking] = useState(false), scroll = useRef<ComponentRef<typeof ScrollView>>(null), strict = paper.monitoring === "strict", over = x.end !== null && x.end !== "submitting";
  useEffect(() => { const b = BackHandler.addEventListener("hardwareBackPress", () => !over); return () => b.remove(); }, [over]);
  useEffect(() => {
    if (!strict || Platform.OS === "web") return;
    void ScreenCapture.preventScreenCaptureAsync("exam");
    return () => { void ScreenCapture.allowScreenCaptureAsync("exam"); };
  }, [strict]);
  // Handed in: straight to the result, with the exam page underneath it.
  const handedIn = Boolean(x.end) && typeof x.end === "object";
  useEffect(() => { if (!handedIn) return; put(`attempts/${paper.attemptId}`, undefined); router.dismissTo(`/exams/${examId}`); router.push(`/attempts/${paper.attemptId}`); }, [handedIn, paper.attemptId, examId]);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [x.index]);

  if (x.end === "moved") return <Page top title="This exam is open somewhere else" lead="You opened it on another device, so this one has stopped saving. Your teacher can see this."><Button onPress={restart}>Use this phone instead</Button></Page>;
  if (handedIn) return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center" }}><Waiting /><T center weight="medium">Opening your result</T></View>;

  const q = x.questions[x.index]!, done = (k: typeof q) => (k.practical ? Boolean(k.answerCode?.trim()) : Boolean(k.selected)), answered = x.questions.filter(done).length, flagged = x.questions.filter((k) => k.marked).length, low = x.left < 300_000, sending = x.end === "submitting";
  const ask = () => setAsking(true), last = x.index === x.questions.length - 1;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: inset.top + 8, paddingHorizontal: 16, paddingBottom: 10, backgroundColor: c.surface, borderBottomWidth: 1, borderColor: c.line, gap: 10 }}>
        <View style={[ui.row, { gap: 12 }]}>
          <View style={{ flex: 1 }}><T weight="semi" numberOfLines={1}>{paper.title}</T><View style={[ui.row, { gap: 6 }]}>{x.save === "saved" ? <Check size={15} color={c.brand} /> : x.save === "saving" ? <RefreshCw size={14} color={c.muted} /> : <CloudOff size={15} color={c.warn} />}<T size="small" color={x.save === "offline" ? c.warn : c.muted} accessibilityLiveRegion="polite">{x.save === "saved" ? "Saved" : x.save === "saving" ? "Saving" : "Offline, kept on this phone"}</T></View></View>
          <T size="h2" weight="semi" maxFontSizeMultiplier={1.2} color={low ? c.danger : c.ink} accessibilityLabel={`Time left ${clock(x.left)}`} style={{ fontVariant: ["tabular-nums"] }}>{clock(x.left)}</T>
          <Button small busy={sending} onPress={ask}>Submit</Button>
        </View>
        <Meter value={(answered / x.questions.length) * 100} />
      </View>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 18, width: "100%", maxWidth: 720, alignSelf: "center" }}>
        {Boolean(x.problem) && <Note tone="danger">{x.problem}</Note>}
        {x.notice && <View accessibilityRole="alert" style={{ backgroundColor: c.goldSoft, borderRadius: 14, padding: 14, gap: 4 }}><T color={c.gold}><T weight="semi" color={c.gold}>Your teacher: </T>{x.notice.text}</T><Press label="Dismiss message" onPress={x.dismiss} style={{ alignSelf: "flex-start", paddingVertical: 6 }}><T weight="semi" color={c.gold}>Dismiss</T></Press></View>}
        <Animated.View key={q.id} entering={Platform.OS === "web" ? undefined : FadeInRight.duration(200)} style={{ gap: 18 }}>
        <View style={[ui.row, { justifyContent: "space-between" }]}><Muted weight="medium">Question {x.index + 1} of {x.questions.length}, {plural(q.marks, "mark")}</Muted><Press role="checkbox" selected={q.marked} buzz label="Check later" onPress={() => x.change({ marked: !q.marked })} style={[ui.row, { gap: 7, minHeight: 42, paddingHorizontal: 12, borderRadius: 10, backgroundColor: q.marked ? c.goldSoft : undefined }]}><Bookmark size={17} color={q.marked ? c.gold : c.muted} filled={q.marked} /><T weight="medium" size="small" color={q.marked ? c.gold : c.muted}>{q.marked ? "Marked" : "Check later"}</T></Press></View>
        <T size="lead" weight="medium" selectable={false} style={{ fontSize: 20, lineHeight: 30 }}>{q.text}</T>
        {Boolean(q.imageUrl) && <Image source={q.imageUrl} contentFit="contain" accessibilityLabel="Shown with the question" style={{ width: "100%", height: 240, borderRadius: 12, backgroundColor: c.sunken }} />}
        {Boolean(q.code) && !q.practical && <Code>{q.code}</Code>}
        {q.practical ? <View style={{ gap: 16 }}>{q.samples.map((s, i) => <View key={i} style={{ gap: 6 }}><Muted size="small" weight="medium">Example {i + 1}</Muted><Code>{`Input\n${s.input || "(none)"}\n\nOutput\n${s.output}`}</Code></View>)}<CodeField key={q.id} label={`Your ${paper.language} code`} value={q.answerCode ?? q.code ?? ""} onChange={(code) => x.change({ code })} locked={strict} /><Muted size="small">Your code is read and marked after you submit. It isn&apos;t run here.</Muted></View>
          : <View accessibilityRole="radiogroup" style={{ gap: 11 }}>{q.options.map((o, i) => { const on = q.selected === o.id; return <Option key={o.id} letter={"ABCDE"[i]!} text={o.text} on={on} onPress={() => x.change({ selected: on ? null : o.id })} />; })}</View>}
        </Animated.View>
        {paper.monitoring !== "off" && x.violations > 0 && <Muted size="small">{plural(x.violations, "alert")} recorded{strict && paper.violationLimit ? `. The exam is submitted at ${paper.violationLimit}.` : "."}</Muted>}
      </ScrollView>
      <View style={[ui.row, { gap: 10, padding: 12, paddingBottom: inset.bottom + 12, backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.line }]}><Button kind="secondary" style={{ flex: 1 }} disabled={!x.index} onPress={() => x.go(x.index - 1)}>Previous</Button><Press label={`All questions, ${answered} answered`} onPress={() => setMap(true)} style={[ui.icon, { width: 52, height: 48, borderRadius: 12, backgroundColor: c.sunken }]}><LayoutGrid size={21} color={c.ink} /></Press><Button style={{ flex: 1 }} onPress={() => (last ? ask() : x.go(x.index + 1))}>{last ? "Finish" : "Next"}</Button></View>
      <Sheet open={map} onClose={() => setMap(false)} title={`${answered} of ${x.questions.length} answered`}><View style={[ui.wrap, { gap: 10 }]}>{x.questions.map((k, i) => <Press key={k.id} selected={i === x.index} label={`Question ${i + 1}, ${done(k) ? "answered" : "not answered"}${k.marked ? ", marked to check" : ""}`} onPress={() => { x.go(i); setMap(false); }} style={{ width: 52, height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: i === x.index ? 2.5 : 1, borderColor: i === x.index ? c.ink : done(k) ? c.brand : c.lineStrong, backgroundColor: done(k) ? c.brand : c.surface }}><T weight="semi" color={done(k) ? c.onBrand : c.ink}>{i + 1}</T>{k.marked && <View style={{ position: "absolute", top: -4, right: -4, width: 14, height: 14, borderRadius: 14, borderWidth: 2, borderColor: c.bg, backgroundColor: c.goldMark }} />}</Press>)}</View>{flagged > 0 && <Muted>{plural(flagged, "question")} marked to check again.</Muted>}</Sheet>
      <Sheet open={asking && !over} onClose={() => setAsking(false)} title="Submit your exam?"><T size="lead">You&apos;ve answered {answered} of {plural(x.questions.length, "question")}.{flagged > 0 ? ` ${plural(flagged, "question is", "questions are")} marked to check again.` : ""}</T><Muted>You can&apos;t change your answers after this.</Muted><Button onPress={() => { setAsking(false); void x.submit(); }}>Submit exam</Button><Button kind="secondary" onPress={() => setAsking(false)}>Keep working</Button></Sheet>
      <Sheet open={x.warned > 0 && !over} onClose={x.heard} title={x.warned > MAX_LEAVES ? "Your exam is ending" : "You left the exam"}>{x.warned > MAX_LEAVES ? <T size="lead">You left more than {MAX_LEAVES} times, so it is being handed in with the answers you saved.</T> : <><T size="lead" weight="semi">{x.warned === MAX_LEAVES ? "This is your last warning." : `Warning ${x.warned} of ${MAX_LEAVES}.`}</T><T>{x.warned === MAX_LEAVES ? "If you leave once more, your exam ends straight away." : `Leaving more than ${MAX_LEAVES} times ends your exam.`}</T><Muted>Your teacher can see this. Your timer is still running.</Muted><Button onPress={x.heard}>Back to the exam</Button></>}</Sheet>
    </KeyboardAvoidingView>
  );
}
