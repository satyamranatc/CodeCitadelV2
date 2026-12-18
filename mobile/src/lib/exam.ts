import type { Paper, PulseReply } from "@api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { call } from "./api";

export type Patch = { selected?: string | null; code?: string; marked?: boolean };
type Signal = "tab_hidden" | "returned" | "large_insert";
/** The same rule as the website: a warning each time, and the fifth leaving ends the exam. The server keeps the count. */
export const MAX_LEAVES = 4;
export type End = null | "submitting" | "moved" | { reason: string };
const key = (id: string) => `unsaved:${id}`;
export const unsaved = {
  async read(id: string): Promise<Record<string, Patch>> { try { return JSON.parse((await AsyncStorage.getItem(key(id))) ?? "{}"); } catch { return {}; } },
  write(id: string, v: Record<string, Patch>) { void (Object.keys(v).length ? AsyncStorage.setItem(key(id), JSON.stringify(v)) : AsyncStorage.removeItem(key(id))).catch(() => {}); },
};
/** Stays the same when the app restarts, so only a different phone counts as another device. */
export async function deviceId() {
  const saved = await AsyncStorage.getItem("device").catch(() => null);
  if (saved) return saved;
  const id = Crypto.randomUUID(); await AsyncStorage.setItem("device", id).catch(() => {}); return id;
}

/**
 * The exam's connection to the server, with the same rules as the website's exam room: the server owns the
 * clock, every answer is kept on the phone until the server has it, and nothing is lost when the network is.
 */
