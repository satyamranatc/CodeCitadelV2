/**
 * Takes the pictures of the tour on the landing page again, and finds where its arrow should point.
 * It only works on this computer, with a made up class, and needs Google Chrome.
 *
 *   1. Seed a local database: npm run db:seed, with MONGODB_URI on a local database whose name ends in _dev.
 *   2. Start the app on it: npm run dev, with the same MONGODB_URI, DEV_AUTH=1 and every key for email, AI and calls left empty.
 *   3. MONGODB_URI=... node scripts/tour-shots.mjs wide     then seed again, and the same with: phone
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import mongoose from "mongoose";
import sharp from "sharp";

const SITE = process.env.TOUR_SITE ?? "http://localhost:3000", DB = process.env.MONGODB_URI ?? "";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_dev$/.test(DB) || !/^http:\/\/localhost:/.test(SITE)) { console.error("Use a local database whose name ends in _dev, and the app on localhost."); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function browser() {
  const port = 9377, dir = mkdtempSync(`${tmpdir()}/tour-`);
  const p = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--hide-scrollbars", "--disable-site-isolation-trials", "--disable-features=IsolateOrigins,site-per-process", "--use-fake-ui-for-media-stream", "about:blank"], { stdio: "ignore" });
  let t; for (let i = 0; i < 40 && !t; i++) { await sleep(250); t = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((a) => a.find((x) => x.type === "page")).catch(() => null); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === "Page.javascriptDialogOpening") { send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}); return; } if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((ok, no) => { const n = ++id; wait.set(n, (d) => (d.error ? no(new Error(method + JSON.stringify(d.error))) : ok(d.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
  const js = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(e.slice(0, 80) + " " + r.exceptionDetails.exception?.description); return r.result.value; };
  const b = { send, js, close: () => { ws.close(); p.kill(); },
    size: (w, h, phone) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: !!phone }),
    as: (uid) => send("Network.setCookie", { name: "cc_dev_user", value: uid, url: SITE }),
    dark: (on) => send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: on ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }] }),
    go: async (path, ms = 1100) => { await send("Page.navigate", { url: SITE + path }); await sleep(600); for (let i = 0; i < 60; i++) { if (await js("document.readyState==='complete'").catch(() => 0)) break; await sleep(250); } await sleep(ms); await js("document.querySelectorAll('nextjs-portal').forEach(e=>e.remove())"); },
    shot: async (file) => { await js("document.querySelectorAll('nextjs-portal').forEach(e=>e.remove())"); const r = await send("Page.captureScreenshot", { format: "png" }); await sharp(Buffer.from(r.data, "base64")).resize(phone ? 720 : 1600).webp({ quality: 80 }).toFile(file); } };
  return b;
}
await mongoose.connect(DB); const db = mongoose.connection.db; const end = () => mongoose.disconnect();
const uid = async (n) => (await db.collection("users").findOne({ name: n }))._id;
/** The smallest visible thing with these words, or a css selector. */
const find = (q, n = 0) => `(()=>{const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=="hidden"};const q=${JSON.stringify(q)};const all=q.startsWith("css:")?[...document.querySelectorAll(q.slice(4))]:q.startsWith("~")?[...document.querySelectorAll("main span,main a,main button")].filter(e=>e.innerText?.trim()===q.slice(1)):[...document.querySelectorAll("button,a,summary,label,[role=button],[role=option],[role=radio],h2,h3")].filter(e=>e.innerText?.trim().replace(/\\s+/g," ").startsWith(q));const e=all.filter(vis)[${n}];return e})()`;
const kit = (b) => { const box = async (q, n) => { const r = await b.js(`(()=>{const e=${find(q, n)};if(!e)return null;const q=e.getBoundingClientRect();if(q.bottom>innerHeight-8||q.top<0)e.scrollIntoView({block:"center",behavior:"instant"});const m=e.getBoundingClientRect(),o=document.elementFromPoint(m.x+m.width/2,m.y+m.height/2);if(o&&!e.contains(o)&&!o.contains(e))e.scrollIntoView({block:"center",behavior:"instant"});const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height].map(Math.round)})()`); if (!r) throw new Error("not found " + q); return r; };
  const click = async (q, n, ms = 1500) => { const [x, y, w, h] = await box(q, n), p = { x: x + w / 2, y: y + h / 2, button: "left", clickCount: 1 }; await b.send("Input.dispatchMouseEvent", { type: "mousePressed", ...p }); await b.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...p }); await sleep(ms); };
  const type = async (q, text, n) => { await b.js(`${find(q, n)}.focus()`); await b.send("Input.insertText", { text }); await sleep(400); };
  const words = () => b.js(`[...document.querySelectorAll("button,a,input,textarea,select,summary")].filter(e=>e.getBoundingClientRect().width>1).map(e=>e.tagName[0]+":"+(e.innerText||e.placeholder||e.ariaLabel||e.name||"").trim().replace(/\\s+/g," ").slice(0,40)).join(" | ")`);
  return { box, click, type, words }; };
