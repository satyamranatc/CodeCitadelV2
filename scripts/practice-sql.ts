/**
 * Makes the practice file for a student's own MySQL: `npm run practice:sql`. The tables and questions are in `src/lib/data-lab/practice-file.ts`.
 * The same rows come out every time, so an answer that was right yesterday is right today. Everybody and everything in it is made up.
 * Plain letters only and nothing newer than MySQL 5.7, so it also opens in XAMPP and on Windows.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { PRACTICE_DB, PRACTICE_SETS } from "../src/lib/data-lab/practice-file";

type Cell = string | number | null;
/** Dice that always fall the same way. Every table has its own, so changing one leaves the others alone. */
function dice(seed: number) {
  const roll = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (a: number, b: number) => a + Math.floor(roll() * (b - a + 1)), pick = <T,>(list: readonly T[]) => list[int(0, list.length - 1)]!, chance = (p: number) => roll() < p;
  /** Takes the first ones of a list more often than the last. */
  const often = <T,>(list: readonly T[]) => list[Math.floor(roll() ** 1.7 * list.length)]!;
  const mix = <T,>(list: readonly T[]) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = int(0, i); [out[i], out[j]] = [out[j]!, out[i]!]; } return out; };
  return { roll, int, pick, chance, often, mix };
}
const DAY = 86_400_000, two = (n: number) => String(n).padStart(2, "0"), day = (from: string, plus: number) => new Date(Date.parse(from) + plus * DAY).toISOString().slice(0, 10), between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

const WOMEN = "Aditi Ananya Anjali Asha Avni Bhavna Deepa Diya Divya Fatima Garima Isha Jaya Kavita Kiran Komal Lata Meera Megha Nandini Neha Nisha Pooja Priya Radha Rani Riya Ritu Sana Sara Seema Shreya Simran Sneha Sunita Tanvi Uma Usha Vidya Zoya".split(" ");
const MEN = "Aarav Aditya Ajay Akash Amit Anil Arjun Ashok Bharat Deepak Dev Farhan Gaurav Hari Harsh Imran Jay Kabir Karan Kunal Manish Mohit Nikhil Om Pranav Raj Rahul Ravi Rohan Rohit Sachin Sahil Samir Sanjay Suresh Tarun Uday Varun Vikas Yash".split(" ");
const LAST = "Sharma Verma Patel Singh Khan Gupta Joshi Yadav Iyer Reddy Nair Das Mishra Chouhan Jain Mehta Rao Shaikh Tiwari Pillai Kulkarni Bose Malviya Dubey Fernandes Gill Rathore Solanki Thakur Banerjee".split(" ");
const HOME = ["Indore", "Bhopal", "Ujjain", "Mumbai", "Pune", "Delhi", "Jaipur", "Nagpur", "Hyderabad", "Bengaluru", "Dewas", "Surat"];
type Dice = ReturnType<typeof dice>;
const person = (d: Dice) => { const female = d.chance(0.5); return { first: d.pick(female ? WOMEN : MEN), last: d.often(LAST), gender: female ? "Female" : "Male" }; };

function employees(): Cell[][] {
  const d = dice(11), seen = new Set<string>(), paid = new Set<number>();
  const JOBS: Record<string, [string, number, number][]> = {
    Engineering: [["Software Engineer", 45, 85], ["Senior Engineer", 85, 140], ["Tester", 32, 60], ["DevOps Engineer", 60, 115]], Sales: [["Sales Executive", 22, 45], ["Area Manager", 50, 90]], Support: [["Support Agent", 18, 32], ["Team Lead", 38, 62]],
    Marketing: [["Content Writer", 24, 48], ["Designer", 30, 66]], Finance: [["Accountant", 28, 58], ["Finance Analyst", 46, 88]], HR: [["HR Executive", 25, 46], ["Recruiter", 24, 50]], Operations: [["Office Assistant", 14, 24], ["Operations Executive", 26, 48]],
  }, parts = Object.keys(JOBS), LINES = [3, 1.2, 1, 0.6, 0.6, 0.4, 0.5], all = LINES.reduce((a, b) => a + b, 0);
  const part = () => { let r = d.roll() * all; for (let i = 0; i < parts.length; i++) if ((r -= LINES[i]!) <= 0) return parts[i]!; return parts[0]!; };
  return Array.from({ length: 200 }, (_, i) => {
    let p = person(d); while (seen.has(p.first + p.last)) p = person(d); seen.add(p.first + p.last);
    const id = 101 + i, boss = i === 0, head = i > 0 && i <= parts.length, department = boss ? "Management" : head ? parts[i - 1]! : part(), [job, low, high] = boss ? ["Director", 300, 300] as const : head ? [`Head of ${department}`, 145, 210] as const : d.pick(JOBS[department]!);
    let salary = d.int(low * 10, high * 10) * 100; while (paid.has(salary)) salary += 100; paid.add(salary);
    const hired = boss ? "2016-04-01" : head ? day("2016-06-01", d.int(0, 900)) : day("2018-01-01", Math.floor(d.roll() ** 0.6 * between("2018-01-01", "2026-12-15"))), fresh = hired > "2026-01-01";
    return [id, p.first, p.last, `${p.first}.${p.last}@${d.often(["example.com", "example.org", "mail.example.com", "example.net"])}`.toLowerCase(), p.gender, department, job, d.often(HOME), salary, fresh || d.chance(0.3) ? null : Math.round(salary * d.int(5, 20) / 1000) * 10, hired, boss ? null : head ? 101 : 102 + parts.indexOf(department), d.often(["Office", "Both", "Home"])];
  });
}

