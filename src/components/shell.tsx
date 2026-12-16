"use client";
import { Bulb, ArrowDown, Award, BarChart3, Briefcase, CalendarClock, BookOpen, ChevronLeft, Code2, ClipboardList, Dumbbell, ExternalLink, HelpCircle, Home, Layers, LogOut, Menu, MessageCircle, MessageSquare, Mic, Settings, TrendUp, Trophy, Users, UsersRound, type Icon } from "./icons";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { Going, stay, useGoing } from "./going";
import Link from "./link";
import { usePathname } from "next/navigation";
import { useId, useState, type MouseEvent } from "react";
import Image from "next/image";
import { ANDROID_APP, PRIME_STEP } from "@/lib/site";
import type { Role } from "@/lib/types";
import { signOut } from "@/server/actions/account";
import { Modal, ThemeToggle } from "./client";
import { lockedName, type Unlock } from "@/lib/unlock";
import { forgetMe, RememberMe } from "./reading";
import { forgetUnlock, RememberUnlock, UnlockPopup } from "./unlock";
import { Avatar, cx, Wordmark } from "./ui";

type Item = [href: string, label: string, icon: Icon];
const HOME: Item = ["/dashboard", "Home", Home], CLASSES: Item = ["/classes", "Classes", Layers], EXAMS: Item = ["/exams", "Exams", ClipboardList], TALK: Item = ["/community", "Community", UsersRound], MAIL: Item = ["/messages", "Messages", MessageCircle], TIMES: Item = ["/timetable", "Timetable", CalendarClock], NOTES: Item = ["/notes", "Notes", BookOpen], ROADMAP: Item = ["/roadmap", "Roadmap", TrendUp], COMM: Item = ["/communication", "Communication", Mic], BOARD: Item = ["/leaderboard", "Leaderboard", Trophy], IDEAS: Item = ["/projects", "Project ideas", Bulb], BANK: Item = ["/question-bank", "Question bank", HelpCircle], TRACK: Item = ["/students", "Student progress", BarChart3], AWARDS: Item = ["/certificates", "Certificates", Award];
/** The menu follows the job: students learn and practise, teachers teach and follow their students, the admin also runs the institute. */
const NAV: Record<Role, [title: string, items: Item[]][]> = {
  student: [["", [HOME, CLASSES, EXAMS, TALK, MAIL]], ["Learn", [ROADMAP, ["/problems", "Practice", Dumbbell], COMM, ["/labs", "Labs", Code2], NOTES, IDEAS, ["/career", "Career", Briefcase]]], ["Progress", [TIMES, ["/results", "Report card", BarChart3], BOARD]]],
  teacher: [["", [HOME, CLASSES, TIMES]], ["Students", [TRACK, BOARD, TALK, MAIL, AWARDS]], ["Teaching material", [EXAMS, BANK, NOTES, ROADMAP, COMM, IDEAS]]],
  admin: [["", [HOME, CLASSES, TIMES]], ["Students", [TRACK, BOARD, TALK, MAIL, AWARDS]], ["Teaching material", [EXAMS, BANK, NOTES, ROADMAP, COMM, IDEAS]], ["Institute", [["/admin/people", "People", Users], ["/admin/subjects", "Subjects", BookOpen], ["/admin/enquiries", "Enquiries", MessageSquare]]]],
};
/** The four a thumb reaches for on a phone. Everything else is under More. */
const TABS: Record<Role, Item[]> = { student: [HOME, CLASSES, EXAMS, TALK], teacher: [HOME, CLASSES, ["/students", "Students", BarChart3], EXAMS], admin: [HOME, CLASSES, ["/students", "Students", BarChart3], EXAMS] };
const active = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

