"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fmtDay, toLocalInput } from "@/lib/format";
import { meetingWords, type MeetingView } from "@/lib/meeting";
import { deleteMeeting, saveMeeting, startMeeting } from "@/server/actions/meetings";
import { ActionButton, CopyButton, Modal, useAction } from "./client";
import { Badge, Button, buttonClass, Check, cx, DateTile, Field, LinkButton, List, LiveDot } from "./ui";

/** `hosts` is who may run it, for management. A teacher's own form has none. */
interface Form { hosts: { id: string; name: string }[] | null; me: string; canBeLarge: boolean }
type Shown = MeetingView & { when: string; /** Its time has passed. */ over: boolean };

/** The link, and the two ways it usually goes out. */
const Share = ({ title, url, when }: { title: string; url: string; when: string }) => (
  <><CopyButton text={url} label="Copy link" />
    <a href={`https://wa.me/?text=${encodeURIComponent(meetingWords({ title, url }, when))}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>WhatsApp</a></>
);
function Fields({ hosts, me, canBeLarge, value }: Form & { value?: MeetingView }) {
  return (
    <>
      <Field label="What is it about?"><input name="title" required autoFocus={!value} maxLength={100} defaultValue={value?.title} autoComplete="off" className="field" placeholder="Free Python demo class" /></Field>
      {hosts && <Field label="Who runs it?" hint="They get a notification, and can start it from their Meetings page."><select name="teacherId" defaultValue={value?.teacherId ?? me} className="field">{hosts.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>}
      <Field label="When? (optional)" hint="India time. Without one, it can be started at any time. The link works for the next time too."><input name="at" type="datetime-local" defaultValue={toLocalInput(value?.at)} className="field" /></Field>
      {canBeLarge && <Check name="large" defaultChecked={value?.large} label="More than 40 people may come" hint="Then the video goes through our video service, and not straight from the teacher’s internet." />}
    </>
  );
}
const read = (f: FormData) => ({ title: String(f.get("title") ?? ""), at: String(f.get("at") ?? ""), large: f.has("large"), ...(f.has("teacherId") && { teacherId: String(f.get("teacherId")) }) });

export function NewMeeting(form: Form) {
  const { pending, run } = useAction(), [open, setOpen] = useState(false), [made, setMade] = useState<{ url: string; title: string } | null>(null);
  return (
    <Modal title={made ? "The meeting is ready" : "New meeting"} open={open} onOpenChange={(o) => { setOpen(o); if (o) setMade(null); }} trigger={<Button>New meeting</Button>}>
      {made ? <div className="space-y-5">
        <p className="text-muted">Anybody with this link can join <strong className="font-medium text-ink">{made.title}</strong>. They need no account, only a name. The link never changes, so you can use it again and again.</p>
        <input readOnly className="field text-sm" aria-label="Meeting link" value={made.url} onFocus={(e) => e.currentTarget.select()} />
        <div className="flex flex-wrap gap-2"><Share title={made.title} url={made.url} when="" /></div>
      </div> : <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const d = read(new FormData(e.currentTarget)); run(() => saveMeeting(d), (r) => { if (r) setMade({ url: r.url, title: d.title }); }); }}>
        <Fields {...form} /><Button type="submit" disabled={pending}>{pending ? "Making the link" : "Make the link"}</Button>
      </form>}
    </Modal>
  );
}
function EditMeeting({ value, ...form }: Form & { value: MeetingView }) {
  const { pending, run } = useAction();
  return (
    <Modal title="Change the meeting" trigger={<Button size="sm" variant="quiet">Change</Button>}>{(close) => (
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const d = read(new FormData(e.currentTarget)); run(() => saveMeeting({ id: value.id, ...d }), close); }}>
        <Fields {...form} value={value} /><p className="text-sm text-muted">The link stays the same.</p><Button type="submit" disabled={pending}>Save</Button>
      </form>
    )}</Modal>
  );
}
function Start({ id }: { id: string }) {
  const { pending, run } = useAction(), router = useRouter();
  return <Button size="sm" disabled={pending} onClick={() => run(() => startMeeting({ id }), () => router.push(`/live/${id}`))}>{pending ? "Starting" : "Start"}</Button>;
}

export function MeetingList({ meetings, ...form }: Form & { meetings: Shown[] }) {
  return (
    <List>{meetings.map((m) => (
      <li key={m.id} className="flex flex-col gap-3 border-t border-line px-4 py-4 first:border-0 sm:px-5 xl:flex-row xl:items-center xl:gap-6">
        <div className={cx("flex min-w-0 flex-1 items-center gap-4", m.over && !m.live && "opacity-70")}>
          <DateTile date={m.at} tone={m.live ? "danger" : m.at && !m.over ? "brand" : "plain"} />
          <div className="min-w-0"><h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-base!"><span className="break-words">{m.title}</span>{m.live && <Badge tone="danger"><LiveDot />Live</Badge>}</h2>
            <p className="text-sm text-muted">{[m.when || "Any time", m.teacherId !== form.me && `with ${m.teacher}`, m.last && `last held ${fmtDay(m.last)}`].filter(Boolean).join(", ")}</p>
            <p className="mt-0.5 truncate text-sm text-muted select-all">{m.url.replace(/^https?:\/\//, "")}</p></div>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-xl:sm:pl-16">
          {m.mine && (m.live ? <LinkButton size="sm" href={`/live/${m.id}`}>Go in</LinkButton> : <Start id={m.id} />)}
          <Share title={m.title} url={m.url} when={m.over ? "" : m.when} />
          {m.mine && <><EditMeeting {...form} value={m} />
            <ActionButton size="sm" variant="quiet" action={deleteMeeting.bind(null, { id: m.id })} confirm={{ title: "Delete this meeting?", cta: "Delete", body: `${m.live ? "It is live now and ends for everybody. " : ""}Its link stops working for good. To hold it again later, just keep it.` }}>Delete</ActionButton></>}
        </div>
      </li>
    ))}</List>
  );
}
