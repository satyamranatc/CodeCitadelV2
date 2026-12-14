import { Shell } from "@/components/shell";
import { redirect } from "next/navigation";
import { needsName, requirePageUser } from "@/lib/session";
import { unlockOf } from "@/server/unlock";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  if (needsName(user)) redirect("/name");
  const unlock = await unlockOf(user);
  return <Shell unlock={unlock} name={user.name} photo={user.photo} role={user.role}>{children}</Shell>;
}