function products(): Cell[][] {
  const d = dice(22), COLOURS: [string, string][] = [["Black", "BLK"], ["White", "WHT"], ["Blue", "BLU"], ["Red", "RED"], ["Green", "GRN"], ["Silver", "SLV"], ["Yellow", "YLW"]];
  const SHOP: Record<string, { code: string; brands: string[]; things: [string, number, number][] }> = {
    Electronics: { code: "ELE", brands: ["Voltra", "Sonika", "Pixelon", "Zentek"], things: [["Wireless Earbuds", 899, 4999], ["Bluetooth Speaker", 799, 6999], ["Power Bank", 699, 2999], ["Smart Watch", 1499, 9999], ["USB Cable", 99, 499], ["Laptop Stand", 499, 1999], ["Gaming Mouse", 399, 3499], ["Desk Lamp", 349, 1799]] },
    Kitchen: { code: "KIT", brands: ["Rasoi King", "Tadka", "Annapurna"], things: [["Steel Water Bottle", 249, 999], ["Stainless Steel Tawa", 399, 1499], ["Pressure Cooker", 1199, 3999], ["Steel Lunch Box", 299, 1299], ["Mixer Grinder", 1999, 6499], ["Tea Kettle", 599, 2499], ["Masala Box", 249, 1199]] },
    Clothing: { code: "CLO", brands: ["Khadi Lane", "Streetle", "Monsoon Wear"], things: [["Cotton Kurta", 499, 1999], ["Denim Jacket", 1299, 3999], ["Round Neck T-Shirt", 199, 899], ["Rain Coat", 599, 2499], ["Woollen Shawl", 799, 3499], ["Running Shorts", 299, 1199]] },
    Books: { code: "BOO", brands: ["Peepal Press", "Night Owl Books"], things: [["Learn SQL in 30 Days", 199, 599], ["The Tea Seller's Diary", 149, 499], ["Python for Everyone", 299, 899], ["Tales from Malwa", 129, 399], ["Maths Without Fear", 199, 699]] },
    Home: { code: "HOM", brands: ["Gharana", "Cosy Nest", "Annapurna"], things: [["Cotton Bedsheet", 499, 2499], ["Wall Clock", 299, 1799], ["Steel Bucket", 249, 899], ["Door Mat", 129, 599], ["Curtain Set", 699, 3499], ["Study Table", 2499, 8999]] },
    Toys: { code: "TOY", brands: ["Jhoola", "Little Genius"], things: [["Building Blocks", 299, 1999], ["Remote Car", 499, 2999], ["Wooden Puzzle", 199, 899], ["Soft Elephant", 249, 1299], ["Carrom Board", 899, 3499]] },
    Sports: { code: "SPO", brands: ["Chauka", "FitBharat"], things: [["Cricket Bat", 699, 5999], ["Yoga Mat", 299, 1499], ["Steel Dumbbells", 799, 3999], ["Badminton Racket", 399, 2999], ["Skipping Rope", 99, 399], ["Football", 349, 1499]] },
  };
  const every = Object.entries(SHOP).flatMap(([category, s]) => s.things.flatMap((t) => s.brands.flatMap((brand) => COLOURS.map((c) => ({ category, code: s.code, t, brand, c })))));
  return d.mix(every.filter((x) => x.category !== "Books" || x.c[1] === "WHT" || x.c[1] === "BLU")).slice(0, 240).map(({ category, code, t: [name, low, high], brand, c }, i) => {
    const reviews = d.chance(0.12) ? 0 : Math.floor(d.roll() ** 3 * 4200) + 1, price = Math.max(low, Math.round((low + d.roll() ** 1.6 * (high - low)) / 50) * 50 - 1);
    return [i + 1, `${code}_${1001 + i}-${c[1]}`, `${brand} ${name}`, brand, category, c[0], d.chance(0.15) ? price + 0.5 : price, d.pick([0, 0, 0, 5, 10, 10, 15, 20, 25, 30, 40, 50]), d.chance(0.1) ? 0 : d.int(1, 320), reviews ? Math.min(5, Math.round((2.4 + d.roll() ** 0.7 * 2.6) * 10) / 10) : null, reviews, d.chance(0.45) ? null : d.pick(["SAVE_10", "SAVE_20", "FEST20%", "FEST50%", "NEWUSER", "FREESHIP", "COMBO_5"]), day("2024-01-05", d.int(0, 1080))];
  });
}

