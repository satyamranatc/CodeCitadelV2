import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Gate } from "@/components/gate";
import Link from "@/components/link";
import { SignOutForm } from "@/components/sign-out";
import { AcceptInvite } from "@/components/staff-invite";
import { Button, LinkButton } from "@/components/ui";
import { withReturnTo } from "@/lib/nav";
import { roleLabel } from "@/lib/rbac";
import { whoIsThis } from "@/lib/session";
import { maskEmail, OFFER, whyNot } from "@/lib/staff-invite";
import { isOpen, readInvite } from "@/server/staff-invite";

/** What WhatsApp shows under the link. It names nobody, and the address, which is the key, isn't told to any page opened from here. */
export const metadata: Metadata = { title: "You’re invited", description: "Open the invite, sign in and accept.", robots: { index: false }, referrer: "no-referrer" };

/** Where an invite for a teacher or the management leads. Opening it changes nothing: accepting is a button. It lives outside the app, because whoever comes here may have no role yet. */
export default async function StaffInvitePage({ params }: PageProps<"/invite/[code]">) {
  const { code } = await params, [invite, who] = await Promise.all([readInvite(code), whoIsThis()]), me = who.state === "ok" ? who.user : null;
  if (invite?.usedBy && me && String(invite.usedBy) === me.id) redirect("/dashboard");
  if (!invite || !isOpen(invite)) return <Gate title="This invite doesn’t work any more"><p className="mt-3 text-muted">It was used already, taken back, or its time is over. Ask the person who sent it for a new link.</p><LinkButton href={me ? "/dashboard" : "/"} variant="secondary" className="mt-8 self-start">Go to CodeCitadel</LinkButton></Gate>;
  const offer = OFFER[invite.role], leave = <SignOutForm className="mt-8"><Button type="submit" variant="secondary">Sign out</Button></SignOutForm>;
  const page = (children: ReactNode) => <Gate title={offer.heading}><p className="mt-3 text-muted">{invite.byName} at The Prime Step invites you to join {offer.as}. {offer.about}</p>{children}</Gate>;
  if (who.state === "anonymous") return page(<><LinkButton href={withReturnTo("/login", `/invite/${code}`)} className="mt-8 self-start">Sign in to accept</LinkButton><p className="mt-6 text-sm text-muted">{invite.email ? `This invite is for ${maskEmail(invite.email)}. Sign in with that address.` : "You can use the account you have, or make a new one."}</p></>);
  if (!me || (who.state === "ok" && !who.verified)) return page(<><p className="mt-6 rounded-2xl bg-warn-soft px-5 py-4 text-warn">Confirm your email address first. We sent you a link when you signed up. Then sign in again and open this invite once more.</p>{leave}</>);
  const why = whyNot(invite, me);
  if (why) return page(<><p className="mt-6 rounded-2xl bg-warn-soft px-5 py-4 text-warn">{why}</p><p className="mt-4 text-sm text-muted">Signed in as {me.email}</p><div className="flex flex-wrap items-center gap-2">{me.role && me.approved && <LinkButton href="/dashboard" className="mt-8">Go to CodeCitadel</LinkButton>}{leave}</div></>);
  return page(<>
    {me.role && <p className="mt-4 text-muted">Your account changes from {roleLabel(me.role)} to {roleLabel(invite.role)}.</p>}
    <AcceptInvite code={code} />
    <p className="mt-6 text-sm text-muted">Signed in as {me.email}{!me.role && <>. Here to learn? <Link href="/onboarding?as=student" className="font-medium text-brand-strong underline underline-offset-4">Start as a student</Link></>}</p>
  </>);
}
