/**
 * Turns a student's App.jsx into JavaScript that a browser can run. It is small, because it only has to know JSX, `import` and `export`: everything
 * else is copied letter by letter. Each line keeps its number, so a mistake is reported where it is, and the mistakes people make while they learn
 * JSX are told in plain words. `tests/react-practice.test.ts` compares what it makes with esbuild.
 */
export interface JsxMistake { text: string; line: number }
class Stop extends Error { constructor(text: string, readonly line: number) { super(text); } }

/** What can be imported. A wrong name is told at once, as a real project would. */
export const REACT_NAMES = "Activity Children Component Fragment Profiler PureComponent StrictMode Suspense act cache cloneElement createContext createElement createRef forwardRef isValidElement lazy memo startTransition use useActionState useCallback useContext useDebugValue useDeferredValue useEffect useEffectEvent useId useImperativeHandle useInsertionEffect useLayoutEffect useMemo useOptimistic useReducer useRef useState useSyncExternalStore useTransition version".split(" ");
const DOM_NAMES = ["createPortal", "flushSync"], VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const SIGNS: Record<string, string> = { nbsp: "\u00a0", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", larr: "←", rarr: "→", uarr: "↑", darr: "↓", times: "×", divide: "÷", middot: "·", bull: "•", deg: "°", hearts: "♥", star: "☆", check: "✓", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", euro: "€", pound: "£" };
const signs = (s: string) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => (dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (SIGNS[name] ?? all)));
/** The line breaks of a piece and nothing else. */
const breaks = (s: string) => s.replace(/[^\n]/g, "");
const NOTE = "A comment inside JSX looks like this: {/* my note */}";
/** Whether a value may begin after this. Only there is `<` a tag, and `/` a pattern. */
const mayBegin = (before: string) => !before || /[(,=:[!&|?{};+\-*%<>~^]$/.test(before) || /(^|[^\w$.])(return|typeof|case|in|of|delete|void|throw|new|else|do|instanceof|yield|await|default)$/.test(before);
/** Text between tags: a line break with its spaces doesn't count, one space between words does. */
function tidyText(text: string): string {
  const lines = text.split(/\r?\n/), last = lines.findLastIndex((l) => /[^ \t]/.test(l));
  return signs(lines.map((l, i) => { let s = l.replace(/\t/g, " "); if (i) s = s.replace(/^ +/, ""); if (i < lines.length - 1) s = s.replace(/ +$/, ""); return s && i !== last && i < last ? `${s} ` : s; }).join(""));
}

/** `part` is a piece of code, such as a check, that can't import or export anything. */
function translate(src: string, part: boolean): { js: string; app: string | null } {
  let i = 0, app: string | null = null;
  const lineAt = (at: number) => { let n = 1; for (let k = 0; k < at; k++) if (src[k] === "\n") n++; return n; };
  const stop = (text: string, at = i): never => { throw new Stop(text, lineAt(at)); };
  const match = (re: RegExp) => { re.lastIndex = i; return re.exec(src); };

  function importing(): string {
    const at = i, m = match(/import\s*(?:([\w$*{}\s,]+?)\s*from\s*)?(["'])([^"'\n]*)\2[ \t]*;?/y);
    if (!m) return stop('This import isn’t complete. It looks like this: import { useState } from "react";');
    i += m[0].length; const [all, names, , from] = m;
    if (!names && /\.css$/.test(from!)) return breaks(all);
    if (from === "react-dom/client") stop("The page already shows your App by itself, so you don’t need `react-dom/client` here.", at);
    if (from !== "react" && from !== "react-dom") stop(/^\./.test(from!) ? "There are no other files here. Write that component in this file." : `Only \`react\` can be imported here, not \`${from}\`.`, at);
    const known = from === "react" ? REACT_NAMES : DOM_NAMES, where = from === "react" ? "cc$.m.react" : "cc$.m.dom", out: string[] = [], inner = /\{([\s\S]*)\}/.exec(names ?? "")?.[1], whole = (names ?? "").replace(/\{[\s\S]*\}/, "").split(",").map((s) => s.trim()).filter(Boolean);
    for (const w of whole) out.push(`const ${w.replace(/^\*\s*as\s+/, "")}=${where};`);
    if (inner !== undefined) out.push(`const {${inner.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
      const [name, as] = s.split(/\s+as\s+/); if (!known.includes(name!)) { const near = known.find((k) => k.toLowerCase() === name!.toLowerCase()); stop(`\`${from}\` has nothing called \`${name}\`.${near ? ` Did you mean \`${near}\`?` : ""}`, at); }
      return as ? `${name}:${as}` : name;
    }).join(",")}}=${where};`);
    return out.join("") + breaks(all);
  }
  function exporting(): string {
    let m = match(/export\s+default\s+(?=(?:async\s+)?(?:function\b\s*\*?|class)\s*([A-Za-z_$][\w$]*))/y);
    if (m && m[1] !== "extends") { app = m[1]!; i += m[0].length; return breaks(m[0]); }
    m = match(/export\s+default\s+/y); if (m) { app = "default$"; i += m[0].length; return `const default$ = ${breaks(m[0])}`; }
    m = match(/export\s*\{([^}]*)\}[ \t]*;?/y); if (m) { app = /([\w$]+)\s+as\s+default/.exec(m[1]!)?.[1] ?? app; i += m[0].length; return breaks(m[0]); }
    m = match(/export\s+(?=(?:async|function|class|const|let|var)\b)/y); if (m) { i += m[0].length; return breaks(m[0]); }
    return stop("This export isn’t complete. It looks like this: export default function App() { … }");
  }
  function template(): string {
    const at = i; let out = "`"; i++;
    while (i < src.length) {
      if (src[i] === "\\") { out += src.slice(i, i + 2); i += 2; }
      else if (src[i] === "`") { i++; return `${out}\``; }
      else if (src.startsWith("${", i)) { const from = i; i += 2; out += `\${${code(true)}}`; if (src[i] !== "}") stop("This `${` is never closed.", from); i++; }
      else out += src[i++];
    }
    return stop("This text begins with a backtick and never ends.", at);
  }
  /** Copies JavaScript. `inside` stops at the bracket that ends a piece of JSX or a template. */
  function code(inside: boolean): string {
    let out = "", before = "", side = false; const open: [string, number][] = [];
    const add = (s: string, seen = s) => { out += s; before = (before + seen).slice(-80); if (seen.trim()) side = false; };
    while (i < src.length) {
      const c = src[i]!, from = i;
      if (src.startsWith("//", i) || src.startsWith("/*", i)) { const line = src[i + 1] === "/", end = src.indexOf(line ? "\n" : "*/", i + 2); if (end < 0 && !line) stop("This comment never ends. Close it with */."); i = end < 0 ? src.length : line ? end : end + 2; out += src.slice(from, i); continue; }
      if (c === '"' || c === "'") { i++; while (i < src.length && src[i] !== c && src[i] !== "\n") i += src[i] === "\\" ? 2 : 1; if (src[i] !== c) stop(`This text has no closing ${c === '"' ? "quote" : "single quote"}.`, from); i++; add(src.slice(from, i), '""'); continue; }
      if (c === "`") { add(template(), '""'); continue; }
      if (src.startsWith("<!--", i)) stop(NOTE);
      const begins = (c === "/" || c === "<") && mayBegin(before.trimEnd());
      if (c === "/" && begins) { const m = match(/\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/\w*/y); if (m) { i += m[0].length; add(m[0], '""'); continue; } }
      if (c === "<" && side && /^<[A-Za-z>]/.test(src.slice(i, i + 2))) stop("Two things stand side by side here, but only one can come back. Put them inside one `<div>`, or between `<>` and `</>`.");
      if (c === "<" && begins && match(/<\s*[A-Za-z_$>]/y)) { add(element(), "x)"); side = true; continue; }
      if (c === "," && inside && !open.length) stop("Two values stand between the same curly brackets, with a comma. Give each its own `{ }`.");
      if ("([{".includes(c)) open.push([c, i]);
      else if (")]}".includes(c)) {
        const o = open.pop();
        if (!o) { if (c === "}" && inside) return out; stop(`There is one \`${c}\` too many here.`); }
        else if ("([{".indexOf(o[0]) !== ")]}".indexOf(c)) stop(`This \`${c}\` doesn’t fit. The \`${o[0]}\` from line ${lineAt(o[1])} has to be closed first.`);
      } else if ((c === "i" || c === "e") && !open.length && !inside && !part && !/[\w$.]$/.test(before)) {
        if (match(/import\b(?!\s*\()/y)) { add(importing(), ";"); continue; }
        if (match(/export\b/y)) { const s = exporting(); add(s, s.trim() ? s : ";"); continue; }
      }
      i++; add(c);
    }
    const o = open.pop(); if (o) stop(`The \`${o[0]}\` from line ${lineAt(o[1])} is never closed.`, o[1]);
    return out;
  }
  /** A name keeps its shape where it can, so that a look at the finished code still finds `key` or `onClick`. */
  const prop = (key: string) => (/^[\w$]+$/.test(key) ? key : JSON.stringify(key));
  /** Skips spaces and comments between attributes, and keeps the line breaks. */
  const gap = () => { const from = i; for (let m; (m = match(/\s+|\/\*[\s\S]*?\*\/|\/\/[^\n]*/y)); ) i += m[0].length; return breaks(src.slice(from, i)); };
  function element(): string {
    const at = i; i++; let props = gap();
    if (src[i] === ">") { i++; return `cc$.h(cc$.m.react.Fragment,null${props}${children("", at)})`; }
    const name = match(/[A-Za-z_$][\w$-]*(?:[.:][\w$-]+)*/y)![0]; i += name.length;
    const tag = /^[a-z]/.test(name) && !name.includes(".") ? JSON.stringify(name) : name, made = () => (props.trim() ? `{${props}}` : `null${props}`);
    for (;;) {
      props += gap();
      if (i >= src.length) stop(`The tag \`<${name}\` is never finished. Its \`>\` is missing.`, at);
      if (src.startsWith("/>", i)) { i += 2; return `cc$.h(${tag},${made()})`; }
      if (src[i] === ">") { i++; break; }
      const from = i;
      if (src[i] === "{") { i++; const inner = code(true); if (src[i] !== "}") stop("This `{` is never closed.", from); i++; if (!/^\s*\.\.\./.test(inner)) stop("Between attributes, curly brackets only work with three dots, like `{...props}`.", from); props += `${inner},`; continue; }
      const key = match(/[A-Za-z_$][\w$:-]*/y)?.[0]; if (!key) stop(src[i] === "<" ? `The tag \`<${name}\` is missing its \`>\`.` : `\`${src[i]}\` can’t stand inside the tag \`<${name}>\`.`, src[i] === "<" ? at : i);
      i += key!.length; props += gap();
      if (src[i] !== "=") { props += `${prop(key!)}:true,`; continue; }
      i++; props += `${prop(key!)}:${gap()}`;
      if (src[i] === '"' || src[i] === "'") { const end = src.indexOf(src[i]!, i + 1); if (end < 0) stop(`The value of \`${key}\` has no closing quote.`, from); const text = src.slice(i + 1, end); i = end + 1; props += `${JSON.stringify(signs(text.replace(/\s*\n\s*/g, " ")))}${breaks(text)},`; }
      else if (src[i] === "{") { i++; const inner = code(true); if (src[i] !== "}") stop(`The \`{\` after \`${key}\` is never closed.`, from); i++; if (!inner.replace(/\/\*[\s\S]*?\*\//g, "").trim()) stop(`The curly brackets of \`${key}\` are empty.`, from); props += `${inner},`; }
      else if (src[i] === "<") props += `${element()},`;
      else stop(`The value of \`${key}\` needs quotes or curly brackets, like \`${key}="…"\` or \`${key}={…}\`.`, from);
    }
    if (VOID.has(name) && !match(new RegExp(`\\s*</\\s*${name}`, "y"))) stop(`Nothing goes inside \`<${name}>\`, so in JSX it closes itself: \`<${name} />\`.`, at);
    return `cc$.h(${tag},${made()}${children(name, at)})`;
  }
  function children(name: string, at: number): string {
    let out = ""; const unclosed = () => stop(name ? `\`<${name}>\` is never closed. Write \`</${name}>\` where it ends.` : "`<>` is never closed. Write `</>` where it ends.", at);
    for (;;) {
      const from = i;
      for (; i < src.length && src[i] !== "<" && src[i] !== "{"; i++) { if (src[i] === "}") { if (!src.includes(`</${name}`, i)) unclosed(); stop("There is a `}` in the text without its `{`."); } if (src[i] === ">") stop('A `>` can’t stand alone in the text. Is a tag before it complete? For the sign itself, write {">"}.'); }
      const text = src.slice(from, i), said = tidyText(text), a = i; if (said) out += `,${JSON.stringify(said)}`;
      out += breaks(text);
      if (i >= src.length) unclosed();
      if (src.startsWith("<!--", i)) stop(NOTE);
      const end = match(/<\s*\/\s*([\w$.:-]*)\s*(>?)/y);
      if (end) {
        i += end[0].length; if (!end[2]) stop(`\`</${end[1]}\` is missing its \`>\`.`, a);
        if (end[1] !== name) stop(`\`</${end[1]}>\` doesn’t fit here. \`<${name}>\` from line ${lineAt(at)} is still open, so \`</${name}>\` has to come first.`, a);
        return out + breaks(end[0]);
      }
      if (src[i] === "<") { if (!match(/<\s*[A-Za-z_$>]/y)) stop('A `<` begins a tag. For the sign itself, write {"<"}.'); out += `,${element()}`; continue; }
      i++; const inner = code(true); if (src[i] !== "}") stop("This `{` is never closed.", a); i++;
      out += inner.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "").trim() ? `,${inner}` : breaks(inner);
    }
  }
  const js = code(false); return { js, app };
}

/** One line of a check, which may have JSX in it. */
export const jsxPart = (src: string) => translate(src, true).js;
/** The whole file. `app` is the name of what it exports. */
export function readJsx(src: string): { js: string; app: string } | { mistake: JsxMistake } {
  try {
    const { js, app } = translate(src, false);
    return app ? { js, app } : { mistake: { text: "The page doesn’t know which component to show. Write `export default` in front of `function App()`.", line: 0 } };
  } catch (e) { if (e instanceof Stop) return { mistake: { text: e.message, line: e.line } }; throw e; }
}
