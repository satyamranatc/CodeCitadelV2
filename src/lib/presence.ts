/** Who is on CodeCitadel and what they are doing, told from the address of the page alone. Pure, so it can be tested without a database. */
export const BEAT_MS = 120_000;
/** Two beats and a little, so one lost request doesn't make somebody vanish. */
export const HERE_MS = 270_000;
/** How long someone stays in the "left a while ago" list. The database forgets them after that. */
export const KEEP_SECONDS = 3600;
export const APP_PATH = "app";
export type Look = "exam" | "class" | "live" | "problem" | "design" | "data" | "learn" | "path" | "lab";
/** `look` is the thing the server can find a name for. */
export interface Doing { text: string; area: Area; look?: { kind: Look; id: string } }
export type Area = "exam" | "live" | "practice" | "learn" | "talk" | "work" | "other";

/** Only what is needed to say what somebody is doing. Who they write to or look at is nobody else's business, so those ids go no further than this. */
export function plainPath(path: string) {
  const p = path.split(/[?#]/)[0]!.replace(/\/+$/, "") || "/", [a, b, c] = p.split("/").slice(1);
  if (a === "messages") return "/messages";
  if (a === "community") return b === "groups" ? "/community/groups" : "/community";
  if (a === "career" || a === "interview") return a === "interview" ? "/interview" : `/career${b ? `/${b}` : ""}`;
  if (a === "verify" || a === "join" || a === "invite" || a === "meet") return `/${a}`;
  // Which student a teacher has open, and whose attempt it is.
  if (a === "classes" && (c === "people" || c === "labs")) return `/classes/${b}/${c}`;
  if (a === "management") return b ? `/management/${b}` : "/management";
  // Who writes to the office, and about what, shows nowhere but in its inbox.
  if (a === "suggestions") return "/dashboard";
  if (a === "desk") return b === "announcements" ? "/desk/announcements" : "/desk";
  if (a === "attempts") return "/attempts";
  return p.slice(0, 160);
}
const PLAIN: Record<string, [string, Area]> = {
  "/": ["On the front page", "other"], "/dashboard": ["On the home page", "other"], "/classes": ["Looking at classes", "work"], "/exams": ["Looking at exams", "work"], "/exams/new": ["Making an exam", "work"], "/exams/lectures": ["Looking at exams", "work"], "/attempts": ["Reading an exam result", "work"], "/results": ["Reading a report card", "work"],
  "/community": ["In the Community", "talk"], "/community/groups": ["In a Community group", "talk"], "/messages": ["In Messages", "talk"], "/news": ["Reading tech news", "learn"], "/learn": ["Choosing a course", "learn"], "/lectures": ["Watching class recordings", "learn"], "/roadmap": ["Looking at the roadmap", "learn"], "/reading": ["Checking who reads the notes", "work"],
  "/problems": ["Choosing a question", "practice"], "/problems/battle": ["Looking for a battle", "practice"], "/design": ["Choosing a design", "practice"], "/javascript": ["In JavaScript practice", "practice"], "/react": ["In React practice", "practice"], "/data-lab": ["In the Data labs", "practice"], "/labs": ["In Labs", "practice"], "/labs/new": ["Making a lab", "work"], "/projects": ["Looking at project ideas", "learn"], "/leaderboard": ["On the leaderboard", "other"],
  "/interview": ["In a practice interview", "practice"], "/career": ["Working on their career", "practice"], "/career/interview": ["Preparing for an interview", "practice"], "/career/resume": ["Working on a resume", "practice"], "/timetable": ["Looking at the timetable", "work"], "/attendance": ["Looking at attendance", "work"], "/attendance/sheet": ["Looking at attendance", "work"], "/students": ["Following students", "work"], "/share": ["Sharing with students", "work"], "/settings": ["In Settings", "other"],
  "/certificates": ["Looking at certificates", "other"], "/verify": ["Checking a certificate", "other"], "/join": ["Joining a class", "other"], "/invite": ["Opening an invite", "other"], "/meet": ["At the door of a meeting", "live"], "/meetings": ["Looking at meetings", "work"], "/admin/online": ["Seeing who is online", "other"], "/admin/people": ["Looking after people", "work"], "/admin/enquiries": ["Reading enquiries", "work"], "/desk": ["At the student desk", "work"], "/desk/announcements": ["Writing announcements", "work"], "/admin/telegram": ["Writing on Telegram", "work"], "/admin/activity": ["Reading the activity log", "work"], [`/${APP_PATH}`]: ["Using the phone app", "other"],
};
const words = (s: string) => s.replace(/[-_]+/g, " ").trim();
export function doing(path: string): Doing {
  const p = path === APP_PATH ? `/${APP_PATH}` : path, hit = PLAIN[p];
  if (hit) return { text: hit[0], area: hit[1] };
  const [a, b = "", c = "", d = ""] = p.split("/").slice(1), look = (text: string, area: Area, kind: Look, id = b): Doing => ({ text, area, look: { kind, id } });
  switch (a) {
    case "exams": return c === "take" ? look("Writing an exam", "exam", "exam") : c === "monitor" ? look("Watching an exam", "work", "exam") : c === "questions" || c === "settings" ? look("Editing an exam", "work", "exam") : c === "results" ? look("Reading exam results", "work", "exam") : look("Looking at an exam", "work", "exam");
    case "live": return look("In a live class", "live", "live");
    case "classes": return look(c === "classwork" ? "Doing classwork" : c === "live" ? "At the live class page" : c === "notes" ? "Reading class notes" : c === "resources" ? "Looking at class resources" : c === "lectures" ? "Watching class recordings" : c === "attendance" ? "Looking at class attendance" : "In a class", "work", "class");
    case "problems": return b === "battle" ? { text: "In a battle", area: "practice" } : look("Solving a question", "practice", "problem");
    case "design": return look("Copying a design", "practice", "design");
    case "javascript": return look("Solving a JavaScript question", "practice", "data");
    case "react": return b === "play" ? { text: "Trying things in React", area: "practice" } : look("Building something in React", "practice", "data");
    case "data-lab": return c && c !== "play" ? look("Solving a data question", "practice", "data", c) : { text: c ? "Trying things in the Data labs" : `In the ${b === "sql" ? "SQL" : "Python"} data lab`, area: "practice" };
    case "projects": return { text: "Reading a project idea", area: "learn" };
    case "labs": return look("In a lab", "practice", "lab");
    case "learn": return look(c === "edit" ? "Editing a course" : c ? "Watching a lesson" : "Looking at a course", c === "edit" ? "work" : "learn", "learn");
    case "course": return look(c ? "Studying a chapter" : "Looking at a course", "learn", "path");
    case "notes": return { text: b ? `Reading notes: ${words(b)}${c ? `, ${words(c)}` : ""}` : "Choosing notes", area: "learn" };
    case "practice": return { text: b ? `Practising: ${words(b)}` : "Choosing practice", area: "practice" };
    case "companion": return { text: "With Aethria", area: "practice" };
    case "communication": return { text: d || c ? "Practising speaking" : "In Communication", area: "practice" };
    case "interview-prep": return { text: "Preparing for an interview", area: "practice" };
    case "share": return { text: b === "codes" ? "Sharing a class code" : b === "notes" ? "Sharing notes" : b === "courses" ? "Sharing a course" : "Choosing what to share", area: "work" };
    case "question-bank": return { text: "In the question bank", area: "work" };
    case "management":
      return {
        text:
          b === "students"
            ? "Reviewing student performance"
            : b === "teachers"
              ? "Reviewing teacher activity"
              : b === "classrooms"
                ? "Reviewing classrooms"
                : b === "exams"
                  ? "Reviewing exam analytics"
                  : b === "performance"
                    ? "Reviewing performance analytics"
                    : b === "reports"
                      ? "Generating academic reports"
                      : "In academic operations",
        area: "work",
      };
    case "admin": return { text: "Running the institute", area: "work" };
    default: return { text: "On CodeCitadel", area: "other" };
  }
}
export interface Present { id: string; name: string; photo: string; role: string; /** What they are doing. */ text: string; /** Which exam, class or question. */ about: string; area: Area; /** Milliseconds since the last sign of life. */ ago: number; /** Minutes since they came. */ since: number }
export interface OnlineNow { here: Present[]; left: Present[] }
/** "Just now", "4 min ago". */
export const agoLine = (ms: number) => { const n = Math.round(ms / 60_000); return n < 1 ? "Just now" : `${n} min ago`; };
