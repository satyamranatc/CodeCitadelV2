import { Shell } from "@/components/shell";
import { redirect } from "next/navigation";
import { needsName, requirePageUser } from "@/lib/session";
import { unreadCount } from "@/server/community";
import { unreadChats } from "@/server/messages";
import { unlockOf } from "@/server/unlock";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  if (needsName(user)) redirect("/name");
  const [unlock, unread, mail] = await Promise.all([unlockOf(user), unreadCount(user.id), unreadChats(user)]);
  return <Shell unlock={unlock} unread={unread} mail={mail} name={user.name} photo={user.photo} role={user.role}>{children}</Shell>;
}
