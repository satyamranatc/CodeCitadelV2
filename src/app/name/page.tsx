import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { FullNameForm } from "@/components/office-forms";
import { safeReturnTo } from "@/lib/nav";
import { needsName, requirePageUser } from "@/lib/session";
export const metadata: Metadata = { title: "Your full name", robots: { index: false } };

/** Where a student lands until their name is a real first and last name. */
export default async function FullName({ searchParams }: PageProps<"/name">) {
  const sp = await searchParams;
  const returnTo = safeReturnTo(typeof sp.returnTo === "string" ? sp.returnTo : null);
  const user = await requirePageUser();
  if (!needsName(user)) redirect(returnTo);
  const words = user.name.split(" ").filter((w) => /^[A-Za-z]+$/.test(w) && w.toLowerCase() !== "new" && w.toLowerCase() !== "student");
  return (
    <Gate title="Your full name">
      <p className="mt-2 text-muted">It goes on your attendance, results and certificates, so write it as it is on your ID.</p>
      <FullNameForm first={words[0] ?? ""} last={words.slice(1).join(" ")} className={user.className} returnTo={returnTo} />
      <p className="mt-6 text-sm text-muted">Signed in as {user.email}</p>
    </Gate>
  );
}