function NavList({ role, unread, mail, onGo }: { role: Role; unread: number; mail: number; onGo?: () => void }) {
  const here = usePathname(), path = useGoing() || here, id = useId();
  return (
    <LayoutGroup id={id}>{[...NAV[role], ["", [["/settings", "Settings", Settings]]] as [string, Item[]]].map(([title, items], n) => (
      <div key={n} className={cx(n > 0 && (title ? "mt-5" : "mt-4"))}>{title && <h2 className="mb-1 px-4 text-sm! font-medium! text-muted [font-stretch:100%]">{title}</h2>}<ul className="space-y-0.5" aria-label={title || undefined}>{items.map(([href, label, Icon]) => {
        const on = active(path, href), count = href === "/community" ? unread : href === "/messages" ? mail : 0;
        return (
          <li key={href}><Link href={href} onClick={onGo} aria-current={on ? "page" : undefined} className={cx("relative isolate flex min-h-11 items-center gap-3 rounded-full px-4 font-medium transition-colors", on ? "text-on-brand" : "text-muted hover:bg-sunken hover:text-ink")}>{on && <m.span layoutId="here" aria-hidden className="absolute inset-0 -z-10 rounded-full bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}<Icon filled={on} className="size-[1.3rem]" /><span className="truncate">{label}</span>{count > 0 && <span aria-label={`${count} unread`} className={cx("num ml-auto inline-flex min-w-5.5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold leading-none", on ? "bg-surface text-brand-strong" : "bg-danger text-white")}>{count > 99 ? "99+" : count}</span>}</Link></li>
        );
      })}</ul></div>))}
    </LayoutGroup>
  );
}
const Person = ({ name, photo, role }: { name: string; photo?: string; role: Role }) => (
  <div className="flex min-w-0 items-center gap-3"><Avatar name={name} photo={photo} className="size-10 text-sm" /><div className="min-w-0 leading-tight"><div className="truncate font-medium">{name}</div><div className="text-sm text-muted capitalize">{role}</div></div></div>
);
const forget = () => { forgetUnlock(); forgetMe(); };
const SignOut = () => <form action={signOut} onSubmit={forget}><button className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-medium text-muted hover:bg-sunken hover:text-ink"><LogOut className="size-[1.15rem]" aria-hidden />Sign out</button></form>;

/** The phone app, with its real home screen looking over the edge. Left out where a short window needs the room for the menu. */
const GetApp = () => (
  <a href={ANDROID_APP} className="group relative mt-4 block h-33 shrink-0 overflow-hidden rounded-2xl bg-[#4338ca] text-white [@media(max-height:52rem)]:hidden">
    <span className="absolute bottom-4 left-4 w-24 leading-tight"><span className="mb-3 grid size-9 place-items-center rounded-full bg-white text-[#4338ca] transition-transform duration-200 group-hover:translate-y-0.5"><ArrowDown className="size-4.5" /></span><span className="block font-semibold">Get the Android app</span></span>
    <Image src="/phone-android.webp" alt="" width={520} height={1081} sizes="96px" className="absolute top-4 right-3 h-auto w-24 rotate-6 transition-transform duration-300 ease-out group-hover:-translate-y-2 group-hover:rotate-3" />
  </a>
);

/** Where "back" goes on a phone: the list this page was opened from. Main pages have none. */
function parentOf(path: string, role: Role): [href: string, label: string] | null {
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "classes" && parts[2] === "classwork" && parts[3]) return [`/classes/${parts[1]}/classwork`, "Classwork"];
  if (parts[0] === "classes" && parts[2] === "labs") return parts[3] ? [`/classes/${parts[1]}/labs`, "Saved programs"] : [`/classes/${parts[1]}/live`, "Live class"];
  if (parts[0] === "classes" && parts[2] === "people" && parts[3]) return [`/classes/${parts[1]}/people`, "People"];
  if (parts[0] === "classes" && parts[1]) return ["/classes", "Classes"];
  if (parts[0] === "exams" && parts[1]) return ["/exams", "Exams"];
  if (parts[0] === "problems" && parts[1]) return ["/problems", "Practice"];
  if (parts[0] === "data-lab" && parts[2]) return [`/data-lab/${parts[1]}`, parts[1] === "sql" ? "SQL" : "Python Libraries"];
  if (parts[0] === "data-lab" && parts[1]) return ["/data-lab", "Data labs"];
  if (parts[0] === "data-lab") return ["/problems", "Practice"];
  if (parts[0] === "design" && parts[1]) return ["/design", "Design practice"];
  if (parts[0] === "projects" && parts[1]) return ["/projects", "Project ideas"];
  if (parts[0] === "labs" && parts[1]) return ["/labs", "Labs"];
  if (parts[0] === "career" && parts[1]) return ["/career", "Career"];
  if (parts[0] === "community" && parts[1]) return ["/community", "Community"];
  if (parts[0] === "messages" && parts[1]) return ["/messages", "Messages"];
  if (parts[0] === "attempts") return role === "student" ? ["/results", "Report card"] : ["/exams", "Exams"];
  if (parts[0] === "admin" && parts[2]) return ["/admin/subjects", "Subjects"];
  return null;
}

function AppBar({ role }: { role: Role }) {
  const path = usePathname(), back = parentOf(path, role);
  return (
    <header data-shell className="sticky top-0 z-30 border-b border-line bg-surface pt-[env(safe-area-inset-top)] lg:hidden print:hidden">
      <div className="flex h-14 items-center justify-between px-2">
        {back
          ? <Link href={back[0]} className="flex min-h-11 items-center gap-0.5 rounded-lg pr-3 font-medium text-brand-strong active:bg-brand-soft"><ChevronLeft className="size-6" aria-hidden /><span className="sr-only">Back to </span>{back[1]}</Link>
          : <Link href="/dashboard" aria-label="CodeCitadel home" className="flex min-h-11 items-center px-2"><Wordmark className="h-4.5" /></Link>}
        <ThemeToggle className="size-11!" />
      </div>
    </header>
  );
}

