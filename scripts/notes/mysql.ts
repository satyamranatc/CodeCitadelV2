/**
 * Runs SQL on real MySQL, so nothing in the notes is a guess. There is no MySQL on this computer, so a small page
 * opens the same compiler students use (OneCompiler) and hands back what it printed. Started by `npm run notes`.
 */
import { createServer } from "node:http";

const PAGE = `<!doctype html><title>Checking the notes</title><body style="font:18px system-ui;margin:2rem"><p id=s>Starting</p><iframe id=f width=900 height=480 src="https://onecompiler.com/embed/mysql?hideRun=true&listenToEvents=true&codeChangeEvent=true"></iframe><script>
const H="https://onecompiler.com",f=document.getElementById("f"),say=(t)=>document.getElementById("s").textContent=t;
const run=(sql)=>new Promise((done)=>{const tell=(m)=>f.contentWindow.postMessage(m,H),files=[{name:"queries.sql",content:sql}];let filled=false,again;
const end=(r)=>{clearInterval(fill);clearInterval(again);clearTimeout(limit);removeEventListener("message",hear);done(r)};
const fill=setInterval(()=>tell({eventType:"populateCode",language:"mysql",files}),400),limit=setTimeout(()=>end(null),45000);
const hear=(e)=>{if(e.origin!==H||!e.data||typeof e.data!=="object")return;const held=Array.isArray(e.data.files)&&e.data.files.some((x)=>x?.content?.trim()===sql.trim());
if(!filled&&held){filled=true;clearInterval(fill);const go=()=>tell({eventType:"triggerRun"});setTimeout(go,500);again=setInterval(go,5000)}
if(held&&e.data.action==="runComplete")end(e.data.result??{})};addEventListener("message",hear)});
(async()=>{for(;;){const j=await(await fetch("/job")).json();if(j.done){say("Done. You can close this tab.");return}say("Running "+j.at);let r=await run(j.sql);if(!r){f.src=f.src;r=await run(j.sql)}await fetch("/result",{method:"POST",body:JSON.stringify({id:j.id,r})})}})()
</script>`;
export interface Ran { stdout: string; stderr: string }

/** Gives back what MySQL printed for each program, in order. Open the address it prints in any browser. */
export function runMysql(programs: { at: string; sql: string }[], each: (i: number, r: Ran) => void = () => {}, port = 8095): Promise<Ran[]> {
  const out: Ran[] = [];
  return new Promise((done, fail) => {
    const server = createServer((req, res) => {
      const json = (x: object) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(x)); };
      if (req.url === "/job") { const p = programs[out.length]; return json(p ? { id: out.length, ...p } : { done: true }); }
      if (req.url !== "/result") { res.setHeader("Content-Type", "text/html"); return res.end(PAGE); }
      let body = ""; req.on("data", (d) => { body += d; }).on("end", () => {
        const { id, r } = JSON.parse(body) as { id: number; r: Record<string, string | null> | null };
        json({ ok: true });
        if (!r) { server.close(); return fail(new Error(`No answer from the compiler for ${programs[id]!.at}`)); }
        if (id !== out.length) return;
        out.push({ stdout: r.stdout ?? r.output ?? "", stderr: [r.stderr, r.exception].filter(Boolean).join("\n") }); each(id, out[id]!); console.log(`${out.length}/${programs.length} ${programs[id]!.at}`);
        if (out.length === programs.length) { server.close(); done(out); }
      });
    }).listen(port, "localhost", () => console.log(`Open http://localhost:${port} in a browser to run ${programs.length} programs on MySQL.`));
  });
}
