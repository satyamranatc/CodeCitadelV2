import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compile } from "tailwindcss";
import { livePage, SIZES } from "../../src/lib/live-page";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export interface Live { at: string; html: string; css?: string; made?: string; raw?: boolean; sizes?: boolean; fixed?: number }
/** Opens every live example in a real Chrome. Gives its height on a phone and on a laptop, and says which lines of CSS or HTML the browser doesn't understand. */
export function lookAt(list: Live[]): { tall: [number, number]; wrong: string[] }[] {
  if (!list.length) return [];
  const dir = mkdtempSync(join(tmpdir(), "live-")), data = list.map((l) => ({ css: l.made ? "" : l.css ?? "", html: l.html, page: livePage(l.html.replaceAll('src="/', `src="file://${process.cwd()}/public/`), l.made ?? l.css, l.raw).replace("img-src 'self'", "img-src 'self' file:"), wide: l.sizes ? [SIZES[0]![1], SIZES[0]![1]] : [313, 830] }));
  const script = `const L=${JSON.stringify(data).replace(/</g, "\\u003c")};
const wrongIn=(l)=>{const out=[];const s=new CSSStyleSheet();s.replaceSync(l.css);
 const bare=l.css.replace(/\\/\\*[\\s\\S]*?\\*\\//g,"").replace(/@property[^{]*\\{[^}]*\\}/g,"");
 for(const m of bare.matchAll(/(?:^|[;{}])\\s*(-?-?[a-z][\\w-]*)\\s*:\\s*([^;{}]+)(?=[;}])/g)){const[,p,v]=m;if(p.startsWith("--")||v.includes("var("))continue;if(!CSS.supports(p,v.replace(/!important/,"").trim()))out.push("CSS: "+p+": "+v);}
 const open=[],none=/^(area|br|col|hr|img|input|link|meta|source|track|wbr|path|circle|rect|line|use|!doctype)$/i;
 for(const m of l.html.replace(/<!--[\\s\\S]*?-->/g,"").matchAll(/<(\\/?)([a-z!][\\w-]*)(?:"[^"]*"|[^">])*>/gi)){const t=m[2].toLowerCase();if(none.test(t))continue;if(!m[1])open.push(t);else if(open.pop()!==t){out.push("HTML: </"+t+"> closes the wrong thing");break;}}
 if(open.length)out.push("HTML: never closed: "+open);return out;};
(async()=>{const out=[];for(const l of L){const tall=[];const side=[];for(const w of l.wide){const f=document.createElement("iframe");f.sandbox="allow-same-origin";f.style.cssText="border:0;display:block;height:60px;width:"+w+"px";const done=new Promise(r=>f.onload=r);f.srcdoc=l.page;document.body.append(f);await done;const d=f.contentDocument;await Promise.all([...d.images].map(i=>i.complete?0:new Promise(r=>i.onload=i.onerror=r)));tall.push(Math.max(60,d.documentElement.scrollHeight));side.push(d.documentElement.scrollWidth-w);f.remove();}
out.push({tall,side,wrong:wrongIn(l)});}const p=document.createElement("pre");p.id="out";p.textContent=JSON.stringify(out);document.body.append(p);})();`;
  try {
    writeFileSync(join(dir, "all.html"), `<!DOCTYPE html><meta charset="utf-8"><body><script>${script}</script>`);
    const dom = execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--allow-file-access-from-files", "--disable-web-security", `--user-data-dir=${join(dir, "me")}`, "--virtual-time-budget=60000", "--dump-dom", `file://${join(dir, "all.html")}`], { encoding: "utf8", maxBuffer: 1 << 28, timeout: 100_000, stdio: ["ignore", "pipe", "ignore"] });
    const text = /<pre id="out">([\s\S]*?)<\/pre>/.exec(dom)?.[1]; if (!text) throw new Error("Chrome measured nothing");
    const got = JSON.parse(text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&")) as { tall: [number, number]; side: number[]; wrong: string[] }[];
    return got.map(({ tall, side, wrong }) => ({ tall, wrong: [...wrong, ...(side.some((n) => n > 1) ? [`wider than its frame by ${side}`] : [])] }));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** The real CSS for the class names in this HTML, and the names Tailwind has never heard of. */
export async function tailwind(html: string, more = ""): Promise<{ css: string; unknown: string[] }> {
  const names = [...new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(/\s+/)).filter(Boolean))], make = async (l: string[]) => (await compile(`@import "tailwindcss";\n${more.replace(/@import "tailwindcss";/, "")}`, { base: process.cwd(), loadStylesheet: async (_id, base) => ({ path: "tailwindcss/index.css", base, content: readFileSync("node_modules/tailwindcss/index.css", "utf8") }) })).build(l);
  const none = (await make([])).length, unknown: string[] = [];
  for (const n of names) if (!/^(group|peer|dark)(\/\w+)?$/.test(n) && (await make([n])).length === none) unknown.push(n);
  return { css: (await make(names)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/: +/g, ":").trim(), unknown };
}