function TabBar({ role, unread, mail, name, photo }: { role: Role; unread: number; mail: number; name: string; photo?: string }) {
  const here = usePathname(), path = useGoing() || here, id = useId();
  const tabs = TABS[role], inTabs = tabs.some(([href]) => active(path, href)) || path.startsWith("/attempts");
  const cell = "relative isolate flex min-h-15 w-full flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-medium transition-transform active:scale-95";
  const pill = <m.span layoutId="tab-here" aria-hidden className="absolute top-1.5 -z-10 h-8 w-14 rounded-full bg-brand-soft" transition={{ type: "spring", stiffness: 500, damping: 38 }} />;
  return (
    <LayoutGroup id={id}>
      <m.nav data-shell layoutRoot className={cx("fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden", "grid-cols-5")} aria-label="Main">
        {tabs.map(([href, label, Icon]) => {
          const on = active(path, href) || (path.startsWith("/attempts") && href === "/exams"), count = href === "/community" ? unread : 0;
          return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cx(cell, on ? "text-brand-strong" : "text-muted")}>{on && pill}<span className="relative"><Icon key={String(on)} filled={on} className={cx("my-1 size-5.5", on && "animate-[nudge_320ms_ease-out]")} />{count > 0 && <span aria-label={`${count} unread`} className="num absolute -top-0.5 -right-2.5 inline-flex min-w-4.5 items-center justify-center rounded-full bg-danger px-1 py-0.5 text-[0.65rem] leading-none font-semibold text-white">{count > 99 ? "99+" : count}</span>}</span>{label}</Link>;
        })}
        <Modal title="Menu" trigger={<button className={cx(cell, inTabs ? "text-muted" : "text-brand-strong")}>{!inTabs && pill}<span className="relative"><Menu className="my-1 size-5.5" aria-hidden />{mail > 0 && <span role="img" aria-label="New messages" className="absolute top-0.5 -right-1 size-2.5 rounded-full border-2 border-surface bg-danger" />}</span>More</button>}>
          {(close) => <><NavList role={role} unread={unread} mail={mail} onGo={close} /><a href={PRIME_STEP} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-muted"><ExternalLink className="size-[1.15rem]" aria-hidden />The Prime Step website</a><div className="mt-4 border-t border-line pt-4"><div className="mb-2 px-2"><Person name={name} photo={photo} role={role} /></div><SignOut /></div></>}
        </Modal>
      </m.nav>
    </LayoutGroup>
  );
}

/** A teacher's coding problem opens in Labs by its id, and homework is never locked. */
const isWork = (path: string) => /^\/labs\/[a-f\d]{24}$/.test(path);
export function Shell({ name, photo, role, unlock, unread = 0, mail = 0, children }: { unlock: Unlock | null; unread?: number; mail?: number; name: string; photo?: string; role: Role; children: React.ReactNode }) {
  const [tool, setTool] = useState<string | null>(null), shut = unlock?.open === false;
  // One listener for every link on every page, so nothing new has to remember to ask.
  const stopLocked = (e: MouseEvent) => {
    const a = shut && (e.target as Element).closest?.("a"), to = a ? new URL(a.href, location.href) : null, name = to?.origin === location.origin && !isWork(to.pathname) ? lockedName(to.pathname) : null;
    if (name) { e.preventDefault(); e.stopPropagation(); stay(); setTool(name); }
  };
  return (
    <div onClickCapture={stopLocked} className="app min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] print:block!">
      <Going /><RememberMe /><RememberUnlock unlock={unlock} />{shut && <UnlockPopup unlock={unlock} tool={tool} close={() => setTool(null)} />}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
      <aside data-shell className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col rounded-3xl border border-line bg-surface p-4 lg:flex print:hidden">
        <Link href="/dashboard" className="mb-5 inline-flex min-h-11 items-center px-4 pt-2"><Wordmark /></Link>
        <m.nav layoutRoot className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 [scrollbar-width:none]" aria-label="Main"><NavList role={role} unread={unread} mail={mail} /></m.nav>
        {role !== "admin" && <GetApp />}
        <div className="mt-4 flex items-center gap-0.5 border-t border-line pt-4 pl-1"><div className="min-w-0 flex-1"><Person name={name} photo={photo} role={role} /></div><ThemeToggle className="shrink-0 rounded-full!" /><form action={signOut} onSubmit={forget}><button aria-label="Sign out" title="Sign out" className="grid size-10 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><LogOut className="size-5" /></button></form></div>
      </aside>
      <div className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <AppBar role={role} />
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-9 has-data-workspace:max-w-none has-data-workspace:py-4 lg:has-data-workspace:px-5">{children}</main>
      </div>
      <TabBar role={role} unread={unread} mail={mail} name={name} photo={photo} />
    </div>
  );
}
