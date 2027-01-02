import { Suspense } from "react";
import { Shell, type MenuNews } from "@/components/shell";
import { TelegramAsk } from "@/components/telegram-ask";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { MENU_COOKIE, readMenu, withReturnTo } from "@/lib/nav";
import { needsName, requirePageUser, type ReadyUser } from "@/lib/session";
import { pushKey } from "@/lib/web-push";
import { unreadInClasses } from "@/server/class-news";
import { unreadCount } from "@/server/community";
import { lettersNews } from "@/server/letters";
import { unreadChats } from "@/server/messages";
import { mustConnect } from "@/server/telegram";
import { unlockOf } from "@/server/unlock";

/** The counts in the menu, and whether practice is open, arrive after the page has begun: nobody waits for them. Without them the menu still works, and locked pages check for themselves. */
const forMenu = (user: ReadyUser): Promise<MenuNews> => Promise.all([unlockOf(user), unreadCount(user.id), unreadChats(user), unreadInClasses(user), lettersNews(user)]).then(([unlock, unread, mail, classes, letters]) => ({ unlock, unread, mail, classes, letters })).catch((e) => { console.error("[menu]", e); return { unlock: null, unread: 0, mail: 0, classes: 0, letters: 0 }; });
/** Asks a student to connect Telegram until they have. It comes after the page, and if it can't be found out, nobody is asked. */
async function AskTelegram({ user }: { user: ReadyUser }) { return (await mustConnect(user).catch((e) => { console.error("[telegram]", e); return false; })) ? <TelegramAsk /> : null; }
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  if (needsName(user)) redirect(withReturnTo("/name", (await headers()).get("x-pathname")));
  const jar = await cookies();
  return <><Shell menu={readMenu(jar.get(MENU_COOKIE)?.value)} news={forMenu(user)} id={user.id} name={user.name} photo={user.photo} role={user.role} pushKey={pushKey()}>{children}</Shell><Suspense><AskTelegram user={user} /></Suspense></>;
}
