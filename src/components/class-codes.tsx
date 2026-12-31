"use client";
import { useState } from "react";
import { toast } from "sonner";
import { plural } from "@/lib/format";
import type { ClassCode } from "@/server/share";
import { Check, Copy } from "./icons";
import { Choose, Find, Found } from "./management/filters";
import { ShareLink } from "./share-links";
import { Avatar, cx, Empty } from "./ui";

/** The code itself is the button: one press copies it. */
function CodeButton({ code, name }: { code: string; name: string }) {
  const [done, setDone] = useState(false), Icon = done ? Check : Copy;
  const copy = async () => { try { await navigator.clipboard.writeText(code); setDone(true); toast.success(`Code of ${name} copied`); setTimeout(() => setDone(false), 1500); } catch { toast.error(`Copy it by hand: ${code}`); } };
  return <button type="button" onClick={copy} aria-label={`Copy the code of ${name}, ${[...code].join(" ")}`} className="flex min-h-13 min-w-0 flex-1 items-center justify-between gap-3 rounded-xl bg-brand-soft px-4 text-brand-strong transition-[background-color,scale] hover:bg-brand-pale active:scale-[0.98]"><span className="num truncate text-xl font-semibold tracking-[0.14em]">{code}</span><span className="flex shrink-0 items-center gap-1.5 text-sm font-medium"><Icon className="size-4.5" />{done ? "Copied" : "Copy"}</span></button>;
}

/** Every open class with its code. The teachers are faces to press, because that is how the office asks: "Kavita's class". */
export function ClassCodes({ classes }: { classes: ClassCode[] }) {
  const [teacher, setTeacher] = useState(""), [subject, setSubject] = useState(""), [words, setWords] = useState(""), q = words.trim().toLowerCase();
  const teachers = [...Map.groupBy(classes, (c) => c.teacherId)].map(([id, own]) => ({ id, name: own[0]!.teacher, photo: own[0]!.photo, n: own.length })), subjects = [...new Set(classes.map((c) => c.subject).filter(Boolean))].sort().map((s) => ({ id: s, name: s }));
  const found = classes.filter((c) => (!teacher || c.teacherId === teacher) && (!subject || c.subject === subject) && (!q || q.split(/\s+/).every((w) => `${c.name} ${c.section} ${c.subject} ${c.teacher} ${c.code}`.toLowerCase().includes(w))));
  const face = (on: boolean) => cx("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border pr-4 font-medium whitespace-nowrap transition-colors", on ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-ink hover:border-line-strong hover:bg-sunken");
  if (!classes.length) return <Empty title="No classes yet">Each class gets a code by itself. It shows up here once the class is made.</Empty>;
  return (
    <>
      {teachers.length > 1 && <div role="group" aria-label="Teacher" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <button type="button" aria-pressed={!teacher} onClick={() => setTeacher("")} className={cx(face(!teacher), "pl-4")}>Everyone</button>
        {teachers.map((t) => <button key={t.id} type="button" aria-pressed={teacher === t.id} onClick={() => setTeacher(teacher === t.id ? "" : t.id)} className={cx(face(teacher === t.id), "pl-1.5")}><Avatar name={t.name} photo={t.photo} className="size-8 text-xs" />{t.name}<span className={cx("num text-sm", teacher === t.id ? "opacity-80" : "text-muted")}>{t.n}</span></button>)}
      </div>}
      <div className={cx("grid grid-cols-1 gap-2", subjects.length > 1 && "sm:grid-cols-[minmax(0,1fr)_16rem]")}><Find value={words} onChange={setWords} label="Find a class" hint="Class, teacher or code" />{subjects.length > 1 && <Choose label="Subject" value={subject} onChange={setSubject} options={subjects} all="All subjects" />}</div>
      <Found n={found.length} of={classes.length} what={classes.length === 1 ? "class" : "classes"} clear={teacher || subject || q ? () => { setTeacher(""); setSubject(""); setWords(""); } : undefined} />
      {found.length ? <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{found.map((c) => (
        <li key={c.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-start gap-3"><Avatar name={c.teacher} photo={c.photo} className="size-10 text-sm" /><div className="min-w-0 leading-snug"><h2 className="text-base! break-words">{c.name}</h2><p className="text-sm text-muted">{[c.teacher, c.subject !== c.name && c.subject, c.section, plural(c.students, "student")].filter(Boolean).join(", ")}</p></div></div>
          <div className="flex items-center gap-1"><CodeButton code={c.code} name={c.name} /><ShareLink href={`/join/${encodeURIComponent(c.code)}`} title={`join ${c.name}`} /></div>
        </li>))}</ul> : <Empty title="No class found">Try part of the name, or clear the filters.</Empty>}
    </>
  );
}
