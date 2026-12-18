import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Button } from "@/components/ui";
import { safeReturnTo } from "@/lib/nav";
import { getUser } from "@/lib/session";
import { signOut } from "@/server/actions/account";
export default async function Pending({ searchParams }: PageProps<"/pending">) {
  const { returnTo } = await searchParams;
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.approved) redirect(safeReturnTo(typeof returnTo === "string" ? returnTo : null));
  return <Gate title="Your teacher account isn't open yet"><p className="mt-3 text-muted">The Prime Step needs to open {user.email}. If you were just added, sign out, confirm this email address, and sign in again. Otherwise ask the office.</p><form action={signOut} className="mt-8"><Button type="submit" variant="secondary">Sign out</Button></form></Gate>;
}
