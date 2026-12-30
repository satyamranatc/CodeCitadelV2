"use client";
import { useState, type ReactNode } from "react";
import { STATUS, type EnquiryKind, type EnquiryView } from "@/lib/enquiries";
import { fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { deleteEnquiry, markEnquiry, saveEnquiry } from "@/server/actions/office";
import { ActionButton, Modal, useAction, useInstant } from "./client";
import { Briefcase, Marker, MessageSquare, Trash2, Users } from "./icons";
import { Badge, Button, buttonClass, cx, Field, Panel } from "./ui";

/** One form writes a new enquiry down and changes an old one. What it asks follows who is asking. */
export function EnquiryEditor({ value, kind: start = "student", trigger }: { value?: EnquiryView; kind?: EnquiryKind; trigger: ReactNode }) {
  const { pending, run } = useAction(), [kind, setKind] = useState<EnquiryKind>(value?.kind ?? start), firm = kind === "company";
  return (
    <Modal title={value ? "Change this enquiry" : "Add an enquiry"} trigger={trigger}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); run(() => saveEnquiry({ ...f, id: value?.id ?? "", kind }), close); }}>
        <div role="group" aria-label="Who is asking?" className="flex rounded-xl bg-sunken p-1">{([["student", "A student", Users], ["company", "A company", Briefcase]] as const).map(([k, label, I]) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={cx("flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg font-medium", k === kind ? "bg-surface text-ink shadow-xs" : "text-muted")}><I aria-hidden className="size-4.5" />{label}</button>)}</div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label={firm ? "Company" : "Class or college"}><input className="field" name="classOrSchool" required maxLength={150} defaultValue={value?.place} /></Field>
          <Field label={firm ? "Person to call" : "Name"}><input className="field" name="name" required maxLength={100} defaultValue={value?.name} /></Field>
          <Field label="Phone number"><input className="field" name="contactNumber" type="tel" required defaultValue={value?.phone} /></Field>
          <Field label="Email (optional)"><input className="field" name="email" type="email" maxLength={200} defaultValue={value?.email} /></Field>
          {firm && <><Field label="Hiring for"><input className="field" name="roles" maxLength={200} defaultValue={value?.roles} placeholder="Python developer, data analyst" /></Field><Field label="Openings (optional)"><input className="field" name="openings" type="number" min={1} max={5000} defaultValue={value?.openings ?? ""} /></Field></>}
        </div>
        <Field label={firm ? "What they need (optional)" : "What they want to learn (optional)"}><textarea className="field" name="message" rows={2} maxLength={500} defaultValue={value?.message} /></Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[10rem_1fr]"><Field label="Status"><select className="field" name="status" defaultValue={value?.status ?? "pending"}>{STATUS.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</select></Field><Field label="Notes from the call"><input className="field" name="adminNotes" maxLength={1000} defaultValue={value?.notes} /></Field></div>
        <div className="flex justify-end gap-2"><Button variant="quiet" onClick={close}>Cancel</Button><Button type="submit" disabled={pending}>{pending ? "Saving" : value ? "Save" : "Add"}</Button></div>
      </form>
    )}</Modal>
  );
}
export function EnquiryCard({ e }: { e: EnquiryView }) {
  const [status, setStatus] = useInstant(e.status, (next) => markEnquiry({ id: e.id, status: next })), firm = e.kind === "company", digits = e.phone.replace(/[^\d+]/g, ""), wa = digits.replace(/^\+/, "");
  const icon = "grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink";
  return (
    <Panel className={cx("p-4 sm:p-5", status === "resolved" && "bg-sunken/40")}>
      <div className="flex items-start gap-3.5">
        <span aria-hidden className={cx("grid size-11 shrink-0 place-items-center rounded-2xl", firm ? "bg-gold-soft text-gold" : "bg-brand-soft text-brand-strong")}>{firm ? <Briefcase className="size-5" /> : <Users className="size-5" />}</span>
        <div className="min-w-0 flex-1 leading-snug"><h3 className="break-words">{firm ? e.place : e.name}</h3><p className="text-sm text-muted">{firm ? `Ask for ${e.name}` : e.place}, <span title={fmtDateTime(e.at)}>{fmtAgo(e.at)}</span>{e.addedBy && `, added by ${e.addedBy}`}</p></div>
        <div className="-mt-1 -mr-2 flex shrink-0"><EnquiryEditor value={e} trigger={<button aria-label={`Change the enquiry from ${e.name}`} className={icon}><Marker className="size-4.5" /></button>} /><ActionButton variant="quiet" size="sm" action={() => deleteEnquiry({ id: e.id })} confirm={{ title: "Delete this enquiry?", body: `${firm ? e.place : e.name} and the notes from the call are removed. This can’t be undone.`, cta: "Delete" }}><Trash2 /><span className="sr-only">Delete the enquiry from {e.name}</span></ActionButton></div>
      </div>
      {(e.roles || e.openings) && <p className="mt-3 flex flex-wrap items-center gap-2">{e.roles && <Badge tone="brand">{e.roles}</Badge>}{e.openings && <Badge>{plural(e.openings, "opening")}</Badge>}</p>}
      {e.message && <p className="prose-text mt-3">{e.message}</p>}
      {e.notes && <p className="mt-3 rounded-xl bg-sunken px-3.5 py-2.5 text-sm"><strong className="font-semibold">Notes:</strong> {e.notes}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={`tel:${digits}`} className={buttonClass("secondary", "sm", "num")}><MessageSquare aria-hidden />{e.phone}</a>
        <a href={`https://wa.me/${wa.length === 10 ? `91${wa}` : wa}`} target="_blank" rel="noopener noreferrer" className={buttonClass("quiet", "sm")}>WhatsApp</a>
        {e.email && <a href={`mailto:${e.email}`} className={buttonClass("quiet", "sm", "max-w-full truncate")}>{e.email}</a>}
        <div role="group" aria-label="Status" className="ml-auto flex rounded-xl bg-sunken p-1 max-sm:ml-0 max-sm:w-full">{STATUS.map(([s, t]) => <button key={s} type="button" aria-pressed={s === status} onClick={() => s !== status && setStatus(s)} className={cx("min-h-9 flex-1 rounded-lg px-3 text-sm font-medium whitespace-nowrap pointer-coarse:min-h-11", s === status ? "bg-surface text-brand-strong shadow-xs" : "text-muted hover:text-ink")}>{t}</button>)}</div>
      </div>
    </Panel>
  );
}