function movies(): Cell[][] {
  const d = dice(33), titles = new Set<string>();
  const A = "Silent Broken Golden Last Lost Midnight Paper Hidden Empty Crooked Burning Little Blue Forgotten Second".split(" "), N = "Monsoon River Letter Station Kite City Mango Garden Mirror Window Lantern Umbrella Train Bridge Temple".split(" ");
  const ONE = "Saathi Dhoop Baarish Safar Raasta Kahani Theatre Manzil Parchhai Chiraag Sannata Jugaad Tapri Lakeer Patang Gulmohar Dastak Naadan Halwa Karvaan Bansuri Aangan Mitti Chauraha".split(" ");
  const PLACE = "Indore Ujjain Kochi Shimla Varanasi Goa Mandu Jaisalmer".split(" "), WHO = "Rani Kabir Meera Gopal Zoya Bittu Nana Chutki".split(" ");
  const title = () => { const k = d.int(0, 9); return k < 3 ? `The ${d.pick(A)} ${d.pick(N)}` : k < 4 ? `${d.pick(A)} ${d.pick(N)}` : k < 5 ? `${d.pick(N)} of ${d.pick(PLACE)}` : k < 6 ? `Night Train to ${d.pick(PLACE)}` : k < 7 ? `${d.pick(WHO)} and the ${d.pick(N)}` : k < 8 ? `${d.pick(ONE)} 2` : d.pick(ONE); };
  while (titles.size < 200) titles.add(title());
  const directors = Array.from({ length: 34 }, () => { const p = person(d); return `${p.first} ${p.last}`; }), GENRES = ["Drama", "Comedy", "Action", "Thriller", "Romance", "Family", "Horror", "Documentary"], long = new Set<number>();
  return [...titles].map((name, i) => {
    const genre = d.often(GENRES), year = 2004 + Math.floor(d.roll() ** 0.55 * 23), few = d.chance(0.09), rating = few ? null : Math.round((3.4 + (d.roll() + d.roll()) * 3) * 10) / 10, votes = few ? d.int(0, 40) : Math.floor(200 + d.roll() ** 3 * 180_000);
    const budget = genre === "Documentary" ? d.int(5, 60) / 10 : genre === "Action" ? d.int(200, 2400) / 10 : d.int(20, 700) / 10, cinema = genre !== "Documentary" && !d.chance(0.18), made = cinema ? Math.round(budget * (0.2 + d.roll() ** 1.8 * 4) * 10) / 10 : null;
    let minutes = genre === "Documentary" ? d.int(48, 100) : d.int(92, 188); while (minutes > 165 && long.has(minutes)) minutes++; long.add(minutes);
    return [i + 1, name, d.pick(directors), d.often(["Hindi", "Tamil", "Telugu", "Marathi", "Malayalam", "English"]), genre, year, minutes, rating, votes, budget, made, genre === "Horror" ? d.pick(["UA 16+", "A"]) : genre === "Family" ? d.pick(["U", "UA 7+"]) : d.pick(["U", "UA 7+", "UA 13+", "UA 13+", "UA 16+"]), day(`${Math.max(year, 2021)}-01-10`, d.int(0, year >= 2026 ? 340 : between(`${Math.max(year, 2021)}-01-10`, "2026-12-20")))];
  });
}

