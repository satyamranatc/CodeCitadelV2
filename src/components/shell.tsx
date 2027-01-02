"use client";
import { Bulb, Crystal, Globe, Share, Hand, ArrowDown, BarChart3, Briefcase, CalendarClock, BookOpen, ChevronLeft, Code2, ClipboardList, Dumbbell, ExternalLink, Film, HelpCircle, Home, Key, Layers, LogOut, Mail, Megaphone, Menu, Play, MessageCircle, MessageSquare, Mic, Send, Settings, ShieldCheck, TrendUp, Trophy, Users, UsersRound, Video, type Icon } from "./icons";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { Going, stay, useGoing } from "./going";
import Link from "./link";
import { usePathname } from "next/navigation";
import { startTransition, Suspense, use, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import Image from "next/image";
import { isWide, MENU_COOKIE, writeMenu, type MenuChoice } from "@/lib/nav";
import { roleLabel, isLearnerRole, isManagementRole, isStaffRole } from "@/lib/rbac";
import { ANDROID_APP, PRIME_STEP } from "@/lib/site";
import type { Role } from "@/lib/types";
import { BrowserNewsAsk } from "./browser-news";
import { Modal } from "./client";
import { NewsCards } from "./news-cards";
import { ThemeToggle } from "./theme-toggle";
import { lockedName, type Unlock } from "@/lib/unlock";
import { RememberMe } from "./reading";
import { SignOutForm } from "./sign-out";
import { RememberUnlock, UnlockPopup } from "./unlock";
import { Avatar, cx, Wordmark } from "./ui";

type Item = [href: string, label: string, icon: Icon];
const NEWS: Item = ["/news", "Tech news", Globe], ATTEND: Item = ["/attendance", "Attendance", Hand], SHARE: Item = ["/share", "Share with students", Share], DESK: Item = ["/desk", "Student desk", Mail], TELL: Item = ["/desk/announcements", "Announcements", Megaphone], BOX: Item = ["/suggestions", "Suggestion box", Mail];
const HOME: Item = ["/dashboard", "Home", Home], CLASSES: Item = ["/classes", "Classes", Layers], EXAMS: Item = ["/exams", "Exams", ClipboardList], TALK: Item = ["/community", "Community", UsersRound], MAIL: Item = ["/messages", "Messages", MessageCircle], TIMES: Item = ["/timetable", "Timetable", CalendarClock], MEET: Item = ["/meetings", "Meetings", Video], NOTES: Item = ["/notes", "Notes", BookOpen], ROADMAP: Item = ["/roadmap", "Roadmap", TrendUp], COMM: Item = ["/communication", "Communication", Mic], AETHRIA: Item = ["/companion", "Aethria", Crystal], BOARD: Item = ["/leaderboard", "Leaderboard", Trophy], COURSES: Item = ["/learn", "Courses", Play], LECTURES: Item = ["/lectures", "Lectures", Video], IDEAS: Item = ["/projects", "Project ideas", Bulb], PRACTICE: Item = ["/problems", "Practice", Dumbbell], LABS: Item = ["/labs", "Labs", Code2], READING: Item = ["/reading", "Notes", BookOpen], BANK: Item = ["/question-bank", "Question bank", HelpCircle], TRACK: Item = ["/students", "Student progress", BarChart3], CAREER: Item = ["/career", "Career", Briefcase];
/** How an icon moves when it is pointed at or chosen (tricks.css). The others hop. */
const MOVES = new Map<Icon, CSSProperties>(([[UsersRound, "i-beat"], [Crystal, "i-beat"], [Bulb, "i-beat"], [Settings, "i-turn"], [Globe, "i-spin"], [MessageCircle, "i-shake"], [Megaphone, "i-shake"], [Mail, "i-shake"], [Mic, "i-shake"], [Trophy, "i-shake"], [Hand, "i-shake"], [BookOpen, "i-tilt"], [ClipboardList, "i-tilt"], [Dumbbell, "i-tilt"], [Play, "i-go"], [Video, "i-go"], [Share, "i-go"], [Send, "i-go"], [BarChart3, "i-grow"], [TrendUp, "i-grow"], [Code2, "i-open"]] as const).map(([icon, move]) => [icon, { "--move": move, ...(move === "i-grow" && { "--from": "50% 85%" }) } as CSSProperties]));
/** What management hands out, one press away. */
const TO_SHARE: [title: string, items: Item[]] = ["Share with students", [["/share/notes", "Notes", BookOpen], ["/share/courses", "Courses", Play], ["/share/codes", "Class codes", Key]]];
/** The menu follows the job: students learn and practise, teachers teach and follow their students, the admin also runs the institute. */
const NAV: Record<Role, [title: string, items: Item[]][]> = {
  fellowship: [
    ["", [TALK, NEWS, ["/community/groups", "Groups", Users], ["/community/activity", "Activity", Bulb], MAIL]],
    ["Learn", [EXAMS, AETHRIA, COURSES, NOTES, PRACTICE, IDEAS]],
  ],
  tester: [["", [HOME, CLASSES, EXAMS, TALK, NEWS]], ["Learn", [AETHRIA, COURSES, LECTURES, ROADMAP, PRACTICE, COMM, LABS, NOTES, IDEAS, CAREER]], ["Progress", [TIMES, ["/results", "Report card", BarChart3], BOARD]]],
  student: [["", [HOME, CLASSES, EXAMS, TALK, MAIL, NEWS]], ["Learn", [AETHRIA, COURSES, LECTURES, ROADMAP, PRACTICE, COMM, LABS, NOTES, IDEAS, CAREER]], ["Progress", [TIMES, ["/results", "Report card", BarChart3], BOARD]]],
  teacher: [["", [HOME, CLASSES, MEET, TIMES]], ["Students", [TRACK, BOARD, TELL, TALK, MAIL, NEWS]], ["Teaching material", [EXAMS, BANK, LECTURES, COURSES, PRACTICE, LABS, READING, COMM, IDEAS, AETHRIA]]],
  management: [
    ["", [HOME, DESK, MEET, MAIL, NEWS]],
    ["Institute", [["/management/students", "Students", Users], ["/management/teachers", "Teachers", UsersRound], ["/management/classrooms", "Classes", Layers], ATTEND, ["/management/exams", "Exams", ClipboardList]]],
    TO_SHARE,
    ["Numbers", [["/management/performance", "Performance", TrendUp], ["/management/reports", "Reports", BarChart3]]],
  ],
  management_plus: [
    ["", [HOME, DESK, MEET, MAIL, NEWS]],
    ["Institute", [["/management/students", "Students", Users], ["/management/teachers", "Teachers", UsersRound], ["/management/classrooms", "Classes", Layers], ATTEND, ["/management/exams", "Exams", ClipboardList]]],
    TO_SHARE,
    ["Numbers", [["/management/performance", "Performance", TrendUp], ["/management/reports", "Reports", BarChart3]]],
  ],
  admin: [
    ["", [HOME, CLASSES, MEET, TIMES]],
    ["Students", [DESK, TRACK, BOARD, TALK, MAIL, NEWS]],
    ["Teaching & Learning", [EXAMS, BANK, LECTURES, COURSES, ROADMAP, PRACTICE, LABS, READING, COMM, IDEAS, CAREER, AETHRIA]],
    ["Institute", [["/dashboard?view=teachers", "Management", ShieldCheck], ATTEND, SHARE, ["/admin/aethria", "Aethria insights", Crystal], ["/admin/people", "People", Users], ["/admin/subjects", "Subjects", BookOpen], ["/admin/enquiries", "Enquiries", MessageSquare], ["/admin/telegram", "Telegram", Send], ["/admin/youtube", "YouTube", Film], ["/admin/online", "Who is online", Globe], ["/admin/activity", "Activity log", ShieldCheck]]],
  ],
};
/** The four a thumb reaches for on a phone. Everything else is under More. */
const TABS: Record<Role, Item[]> = { fellowship: [TALK, COURSES, PRACTICE, MAIL], tester: [HOME, CLASSES, EXAMS, TALK], student: [HOME, CLASSES, EXAMS, TALK], teacher: [HOME, CLASSES, ["/students", "Students", BarChart3], EXAMS], management: [HOME, ["/management/students", "Students", Users], ["/management/exams", "Exams", ClipboardList], ["/management/performance", "Performance", TrendUp]], management_plus: [HOME, ["/management/students", "Students", Users], ["/management/exams", "Exams", ClipboardList], ["/management/performance", "Performance", TrendUp]], admin: [HOME, CLASSES, ["/students", "Students", BarChart3], EXAMS] };
const active = (path: string, href: string) => path === href || path.startsWith(`${href}/`) || (href === "/learn" && path.startsWith("/course/")) || (href === "/problems" && /^\/(design|javascript|react|data-lab)(\/|$)/.test(path)) || (href === "/career" && (path === "/interview-prep" || path.startsWith("/interview-prep/")));

export interface MenuNews { unlock: Unlock | null; unread: number; mail: number; /** New announcements in their classes. */ classes: number; /** Answers a student hasn't read, or letters the office has to answer. */ letters: number }
type News = Promise<MenuNews>;
/** Shows something the server is still counting, once it arrives. The menu itself never waits for it. */
const Late = ({ news, children }: { news: News; children: (n: MenuNews) => ReactNode }) => <Suspense fallback={null}><Arrived news={news}>{children}</Arrived></Suspense>;
const Arrived = ({ news, children }: { news: News; children: (n: MenuNews) => ReactNode }) => children(use(news));

type Tip = { label: string; top: number } | null;
/** Folded, every icon stays in its row and only the words fade, so nothing jumps up or down. */
function NavList({ role, news, folded = false, onGo, tip }: { role: Role; news: News; folded?: boolean; onGo?: () => void; tip?: (t: Tip) => void }) {
  const here = usePathname(), path = useGoing() || here, id = useId();
  const show = (e: { currentTarget: HTMLElement }, label: string) => { if (!folded) return; const r = e.currentTarget.getBoundingClientRect(); tip?.({ label, top: r.top + r.height / 2 }); };
  return (
    <LayoutGroup id={id}>{[...NAV[role], [isManagementRole(role) ? "Account" : "", [...(isLearnerRole(role) ? [BOX] : []), ["/settings", "Settings", Settings]]] as [string, Item[]]].map(([title, items], n) => (
      <div key={n} className={cx(n > 0 && (title ? "mt-5" : "mt-4"))}>{title && <h2 className="relative mb-1 px-4 text-sm! font-medium! whitespace-nowrap text-muted [font-stretch:100%]"><span className={cx("transition-opacity duration-200", folded && "opacity-0")}>{title}</span><span aria-hidden className={cx("absolute top-1/2 left-1/2 h-px w-6 -translate-x-1/2 bg-line-strong transition-opacity duration-200", !folded && "opacity-0")} /></h2>}<ul className="space-y-0.5" aria-label={title || undefined}>{items.map(([href, label, Icon]) => {
        const on = active(path, href), kind = href === "/community" ? "unread" : href === "/messages" ? "mail" : href === "/classes" ? "classes" : href === "/desk" || href === "/suggestions" ? "letters" : null;
        return (
          <li key={href}><Link href={href} onClick={() => { tip?.(null); onGo?.(); }} onMouseEnter={(e) => show(e, label)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) show(e, label); }} onMouseLeave={() => tip?.(null)} onBlur={() => tip?.(null)} aria-current={on ? "page" : undefined} className={cx("relative isolate flex min-h-11 items-center gap-3 rounded-full px-4 font-medium transition-colors", on ? "text-on-brand" : "text-muted hover:bg-sunken hover:text-ink")}>{on && <m.span layoutId="here" aria-hidden className="absolute inset-0 -z-10 rounded-full bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}<Icon filled={on} style={MOVES.get(Icon)} className="menu-icon size-[1.3rem] shrink-0" /><span className={cx("truncate transition-opacity duration-200", folded && "opacity-0")}>{label}</span>{kind && <Late news={news}>{({ [kind]: count }) => count > 0 && <span aria-label={`${count} unread`} className={cx("num inline-flex", folded ? "absolute top-0.5 right-0.5 scale-90" : "ml-auto", " min-w-5.5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs leading-none font-semibold", on ? "bg-surface text-brand-strong" : "bg-danger text-white")}>{count > 99 ? "99+" : count}</span>}</Late>}</Link></li>
        );
      })}</ul></div>))}
    </LayoutGroup>
  );
}
/** Your name at the end of the menu. A press opens your own profile. */
const Person = ({ id, name, photo, role, onGo }: { id: string; name: string; photo?: string; role: Role; onGo?: () => void }) => (
  <Link href={isManagementRole(role) ? "/settings" : profileOf(id)} onClick={onGo} aria-label={`${name}, ${isManagementRole(role) ? "account settings" : "your profile"}`} title={isManagementRole(role) ? "Account settings" : "Your profile"} className="-m-1.5 flex min-w-0 items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-sunken"><Avatar name={name} photo={photo} className="size-10 text-sm" /><div className="min-w-0 leading-tight"><div className="truncate font-medium">{name}</div><div className="text-sm text-muted">{roleLabel(role)}</div></div></Link>
);
const profileOf = (id: string) => `/community/people/${id}`;
const SignOut = () => <SignOutForm><button className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 font-medium text-muted hover:bg-sunken hover:text-ink"><LogOut className="size-[1.15rem]" aria-hidden />Sign out</button></SignOutForm>;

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
  if (parts[0] === "management" && parts[1] === "students" && parts[2]) return ["/management/students", "Students"];
  if (parts[0] === "management" && parts[1] === "teachers" && parts[2]) return ["/management/teachers", "Teachers"];
  if (parts[0] === "management" && parts[1] === "classrooms" && parts[2]) return ["/management/classrooms", "Classes"];
  if (parts[0] === "management" && parts[1] === "exams" && parts[2]) return ["/management/exams", "Exams"];
  if (parts[0] === "classes" && parts[2] === "classwork" && parts[3]) return [`/classes/${parts[1]}/classwork`, "Classwork"];
  if (parts[0] === "classes" && parts[2] === "labs") return parts[3] ? [`/classes/${parts[1]}/labs`, "Saved programs"] : [`/classes/${parts[1]}/live`, "Live class"];
  if (parts[0] === "classes" && parts[2] === "people" && parts[3]) return [`/classes/${parts[1]}/people`, "People"];
  if (parts[0] === "classes" && parts[1]) return ["/classes", "Classes"];
  if (parts[0] === "question-bank" && parts[1]) return ["/question-bank", "Question bank"];
  if (parts[0] === "exams" && parts[1] && parts[1] !== "lectures") return ["/exams", "Exams"];
  if (parts[0] === "problems" && parts[1] === "battle" && parts[2]) return ["/problems/battle", "Battle"];
  if (parts[0] === "problems" && parts[1] === "dsa" && parts[2]) return ["/problems/dsa", "DSA"];
  if (parts[0] === "problems" && parts[1]) return ["/problems", "Practice"];
  if (parts[0] === "data-lab" && parts[2]) return [`/data-lab/${parts[1]}`, parts[1] === "sql" ? "SQL" : "Python Libraries"];
  if (parts[0] === "data-lab" && parts[1]) return ["/data-lab", "Data labs"];
  if (parts[0] === "data-lab") return ["/problems", "Practice"];
  if (parts[0] === "design" && parts[1]) return ["/design", "Design practice"];
  if (parts[0] === "javascript" || parts[0] === "react") return parts[1] ? [`/${parts[0]}`, parts[0] === "react" ? "React" : "JavaScript"] : ["/problems", "Practice"];
  if (parts[0] === "projects" && parts[1]) return ["/projects", "Project ideas"];
  if (parts[0] === "learn" && parts[2]) return [`/learn/${parts[1]}`, "Course"];
  if (parts[0] === "course" && parts[1] === "vscode") return ["/course/editors", "Code editors"];
  if ((parts[0] === "learn" || parts[0] === "course") && parts[1]) return ["/learn", "Courses"];
  if (parts[0] === "labs" && parts[1]) return ["/labs", "Labs"];
  if (parts[0] === "career" && parts[1]) return ["/career", "Career"];
  if (parts[0] === "interview-prep" && parts[1]) return ["/interview-prep", "Interview prep"];
  // Management has it in its own menu, and Career is about your own resume.
  if (parts[0] === "interview-prep") return isManagementRole(role) ? null : ["/career", "Career"];
  if (parts[0] === "community" && parts[1]) return ["/community", "Community"];
  if (parts[0] === "messages" && parts[1]) return ["/messages", "Messages"];
  if (parts[0] === "certificates") return ["/students", "Student progress"];
  if (parts[0] === "attempts") return isLearnerRole(role) ? ["/results", "Report card"] : ["/exams", "Exams"];
  if (parts[0] === "desk" && parts[2]) return parts[1] === "inbox" ? ["/desk/inbox", "Inbox"] : ["/desk/announcements", "Announcements"];
  if (parts[0] === "suggestions" && parts[1]) return ["/suggestions", "Suggestion box"];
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
          : <Link href="/" aria-label="CodeCitadel landing page" className="flex min-h-11 items-center px-2"><Wordmark className="h-4.5" /></Link>}
        <ThemeToggle className="size-11!" />
      </div>
    </header>
  );
}

