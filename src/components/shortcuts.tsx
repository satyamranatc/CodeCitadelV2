import type { Role } from "@/lib/types";
import { BookOpen, Briefcase, CalendarClock, ClipboardList, Code2, Dumbbell, Hand, HelpCircle, MessageCircle, MessageSquare, Play, Send, TrendUp, Trophy, Users, UsersRound, Video, type Icon } from "./icons";
import Link from "./link";
import { Panel } from "./ui";

type Shortcut = [href: string, name: string, icon: Icon];
const TIMES: Shortcut = ["/timetable", "Timetable", CalendarClock], MAIL: Shortcut = ["/messages", "Messages", MessageCircle], LABS: Shortcut = ["/labs", "Labs", Code2], COURSES: Shortcut = ["/learn", "Courses", Play], LECTURES: Shortcut = ["/lectures", "Lectures", Video], BANK: Shortcut = ["/question-bank", "Questions", HelpCircle], PEOPLE: Shortcut = ["/admin/people", "People", Users];
const LEARNER: Shortcut[] = [["/problems", "Practice", Dumbbell], LABS, COURSES, ["/notes", "Notes", BookOpen], LECTURES, TIMES, ["/results", "Report card", TrendUp], MAIL];
/** The places each person goes to most, eight for everybody. What a phone already has at the bottom of the screen isn't repeated here. */
export const SHORTCUTS: Record<Exclude<Role, "fellowship">, Shortcut[]> = {
  student: LEARNER, tester: LEARNER,
  teacher: [TIMES, BANK, LECTURES, LABS, ["/reading", "Notes", BookOpen], COURSES, ["/leaderboard", "Leaderboard", Trophy], MAIL],
  management: [TIMES, ["/exams", "Exams", ClipboardList], PEOPLE, ["/admin/enquiries", "Enquiries", MessageSquare], ["/community", "Community", UsersRound], ["/interview-prep", "Interviews", Briefcase], ["/notes", "Notes", BookOpen], MAIL],
  management_plus: [TIMES, ["/exams", "Exams", ClipboardList], PEOPLE, ["/admin/enquiries", "Enquiries", MessageSquare], ["/community", "Community", UsersRound], ["/interview-prep", "Interviews", Briefcase], ["/notes", "Notes", BookOpen], MAIL],
  admin: [["/attendance", "Attendance", Hand], TIMES, PEOPLE, ["/admin/enquiries", "Enquiries", MessageSquare], ["/admin/subjects", "Subjects", BookOpen], BANK, ["/admin/telegram", "Telegram", Send], MAIL],
};

/** One row of short links: a picture and a word each. Two rows of four on a phone. */
export function Shortcuts({ role, className }: { role: Role; className?: string }) {
  if (role === "fellowship") return null;
  return (
    <Panel className={className}>
      <nav aria-label="Shortcuts"><ul className="grid grid-cols-4 gap-1 p-2 lg:grid-cols-8">{SHORTCUTS[role].map(([href, name, I]) => (
        <li key={href}><Link href={href} className="group flex h-full flex-col items-center gap-2 rounded-xl px-1 py-3 text-center transition-colors hover:bg-sunken active:scale-[0.97]">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand-strong transition-[background-color,color,translate] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:bg-brand group-hover:text-on-brand"><I className="size-5.5" /></span>
          <span className="text-sm leading-tight font-medium">{name}</span>
        </Link></li>
      ))}</ul></nav>
    </Panel>
  );
}
