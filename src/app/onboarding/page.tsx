import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { Button } from "@/components/ui";
import { getUser } from "@/lib/session";
import { safeReturnTo } from "@/lib/nav";
import { startAsStudent } from "@/server/actions/account";

export default async function Onboarding({ searchParams }: PageProps<"/onboarding">) {
  const sp = await searchParams;
  const returnTo = safeReturnTo(typeof sp.returnTo === "string" ? sp.returnTo : null, "");
  const user = await getUser();
  if (!user) redirect("/verify-email");
  if (user.role) redirect(returnTo || "/dashboard");
  return (
    <Gate title={`Welcome, ${user.name.split(" ")[0]}`}>
      <p className="mt-2 text-muted">Join classes, turn in assignments, practise and take exams.</p>
      <form action={startAsStudent} className="mt-8 grid gap-3">
        {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
        <Button type="submit">Start as a student</Button>
      </form>
      <p className="mt-6 text-muted">Are you a teacher here? Don&rsquo;t continue yet. Ask the office to add {user.email}, then reload this page.</p>
    </Gate>
  );
}
