import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Button } from "@/components/ui";
import { getUser } from "@/lib/session";
import { safeReturnTo } from "@/lib/nav";
import { startAsStudent } from "@/server/actions/account";
import { waitingInvite } from "@/server/staff-invite";

export default async function Onboarding({ searchParams }: PageProps<"/onboarding">) {
  const sp = await searchParams;
  const returnTo = safeReturnTo(typeof sp.returnTo === "string" ? sp.returnTo : null, "");
  const user = await getUser();
  if (!user) redirect("/verify-email");
  if (user.role) redirect(returnTo || "/dashboard");
  // Whoever was invited to teach must not be made a student on the way: with the link they go back to it, and without it their address is enough to find it.
  if (returnTo.startsWith("/invite/")) redirect(returnTo);
  const invite = sp.as !== "student" && (await waitingInvite(user.email));
  if (invite) redirect(invite);
  return (
    <Gate title={`Welcome, ${user.name.split(" ")[0]}`}>
      <p className="mt-2 text-muted">Join classes, turn in assignments, practise and take exams.</p>
      <form action={startAsStudent} className="mt-8 grid gap-3">
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        <Button type="submit">Start as a student</Button>
      </form>
      <p className="mt-6 text-muted">Are you a teacher here? Don&rsquo;t continue yet. Open your invite link again. No link? Ask the office to add {user.email}, then reload this page.</p>
    </Gate>
  );
}