function visits(): Cell[][] {
  const d = dice(44), CARE: Record<string, { doctors: string[]; why: string[]; perDay: [number, number]; old: number }> = {
    "General Medicine": { doctors: ["Dr. Anil Kulkarni", "Dr. Sana Shaikh"], why: ["High fever", "Dengue", "Stomach pain", "Food poisoning", "Weakness", "Typhoid"], perDay: [1200, 3200], old: 0 }, Orthopaedics: { doctors: ["Dr. Vikas Rathore", "Dr. Neha Gill"], why: ["Broken arm", "Knee pain", "Back pain", "Broken leg", "Shoulder pain"], perDay: [2800, 9000], old: 0 },
    Cardiology: { doctors: ["Dr. Meera Iyer", "Dr. Suresh Nair"], why: ["Chest pain", "High blood pressure", "Irregular heartbeat"], perDay: [6000, 21000], old: 45 }, Paediatrics: { doctors: ["Dr. Kavita Joshi", "Dr. Farhan Khan"], why: ["Cough and cold", "High fever", "Ear pain", "Asthma"], perDay: [900, 2600], old: -14 },
    Neurology: { doctors: ["Dr. Arjun Bose"], why: ["Severe headache", "Migraine", "Dizziness"], perDay: [4000, 12000], old: 20 }, Surgery: { doctors: ["Dr. Priya Reddy", "Dr. Rohan Das"], why: ["Appendix pain", "Hernia", "Gallstones"], perDay: [7000, 18000], old: 12 },
  }, bills = new Set<number>();
  const days = Array.from({ length: 250 }, () => d.int(0, between("2026-07-01", "2026-12-30"))).sort((a, b) => a - b);
  return days.map((at, i) => {
    const p = person(d), department = d.often(Object.keys(CARE)), c = CARE[department]!, age = c.old < 0 ? d.int(1, 14) : c.old ? d.int(c.old, 88) : d.int(5, 85), icu = (department === "Cardiology" || department === "Neurology" || department === "Surgery") && d.chance(0.3), stay = Math.max(1, Math.round(d.roll() ** 1.8 * (icu ? 18 : 10)));
    const came = day("2026-07-01", at), home = day(came, stay), gone = home <= "2026-12-31", nights = gone ? stay : Math.max(1, between(came, "2026-12-31"));
    let bill = nights * d.int(...c.perDay) + (icu ? nights * 9000 : 0) + d.int(300, 2500); while (bills.has(bill)) bill++; bills.add(bill);
    return [5001 + i, `${p.first} ${p.last}`, age, p.gender, d.often(["B+", "O+", "A+", "AB+", "O-", "B-", "A-", "AB-"]), d.often(["Indore", "Dewas", "Ujjain", "Bhopal", "Khandwa", "Ratlam", "Dhar"]), d.pick(c.doctors), department, d.pick(c.why), icu ? `ICU-${two(d.int(1, 12))}` : d.chance(0.35) ? `P-${d.int(201, 240)}` : `G-${d.int(101, 160)}`, came, gone ? home : null, d.chance(0.3) ? bill + 0.5 : bill, gone && !d.chance(0.14) ? d.often(["UPI", "Insurance", "Cash", "Card"]) : null];
  });
}

