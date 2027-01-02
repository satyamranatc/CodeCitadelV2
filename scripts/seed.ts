/**
 * Fills a LOCAL database with a believable institute to click around in. It wipes the database
 * first, so it refuses to run anywhere except this computer, on a database named *_dev or *_test.
 */
import mongoose, { type Model } from "mongoose";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import { connectDb } from "@/lib/db";
import { gradeAnswers, tally } from "@/lib/exam-core";
import { Announcement, Attempt, Batch, Bulletin, CallbackRequest, Certificate, Classwork, Comment, Course, CourseProgress, Exam, Letter, LiveActivity, LiveResponse, LiveSession, Member, MonitorEvent, Notice, Post, Question, Reply, Subject, Submission, User } from "@/lib/models";
import type { QuestionDoc } from "@/lib/types";
import { createIndexes } from "./indexes";
import syllabus from "./data/syllabus.json";

await connectDb();
const { host, name } = mongoose.connection;
if (!["localhost", "127.0.0.1"].includes(host) || !/_(dev|test)$/.test(name)) { console.error(`Refusing to seed ${name} on ${host}. Use a local database whose name ends in _dev.`); process.exit(1); }
await mongoose.connection.dropDatabase();
await createIndexes(true);

/** Mongoose's create() types reject partial documents; defaults fill in the rest at runtime. */
async function add<D>(model: Model<D>, ...rows: object[]): Promise<D[]> {
  const made = (await (model as unknown as Model<object>).create(rows)) as unknown as { toObject(): D }[];
  return made.map((d) => d.toObject());
}

const MIN = 60_000, HOUR = 60 * MIN, DAY = 86_400_000, now = Date.now(), ago = (ms: number) => new Date(now - ms), soon = (ms: number) => new Date(now + ms), pick = <T,>(a: T[], i: number) => a[i % a.length]!;
const person = (name: string, role: string, i = 0) => ({ name, role, email: `${name.toLowerCase().replace(/ /g, ".")}@example.com`, auth0Id: `seed|${name}`, isApproved: true, ...(role === "student" && { rollNumber: `TPS${101 + i}`, class: "Python" }) });
const [admin, teacher] = await add(User, ...[{ ...person("Office Admin", "admin"), email: ARCHITECT_EMAIL }, person("Kavita Joshi", "teacher"), { ...person("Nikhil Verma", "teacher"), isApproved: false }]);
await add(User, person("Pooja Management", "management"), person("Tara Tester", "tester"), person("Faiz Fellow", "fellowship"));
const students = await add(User, ...["Aarav Sharma", "Diya Patel", "Rohan Gupta", "Ishita Jain", "Kabir Singh", "Meera Nair", "Vivaan Yadav", "Ananya Tiwari", "Arjun Malviya", "Sana Khan", "Dev Chouhan", "Priya Solanki"].map((n, i) => person(n, "student", i)));
const subjects = await add(Subject, ...syllabus.map((s) => ({ ...s, createdBy: admin!._id }))), subject = (n: string) => subjects.find((s) => s.name === n)!;

const py = subject("Python"), steps = py.modules.flatMap((m) => m.roadmapSteps);
const [python, web] = await add(Batch, ...[
  { name: "Python, evening batch", code: "PYEVE7", section: "July 2026", room: "2", teacherId: teacher!._id, subjectId: py._id, students: students.map((s) => s._id),
    lectures: [{ title: "Lists and references", description: "Why two names can point to the same list.", notesUrl: "https://docs.python.org/3/tutorial/datastructures.html", moduleTitle: "", date: ago(2 * DAY) }, { title: "Loops that don't go wrong", description: "", notesUrl: "https://docs.python.org/3/tutorial/controlflow.html", moduleTitle: "", date: ago(5 * DAY) }],
    studentProgress: students.slice(0, 8).map((s, i) => ({ studentId: s._id, completedSteps: steps.slice(0, 4 + i * 2), lastUpdated: new Date() })) },
  { name: "Web development", code: "WEBDV4", section: "Weekend", teacherId: teacher!._id, subjectId: subject("JavaScript")._id, students: students.slice(0, 6).map((s) => s._id) },
]);
const posts = await add(Announcement, ...[
  { title: "Class timing", message: "From Monday the evening batch starts at 6:30 instead of 6:00. Bring your laptops charged, the power has been unreliable.", batchId: python!._id, createdBy: teacher!._id, createdAt: ago(3 * DAY) },
  { title: "Loops quiz", message: "The loops quiz is open. You can take it as many times as you like, so treat it as practice and read the explanations.", batchId: python!._id, createdBy: teacher!._id, createdAt: ago(6 * 60 * MIN) },
]);
await add(Comment, { batch: python!._id, parent: posts[0]!._id, author: students[1]!._id, text: "Will the Saturday doubt session stay at the same time?" }, { batch: python!._id, parent: posts[0]!._id, author: teacher!._id, text: "Yes, Saturday doesn't change." });

