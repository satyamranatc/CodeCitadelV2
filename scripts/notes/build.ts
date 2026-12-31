/**
 * Turns the chapters in scripts/notes/<subject>/ into what the site shows: `npm run notes`. Write there, never in the JSON.
 * In the Excel notes every formula is worked out by src/lib/sheet.ts and has to give the answer below it. `::: quiz` holds questions, `@sheet` a small sheet that counts, `@file` a download, `@art show` a sheet that moves and `@art film` a film. scripts/notes/sheets.ts says how each is written.
 * Every ```run block is really run. SQL goes through MySQL and its result is kept in results.json, so only new or changed ones run again.
 * Python, Java and the terminal of the Git and DevOps notes run on this computer. There, `file=name` after ``` also puts the block into the folder of every example below it. `in=Asha|20` after ```run is what the reader types. The PySpark and pandas examples begin with their start.py, which the page adds when somebody copies one, and `args=a,b` is what a script is started with. In the pandas notes `run more` goes on from the example above it, and a first line `#: ...` says what is on the chart. One subject only: `npm run notes python`.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Block, Body } from "../../src/lib/notes-types";
import { minutesOf } from "../../src/lib/reading-time";
import { readRun, withTables } from "../../src/lib/sql-result";
import { runMysql, type Ran } from "./mysql";
import { runJava } from "./java";
import { runJs } from "./js";
import { runPython } from "./python";
import { keepCharts, runCells } from "./pandas";
import { runSpark } from "./pyspark";
import { runShell, splitSetup } from "./shell";
import { lookAt, tailwind } from "./live";
import { compileApp, tryApps, writeReact } from "./react";
import { animate, fileCard, film, liveSheet, questions, wrongAnswer } from "./sheets";
import { tidyCss, tidyHtml } from "./tidy";

const SUBJECT = process.argv[2] ?? "sql", isSql = SUBJECT === "sql", isSpark = SUBJECT === "pyspark", isPandas = SUBJECT === "pandas", isReact = SUBJECT === "react", isExcel = SUBJECT === "excel", isShell = SUBJECT === "git" || SUBJECT === "devops", isJava = SUBJECT.startsWith("java") && SUBJECT !== "javascript", dir = `scripts/notes/${SUBJECT}`, setup = isSql ? readFileSync(`${dir}/tables.sql`, "utf8").trim() : isSpark || isPandas ? readFileSync(`${dir}/start.py`, "utf8").trim() : "", keep = `${dir}/results.json`;
const saved: Record<string, Ran> = existsSync(keep) ? JSON.parse(readFileSync(keep, "utf8")) : {};
const hash = (s: string) => createHash("sha256").update(s).digest("base64url").slice(0, 16);
type Code = Extract<Block, { t: "code" }>;
interface Job { at: string; code: Code; program: string; fails: boolean; files: Record<string, string>; args: string[] }
const jobs: Job[] = [], cells: string[] = [], lives: { at: string; code: Code; bad: boolean; tw: boolean }[] = [], apps: { at: string; code: Code; steps: string[]; bad: boolean }[] = [];

/** Curly quotes in the words, never inside code. */
const curl = (s: string) => s.replace(/`[^`]*`|"|'/g, (m, at: number) => (m.length > 1 ? m : /[\s(*]|^$/.test(s.slice(Math.max(0, at - 1), at)) && s[at + 1] !== undefined && /[^\s,.]/.test(s[at + 1]!) ? (m === '"' ? "“" : "‘") : m === '"' ? "”" : "’"));
const curlAll = (b: Block): Block => b.t === "code" ? b : b.t === "quiz" ? { ...b, items: b.items.map((x) => ({ ...x, q: curl(x.q), why: curl(x.why), ...(x.options && { options: x.options.map(curl) }) })) } : b.t === "sheet" ? { ...b, q: curl(b.q), caption: curl(b.caption), sheet: { ...b.sheet, tasks: b.sheet.tasks.map((x) => ({ ...x, ...(x.hint && { hint: curl(x.hint) }) })) } } : b.t === "file" ? { ...b, name: curl(b.name), about: curl(b.about) } : b.t === "ul" || b.t === "ol" ? { ...b, items: b.items.map(curl) } : b.t === "table" ? { ...b, head: b.head.map(curl), rows: b.rows.map((r) => r.map(curl)) } : b.t === "art" ? { ...b, caption: curl(b.caption), data: JSON.parse(JSON.stringify(b.data).replace(/(\p{L})'(?=\p{L})/gu, "$1’")) } : b.t === "ask" || b.t === "try" ? { ...b, q: curl(b.q) } : "text" in b ? { ...b, text: curl(b.text) } : b;

/** The cuts of the screenshots, which scripts/notes/shots.ts makes. A chapter names one and marks places by their pixel in the raw picture. */
const shots = isExcel ? (JSON.parse(readFileSync(`${dir}/shots.json`, "utf8")) as Record<string, [string, number, number, number, number]>) : {};
function place(data: Record<string, unknown>, name: string) {
  if (name === "show") return animate(data as unknown as Parameters<typeof animate>[0]);
  if (name === "film") return film(data.film as string);
  if (name !== "shot") return data;
  const { shot, alt, marks = [] } = data as { shot: string; alt: string; marks?: [number, number, string][] }, cut = shots[shot];
  if (!cut || !existsSync(`public/notes/${SUBJECT}/${shot}.webp`)) throw new Error(`there is no screenshot called ${shot}`);
  const [, x0, y0, w, h] = cut, at = (v: number, from: number, size: number) => { const p = Math.round(((v - from) / size) * 1000) / 10; if (p < 0 || p > 100) throw new Error(`${shot}: a mark at ${v} is outside the picture`); return p; };
  return { src: `/notes/${SUBJECT}/${shot}.webp`, w, h, alt: curl(alt), ...(marks.length && { marks: marks.map(([x, y, t]) => [at(x, x0, w), at(y, y0, h), curl(t)]) }) };
}

function parse(text: string, at: string, files: Record<string, string> = {}): Block[] {
  const L = text.split("\n"), out: Block[] = []; let i = 0;
  const special = (l: string) => /^(#|```|:::|@art|@sheet |@file |\||- |\d+\. )/.test(l) || !l.trim();
  while (i < L.length) {
    const l = L[i]!, where = `${at}:${i + 1}`;
    if (!l.trim()) { i++; continue; }
    const h = /^(##|###) (.+)/.exec(l);
    if (h) { out.push({ t: h[1] === "##" ? "h2" : "h3", text: h[2]! }); i++; continue; }
    if (l.startsWith("```")) {
      const [head = "", typed] = l.slice(3).split(" in="), [kind = "", ...flags] = head.trim().split(" "), from = ++i;
      while (i < L.length && L[i] !== "```") i++;
      const all = L.slice(from, i++), alt = isPandas && all[0]?.startsWith("#: ") ? all.shift()!.slice(3) : "", typedIn = all.join("\n"), sql = isShell ? splitSetup(typedIn)[1] : typedIn, named = flags.find((f) => f.startsWith("file="))?.slice(5), lone = flags.includes("lone"), code: Code = { t: "code", sql, ...(lone && { lone }), ...(flags.includes("away") && { away: true }), ...(kind !== "run" && kind !== "sql" && { lang: kind }), ...(kind === "run" && !isSql && { lang: isShell ? "bash" : isJava ? "java" : isSpark ? "pyspark" : isPandas ? "pandas" : isReact ? "javascript" : "python" }), ...(typed !== undefined && { input: typed.split("|").join("\n") }) };
      // `more` goes on from the example above, as the next cell of a notebook does.
      if (isPandas && kind === "run") { code.before = flags.includes("more") ? [...cells] : undefined; if (!code.before) { cells.length = 0; delete code.before; } if (!flags.includes("fails")) cells.push(sql); if (alt) code.chart = { src: "", w: 0, h: 0, alt }; }
      // ```live, the HTML, then %% and the CSS. `raw` leaves out the calm font, `sizes` lets the reader choose a screen, `h=240` keeps one height, `bad` is wrong on purpose. With `tw` the classes are Tailwind's, and what stands after %% is for Tailwind.
      if (kind === "live") { const [short = "", rules] = sql.split(/\n%%\n/), html = tidyHtml(short), css = rules === undefined ? undefined : tidyCss(rules), h = Number(flags.find((f) => f.startsWith("h="))?.slice(2)); code.sql = html; code.lang = "html"; code.live = { ...(css !== undefined && { css }), ...(flags.includes("raw") && { raw: true }), ...(flags.includes("sizes") && { sizes: true }), ...(h && { fixed: h }), tall: [h || 0, h || 0] }; lives.push({ at: where, code, bad: flags.includes("bad"), tw: flags.includes("tw") }); }
      // ```app, a React example that really runs. After %% comes its CSS, if any, and after a second %% what the check presses and has to see: `click Add`, `type Name=Asha`, `see Hello`, `not Error`, `wait 500`. `bad` may warn, because the mistake is the point.
      if (kind === "app") { const [jsx = "", css = "", steps = ""] = sql.split(/^%%$/m).map((x) => x.trim()); code.sql = jsx; code.lang = "jsx"; try { code.live = { app: compileApp(jsx), ...(css && { css: tidyCss(css) }), tall: [0, 0] }; } catch (e) { throw new Error(`${where}: ${(e as Error).message}`); } apps.push({ at: where, code, steps: steps.split("\n").filter(Boolean), bad: flags.includes("bad") }); }
      if (kind === "run") jobs.push({ at: where, code, program: isShell ? typedIn : lone || !isSql ? sql : withTables(setup, sql), fails: flags.includes("fails"), files: { ...files }, args: flags.find((f) => f.startsWith("args="))?.slice(5).split(",") ?? [] });
      // ```excel Sheet, the formula, then `>> what it shows`.
      if (kind === "excel") { const L2 = sql.split("\n"), shows = L2.filter((x) => x.startsWith(">> ")).map((x) => x.slice(3)); code.sql = L2.filter((x) => !x.startsWith(">> ")).join("\n"); if (shows.length) code.print = shows.join("\n"); if (flags[0]) code.at = flags[0]; if (code.print && isExcel) { const wrong = wrongAnswer(code.sql, code.at ?? "", code.print); if (wrong) throw new Error(`${where}: ${wrong}`); } }
      if (named) files[named] = `${sql}\n`;
      out.push(code); continue;
    }
    if (l.startsWith("::: ")) {
      const [, kind = "", q = ""] = /^::: (\w+) ?(.*)/.exec(l)!, from = ++i;
      while (i < L.length && L[i] !== ":::") i++;
      if (i >= L.length) throw new Error(`${where}: this ::: is never closed`);
      if (kind === "quiz") { try { out.push({ t: "quiz", items: questions(L.slice(from, i++).join("\n")) }); } catch (e) { throw new Error(`${where}: ${(e as Error).message}`); } continue; }
      const blocks = parse(L.slice(from, i++).join("\n"), where, files);
      if (kind === "ask" || kind === "try") out.push({ t: kind, q, blocks });
      else if (kind === "class" || kind === "mistake" || kind === "remember") out.push({ t: "note", kind, blocks });
      else throw new Error(`${where}: what is "${kind}"?`);
      continue;
    }
    // A file to take home, and a small sheet that the reader fills in on the page. Both only in the Excel notes.
    if (l.startsWith("@file ")) { try { out.push({ t: "file", ...fileCard(l.slice(6), at.split(":")[0]!) }); } catch (e) { throw new Error(`${where}: ${(e as Error).message}`); } i++; continue; }
    if (l.startsWith("@sheet ")) { const from = ++i; while (i < L.length && L[i] !== "@end") i++; const inner = L.slice(from, i++), last = inner.at(-1) ?? "", caption = last.startsWith("{") || last.endsWith("}") ? "" : inner.pop()!; try { out.push({ t: "sheet", ...liveSheet(l.slice(7), inner.join("\n")), caption }); } catch (e) { throw new Error(`${where}: ${(e as Error).message}`); } continue; }
    if (l.startsWith("@art ")) {
      const from = ++i; while (i < L.length && L[i] !== "@end") i++;
      const inner = L.slice(from, i++), caption = inner.pop() ?? "", json = inner.join("\n").trim();
      try { out.push({ t: "art", name: l.slice(5).trim(), data: json ? place(JSON.parse(json) as Record<string, unknown>, l.slice(5).trim()) : null, caption }); } catch (e) { throw new Error(`${where}: ${(e as Error).message}`); }
      continue;
    }
    if (l.startsWith("|")) { const rows: string[][] = []; while (L[i]?.startsWith("|")) rows.push(L[i++]!.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.replaceAll("\\|", "|").trim())); out.push({ t: "table", head: rows[0]!, rows: rows.slice(2) }); continue; }
    const item = /^(- |\d+\. )/.exec(l);
    if (item) { const ul = item[1] === "- ", items: string[] = []; while (L[i] && (ul ? /^- / : /^\d+\. /).test(L[i]!)) items.push(L[i++]!.replace(/^(- |\d+\. )/, "")); out.push({ t: ul ? "ul" : "ol", items }); continue; }
    const from = i; while (i < L.length && !special(L[i]!)) i++;
    if (i === from) throw new Error(`${where}: can't read "${l}"`);
    out.push({ t: "p", text: L.slice(from, i).join(" ") });
  }
  return out.map(curlAll);
}

