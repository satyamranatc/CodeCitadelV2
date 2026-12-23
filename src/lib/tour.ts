import boxes from "./tour-boxes.json";

export type Who = "student" | "teacher";
/** What to press on one picture, as left, top, width and height in percent of it. Null when there is nothing left to press. */
type Box = number[] | null;
export interface Frame { id: string; /** What the picture shows, for people who can't see it. */ alt: string; /** The arrow comes from below, when it would cover something worth reading above. */ below?: boolean }
export interface Step { title: string; body: string; frames: Frame[] }

const f = (id: string, alt: string, below?: boolean): Frame => ({ id, alt, below });
/**
 * The tour on the landing page. Every picture is a real screen of the app, with a made up class, taken once for laptops and
 * once for phones. `scripts/tour-shots.mjs` takes them again after the app changes, and finds where to point.
 */
export const TOUR: Record<Who, Step[]> = {
  student: [
    { title: "Make your account", body: "Open Sign in and create a student account with your email.", frames: [f("s1a", "The sign in page, with the button Create a student account", true)] },
    { title: "Join your class", body: "Your teacher gives you a code of six characters. Type it once and the class is yours.", frames: [f("s2a", "The Classes page, with the button Join a class"), f("s2b", "The class code PYEVE7 typed into the box"), f("s2c", "The class page, with news from the teacher and what is coming up")] },
    { title: "Go to the live class", body: "When class starts, a Join button waits on your home page. Questions pop up, and you answer with one tap.", frames: [f("s3a", "The home page, with the button Join live class", true), f("s3b", "A live class, with a question and four answers to choose from"), f("s3c", "The live class says the answer was sent")] },
    { title: "Turn in your homework", body: "Write your answer or code on the page and press Turn in. Your marks and a reply come back here.", frames: [f("s4a", "An assignment with code written in the answer box"), f("s4b", "The same assignment, now marked Turned in")] },
    { title: "Practise a little", body: "Pick a small program and run it in your browser. There is nothing to install.", frames: [f("s5a", "The Practice page, with the button Solve it"), f("s5b", "A small program to solve, with a code editor beside it")] },
    { title: "Take an exam", body: "Exams that are open have a Start button. Your answers are saved as you go.", frames: [f("s6a", "The list of exams, with the button Start"), f("s6b", "An exam question with its options, and the time left at the top")] },
    { title: "See how you are doing", body: "Your report card puts exams, homework, attendance and practice in one picture.", frames: [f("s7a", "A report card with a score out of 100 and a chart of six skills")] },
  ],
  teacher: [
    { title: "Share the class code", body: "Open your class and copy its code. Students type it once to join.", frames: [f("t1a", "A class page, with the class code and the button Copy code", true)] },
    { title: "Go live", body: "Write today’s topic and go live. Everyone gets a notification, and attendance marks itself as they join.", frames: [f("t2a", "The live class page, with a topic typed in and the button Go live"), f("t2b", "The live class has started, with buttons for the screen, questions and lab")] },
    { title: "Ask the whole class", body: "Write a question and send it. You see at once how many got it right.", frames: [f("t3a", "A question with four options and the button Send to class"), f("t3b", "The question is open and everyone has answered, with the button Close and show result"), f("t3c", "The result, with how many chose each option")] },
    { title: "Give homework", body: "Pick questions from Practice. They mark themselves, so you only look at who needs help.", frames: [f("t4a", "The homework page, with the card Homework"), f("t4b", "The homework form with three questions picked and the button Give homework")] },
    { title: "Mark and reply", body: "Read the work, give marks and write one kind line. It goes straight back to the student.", frames: [f("t5a", "A student’s code, with marks and feedback filled in and the button Return to student")] },
    { title: "Take attendance", body: "Everyone starts as present. Change the few who are not, then save.", frames: [f("t6a", "The attendance list of a class, with the button Save attendance")] },
    { title: "Set an exam", body: "Give it a name and a time, then add questions. Students see nothing until you publish.", frames: [f("t7a", "The exams page, with the button New exam"), f("t7b", "The form for a new exam, with its title and instructions filled in")] },
    { title: "See who needs you", body: "Student progress shows who has gone quiet. Open a name to see the full report card.", frames: [f("t8a", "The list of students with what each has practised"), f("t8b", "The report card of one student")] },
  ],
};

const { wide, phone } = boxes as unknown as Record<"wide" | "phone", Record<string, Box>>;
export const boxOf = (id: string) => ({ wide: wide[id] ?? null, phone: phone[id] ?? null });
export const pictureOf = (id: string, size: "wide" | "phone") => `/tour/${size}/${id}.webp`;

/** Milliseconds a picture stays: long enough to read the step once, with the pointer arriving before the press. */
export const POINT_AT = 900, PRESS_AT = 2600, NEXT_AT = 3100, REST = 3600;
/** The picture after this one. The end leads back to the start. */
export function after(steps: Step[], step: number, frame: number): [step: number, frame: number] {
  if (frame + 1 < steps[step]!.frames.length) return [step, frame + 1];
  return [(step + 1) % steps.length, 0];
}