const [bill, , todo] = await add(Classwork, ...[
  { batch: python!._id, createdBy: teacher!._id, type: "assignment", title: "Electricity bill calculator", instructions: "Ask for units used and print the bill.\n\nFirst 100 units: Rs 5 each\nNext 100: Rs 7 each\nAbove 200: Rs 10 each", topic: "Conditions", points: 20, dueAt: ago(DAY), status: "published", createdAt: ago(6 * DAY) },
  { batch: python!._id, createdBy: teacher!._id, type: "material", title: "Python cheat sheet", instructions: "Keep this open while you practise.", topic: "Conditions", links: [{ label: "Built-in functions", url: "https://docs.python.org/3/library/functions.html" }], points: null, status: "published", createdAt: ago(8 * DAY) },
  { batch: python!._id, createdBy: teacher!._id, type: "assignment", title: "Student marks with lists", instructions: "Store five marks in a list. Print the highest, the lowest and the average without using max() or min().", topic: "Lists", points: 25, dueAt: new Date(now + 3 * DAY), status: "published", createdAt: ago(DAY) },
]);
await add(Submission, ...students.slice(0, 9).map((s, i) => ({ classwork: bill!._id, batch: python!._id, student: s._id, text: "units = int(input())\nif units <= 100:\n    bill = units * 5\nelif units <= 200:\n    bill = 500 + (units - 100) * 7\nelse:\n    bill = 1200 + (units - 200) * 10\nprint(bill)", status: i < 5 ? "returned" : "turned_in", turnedInAt: ago((2 - i * 0.2) * DAY), late: i === 7, grade: i < 5 ? 20 - i * 2 : null, feedback: i < 5 ? "Correct slabs. Next time name the limits instead of writing 100 and 200 twice." : "" })));
await add(Submission, { classwork: todo!._id, batch: python!._id, student: students[3]!._id, text: "marks = [67, 81, 45, 90, 72]", status: "turned_in", turnedInAt: ago(60 * MIN) });