function tickets(): Cell[][] {
  const d = dice(55), CLASSES: Record<string, [coach: string, times: number, seats: number]> = { SL: ["S", 0.55, 72], "3A": ["B", 1.45, 64], "2A": ["A", 2.1, 46], "1A": ["H", 3.5, 18], CC: ["C", 1.2, 70] };
  const TRAINS: [no: number, name: string, from: string, to: string, at: string, km: number, classes: string[]][] = [
    [90121, "Malwa Sunrise Express", "Indore", "Delhi", "05:40:00", 830, ["SL", "3A", "2A", "1A"]], [90122, "Malwa Moonlight Express", "Delhi", "Indore", "21:15:00", 830, ["SL", "3A", "2A", "1A"]], [90233, "Rajwada Night Queen", "Indore", "Mumbai", "19:55:00", 760, ["SL", "3A", "2A", "1A"]], [90234, "Poha Jalebi Express", "Mumbai", "Indore", "22:30:00", 760, ["SL", "3A", "2A"]],
    [90345, "Upper Lake Shatabdi", "Bhopal", "Delhi", "15:10:00", 705, ["CC"]], [90456, "Kshipra Slow Passenger", "Ujjain", "Bhopal", "07:25:00", 185, ["SL", "CC"]], [90567, "Pink City Link", "Indore", "Jaipur", "16:45:00", 600, ["SL", "3A", "2A"]], [90678, "Deccan Orange Mail", "Nagpur", "Pune", "20:05:00", 890, ["SL", "3A", "2A"]],
    [90789, "Charminar Runner", "Hyderabad", "Mumbai", "23:20:00", 710, ["SL", "3A", "2A"]], [90890, "Silk Route Superfast", "Surat", "Indore", "11:35:00", 470, ["SL", "3A"]], [90901, "Garden City Express", "Bengaluru", "Hyderabad", "18:00:00", 610, ["SL", "3A", "2A"]], [90912, "Sahyadri Morning Mail", "Pune", "Mumbai", "06:10:00", 190, ["CC", "SL"]],
  ], seats = new Set<string>(), pnrs = new Set<string>();
  const booked = Array.from({ length: 320 }, () => Date.parse("2026-10-20T06:00:00Z") + d.int(0, between("2026-10-20", "2026-12-28") * 86_400)  * 1000).sort((a, b) => a - b);
  return booked.map((ms, i) => {
    const p = person(d), [no, train, from, to, at, km, classes] = d.often(TRAINS), cls = d.often(classes), [coach, times, most] = CLASSES[cls]!, bookedAt = new Date(ms).toISOString(), on = day(bookedAt.slice(0, 10), d.int(1, 45)), status = d.chance(0.72) ? "Confirmed" : d.pick(["Waiting", "RAC", "Cancelled"]);
    let pnr = ""; do pnr = String(d.int(2, 8)) + Array.from({ length: 9 }, () => d.int(0, 9)).join(""); while (pnrs.has(pnr)); pnrs.add(pnr);
    let seat: string | null = null; if (status === "Confirmed" || status === "RAC") { do seat = `${coach}${d.int(1, cls === "SL" ? 9 : cls === "1A" ? 1 : 4)}-${d.int(1, most)}`; while (seats.has(`${no}${on}${seat}`)); seats.add(`${no}${on}${seat}`); }
    return [70001 + i, pnr, `${p.first} ${p.last}`, d.int(4, 82), no, train, from, to, on, at, cls, seat, Math.round((60 + km * times) / 5) * 5 + (d.chance(0.25) ? 100 : 0), status, d.chance(km < 200 ? 0.9 : 0.55) ? null : d.pick(["Veg", "Veg", "Non-veg", "Jain"]), bookedAt.slice(0, 19).replace("T", " ")];
  });
}

