import { redirect } from "next/navigation";
import { Gate } from "@/components/gate";
import { cx } from "@/components/ui";
import { getUser } from "@/lib/session";
import { chooseRole } from "@/server/actions/account";

const ROLES = [["student", "Student", "Join classes, turn in assignments and take exams."], ["teacher", "Teacher", "Run classes and exams. The institute approves your account first."]] as const;
export default async function Onboarding({ searchParams }: PageProps<"/onboarding">) {
  const user = await getUser();
  if (!user) redirect("/verify-email");
  if (user.role) redirect("/dashboard");
  const { as } = await searchParams;
  return (
    <Gate title={`Welcome, ${user.name.split(" ")[0]}`}>
      <p className="mt-2 text-muted">Choose how you&rsquo;ll use CodeCitadel. You can&rsquo;t change this later yourself.</p>
      <form action={chooseRole} className="mt-8 grid gap-3">
        {ROLES.map(([role, label, body]) => <button key={role} name="role" value={role} className={cx("rounded-xl border bg-surface p-5 text-left transition-colors hover:border-brand hover:bg-brand-soft", as === role ? "border-brand" : "border-line-strong")}><span className="text-lg font-semibold">{label}</span><span className="mt-1 block text-muted">{body}</span></button>)}
      </form>
    </Gate>
  );
}
