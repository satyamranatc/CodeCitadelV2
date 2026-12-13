import { Shell } from "@/components/shell";
import { requirePageUser } from "@/lib/session";
import { unlockOf } from "@/server/unlock";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const unlock = await unlockOf(user);
  return <Shell unlock={unlock} name={user.name} photo={user.photo} role={user.role}>{children}</Shell>;
}