const phone = process.argv[2] === "phone", only = process.argv[3], W = phone ? 390 : 1240, H = phone ? 720 : 775, size = phone ? "phone" : "wide", dir = `public/tour/${size}`; mkdirSync(dir, { recursive: true });
const a = await uid("Aarav Sharma"), t = await uid("Kavita Joshi"), B = db.collection("batches"), py = await B.findOne({ code: "PYEVE7" }), c = "/classes/" + py._id, mid = await db.collection("exams").findOne({ title: "Python mid-term" }), work = await db.collection("classwork").findOne({ title: /Student marks/ });
const b = await browser(), k = kit(b), boxes = {}; await b.size(W, H, phone); await b.dark(false);
const s = async (id, target, n) => { await sleep(300); if (target) await k.box(target, n); await sleep(400); const box = target ? await k.box(target, n) : null; await b.js(`document.activeElement?.blur?.();document.querySelectorAll("[data-sonner-toast]").forEach(e=>e.remove())`); await b.shot(`${dir}/${id}.webp`); boxes[id] = box && box.map((v, i) => +((v / (i % 2 ? H : W)) * 100).toFixed(2)); console.log("ok", id, boxes[id]); };
const go = async (name, f) => { if (only && !only.split(",").includes(name)) return; try { await f(); } catch (e) { console.log("ERR", name, e.message.slice(0, 160)); await b.shot(`${tmpdir()}/tour-err-${name}.webp`); } };
const T = () => b.as(String(t)), A = () => b.as(String(a));
await b.go("/login"); await go("login", async () => { await b.js(`[...document.querySelectorAll("section")].find(e=>/Local test/.test(e.innerText))?.remove()`); await s("s1a", "Create a student account"); });
await go("join", async () => { await B.updateOne({ _id: py._id }, { $pull: { students: a } }); await A(); await b.go("/classes"); await s("s2a", "Join a class"); await k.click("Join a class"); await k.type("css:input[name=code]", "PYEVE7"); await s("s2b", "Join class"); await k.click("Join class", 0, 3500); await s("s2c"); });
await B.updateOne({ _id: py._id }, { $addToSet: { students: a } });
await go("att", async () => { await T(); await b.go(c + "/attendance"); await s("t6a", "Save attendance"); });
await go("code", async () => { await T(); await b.go(c); await s("t1a", "Copy code"); });
await go("live", async () => {
  await T(); await b.go(c + "/live"); await k.type("css:input[placeholder*=topic]", "Loops in Python"); await s("t2a", "css:main form button"); await k.click("css:main form button", 0, 5000); await s("t2b", "Questions"); await k.click("Questions");
  await k.click("Ask a question");
  await k.type("css:form textarea", "How many times does this loop run?  for i in range(5)"); for (const [i, v] of ["4", "5", "6", "It never stops"].entries()) await k.type(`css:fieldset input:not([type=radio])`, v, i);
  await b.js(`document.querySelector('[aria-label="B is correct"]')?.click()`); await sleep(300); await s("t3a", "css:form button[type=submit]"); await k.click("css:form button[type=submit]", 0, 2500);
  const act = await db.collection("liveactivities").findOne({ status: { $ne: "closed" } }, { sort: { _id: -1 } });
  await A(); await b.go("/dashboard", 2500); await s("s3a", "Join live class"); await b.go("/live/" + py._id, 4500);
  await s("s3b", "css:[aria-label=Options] button", 1); await k.click("css:[aria-label=Options] button", 1, 6000); await s("s3c");
  await db.collection("livesessions").updateOne({ _id: act?.session }, [{ $set: { attendance: { $concatArrays: ["$attendance", { $map: { input: py.students.filter((x) => String(x) !== String(a)).slice(0, 10), as: "s", in: { $mergeObjects: [{ $first: "$attendance" }, { student: "$$s" }] } } }] } } }]); if (act) { const others = py.students.filter((x) => String(x) !== String(a)).slice(0, 10); for (const [i, x] of others.entries()) { const o = ["B", "B", "A", "B", "C"][i % 5]; await db.collection("liveresponses").insertOne({ activity: act._id, session: act.session, batch: py._id, student: x, selectedOption: o, isCorrect: o === "B", marksEarned: o === "B" ? act.marks : 0, submittedAt: new Date() }); } }
  await T(); await b.go("/live/" + py._id, 4500); await k.click("Questions", 0, 2500); await s("t3b", "Close and show result"); await k.click("Close and show result", 0, 6000); await k.click("How many times", 0, 1200); await s("t3c"); });