export function useExam(paper: Paper, device: string, kept: Record<string, Patch>, offset: number) {
  const [questions, setQuestions] = useState(paper.questions), [index, setIndex] = useState(0), [save, setSave] = useState<"saved" | "saving" | "offline">("saved"), [end, setEnd] = useState<End>(null), [problem, setProblem] = useState("");
  const [violations, setViolations] = useState(paper.violations), [warned, setWarned] = useState(0), leaves = useRef(paper.leaves ?? 0), [notice, setNotice] = useState<{ id: string; text: string } | null>(null), [left, setLeft] = useState(paper.deadline - paper.serverNow);
  const clock = useRef({ deadline: paper.deadline, offset });
  const net = useRef({ dirty: { ...kept } as Record<string, Patch>, signals: [] as { type: Signal; at: number; durationMs: number; detail: string }[], sending: false, again: false, failed: false, sentAt: 0, index: 0, ended: false, seen: new Set<string>(), timer: undefined as ReturnType<typeof setTimeout> | undefined });

  const finish = useCallback((reason: string) => { net.current.ended = true; unsaved.write(paper.attemptId, {}); setEnd({ reason }); }, [paper.attemptId]);
  const again = useRef(() => {});
  const send = useCallback(async (path: "pulse" | "submit"): Promise<boolean> => {
    const n = net.current;
    if (n.ended) return true;
    if (n.sending) { n.again = true; return false; }
    n.sending = true; n.again = false; n.sentAt = Date.now();
    const answers = n.dirty, signals = n.signals.slice(0, 100);
    n.dirty = {}; n.signals = n.signals.slice(100);
    if (Object.keys(answers).length) setSave("saving");
    let ok = false;
    try {
      const r = await call<PulseReply | { ok: true }>(`/api/attempts/${paper.attemptId}/${path}`, { body: { deviceId: device, current: n.index, answers: Object.entries(answers).map(([questionId, a]) => ({ questionId, ...a })), signals: signals.map((s) => ({ type: s.type, agoMs: Math.min(3_600_000, Math.max(0, Date.now() - s.at)), durationMs: Math.min(3_600_000, s.durationMs), detail: s.detail })) } });
      ok = true;
      if (path === "submit") finish("student");
      else if ("state" in r) {
        if (r.state === "submitted") finish(r.reason);
        else if (r.state === "moved") { n.ended = true; setEnd("moved"); }
        else {
          clock.current = { deadline: r.deadline, offset: r.serverNow - Date.now() };
          setViolations(r.violations);
          if (r.leaves !== undefined) { leaves.current = r.leaves; setWarned((w) => (w ? r.leaves! : w)); }
          const fresh = r.notices.filter((x) => !n.seen.has(x.id)); r.notices.forEach((x) => n.seen.add(x.id));
          if (fresh.length) setNotice(fresh[fresh.length - 1]!);
        }
      }
      setSave("saved"); setProblem("");
    } catch (e) {
      // Nothing is dropped: what didn't get through waits, with newer edits on top.
      const merged = { ...answers };
      for (const [k, v] of Object.entries(n.dirty)) merged[k] = { ...merged[k], ...v };
      n.dirty = merged; n.signals = [...signals, ...n.signals];
      setSave("offline");
      if (path === "submit") setProblem(`${(e as Error).message} Your exam isn't submitted yet, and your answers are safe on this phone.`);
    }
    n.sending = false; n.failed = !ok;
    if (!n.ended) unsaved.write(paper.attemptId, n.dirty);
    if (ok && n.again && !n.ended) again.current();
    return ok;
  }, [device, finish, paper.attemptId]);
  useEffect(() => { again.current = () => void send("pulse"); }, [send]);
  const soon = useCallback((ms: number) => { const n = net.current; clearTimeout(n.timer); n.timer = setTimeout(() => void send("pulse"), ms); }, [send]);
  const submit = useCallback(async () => {
    setEnd("submitting");
    const n = net.current; clearTimeout(n.timer);
    for (let i = 0; i < 100 && n.sending; i++) await new Promise((r) => setTimeout(r, 100)); // let a save in progress land first
    if (!(await send("submit")) && !n.ended) setEnd(null);
  }, [send]);

  const active = end === null, watched = paper.monitoring !== "off";
  useEffect(() => {
    soon(0);
    const n = net.current, beat = setInterval(() => {
      const nearEnd = clock.current.deadline - (Date.now() + clock.current.offset) < 120_000;
      if (Date.now() - n.sentAt >= (n.failed || nearEnd ? 10_000 : 30_000)) void send("pulse");
    }, 2500);
    return () => { clearInterval(beat); clearTimeout(n.timer); };
  }, [send, soon]);
  useEffect(() => {
    if (!active) return;
    let retryAt = 0; const spread = Math.random() * 3000; // a whole class runs out of time together
    const t = setInterval(() => {
      const ms = clock.current.deadline - (Date.now() + clock.current.offset);
      setLeft(ms);
      if (ms <= -spread && Date.now() >= retryAt) { retryAt = Date.now() + 4000; void submit(); }
    }, 500);
    return () => clearInterval(t);
  }, [active, submit]);
  useEffect(() => {
    // Only truly leaving the app counts. Control Centre or a notification banner does not.
    let away = 0;
    const sub = AppState.addEventListener("change", (s) => {
      const n = net.current;
      if (n.ended) return;
      if (s === "background" && !away) { away = Date.now(); if (watched) { n.signals.push({ type: "tab_hidden", at: away, durationMs: 0, detail: "" }); leaves.current++; setWarned(leaves.current); } void send("pulse"); }
      else if (s === "active") { if (away && watched) n.signals.push({ type: "returned", at: Date.now(), durationMs: Date.now() - away, detail: "" }); away = 0; soon(300); }
    });
    return () => sub.remove();
  }, [send, soon, watched]);

  const change = (patch: Patch) => {
    const q = questions[index]!, n = net.current;
    if (patch.code !== undefined && watched) { const added = patch.code.length - (q.answerCode ?? q.code ?? "").length; if (added > 150) n.signals.push({ type: "large_insert", at: Date.now(), durationMs: 0, detail: `${added} characters` }); }
    setQuestions((all) => all.map((x, i) => (i === index ? { ...x, selected: patch.selected !== undefined ? patch.selected : x.selected, answerCode: patch.code ?? x.answerCode, marked: patch.marked ?? x.marked } : x)));
    n.dirty[q.id] = { ...n.dirty[q.id], ...patch };
    unsaved.write(paper.attemptId, n.dirty);
    setSave((s) => (s === "offline" ? s : "saving"));
    soon(patch.code !== undefined ? 3000 : 1200);
  };
  const go = (i: number) => { net.current.index = i; setIndex(i); };
  return { questions, index, go, change, save, end, submit, left, notice, dismiss: () => setNotice(null), warned, heard: () => setWarned(0), violations, problem };
}
