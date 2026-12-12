import type { Metadata } from "next";
import { ProfileForm } from "@/components/office-forms";
import { Avatar, Facts, PageHeader, Panel } from "@/components/ui";
import { requirePageUser } from "@/lib/session";
export const metadata: Metadata = { title: "Settings" };
export default async function Settings() {
  const u = await requirePageUser();
  return (
    <div className="max-w-2xl"><PageHeader title="Settings" />
      <Panel className="overflow-hidden"><div className="flex items-center gap-5 border-b border-line p-5 sm:p-7"><Avatar name={u.name} className="size-18 text-2xl" /><div className="min-w-0"><h2 className="truncate">{u.name}</h2><p className="truncate text-muted">{u.email}</p></div></div><div className="p-5 sm:p-7"><ProfileForm name={u.name} className={u.className} student={u.role === "student"} /></div></Panel>
      <Panel className="mt-5 p-5 sm:p-7"><Facts items={[["Account", <span key="r" className="capitalize">{u.role}</span>], ...(u.rollNumber ? [["Roll number", u.rollNumber] as [string, string]] : [])]} /><p className="mt-4 text-sm text-muted">To change your email or account type, ask The Prime Step.</p></Panel>
    </div>
  );
}
