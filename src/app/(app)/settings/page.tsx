import type { Metadata } from "next";
import { PhotoPicker, ProfileForm } from "@/components/office-forms";
import { askDeletion, hidePhoto, keepAccount, signOutApps, toggleEmailNotifications } from "@/server/actions/account";
import { disconnectTelegram } from "@/server/actions/telegram";
import { ActionButton } from "@/components/client";
import { BrowserNews } from "@/components/browser-news";
import { CallChoice } from "@/components/call-choice";
import { CallNumber as CallPanel } from "@/components/call-number";
import { RoleBadge } from "@/components/role-badge";
import { SheetKey } from "@/components/sheet-key";
import { RoadArt } from "@/components/roadmap-art";
import { buttonClass, Facts, PageHeader, Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { callsReady } from "@/lib/fast2sms";
import { CallNumber, DeletionRequest, Member, TelegramLink } from "@/lib/models";
import { connectUrl, telegramReady } from "@/lib/telegram";
import { DELETE_WITHIN } from "@/server/erase";
import Link from "@/components/link";
import { ownsSheet } from "@/lib/sheet-owner";
import { ANDROID_APP, MAC_APP, WINDOWS_APP } from "@/lib/site";
import { isManagementRole, isStaffRole } from "@/lib/rbac";
import { pushKey } from "@/lib/web-push";
import { requirePageUser } from "@/lib/session";
import type { CallNumberDoc, DeletionRequestDoc, MemberDoc } from "@/lib/types";
export const metadata: Metadata = { title: "Settings" };
export default async function Settings() {
  const u = await requirePageUser(), staff = isStaffRole(u.role), key = pushKey();
  await connectDb();
  const telegram = telegramReady(), calls = callsReady() && !staff, [member, leaving, linked, call] = await Promise.all([Member.findById(u.id).select("bio link emailMuted call").lean<MemberDoc>(), DeletionRequest.findById(u.id).lean<DeletionRequestDoc>(), telegram ? TelegramLink.exists({ _id: u.id }) : null, calls ? CallNumber.findById(u.id).lean<CallNumberDoc>() : null]);
  return (
    <div className="max-w-2xl"><PageHeader title="Settings" art={<RoadArt name="gear" />} />
      <Panel className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-5 border-b border-line p-5 sm:p-7"><PhotoPicker name={u.name} photo={u.photo} /><div className="min-w-0 flex-1 basis-56"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate">{u.name}</h2><RoleBadge role={u.role} size="sm" /></div><p className="truncate text-muted">{u.email}</p></div></div><div className="p-5 sm:p-7"><ProfileForm name={u.name} className={u.className} bio={member?.bio ?? ""} link={member?.link ?? ""} student={u.role === "student"} /></div></Panel>
      <Panel className="mt-5 p-5 sm:p-7"><Facts items={[["Account", <RoleBadge key="r" role={u.role} size="sm" />], .../* Every account gets a number, but only a learner has a use for it. */(u.rollNumber && !staff ? [["Roll number", u.rollNumber] as [string, string]] : [])]} />{u.role !== "admin" && <p className="mt-4 text-sm text-muted">To change your email or account type, ask {staff ? "the admin" : "The Prime Step"}.</p>}</Panel>
      {staff && <Panel className="mt-5 p-5 sm:p-7"><h2 className="text-lg!">What should Aethria call you?</h2><p className="mt-1 mb-4 text-muted">She says it when she greets you or tells you a joke. She never guesses it from your name.</p><CallChoice name={u.name} call={member?.call ?? null} /></Panel>}
      {(u.photo || u.photoHidden) && <Panel className="mt-5 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7"><div className="max-w-[46ch]"><h2 className="text-lg!">Photo visibility</h2><p className="mt-1 text-muted">{u.photoHidden ? "Hidden. Everyone sees your initials." : "Everyone signed in to CodeCitadel can see your profile photo."}</p></div><ActionButton variant="secondary" action={hidePhoto.bind(null, { hide: !u.photoHidden })}>{u.photoHidden ? "Show my photo" : "Hide my photo"}</ActionButton></Panel>}
      {/* Of the staff, only the Architect is emailed anything that can be turned off. */(!staff || u.role === "admin") && <Panel className="mt-5 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7"><div className="max-w-[46ch]"><h2 className="text-lg!">Emails</h2><p className="mt-1 text-muted">{member?.emailMuted ? "Off. Everything still shows up here on CodeCitadel." : staff ? "On. Only when somebody replies to you in Community. What the phone app already told you isn't emailed again." : "On. Only for marks, results, exams, class timings and a teacher's post. What the phone app already told you isn't emailed again."}</p></div><ActionButton variant="secondary" action={toggleEmailNotifications.bind(null, { muted: !member?.emailMuted })}>{member?.emailMuted ? "Turn emails on" : "Turn emails off"}</ActionButton></Panel>}
      {key && <BrowserNews user={u.id} pushKey={key} />}
      {telegram && <Panel id="telegram" className="mt-5 flex scroll-mt-24 flex-wrap items-center justify-between gap-4 p-5 sm:p-7"><div className="max-w-[46ch]"><h2 className="text-lg!">Telegram</h2><p className="mt-1 text-muted">{linked ? "Connected. Changes to your class timings and news from The Prime Step reach you on Telegram." : "Hear about your class timings and news from The Prime Step on Telegram. Press Connect, then Start in the chat that opens."}</p></div>{linked ? <ActionButton variant="secondary" action={disconnectTelegram}>Disconnect</ActionButton> : <a href={connectUrl(u.id)} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>Connect Telegram</a>}</Panel>}
      {calls && <CallPanel key={call?.number ?? ""} number={call?.number ?? ""} bot={telegram ? connectUrl(u.id) : ""} />}
      <Panel className="mt-5 p-5 sm:p-7"><h2 className="text-lg!">CodeCitadel app</h2><p className="mt-1 mb-4 text-muted">{isManagementRole(u.role) ? "Attendance, student progress and Community" : "Classes, exams and Community"} on your phone or computer. Download it, open the file, and sign in with this account. If Windows says it doesn&rsquo;t know the app, choose More info, then Run anyway. If a Mac says it can&rsquo;t check the app, open System Settings, Privacy &amp; Security, and choose Open Anyway.</p><div className="flex flex-wrap gap-3"><a href={ANDROID_APP} className={buttonClass("primary")}>Download for Android</a><a href={WINDOWS_APP} className={buttonClass("secondary")}>Download for Windows</a><a href={MAC_APP} className={buttonClass("secondary")}>Download for Mac</a></div><p className="mt-6 mb-4 border-t border-line pt-5 text-muted">Lost your phone, or signed in on someone else&rsquo;s? This signs you out of the app everywhere.</p><ActionButton variant="secondary" action={signOutApps}>Sign out of the app</ActionButton></Panel>
      {ownsSheet(u) && <Panel className="mt-5 p-5 sm:p-7"><h2 className="text-lg!">Attendance Sheet</h2><p className="mt-1 mb-4 text-muted">A key lets your own attendance app bring in the classes you teach, the names in them and their attendance, for your Google Sheet. Only The Architect can make one. It can&rsquo;t change anything here, and a new key ends the old one.</p><SheetKey /></Panel>}
      {u.role !== "admin" && <Panel id="delete" className="mt-5 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7"><div className="max-w-[46ch]"><h2 className="text-lg!">{leaving ? "Your account is being deleted" : "Delete your account"}</h2><p className="mt-1 text-muted">{leaving ? `You asked on ${fmtDate(leaving.at)}. It will be gone within ${DELETE_WITHIN} days of that. Until then you can still change your mind.` : staff ? "Your posts and messages are deleted for good, and you can't sign in any more." : "Your classes, answers, marks, posts and messages are deleted for good."} <Link href="/delete-account" className="font-medium text-brand-strong underline underline-offset-4">What is deleted</Link></p></div>
        {leaving ? <ActionButton variant="secondary" action={keepAccount.bind(null)}>Keep my account</ActionButton> : <ActionButton variant="danger" action={askDeletion.bind(null)} confirm={{ title: "Delete your account?", cta: "Delete my account", body: `The office deletes it within ${DELETE_WITHIN} days, and after that nobody can bring it back. Save anything you want to keep first.` }}>Delete account</ActionButton>}</Panel>}
    </div>
  );
}