const mcq = (question: string, options: string[], correct: string, explanation: string, codeSnippet = "") => ({ question, questionType: "text", options: options.map((text, i) => ({ id: "ABCDE"[i]!, text })), correctAnswer: correct, marks: 2, difficulty: "medium", explanation, codeSnippet });
const coding = { question: "Read a number n and print the sum of all even numbers from 1 to n.", questionType: "practical", options: [], testCases: [{ input: "10", output: "30", isSample: true }, { input: "1", output: "0", isSample: false }], marks: 10, difficulty: "medium", explanation: "n = int(input())\nprint(sum(range(2, n + 1, 2)))", codeSnippet: "n = int(input())\n" };
const bank = [
  mcq("What does this print?", ["[1, 2, 3]", "[1, 2, 3, 4]", "[4]", "It raises an error"], "B", "b = a copies the reference, so both names point to one list.", "a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)"),
  mcq("How many times does this loop run?", ["4", "5", "6", "It never stops"], "A", "range(2, 10, 2) gives 2, 4, 6 and 8.", "for i in range(2, 10, 2):\n    print(i)"),
  mcq("Which of these can't be changed after it's created?", ["list", "dict", "tuple", "set"], "C", "Tuples are immutable."),
  mcq("What is the value of 7 // 2?", ["3.5", "3", "4", "1"], "B", "// drops the fractional part."),
  mcq("Which keyword leaves a loop early?", ["stop", "exit", "break", "continue"], "C", "break ends the loop; continue skips to the next turn."),
];
const exam = (d: object) => ({ teacherId: teacher!._id, class: "Python, evening batch", subject: "Python", batches: [python!._id], examType: "classroom", programmingLanguage: "python", expiresAt: null, passingMarks: 4, shuffleQuestions: false, shuffleOptions: false, status: "published", ...d });
const exams = await add(Exam, ...[
  exam({ title: "Python mid-term", description: "Closed book. Ask your teacher if a question isn't clear.", kind: "exam", duration: 45, startDate: ago(20 * MIN), endDate: new Date(now + DAY), maxAttempts: 1, monitoring: "standard", answerVisibility: "after-close", passingMarks: 8 }),
  exam({ title: "Loops practice quiz", kind: "quiz", duration: 10, startDate: ago(2 * DAY), maxAttempts: 0, monitoring: "off", answerVisibility: "after-submit" }),
  exam({ title: "Python basics test", kind: "exam", duration: 20, startDate: ago(9 * DAY), endDate: ago(8 * DAY), maxAttempts: 1, monitoring: "standard", answerVisibility: "after-close" }),
  exam({ title: "Functions and files", kind: "exam", duration: 60, startDate: new Date(now + 4 * DAY), endDate: new Date(now + 5 * DAY), maxAttempts: 1, monitoring: "strict", violationLimit: 10, answerVisibility: "after-close" }),
  exam({ title: "Final exam", kind: "exam", duration: 90, startDate: new Date(now + 20 * DAY), status: "draft", maxAttempts: 1, monitoring: "strict", answerVisibility: "never" }),
]);
const questions: QuestionDoc[][] = [];
for (const [i, e] of exams.entries()) {
  const qs = await add(Question, ...(i === 4 ? bank.slice(0, 2) : i === 0 || i === 3 ? [...bank, coding] : bank).map((q, j) => ({ ...q, examId: e._id, createdAt: new Date(now + j) })));
  questions.push(qs);
  await Exam.updateOne({ _id: e._id }, { questionCount: qs.length, totalMarks: qs.reduce((s, q) => s + q.marks, 0), examFormat: i === 0 || i === 3 ? "mixed" : "mcq" });
}
/** Scores vary by student and question but come out the same every time. */
async function attempt(e: number, s: number, o: { done: boolean; startedMinAgo: number; code?: string }) {
  const qs = questions[e]!, raw = qs.map((q, i) => ({ questionId: q._id, selectedAnswer: q.questionType === "practical" ? null : !o.done && i > 2 + (s % 3) ? null : (s * 7 + i * 3) % 10 < 9 - s * 0.6 ? q.correctAnswer! : "A", submittedCode: q.questionType === "practical" && o.done ? (o.code ?? "n = int(input())\ns = 0\nfor i in range(1, n + 1):\n    if i % 2 == 0:\n        s += i\nprint(s)") : null }));
  const answers = o.done ? gradeAnswers(raw, qs) : raw, { pending: _p, ...totals } = tally(o.done ? answers : [], qs), started = ago(o.startedMinAgo * MIN), took = Math.min(o.startedMinAgo, 9 + s);
  const [made] = await add(Attempt, { studentId: students[s]!._id, examId: exams[e]!._id, answers, ...totals, totalMarks: qs.reduce((n, q) => n + q.marks, 0), attemptNo: 1, startedAt: started, lastSeenAt: s === 4 ? ago(3 * MIN) : new Date(now + 10 * MIN), currentQuestion: 2 + (s % 3), status: o.done ? "submitted" : "in-progress", submitReason: o.done ? "student" : undefined, submittedAt: o.done ? new Date(+started + took * MIN) : null, timeTaken: o.done ? took * 60 : 0 });
  return made!;
}
for (let s = 0; s < 12; s++) { await attempt(2, s, { done: true, startedMinAgo: 9 * 1440 - 60 }); if (s > 0 && s < 9) await attempt(1, s, { done: true, startedMinAgo: 1440 + s * 30 }); }
const writing = []; for (const s of [1, 2, 3, 4, 5, 6]) writing.push(await attempt(0, s, { done: false, startedMinAgo: 14 - s }));
await attempt(0, 7, { done: true, startedMinAgo: 18 });
const event = (a: { _id: unknown; studentId: unknown }, type: string, minAgo: number, durationMs = 0, detail = "") => ({ attemptId: a._id, examId: exams[0]!._id, studentId: a.studentId, type, at: ago(minAgo * MIN), durationMs, detail });
await add(MonitorEvent, ...[
  event(writing[1]!, "tab_hidden", 8), event(writing[1]!, "returned", 7, 52_000), event(writing[1]!, "tab_hidden", 5), event(writing[1]!, "returned", 4, 71_000), event(writing[1]!, "paste", 3, 0, "184 characters: n = int(input())\nprint(sum(range(2, n + 1, 2)))"), event(writing[1]!, "fullscreen_exit", 2),
  event(writing[3]!, "window_blur", 6), event(writing[3]!, "returned", 6, 9_000), event(writing[3]!, "tab_hidden", 3), event(writing[5]!, "offline", 4, 24_000),
]);
const [ended] = await add(LiveSession, { batch: python!._id, teacher: teacher!._id, title: "Lists and references", status: "ended", startedAt: ago(2 * DAY), endedAt: ago(2 * DAY - 60 * MIN), lastActivityAt: ago(2 * DAY - 60 * MIN), attendance: students.slice(0, 10).map((s) => ({ student: s._id, joinedAt: ago(2 * DAY) })) });
const [act] = await add(LiveActivity, { session: ended!._id, batch: python!._id, type: "mcq", question: bank[0]!.question, options: bank[0]!.options.slice(0, 4), correctAnswer: "B", marks: 2, status: "closed", openedAt: ago(2 * DAY), closedAt: ago(2 * DAY) });
await add(LiveResponse, ...students.slice(0, 10).map((s, i) => ({ activity: act!._id, session: ended!._id, batch: python!._id, student: s._id, selectedOption: pick(["B", "B", "A"], i), isCorrect: i % 3 !== 2, marksEarned: i % 3 !== 2 ? 2 : 0, submittedAt: ago(2 * DAY) })));
await add(Certificate, { certificateId: "TPS-2026-DEMO01", studentName: "Aarav Sharma", courseName: "Python Programming", issueDate: ago(30 * DAY), duration: "3 months", grade: "A", issuedBy: teacher!._id });
await add(CallbackRequest, { name: "Neha Dubey", classOrSchool: "BCA second year", contactNumber: "9000000000", message: "Want to know about the Java batch timings." });
const SAID: [who: number, text: string, code?: string][] = [
  [5, "Two names, one list. This finally made sense to me today #python", "a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)   # [1, 2, 3, 4]"],
  [3, "First page I've built without copying anything! #webdev"], [1, "Does anyone have a good way to remember which list methods return something and which don't? #python #doubt"],
  [8, "Revision group in Room 2 on Saturday after class. Come with one question each. #exam"], [2, "Finished the electricity bill assignment. Handling the slabs from the top down made it much shorter. #python"],
  [0, "Solved my first recursion problem without looking at the answer."], [6, "Git tip: commit when it works, not when you're tired. #git"], [4, "CSS grid or flexbox for a photo gallery? #webdev #doubt"],
];
const said = await add(Post, ...[...SAID].reverse().map(([w, text, code = ""], i) => ({ author: students[w]!._id, text, code, tags: [...text.matchAll(/#(\w+)/g)].map((m) => m[1]), likes: students.slice(0, (i * 5) % 11).map((s) => s._id), createdAt: ago((SAID.length - i) * 3 * 60 * MIN) })),
  { author: teacher!._id, text: "Before Friday, try writing one function that does one thing, and share it here. I'll reply to every one. #python", tags: ["python"], likes: students.slice(0, 9).map((s) => s._id), createdAt: ago(40 * MIN), replies: 2 });
await add(Reply, ...[{ post: said.at(-1)!._id, author: students[1]!._id, text: "Can it be something from the loops quiz?" }, { post: said.at(-1)!._id, author: teacher!._id, text: "Yes, that's a good place to start." }]);
await add(Member, ...[{ _id: teacher!._id, bio: "I teach Python and web development. Ask me anything about loops.", following: [] }, ...students.slice(1, 8).map((s) => ({ _id: s._id, bio: "", following: [teacher!._id, students[0]!._id] }))]);
await add(Notice, ...[2, 3].map((i) => ({ to: students[0]!._id, from: students[i]!._id, kind: "follow", at: ago(i * 50 * MIN) })));
const NOTES = `## Why does Git exist?
Think of a project folder with files called final, final2 and final-really. Git keeps every version for you, under **one** name.

> Picture this: You are writing exam notes with a friend. Each evening you take a photo of the notebook. If somebody spills chai on it, you go back to yesterday's photo. Git takes those photos of your code.

## Where your work lives
\`\`\`diagram From your laptop to your friend's
Your files -> Staging area: git add
Staging area -> Your history: git commit
Your history -> GitHub: git push
GitHub -> Your friend: git pull
GitHub -> Your files: git clone
\`\`\`

## Your first three commands
1. Start a project with \`git init\`
2. Choose what to save with \`git add\`
3. Save it with a message

\`\`\`bash
git init
git add .
git commit -m "My first version"
\`\`\`

> Careful: \`git add\` does not save anything yet. Only \`git commit\` does.

| Command | What it does |
| --- | --- |
| git status | Shows what changed |
| git log | Lists every version |

? What is the difference between Git and GitHub?
= Git runs on your laptop and keeps the versions. GitHub is a website that stores a copy for others.

> Remember: Commit when it works, not when you are tired.`;
const lesson = (id: string, section: string, title: string, video: string, seconds: number, notes = "") => ({ id, section, title, video, seconds, notes, links: id === "gitaaaa1" ? [{ label: "Git's own book", url: "https://git-scm.com/book" }] : [] });
const [git] = await add(Course, { author: teacher!._id, topic: "Git", title: "Git from zero", summary: "Keep every version of your code, and work on one project with your friends without breaking each other's work.", level: 1, art: "tree", learn: ["Save your work with Git and go back to any version", "Put a project on GitHub", "Work with a friend using branches"], published: true, lessons: [lesson("gitaaaa1", "Getting started", "What is Git, and why everyone uses it", "M7lc1UVf-VE", 1345, NOTES), lesson("gitaaaa2", "Getting started", "Install Git and make your first commit", "M7lc1UVf-VE", 1345), lesson("gitaaaa3", "Getting started", "Commands to keep beside you", "", 0, NOTES), lesson("gitbbbb1", "Working together", "Branches without fear", "M7lc1UVf-VE", 1345), lesson("gitbbbb2", "Working together", "Your first pull request", "M7lc1UVf-VE", 1345)] },
  { author: teacher!._id, topic: "Networking", title: "How the internet reaches your phone", summary: "From a Wi-Fi router to a website on the other side of the world.", level: 1, art: "network", learn: [], published: true, lessons: [lesson("netaaaa1", "", "What is an IP address?", "M7lc1UVf-VE", 1345)] },
  { author: teacher!._id, topic: "Generative AI", title: "AI for everyone", summary: "What happens when you press Send in an AI chat.", level: 1, art: "robot", learn: [], published: false, lessons: [] });
await add(CourseProgress, ...students.slice(0, 5).map((s, i) => ({ _id: `${git!._id}:${s._id}`, course: git!._id, user: s._id, done: ["gitaaaa1", "gitaaaa2", "gitaaaa3", "gitbbbb1", "gitbbbb2"].slice(0, i + 1), last: "gitaaaa2", place: 40, doneAt: i === 4 ? new Date(now) : null, at: ago(i * 90 * MIN) })));
// What the office tells everybody, and what students write to it.
const office = (await User.findOne({ role: "management" }).lean())!;
await add(Bulletin,
  { kind: "event", title: "Python workshop this Saturday", message: "Build your first **weather app** with us. Bring your laptop and a charger.\n\n- Lab 2, from 11 am to 2 pm\n- Beginners are welcome\n- Snacks are on us", links: [{ label: "Save your seat", url: "https://example.com/workshop" }], photos: [], from: ago(5 * HOUR), until: soon(4 * DAY), by: teacher!._id, read: [] },
  { kind: "holiday", title: "Closed on 26 January", message: "No classes on Republic Day. The lab opens again on 27 January at 8 am.", links: [], photos: [], from: ago(DAY), until: soon(12 * DAY), by: office._id, read: students.slice(3, 9).map((s) => s._id) },
  { kind: "news", title: "New computers in Lab 1", message: "Twelve new computers are ready for you.", links: [], photos: [], from: soon(2 * DAY), until: soon(9 * DAY), by: office._id, read: [] },
  { kind: "news", title: "Placement drive in December", message: "Thank you to everybody who came.", links: [], photos: [], from: ago(30 * DAY), until: ago(20 * DAY), by: office._id, read: students.slice(0, 10).map((s) => s._id) });
const step = (by: { _id: unknown }, office: boolean, at: Date, text = "", to?: string) => ({ by: by._id, office, text, at, ...(to && { to }) });
await add(Letter,
  { by: students[1]!._id, kind: "complaint", topic: "labs", title: "The fan in Lab 2 does not work", text: "The fan above the second row in Lab 2 has not worked since Monday. It gets very hot in the afternoon batch and we can't concentrate. Please get it repaired.", state: "sent", steps: [], waits: false, news: false, lastAt: ago(2 * DAY), createdAt: ago(2 * DAY) },
  { by: students[4]!._id, kind: "complaint", topic: "safety", title: "No light on the stairs at night", text: "The stairs are completely dark after 7 pm. Somebody could fall.", state: "seen", steps: [step(office, true, ago(3 * HOUR), "", "seen")], waits: true, news: false, lastAt: ago(5 * HOUR), createdAt: ago(5 * HOUR) },
  { by: students[0]!._id, kind: "suggestion", topic: "classes", title: "Open the lab on Sunday mornings", text: "Many of us have college on weekdays. Could the lab be open on Sunday from 9 to 12?", state: "working", steps: [step(office, true, ago(5 * DAY), "", "seen"), step(office, true, ago(4 * DAY), "Good idea. We are asking who could open the lab, and will tell you by Friday.", "working")], waits: false, news: true, answeredAt: ago(4 * DAY), lastAt: ago(4 * DAY), createdAt: ago(6 * DAY) },
  { by: students[0]!._id, kind: "feedback", topic: "teaching", title: "The Python classes are very clear", text: "Kavita ma'am explains everything with examples from daily life.", state: "solved", steps: [step(office, true, ago(19 * DAY), "Thank you, we told her. It made her day.", "solved")], waits: false, news: false, answeredAt: ago(19 * DAY), doneAt: ago(19 * DAY), lastAt: ago(19 * DAY), createdAt: ago(20 * DAY) },
  { by: students[6]!._id, kind: "complaint", topic: "fees", title: "I did not get a receipt", text: "I paid my fees on the 12th and did not get a receipt.", state: "solved", steps: [step(office, true, ago(11 * DAY), "Sorry about that. It is in your email now.", "solved")], waits: false, news: false, answeredAt: ago(11 * DAY), doneAt: ago(11 * DAY), lastAt: ago(11 * DAY), createdAt: ago(12 * DAY) });
await Batch.updateOne({ _id: web!._id }, { description: "HTML, CSS and JavaScript from zero." });
console.log(`Seeded ${name}: 2 classes, ${students.length} students, ${exams.length} exams. Sign in as anyone from /login with DEV_AUTH=1.`);
await mongoose.disconnect();