function TabBar({ role, news, me, name, photo }: { role: Role; news: News; me: string; name: string; photo?: string }) {
  const here = usePathname(), path = useGoing() || here, id = useId();
  const tabs = TABS[role], inTabs = tabs.some(([href]) => active(path, href)) || path.startsWith("/attempts");
  const cell = "relative isolate flex min-h-15 w-full flex-col items-center justify-center gap-0.5 text-[0.8125rem] font-medium transition-transform active:scale-95";
  const pill = <m.span layoutId="tab-here" aria-hidden className="absolute top-1.5 -z-10 h-8 w-14 rounded-full bg-brand-soft" transition={{ type: "spring", stiffness: 500, damping: 38 }} />;
  return (
    <LayoutGroup id={id}>
      <m.nav data-shell layoutRoot className={cx("fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden", "grid-cols-5")} aria-label="Main">
        {tabs.map(([href, label, Icon]) => {
          const on = active(path, href) || (path.startsWith("/attempts") && href === "/exams"), kind = href === "/community" ? "unread" : href === "/classes" ? "classes" : null;
          return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cx(cell, on ? "text-brand-strong" : "text-muted")}>{on && pill}<span className="relative"><Icon key={String(on)} filled={on} style={MOVES.get(Icon)} className={cx("menu-icon my-1 size-5.5", on && "chosen")} />{kind && <Late news={news}>{({ [kind]: count }) => count > 0 && <span aria-label={`${count} unread`} className="num absolute -top-0.5 -right-2.5 inline-flex min-w-4.5 items-center justify-center rounded-full bg-danger px-1 py-0.5 text-[0.65rem] leading-none font-semibold text-white">{count > 99 ? "99+" : count}</span>}</Late>}</span>{label}</Link>;
        })}
        <Modal title="Menu" trigger={<button className={cx(cell, inTabs ? "text-muted" : "text-brand-strong")}>{!inTabs && pill}<span className="relative"><Menu className="my-1 size-5.5" aria-hidden /><Late news={news}>{({ mail, letters }) => mail + letters > 0 && <span role="img" aria-label="Something new" className="absolute top-0.5 -right-1 size-2.5 rounded-full border-2 border-surface bg-danger" />}</Late></span>More</button>}>
          {(close) => <><NavList role={role} news={news} onGo={close} /><a href={PRIME_STEP} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-muted"><ExternalLink className="size-[1.15rem]" aria-hidden />The Prime Step website</a><div className="mt-4 border-t border-line pt-4"><div className="mb-2 px-2"><Person id={me} name={name} photo={photo} role={role} onGo={close} /></div><SignOut /></div></>}
        </Modal>
      </m.nav>
    </LayoutGroup>
  );
}