await go("hw", async () => { await T(); await b.go(c + "/classwork"); await s("t4a", "Homework Pick"); await k.click("Homework Pick", 0, 2500); await k.type("css:[role=dialog] input", "Loops: day 1"); await b.js(`${find("css:[role=dialog] summary")}.click()`); await sleep(400); await b.js(`[...document.querySelectorAll("[role=dialog] input[type=checkbox]")].slice(1,4).forEach(e=>e.click())`); await sleep(400); await s("t4b", "css:[role=dialog] button.bg-brand"); });
await go("mark", async () => { await T(); await b.go(c + "/classwork"); await k.click("Start marking", 0, 3000); await k.type("css:input[name=grade]", "18"); await k.type("css:textarea[name=feedback]", "Good work. Try it once with 0 units too."); await s("t5a", "Return to student"); });
await go("exam", async () => { await T(); await b.go("/exams"); await s("t7a", "New exam"); await b.go("/exams/new"); await k.type("css:main input:not([type=radio])", "Loops test"); await k.type("css:main input:not([type=radio])", "Python", 1); await k.type("css:main textarea", "Read each question twice. You have 30 minutes."); await s("t7b"); });
await go("prog", async () => { await T(); await b.go("/students"); await s("t8a", "AS Aarav"); await b.go(c + "/people/" + a, 2500); await s("t8b"); });
await go("work", async () => { await A(); await b.go(`${c}/classwork/${work._id}`); await k.type("css:main textarea", "marks = [67, 81, 45, 90, 72]\nhigh = low = marks[0]\ntotal = 0\nfor m in marks:\n    if m > high: high = m\n    if m < low: low = m\n    total += m\nprint(high, low, total / 5)"); await s("s4a", "Turn in"); await k.click("Turn in", 0, 3000); await s("s4b"); });
await go("prac", async () => { await A(); await b.go("/problems"); await s("s5a", "Solve it"); await b.go("/problems/0-hello-world", 9000); await s("s5b"); });
await go("take", async () => { await A(); await b.go("/exams"); await s("s6a", "~Start"); await b.go("/exams/" + mid._id); await k.click("Start exam", 0, 5000); await k.click("Start exam", 0, 5000); await s("s6b"); });
await go("report", async () => { await A(); await b.go("/results", 2500); await s("s7a"); });
const file = "src/lib/tour-boxes.json", all = { ...JSON.parse(readFileSync(file, "utf8")) };
all[size] = only ? { ...all[size], ...boxes } : boxes;
writeFileSync(file, `{\n${Object.entries(all).map(([k, v]) => `  "${k}": {\n${Object.entries(v).map(([id, b]) => `    "${id}": ${JSON.stringify(b)}`).join(",\n")}\n  }`).join(",\n")}\n}\n`);
b.close(); await end();
