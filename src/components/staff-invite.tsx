"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LASTS_DAYS, whatsappUrl, type InviteRole, type InviteView } from "@/lib/staff-invite";
import { acceptStaffInvite, emailStaffInvite, inviteStaff, withdrawStaffInvite } from "@/server/actions/staff-invite";
import { ActionButton, CopyButton, Modal, useAction } from "./client";
import { Button, buttonClass, Field } from "./ui";

const ROLES: [InviteRole, string, string][] = [["teacher", "Teacher", "Runs classes and exams, and sees their own students."], ["management", "Management", "Sees every teacher and class, and shares with students."], ["management_plus", "ManagementPlus", "Extended management role with elevated institute oversight."]];

/** The three ways to send one invite. */
function Send({ invite, canEmail }: { invite: InviteView; canEmail: boolean }) {
  return (
    <><CopyButton text={invite.url} label="Copy link" />
      <a href={whatsappUrl(invite)} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>WhatsApp</a>
      {canEmail && invite.email && <ActionButton size="sm" variant="secondary" action={emailStaffInvite.bind(null, { id: invite.id })}>Send email</ActionButton>}</>
  );
}
/** One form for both, and then the link to send. */
export function InviteStaff({ canEmail }: { canEmail: boolean }) {
  const { pending, run } = useAction(), [open, setOpen] = useState(false), [made, setMade] = useState<InviteView | null>(null);
  return (
    <Modal title={made ? "The invite is ready" : "Invite a teacher or management"} open={open} onOpenChange={(o) => { setOpen(o); if (o) setMade(null); }} trigger={<Button>Invite by link</Button>}>
      {made ? <div className="space-y-5">
        <p className="text-muted">{made.email ? <>Only <span className="break-all text-ink">{made.email}</span> can use this link.</> : "The first person who opens this link and accepts gets the account, so send it to nobody else."} It works once, until {made.until}.</p>
        <input readOnly className="field text-sm" aria-label="Invite link" value={made.url} onFocus={(e) => e.currentTarget.select()} />
        <div className="flex flex-wrap gap-2"><Send invite={made} canEmail={canEmail} /></div>
        <p className="text-sm text-muted">You find it again on this page, under Open invites.</p>
      </div> : <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => inviteStaff({ role: f.get("role"), email: f.get("email"), name: f.get("name") }), (d) => { if (d) setMade(d); }); }}>
        <fieldset><legend className="mb-2 font-medium">Invite them as</legend><div className="space-y-2">{ROLES.map(([id, label, about]) => <label key={id} className="flex cursor-pointer gap-3 rounded-xl border border-line px-4 py-3 transition-colors has-checked:border-brand has-checked:bg-brand-soft"><input type="radio" name="role" value={id} defaultChecked={id === "teacher"} className="mt-1 size-4.5 shrink-0 accent-brand" /><span className="leading-snug"><span className="block font-medium">{label}</span><span className="block text-sm text-muted">{about}</span></span></label>)}</div></fieldset>
        <Field label="Their email (optional)" hint="With an email, only that person can use the link, and you can also send it by email."><input className="field" type="email" name="email" maxLength={200} autoComplete="off" placeholder="name@gmail.com" /></Field>
        <Field label="Their name (optional)"><input className="field" name="name" maxLength={60} autoComplete="off" /></Field>
        <Button type="submit" disabled={pending}>{pending ? "Making the link" : "Make the link"}</Button>
        <p className="text-sm text-muted">The link works once, for {LASTS_DAYS} days.</p>
      </form>}
    </Modal>
  );
}
/** An invite nobody has used yet, on the People page. */
export function OpenInvite({ invite, canEmail }: { invite: InviteView; canEmail: boolean }) {
  return (
    <><Send invite={invite} canEmail={canEmail} />
      <ActionButton size="sm" variant="danger" action={withdrawStaffInvite.bind(null, { id: invite.id })} confirm={{ title: "Take this invite back?", cta: "Take it back", body: "The link stops working at once. You can make a new one at any time." }}>Take back</ActionButton></>
  );
}
export function AcceptInvite({ code }: { code: string }) {
  const { pending, run } = useAction(), router = useRouter();
  return <Button className="mt-8 self-start" disabled={pending} onClick={() => run(() => acceptStaffInvite({ code }), () => { router.replace("/dashboard"); router.refresh(); })}>{pending ? "One moment" : "Accept the invite"}</Button>;
}
