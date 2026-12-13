"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { FOCUS, LANGS, LENGTHS, LEVELS, VOICES, type Focus, type Lang, type Level, type Voice } from "@/lib/career";
import { Volume } from "./icons";
import Link from "./link";
import { JobField } from "./resume-form";
import { Button, cx, Field, Panel } from "./ui";

const Pick = ({ name, on, choose, disabled, children, className }: { name: string; on: boolean; choose: () => void; disabled?: boolean; children: ReactNode; className?: string }) => (
  <label className={cx("flex min-h-13 items-center rounded-xl border px-4 py-2.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand", on ? "border-brand bg-brand-soft ring-1 ring-brand" : "border-line", disabled ? "opacity-55" : "cursor-pointer hover:border-brand", className)}><input type="radio" name={name} className="sr-only" checked={on} disabled={disabled} onChange={choose} /><span className="min-w-0 flex-1">{children}</span></label>
);
const Group = ({ title, children, className }: { title: string; children: ReactNode; className: string }) => <fieldset><legend className="mb-2 font-medium">{title}</legend><div className={cx("grid gap-2", className)}>{children}</div></fieldset>;

export function InterviewSetup({ resumes, chosen }: { resumes: { id: string; file: string; role: string }[]; chosen: string }) {
  const router = useRouter(), sample = useRef<HTMLAudioElement>(null), first = resumes.find((r) => r.id === chosen) ?? resumes[0];
  const [resume, setResume] = useState(first?.id ?? ""), [role, setRole] = useState(first?.role ?? ""), [focus, setFocus] = useState<Focus>("mixed"), [level, setLevel] = useState<Level>("easy"), [lang, setLang] = useState<Lang>("english"), [length, setLength] = useState<number>(8), [voice, setVoice] = useState<Voice>("skylar"), [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    const r = await fetch("/api/career/interviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role, focus, level, lang, length, voice, resume }) }).catch(() => null), data = (await r?.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (r?.ok && data?.id) return router.push(`/interview/${data.id}`);
    setBusy(false); toast.error(data?.message ?? "Couldn't reach the server. Check your connection and try again.");
  };
  const listen = (v: Voice) => { const a = sample.current!; a.src = `/api/career/voice?who=${v}&lang=${lang}`; a.play().catch(() => toast.error("That voice isn’t available right now. Your browser will read the questions instead.")); };
  return (
    <Panel className="p-5 sm:p-7"><form className="space-y-7" onSubmit={(e) => { e.preventDefault(); void start(); }}>
      <audio ref={sample} preload="none" className="hidden" />
      {resumes.length > 0 ? <Field label="Resume"><select className="field" value={resume} onChange={(e) => { setResume(e.target.value); const r = resumes.find((x) => x.id === e.target.value); if (r) setRole(r.role); else if (focus === "resume") setFocus("mixed"); }}>{resumes.map((r) => <option key={r.id} value={r.id}>{r.file} ({r.role})</option>)}<option value="">Don&rsquo;t use a resume</option></select></Field>
        : <p className="rounded-xl bg-brand-soft px-4 py-3">Questions about your own projects need your resume. <Link href="/career/resume" className="font-medium text-brand-strong underline">Add it first</Link>, or go ahead without it.</p>}
      <JobField value={role} onChange={setRole} />
      <Group title="Kind of interview" className="sm:grid-cols-2">{(Object.keys(FOCUS) as Focus[]).map((k) => <Pick key={k} name="focus" on={focus === k} disabled={k === "resume" && !resume} choose={() => setFocus(k)}><span className="block font-semibold">{FOCUS[k].name}</span><span className="block text-sm text-muted">{k === "resume" && !resume ? "Needs a resume" : FOCUS[k].about}</span></Pick>)}</Group>
      <Group title="Level" className="grid-cols-1 sm:grid-cols-3">{(Object.keys(LEVELS) as Level[]).map((k) => <Pick key={k} name="level" on={level === k} choose={() => setLevel(k)}><span className="block leading-tight font-medium">{LEVELS[k].name}</span><span className="block text-sm text-muted">{LEVELS[k].about}</span></Pick>)}</Group>
      <Group title="Language" className="grid-cols-2">{(Object.keys(LANGS) as Lang[]).map((k) => <Pick key={k} name="lang" on={lang === k} choose={() => { setLang(k); if (k === "hinglish" && !VOICES[voice].hindi) setVoice("kavita"); }}><span className="block leading-tight font-medium">{LANGS[k].name}</span><span className="block text-sm text-muted">{LANGS[k].about}</span></Pick>)}</Group>
      <Group title="Length" className="grid-cols-3">{LENGTHS.map((n) => <Pick key={n} name="length" on={length === n} choose={() => setLength(n)}><span className="block leading-tight font-medium">{n} questions</span><span className="block text-sm text-muted">{n * 2} min or so</span></Pick>)}</Group>
      <Group title="Interviewer’s voice" className="sm:grid-cols-3">{(Object.keys(VOICES) as Voice[]).filter((k) => lang === "english" || VOICES[k].hindi).map((k) => <div key={k} className="relative"><Pick name="voice" on={voice === k} choose={() => setVoice(k)} className="pr-14"><span className="block leading-tight font-medium">{VOICES[k].name}</span><span className="block text-sm text-muted">{VOICES[k].about}</span></Pick><button type="button" onClick={() => listen(k)} className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-brand-strong hover:bg-brand-pale"><Volume className="size-5" aria-hidden /><span className="sr-only">Hear {VOICES[k].name}</span></button></div>)}</Group>
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" disabled={busy || !role.trim()}>{busy ? "Getting your interviewer ready" : "Go to the interview room"}</Button><p className="text-sm text-muted">It talks with you, hands-free. You check your camera and microphone next.</p></div>
    </form></Panel>
  );
}
