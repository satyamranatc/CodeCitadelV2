import type { Metadata } from "next";
import { ProfileForm } from "@/components/office-forms";
import { Facts, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/session";
export const metadata: Metadata = { title: "Settings" };
export default async function Settings() {
  const u = await requirePageUser();
  return <div className="max-w-lg"><PageHeader title="Settings" /><ProfileForm name={u.name} className={u.className} student={u.role === "student"} /><div className="mt-10 border-t border-line pt-7"><Facts items={[["Email", u.email], ["Account", <span key="r" className="capitalize">{u.role}</span>], ...(u.rollNumber ? [["Roll number", u.rollNumber] as [string, string]] : [])]} /><p className="mt-4 text-sm text-muted">To change your email or account type, ask The Prime Step.</p></div></div>;
}