async function main() {
  const files = readdirSync(dir).filter((f) => f.endsWith(".md")).sort(), chapters: Body["chapters"] = {}, list: { slug: string; title: string; about: string; covers: string[]; part?: string; body: true }[] = [];
  for (const f of files) {
    const [head = "", ...rest] = readFileSync(`${dir}/${f}`, "utf8").split("\n---\n"), title = /^# (.+)/m.exec(head)![1]!, about = /^> (.+)/m.exec(head)![1]!, slug = f.replace(/^\d+-|\.md$/g, ""), part = /^part: (.+)/m.exec(head)?.[1];
    const blocks = parse(rest.join("\n---\n"), f);
    chapters[slug] = blocks; list.push({ slug, title: curl(title), about: curl(about), covers: blocks.flatMap((b) => (b.t === "h2" ? [b.text] : [])), ...(part && { part }), body: true });
  }
  if (isPandas) return finish(chapters, list, runNotebook());
  if (!isSql) return finish(chapters, list, (await runHere()) + (await look()));
  const todo = [...new Map(jobs.filter((j) => !saved[hash(j.program)]).map((j) => [hash(j.program), { at: j.at, sql: j.program }]))];
  if (todo.length) { const ran = await runMysql(todo.map(([, p]) => p), (i, r) => { saved[todo[i]![0]] = r; writeFileSync(keep, JSON.stringify(saved, null, 1)); }); console.log(`${ran.length} ran.`); }
  const used = new Set(jobs.map((j) => hash(j.program)));
  for (const k of Object.keys(saved)) if (!used.has(k)) delete saved[k];
  writeFileSync(keep, `${JSON.stringify(saved, null, 1)}\n`);

  let bad = 0;
  for (const j of jobs) {
    const r = saved[hash(j.program)]!, { out: own, error } = readRun(r);
    if (Boolean(error) !== j.fails) { bad++; console.error(`${j.at}: ${j.fails ? "should have failed but didn't" : error}`); }
    if (own.length) j.code.out = own;
    if (error) j.code.error = error;
    // MySQL says nothing at all for a SELECT that finds no rows.
    if (!own.length && !error && /^\s*(select|with)/i.test(j.code.sql)) j.code.empty = true;
  }
  finish(chapters, list, bad);
}
/** Every live example is opened in Chrome once, so that a mistake in one never reaches a reader. */
async function look() {
  let bad = 0;
  if (apps.length) { writeReact(); for (const [i, r] of (await tryApps(apps.map((a) => ({ js: a.code.live!.app!, css: a.code.live!.css, steps: a.steps, bad: a.bad })))).entries()) { const a = apps[i]!; a.code.live!.tall = r.tall; if (!a.bad) for (const w of r.wrong) { bad++; console.error(`${a.at}: ${w}`); } } }
  for (const l of lives) if (l.tw) { const { css, unknown } = await tailwind(l.code.sql, l.code.live!.css); l.code.live!.made = css; for (const u of unknown) { bad++; console.error(`${l.at}: Tailwind doesn't know ${u}`); } }
  for (const [i, r] of lookAt(lives.map(({ at, code }) => ({ at, html: code.sql, ...code.live }))).entries()) {
    const l = lives[i]!; if (!l.code.live!.fixed) l.code.live!.tall = r.tall;
    if (!l.bad) for (const w of r.wrong) { bad++; console.error(`${l.at}: ${w}`); }
  }
  return bad;
}
function runNotebook() {
  let bad = 0; const ran = runCells(setup, jobs.map((j) => ({ before: j.code.before ?? [], code: j.program }))), src = keepCharts(ran.map((r) => r.chart));
  for (const [i, j] of jobs.entries()) {
    const r = ran[i]!, alt = j.code.chart?.alt; delete j.code.chart;
    if (Boolean(r.error) !== j.fails) { bad++; console.error(`${j.at}: ${j.fails ? "should have failed but didn't" : r.error}`); }
    if (!r.text && !r.error && !r.grids.length && !r.chart) { bad++; console.error(`${j.at}: shows nothing`); }
    if (Boolean(r.chart) !== Boolean(alt)) { bad++; console.error(`${j.at}: ${alt ? "has words for a chart but draws none" : "draws a chart, so its first line has to say what is on it: #: ..."}`); }
    if (r.text) j.code.print = r.text;
    if (r.error) j.code.error = r.error;
    if (r.grids.length) j.code.out = r.grids;
    if (r.note) j.code.note = r.note;
    if (r.chart) j.code.chart = { src: src[i]!, w: r.chart.w, h: r.chart.h, alt: curl(alt ?? "") };
  }
  return bad;
}
/** Without Spark on this computer the last results still count, but only while not one example has changed. */
function spark() {
  const seen: { sql: string; print?: string; error?: string }[] = [], walk = (x: unknown) => { if (!x || typeof x !== "object") return; const b = x as { t?: string; sql: string; print?: string; error?: string }; if (b.t === "code" && (b.print || b.error)) seen.push(b); Object.values(x).forEach(walk); };
  try { return runSpark(setup, jobs.map((j) => ({ code: j.program, files: j.files, args: j.args }))); }
  catch (e) {
    const old = JSON.parse(readFileSync("src/lib/notes-body/pyspark.json", "utf8")) as Body; walk(old.chapters);
    if (!(e as Error).message.includes("need a Python") || old.setup !== setup || seen.length !== jobs.length || jobs.some((j, i) => j.code.sql !== seen[i]!.sql)) throw e;
    console.log("No Spark here. No example has changed, so the last results stay."); return seen.map((b) => ({ out: b.print ?? "", error: b.error ?? "" }));
  }
}
async function runHere() {
  let bad = 0; const ready = isJava ? await runJava(jobs.map((j) => ({ program: j.program, input: j.code.input ?? "" }))) : isSpark ? spark() : [];
  for (const [i, j] of jobs.entries()) {
    const { out, error } = ready[i] ?? (isShell ? runShell(j.program, j.files) : isReact ? runJs(j.program, j.files) : undefined) ?? runPython(j.program, j.code.input ?? "", SUBJECT === "ai");
    if (Boolean(error) !== j.fails) { bad++; console.error(`${j.at}: ${j.fails ? "should have failed but didn't" : error}`); }
    if (!out && !error) { bad++; console.error(`${j.at}: prints nothing`); }
    if (out) j.code.print = out;
    if (error) j.code.error = error;
  }
  return bad;
}
function finish(chapters: Body["chapters"], list: unknown[], bad: number) {
  if (bad) process.exit(1);
  const body: Body = { setup, updated: new Date().toISOString().slice(0, 10), chapters };
  writeFileSync(`src/lib/notes-body/${SUBJECT}.json`, JSON.stringify(body));
  const all = JSON.parse(readFileSync("src/lib/subjects.json", "utf8")) as { slug: string; minutes?: number; chapters: unknown[] }[], mine = all.find((s) => s.slug === SUBJECT)!;
  mine.chapters = list; mine.minutes = Object.values(chapters).reduce((n, b) => n + minutesOf(b), 0);
  writeFileSync("src/lib/subjects.json", subjectsText(all));
  const words = JSON.stringify(chapters).split(/\s+/).length;
  console.log(`${list.length} chapters, ${jobs.length + lives.length + apps.length} examples run, about ${words} words.`);
}
let subjectsText = (all: unknown) => JSON.stringify(all);
{ const raw = readFileSync("src/lib/subjects.json", "utf8"); const gap = [0, 1, 2].find((n) => JSON.stringify(JSON.parse(raw), null, n) === raw.trim()); if (gap) subjectsText = (all) => `${JSON.stringify(all, null, gap)}\n`; }
void main();
