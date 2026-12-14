import type { Metadata } from "next";
import { ProfileForm } from "@/components/office-forms";
import { hidePhoto, signOutApps } from "@/server/actions/account";
import { ActionButton } from "@/components/client";
import { SheetKey } from "@/components/sheet-key";
import { Avatar, buttonClass, Facts, PageHeader, Panel } from "@/components/ui";
import { ownsSheet } from "@/lib/sheet-owner";
import { ANDROID_APP } from "@/lib/site";
import { requirePageUser } from "@/lib/session";
export const metadata: Metadata = { title: "Settings" };
export default async function Settings() {
  const u = await requirePageUser();
  return (
    <div className="max-w-2xl"><PageHeader title="Settings" />
      <Panel className="overflow-hidden"><div className="flex items-center gap-5 border-b border-line p-5 sm:p-7"><Avatar name={u.name} photo={u.photo} className="size-18 text-2xl" /><div className="min-w-0"><h2 className="truncate">{u.name}</h2><p className="truncate text-muted">{u.email}</p></div></div><div className="p-5 sm:p-7"><ProfileForm name={u.name} className={u.className} student={u.role === "student"} /></div></Panel>
      <Panel className="mt-5 p-5 sm:p-7"><Facts items={[["Account", <span key="r" className="capitalize">{u.role}</span>], ...(u.rollNumber ? [["Roll number", u.rollNumber] as [string, string]] : [])]} /><p className="mt-4 text-sm text-muted">To change your email or account type, ask The Prime Step.</p></Panel>
      {(u.photo || u.photoHidden) && <Panel className="mt-5 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7"><div className="max-w-[46ch]"><h2 className="text-lg!">Your photo</h2><p className="mt-1 text-muted">{u.photoHidden ? "Hidden. Everyone sees your initials." : "It comes from your Google account. Everyone signed in to CodeCitadel can see it."}</p></div><ActionButton variant="secondary" action={hidePhoto.bind(null, { hide: !u.photoHidden })}>{u.photoHidden ? "Show my photo" : "Hide my photo"}</ActionButton></Panel>}
      <Panel className="mt-5 p-5 sm:p-7"><h2 className="text-lg!">Phone app</h2><p className="mt-1 mb-4 text-muted">Classes, exams and Community on Android. Download it, open the file, and sign in with this account.</p><a href={ANDROID_APP} className={buttonClass("primary")}>Download for Android</a><p className="mt-6 mb-4 border-t border-line pt-5 text-muted">Lost your phone, or signed in on someone else&rsquo;s? This signs you out of the app everywhere.</p><ActionButton variant="secondary" action={signOutApps}>Sign out of the app</ActionButton></Panel>
      {ownsSheet(u) && <Panel className="mt-5 p-5 sm:p-7"><h2 className="text-lg!">Attendance Sheet</h2><p className="mt-1 mb-4 text-muted">A key lets your own attendance app import the classes you teach and the names in them. It can&rsquo;t change anything here. Making a new key ends the old one.</p><SheetKey /></Panel>}
    </div>
  );
}