/** The menu on a wide screen. It folds to icons by itself on pages that need the room, and the arrow on its edge overrules that. */
function SideMenu({ folded, onFold, role, news, id, name, photo }: { folded: boolean; onFold: () => void; role: Role; news: News; id: string; name: string; photo?: string }) {
  const here = usePathname(), list = useRef<HTMLElement>(null), [tip, setTip] = useState<Tip>(null), words = cx("transition-opacity duration-200", folded && "pointer-events-none opacity-0");
  // A short window hides the end of the menu, so the page you are on is brought into view.
  useEffect(() => {
    const nav = list.current, on = nav?.querySelector("[aria-current=page]"); if (!nav || !on) return;
    const box = nav.getBoundingClientRect(), row = on.getBoundingClientRect();
    if (row.top < box.top) nav.scrollTop -= box.top - row.top + 12; else if (row.bottom > box.bottom) nav.scrollTop += row.bottom - box.bottom + 12;
  }, [here, folded]);
  return (
    <aside data-shell className={cx("sticky top-3 z-20 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col rounded-3xl border border-line bg-surface py-4 transition-[padding] duration-300 ease-out lg:flex print:hidden", folded ? "px-2.5" : "px-4")}>
      <button onClick={() => { setTip(null); onFold(); }} aria-expanded={!folded} aria-controls="side-menu" aria-label={folded ? "Open the menu" : "Fold the menu"} title={folded ? "Open the menu" : "Fold the menu"} className="absolute top-8 -right-3.5 z-10 grid size-7 place-items-center rounded-full border border-line-strong bg-surface text-muted shadow-sm transition-colors before:absolute before:-inset-2 hover:border-brand hover:text-brand-strong"><ChevronLeft className={cx("size-4 transition-transform duration-300", folded && "rotate-180")} aria-hidden /></button>
      <Link href="/" aria-label="CodeCitadel landing page" className="relative mb-5 flex min-h-11 items-center overflow-hidden px-4 pt-2"><span className={words}><Wordmark /></span><Image src="/icon.svg" alt="" width={32} height={32} unoptimized className={cx("absolute left-1/2 size-8 -translate-x-1/2 transition-[opacity,scale] duration-300", !folded && "scale-75 opacity-0")} /></Link>
      <m.nav ref={list} id="side-menu" layoutRoot onScroll={() => setTip(null)} className="-mx-1 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1 [scrollbar-width:none]" aria-label="Main"><NavList role={role} news={news} folded={folded} tip={setTip} /></m.nav>
      {role !== "admin" && !isManagementRole(role) && !folded && <GetApp />}
      <div className={cx("mt-4 flex items-center border-t border-line pt-4", folded ? "flex-col gap-1" : "gap-0.5 pl-1")}>
        {folded ? <Link href={profileOf(id)} aria-label={`${name}, your profile`} title="Your profile" className="order-last mt-1 rounded-full"><Avatar name={name} photo={photo} className="size-10 text-sm" /></Link> : <div className="min-w-0 flex-1"><Person id={id} name={name} photo={photo} role={role} /></div>}
        <ThemeToggle className="shrink-0 rounded-full!" /><SignOutForm><button aria-label="Sign out" title="Sign out" className="grid size-10 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><LogOut className="size-5" /></button></SignOutForm>
      </div>
      {folded && tip && <span aria-hidden style={{ top: tip.top }} className="pointer-events-none fixed left-25 z-40 -translate-y-1/2 animate-[fade_120ms_ease-out] rounded-lg bg-ink px-3 py-1.5 text-sm font-medium whitespace-nowrap text-bg shadow-lg">{tip.label}</span>}
    </aside>
  );
}

