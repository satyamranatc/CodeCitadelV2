import { FLUTTER, NODE_EXPRESS, REACT_NATIVE } from "./apps";
import { CYBER_SECURITY, DIGITAL_MARKETING } from "./business";
import { DATA_ANALYTICS, DATA_ENGINEERING, DATA_SCIENCE } from "./data";
import { JAVA } from "./java";
import { EXCEL, TALLY } from "./office";
import { PYTHON } from "./python";
import { PHOTOSHOP, SPOKEN } from "./skills";
import { CSS, HTML, JAVASCRIPT } from "./web";

/** One 45-minute class. */
export interface PlanDay { part: string; title: string; goal: string; points: string[]; practice: string }
export const CLASS_MINUTES = 45;

const read = (text: string) => {
  let part = "";
  return text.trim().split("\n").flatMap((line): PlanDay[] => {
    if (line.startsWith("# ")) { part = line.slice(2).trim(); return []; }
    if (!line.trim()) return [];
    const [title, goal, points, practice] = line.split(" | ").map((x) => x.trim());
    return [{ part, title: title!, goal: goal!, points: points!.split("; "), practice: practice! }];
  });
};
const under = (name: string, days: PlanDay[]) => days.map((d) => ({ ...d, part: `${name}: ${d.part}` }));

const days = { python: read(PYTHON), java: read(JAVA), html: read(HTML), css: read(CSS), javascript: read(JAVASCRIPT) };
/** Ready syllabuses. `subject` is the matching one in the database, which carries the practice assignments. */
export const PLANS: { key: string; name: string; subject: string; about: string; days: PlanDay[] }[] = [
  { key: "python", name: "Python", subject: "Python", about: "From the first program to a project of your own.", days: days.python },
  { key: "java", name: "Java", subject: "Java", about: "From the basics to classes, files and databases.", days: days.java },
  { key: "html", name: "HTML", subject: "HTML", about: "Build the structure of web pages.", days: days.html },
  { key: "css", name: "CSS", subject: "CSS", about: "Make pages look good on every screen.", days: days.css },
  { key: "javascript", name: "JavaScript", subject: "JavaScript", about: "Make pages do things, then use live data.", days: days.javascript },
  { key: "web", name: "Web development", subject: "JavaScript", about: "HTML, then CSS, then JavaScript, in one course.", days: [...under("HTML", days.html), ...under("CSS", days.css), ...under("JavaScript", days.javascript)] },
  { key: "excel", name: "Excel", subject: "Excel", about: "From the first cell to reports people can click.", days: read(EXCEL) },
  { key: "tally", name: "Tally", subject: "Tally", about: "Accounts, stock, GST and salary in TallyPrime.", days: read(TALLY) },
  { key: "photoshop", name: "Photoshop", subject: "Photoshop", about: "Fix photos, then design posts, posters and cards.", days: read(PHOTOSHOP) },
  { key: "spoken-english", name: "Spoken English", subject: "Spoken English", about: "Speak from the first day, up to a job interview.", days: read(SPOKEN) },
  { key: "node", name: "Node.js, Express & MongoDB", subject: "Node.js, Express & MongoDB", about: "The backend: APIs, databases, sign-in and going live.", days: read(NODE_EXPRESS) },
  { key: "react-native", name: "App Development with React Native", subject: "App Development with React Native", about: "Android and iPhone apps with JavaScript.", days: read(REACT_NATIVE) },
  { key: "flutter", name: "App Development with Flutter & Dart", subject: "App Development with Flutter & Dart", about: "Dart from zero, then apps for every phone.", days: read(FLUTTER) },
  { key: "data-analytics", name: "Data Analytics", subject: "Data Analytics", about: "Excel, SQL, Python and Power BI, to answer real questions.", days: read(DATA_ANALYTICS) },
  { key: "data-science", name: "Data Science", subject: "Data Science", about: "From NumPy to models that people can use.", days: read(DATA_SCIENCE) },
  { key: "data-engineering", name: "Data Engineering", subject: "Data Engineering", about: "Pipelines that collect, clean and move data every day.", days: read(DATA_ENGINEERING) },
  { key: "digital-marketing", name: "Digital Marketing", subject: "Digital Marketing", about: "Content, SEO, social media and ads for a real business.", days: read(DIGITAL_MARKETING) },
  { key: "cyber-security", name: "Cyber Security", subject: "Cyber Security", about: "Understand attacks in a safe lab, then stop them.", days: read(CYBER_SECURITY) },
];
