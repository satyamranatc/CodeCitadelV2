import { checkProgram, readResults, type RunResult } from "./checks";
import type { LabFile } from "./labs";

const HOST = "https://onecompiler.com";
let frame: HTMLIFrameElement | null = null, shownLang = "", line: Promise<unknown> = Promise.resolve();

/** Opens the compiler out of sight, so the editor someone is typing in is never touched. */
function open(lang: string) {
  if (frame?.isConnected && shownLang === lang) return frame;
  frame?.remove();
  const f = document.createElement("iframe");
  f.src = `${HOST}/embed/${lang}?hideRun=true&listenToEvents=true&codeChangeEvent=true`;
  f.setAttribute("sandbox", "allow-scripts allow-same-origin"); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.title = "Checker";
  f.style.cssText = "position:fixed;left:0;bottom:0;width:900px;height:500px;border:0;opacity:0;pointer-events:none;z-index:-1;transform:translateX(-100%)";
  document.body.append(f); shownLang = lang;
  return (frame = f);
}
/** Opens the compiler early, so the first run is quicker. */
export const warm = (lang: string) => void open(lang);
function once(lang: string, files: LabFile[], inputs: string[]): Promise<RunResult[] | null> {
  const mark = `R${crypto.randomUUID().replaceAll("-", "")}`, program = checkProgram(lang, files, inputs, mark), f = open(lang), script = program[1]!.content;
  return new Promise((done) => {
    const tell = (m: object) => f.contentWindow?.postMessage(m, HOST);
    let filled = false, again: ReturnType<typeof setInterval>;
    const end = (r: RunResult[] | null) => { clearInterval(fill); clearInterval(again); clearTimeout(limit); window.removeEventListener("message", hear); done(r); };
    const fill = setInterval(() => tell({ eventType: "populateCode", language: lang, files: program }), 400);
    const limit = setTimeout(() => end(null), 45_000);
    const hear = (e: MessageEvent) => {
      if (e.origin !== HOST || e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      const held = Array.isArray(e.data.files) && e.data.files.some((x: LabFile) => x?.content?.trim() === script.trim());
      if (!filled && held) { filled = true; clearInterval(fill); const go = () => tell({ eventType: "triggerRun" }); setTimeout(go, 500); /* A run asked for too early is ignored, so it is asked for again. Asking twice does nothing. */ again = setInterval(go, 4000); }
      if (held && e.data.action === "runComplete") { const r = readResults(String(e.data.result?.stdout ?? ""), mark, inputs.length); if (r) end(r); }
    };
    window.addEventListener("message", hear);
  });
}
/** Runs SQL on MySQL and gives back everything it printed. The note at the end makes every run different, because the compiler says nothing about code it already has. */
function onceSql(sql: string): Promise<{ stdout: string; stderr: string } | null> {
  const code = `${sql.trimEnd()}\n-- ${crypto.randomUUID()}`, f = open("mysql"), files: LabFile[] = [{ name: "queries.sql", content: code }];
  return new Promise((done) => {
    const tell = (m: object) => f.contentWindow?.postMessage(m, HOST);
    let filled = false, again: ReturnType<typeof setInterval>;
    const end = (r: { stdout: string; stderr: string } | null) => { clearInterval(fill); clearInterval(again); clearTimeout(limit); window.removeEventListener("message", hear); done(r); };
    const send = () => tell({ eventType: "populateCode", language: "mysql", files }), fill = setInterval(send, 400), limit = setTimeout(() => end(null), 25_000); send();
    const hear = (e: MessageEvent) => {
      if (e.origin !== HOST || e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      const held = Array.isArray(e.data.files) && e.data.files.some((x: LabFile) => x?.content?.trim() === code);
      if (!filled && held) { filled = true; clearInterval(fill); const go = () => tell({ eventType: "triggerRun" }); setTimeout(go, 300); again = setInterval(go, 4000); }
      if (held && e.data.action === "runComplete") { const r = e.data.result ?? {}; end({ stdout: String(r.stdout ?? r.output ?? ""), stderr: [r.stderr, r.exception].filter(Boolean).join("\n") }); }
    };
    window.addEventListener("message", hear);
  });
}
export function runSql(sql: string) {
  const job = line.then(async () => (await onceSql(sql)) ?? (frame?.remove(), onceSql(sql)));
  line = job.catch(() => null);
  return job;
}
/** Runs a Python script (including Pandas & Matplotlib) and returns stdout/stderr. */
function oncePython(code: string): Promise<{ stdout: string; stderr: string } | null> {
  const tagged = `${code.trimEnd()}\n# ${crypto.randomUUID()}`, f = open("python"), files: LabFile[] = [{ name: "main.py", content: tagged }];
  return new Promise((done) => {
    const tell = (m: object) => f.contentWindow?.postMessage(m, HOST);
    let filled = false, again: ReturnType<typeof setInterval>;
    const end = (r: { stdout: string; stderr: string } | null) => { clearInterval(fill); clearInterval(again); clearTimeout(limit); window.removeEventListener("message", hear); done(r); };
    const send = () => tell({ eventType: "populateCode", language: "python", files }), fill = setInterval(send, 400), limit = setTimeout(() => end(null), 35_000); send();
    const hear = (e: MessageEvent) => {
      if (e.origin !== HOST || e.source !== f.contentWindow || !e.data || typeof e.data !== "object") return;
      const held = Array.isArray(e.data.files) && e.data.files.some((x: LabFile) => x?.content?.trim() === tagged);
      if (!filled && held) { filled = true; clearInterval(fill); const go = () => tell({ eventType: "triggerRun" }); setTimeout(go, 350); again = setInterval(go, 4000); }
      if (held && e.data.action === "runComplete") { const r = e.data.result ?? {}; end({ stdout: String(r.stdout ?? r.output ?? ""), stderr: [r.stderr, r.exception].filter(Boolean).join("\n") }); }
    };
    window.addEventListener("message", hear);
  });
}
export function runPython(code: string) {
  const job = line.then(async () => (await oncePython(code)) ?? (frame?.remove(), oncePython(code)));
  line = job.catch(() => null);
  return job;
}
/** Runs one program against every input, one program at a time. Null means the compiler couldn't be reached. */
export function runTests(lang: string, files: LabFile[], inputs: string[]) {
  const job = line.then(async () => (await once(lang, files, inputs)) ?? (frame?.remove(), once(lang, files, inputs)));
  line = job.catch(() => null);
  return job;
}
