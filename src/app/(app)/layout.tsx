import { Shell } from "@/components/shell";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { MENU_COOKIE, readMenu, withReturnTo } from "@/lib/nav";
import { needsName, requirePageUser } from "@/lib/session";
import { unreadCount } from "@/server/community";
import { unreadChats } from "@/server/messages";
import { unlockOf } from "@/server/unlock";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  if (needsName(user)) redirect(withReturnTo("/name", (await headers()).get("x-pathname")));
  const [jar, unlock, unread, mail] = await Promise.all([cookies(), unlockOf(user), unreadCount(user.id), unreadChats(user)]);
  return <Shell menu={readMenu(jar.get(MENU_COOKIE)?.value)} unlock={unlock} unread={unread} mail={mail} name={user.name} photo={user.photo} role={user.role}>{children}</Shell>;
}