const MAKE: Record<string, () => Cell[][]> = { employees, products, movies, hospital_visits: visits, train_tickets: tickets };
const show = (v: Cell) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`);
/** Numbers as MySQL writes them: a DECIMAL(10,2) always has two digits behind the point, and what is worked out from one has more. */
const DIGITS: Record<string, number> = { sale_price: 6, profit: 1, ...Object.fromEntries(PRACTICE_SETS.flatMap((s) => s.columns.flatMap(([n, t]) => { const m = /^DECIMAL\(\d+,(\d)\)/.exec(t); return m ? [[n, +m[1]!]] : []; }))) };
const said = (name: string, v: Cell) => (v === null ? "NULL" : typeof v === "number" && name in DIGITS ? v.toFixed(DIGITS[name]) : String(v));
const line = "-- " + "=".repeat(74);

/** The whole file, and the numbers the page shows beside it. SQLite stands in for MySQL here: for these questions both give the same. */
export function makePractice() {
  const rows = Object.fromEntries(PRACTICE_SETS.map((s) => [s.table, MAKE[s.table]!()])), lite = new DatabaseSync(":memory:"), tables: Record<string, { count: number; sample: string[][]; answers: { rows: number; first: string | null }[] }> = {};
  const part = (s: (typeof PRACTICE_SETS)[number], i: number) => {
    const wide = Math.max(...s.columns.map((c) => c[0].length)) + 2, all = rows[s.table]!;
    return `${line}\n-- ${i + 1}. ${s.table.toUpperCase()}: ${s.title.toLowerCase()}, ${all.length} rows\n--    ${s.about}\n${line}\n\nDROP TABLE IF EXISTS ${s.table};\nCREATE TABLE ${s.table} (\n${s.columns.map(([n, t, note], k) => `  ${n.padEnd(wide)}${t}${k < s.columns.length - 1 ? "," : ""}${note ? `  -- ${note}` : ""}`).join("\n")}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;\n\nINSERT INTO ${s.table}\n  (${s.columns.map((c) => c[0]).join(", ")})\nVALUES\n${all.map((r) => `  (${r.map(show).join(", ")})`).join(",\n")};\n`;
  };
  for (const s of PRACTICE_SETS) {
    const all = rows[s.table]!; if (all.some((r) => r.length !== s.columns.length)) throw new Error(`${s.table}: a row doesn't fit its columns`);
    lite.exec(`CREATE TABLE ${s.table} (${s.columns.map(([n, t]) => `${n} ${t.replace(/^VARCHAR\(\d+\)|^CHAR\(\d+\)|^DATETIME|^DATE|^TIME/, "TEXT COLLATE NOCASE").replace(/^DECIMAL\(\d+,\d\)/, "REAL")}`).join(", ")})`);
    const put = lite.prepare(`INSERT INTO ${s.table} VALUES (${s.columns.map(() => "?").join(", ")})`); for (const r of all) put.run(...r);
    tables[s.table] = { count: all.length, sample: all.slice(0, 3).map((r) => r.map((v, i) => said(s.columns[i]![0], v))), answers: s.questions.map((q) => {
      // MySQL reads \% as a real percent sign by itself. SQLite wants to be told.
      const got = lite.prepare(q.sql.replace(/LIKE ('[^']*\\[^']*')/g, "LIKE $1 ESCAPE '\\'")).all() as Record<string, Cell>[], first = got[0]; if (!first) throw new Error(`${s.table}: nothing answers "${q.ask}"`);
      // Without ORDER BY nobody knows which row comes first, so then only the number of rows is told.
      return { rows: got.length, first: /ORDER BY/.test(q.sql) ? Object.entries(first).slice(0, 3).map(([n, v]) => said(n, v)).join(", ") : null };
    }) };
  }
  const total = Object.values(rows).reduce((n, r) => n + r.length, 0);
  const sql = `${line}
-- CodeCitadel SQL practice: 5 tables, ${total} rows, one file
-- https://www.codecitadel.in/data-lab/sql
--
-- How to open it
--   MySQL Workbench:  File > Open SQL Script, choose this file, press the lightning button.
--   Command line:     mysql> SOURCE C:/Users/you/Downloads/codecitadel-sql-practice.sql;
--   phpMyAdmin:       Import, choose this file, Go.
--
-- It makes a database of its own, ${PRACTICE_DB}, and touches nothing else.
-- Broke something? Run the file again, and everything is new.
-- All people, products, films and trains are made up.
${line}

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS ${PRACTICE_DB} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ${PRACTICE_DB};

${PRACTICE_SETS.map(part).join("\n")}
${line}
-- Did it work? You should see five tables with their rows.
${line}

${PRACTICE_SETS.map((s) => `SELECT '${s.table}' AS table_name, COUNT(*) AS number_of_rows FROM ${s.table}`).join("\nUNION ALL ")};

${line}
-- ${PRACTICE_SETS.reduce((n, s) => n + s.questions.length, 0)} questions. Write each answer under its question.
-- The answers, and how many rows you should get, are on the page above.
${line}
${PRACTICE_SETS.map((s) => `\n-- ${s.table}\n${s.questions.map((q, i) => `-- ${i + 1}. [${q.topic}] ${q.ask}`).join("\n\n")}\n`).join("")}`;
  if (/[^\x20-\x7e\n]/.test(sql)) throw new Error("Only plain letters, or Windows shows them wrong.");
  return { sql, made: { bytes: Buffer.byteLength(sql), tables } };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { sql, made } = makePractice(); mkdirSync("public/practice", { recursive: true });
  writeFileSync("public/practice/codecitadel-sql-practice.sql", sql); writeFileSync("src/lib/data-lab/practice-file.json", JSON.stringify(made, null, 1) + "\n");
  console.log(`${Math.round(made.bytes / 1024)} kB. ${Object.entries(made.tables).map(([t, x]) => `${t} ${x.count}`).join(", ")}`);
}