/** A teacher's coding problem opens in Labs by its id, and homework is never locked. */
const isWork = (path: string) => /^\/labs\/[a-f\d]{24}$/.test(path);
/** Whether the practice tools are open right now, kept where every press on a link can look. */
function Lock({ unlock, shutRef, tool, close }: { unlock: Unlock | null; shutRef: RefObject<boolean>; tool: string | null; close: () => void }) {
  useEffect(() => { shutRef.current = unlock?.open === false; }, [shutRef, unlock]);
  return <><RememberUnlock unlock={unlock} />{unlock?.open === false && <UnlockPopup unlock={unlock} tool={tool} close={close} />}</>;
}
export function Shell({ id, name, photo, role, menu, news: counted, pushKey, children }: { /** What this browser needs before it may show notifications. */ pushKey: string | null; /** How this person left the menu. */ menu: MenuChoice; news: News; id: string; name: string; photo?: string; role: Role; children: React.ReactNode }) {
  const [tool, setTool] = useState<string | null>(null), shutRef = useRef(false);
  const here = usePathname(), wide = isWide(useGoing() || here), [choice, setChoice] = useState(menu), folded = wide ? choice.wide : choice.rest;
  const fold = () => { const next = { ...choice, [wide ? "wide" : "rest"]: !folded }; setChoice(next); document.cookie = `${MENU_COOKIE}=${writeMenu(next)}; path=/; max-age=31536000; samesite=lax`; };
  // What an open page hears also moves the numbers in the menu, until the server counts again.
  const [newer, setNewer] = useState<{ of: News; news: News } | null>(null), news = newer?.of === counted ? newer.news : counted;
  // What the server sends isn't a whole promise: its own then() gives nothing back, so it is wrapped first.
  const arrived = useCallback(async (now: Partial<Pick<MenuNews, "unread" | "mail" | "classes">>) => {
    const old = await Promise.resolve(news), next = { ...old, ...now };
    if (next.unread !== old.unread || next.mail !== old.mail || next.classes !== old.classes) startTransition(() => setNewer({ of: counted, news: Promise.resolve(next) }));
  }, [counted, news]);
  // One listener for every link on every page, so nothing new has to remember to ask.
  const stopLocked = (e: MouseEvent) => {
    const a = shutRef.current && (e.target as Element).closest?.("a"), to = a ? new URL(a.href, location.href) : null, name = to?.origin === location.origin && !isWork(to.pathname) ? lockedName(to.pathname) : null;
    if (name) { e.preventDefault(); e.stopPropagation(); stay(); setTool(name); }
  };
  return (
    <div onClickCapture={stopLocked} className={cx("app min-h-dvh transition-[grid-template-columns] duration-300 ease-out lg:grid print:block!", folded ? "lg:grid-cols-[5.5rem_minmax(0,1fr)]" : "lg:grid-cols-[17rem_minmax(0,1fr)]")}>
      <Going /><RememberMe staff={isStaffRole(role)} /><NewsCards me={id} onNews={arrived} />{pushKey && <BrowserNewsAsk user={id} pushKey={pushKey} />}<Late news={news}>{({ unlock }) => <Lock unlock={unlock} shutRef={shutRef} tool={tool} close={() => setTool(null)} />}</Late>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
      <SideMenu folded={folded} onFold={fold} role={role} news={news} id={id} name={name} photo={photo} />
      <div className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <AppBar role={role} />
        <main id="main" className={cx(isWide(here) ? "max-w-[86rem]" : "max-w-6xl", "mx-auto px-4 py-6 sm:px-8 sm:py-9 has-data-workspace:max-w-none has-data-workspace:py-4 lg:has-data-workspace:px-5")}>{children}</main>
      </div>
      <TabBar role={role} news={news} me={id} name={name} photo={photo} />
    </div>
  );
}
