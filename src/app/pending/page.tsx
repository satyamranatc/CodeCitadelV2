import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Button } from "@/components/ui";
import { getUser } from "@/lib/session";
import { signOut } from "@/server/actions/account";
export default async function Pending() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.approved) redirect("/dashboard");
  return <Gate title="Your teacher account is waiting for approval"><p className="mt-3 text-muted">An admin at The Prime Step needs to approve {user.email}. Reload this page once they have.</p><form action={signOut} className="mt-8"><Button type="submit" variant="secondary">Sign out</Button></form></Gate>;
}
