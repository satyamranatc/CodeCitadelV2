"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FILE_MB, JOBS } from "@/lib/career";
import { BookOpen, Upload } from "./icons";
import { Button, cx, Field, Panel } from "./ui";

export const JobField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => <Field label="Job you want"><input className="field" list="jobs" required maxLength={80} placeholder="e.g. Frontend developer" value={value} onChange={(e) => onChange(e.target.value)} /><datalist id="jobs">{JOBS.map((j) => <option key={j} value={j} />)}</datalist></Field>;

export function ResumeForm({ lastRole }: { lastRole: string }) {
  const router = useRouter(), input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null), [role, setRole] = useState(lastRole), [job, setJob] = useState(""), [over, setOver] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const pick = (f: File | undefined) => {
    if (!f) return;
    const wrong = !/\.(pdf|docx)$/i.test(f.name) ? "Choose a PDF or a Word file (.docx)." : f.size > FILE_MB * 1024 * 1024 ? `Choose a file smaller than ${FILE_MB} MB.` : "";
    setError(wrong); setFile(wrong ? null : f);
  };
  const send = async () => {
    if (!file) return setError("Choose your resume first.");
    setBusy(true); setError("");
    const body = new FormData(); body.set("file", file); body.set("role", role); body.set("job", job);
    const r = await fetch("/api/career/resumes", { method: "POST", body }).catch(() => null), data = (await r?.json().catch(() => null)) as { id?: string; message?: string } | null;
    if (r?.ok && data?.id) return router.push(`/career/resume/${data.id}`);
    setBusy(false); setError(data?.message ?? "Couldn't reach the server. Check your connection and try again.");
  };
  return (
    <Panel className="p-5 sm:p-7"><form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void send(); }}>
      <div>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
          className={cx("flex min-h-44 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 text-center transition-colors", over || file ? "border-brand bg-brand-soft" : "border-line-strong/50 hover:border-brand hover:bg-sunken")}>
          <span className="mb-3 grid size-12 place-items-center rounded-full bg-brand text-on-brand">{file ? <BookOpen className="size-6" aria-hidden /> : <Upload className="size-6" aria-hidden />}</span>
          {file ? <><span className="max-w-full truncate font-semibold">{file.name}</span><span className="text-sm text-muted">{Math.max(1, Math.round(file.size / 1024))} KB. Choose a different file</span></> : <><span className="font-semibold">Choose your resume, or drop it here</span><span className="text-sm text-muted">PDF or Word (.docx), up to {FILE_MB} MB</span></>}
        </button>
        <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-label="Resume file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <JobField value={role} onChange={setRole} />
      <Field label="Job description (optional)" hint="Paste it from the job post to see how well you match."><textarea className="field" rows={5} maxLength={8000} value={job} onChange={(e) => setJob(e.target.value)} /></Field>
      {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3"><Button type="submit" disabled={busy || !role.trim()}>{busy ? "Reading your resume" : "Check my resume"}</Button>{busy && <p role="status" className="text-muted">This usually takes 10 to 30 seconds. Keep this page open.</p>}</div>
      <p className="text-sm text-muted">Your file isn&rsquo;t kept. We save its text and the report for you only, and you can delete both. An AI service (Groq) reads the text with your email and phone number taken out.</p>
    </form></Panel>
  );
}
