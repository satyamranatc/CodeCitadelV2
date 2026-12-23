/** Examples are written short in the notes' files. A reader sees them with a line for each thing, so nobody has to scroll sideways to read code. */
const WIDE = 64;

/** One rule on one line while it's short, otherwise a line for each declaration. */
export function tidyCss(css: string): string {
  if (css.split("\n").every((l) => l.length <= WIDE)) return css;
  const out: string[] = []; let deep = 0, word = "", round = 0; const pad = () => "  ".repeat(deep), put = (s: string) => { if (s.trim()) out.push(pad() + s.trim()); };
  for (let i = 0; i < css.length; i++) {
    const c = css[i]!;
    if (css.startsWith("/*", i)) { const end = css.indexOf("*/", i) + 2, note = css.slice(i, end), alone = !css.slice(0, i).split("\n").at(-1)!.trim(); if (alone || !out.length) { put(word); word = ""; put(note); } else if (word.trim()) word += note; else out[out.length - 1] += ` ${note}`; i = end - 1; continue; }
    if (c === "(") round++; if (c === ")") round--;
    if (c === "{" && !round) {
      // The whole rule on one line, if it fits and holds no other rule.
      const end = css.indexOf("}", i), body = css.slice(i + 1, end), one = `${word.trim()} { ${body.trim().replace(/\s+/g, " ")} }`;
      if (!body.includes("{") && !body.includes("/*") && pad().length + one.length <= WIDE) { out.push(pad() + one); i = end; } else { out.push(`${pad()}${word.trim()} {`); deep++; }
      word = ""; continue;
    }
    if (c === "}" && !round) { if (word.trim()) put(`${word.trim()};`); word = ""; deep--; out.push(`${pad()}}`); continue; }
    if (c === ";" && !round) { put(`${word.trim()};`); word = ""; continue; }
    if (c === "\n" && !word.trim()) { if (css[i + 1] === "\n" && out.length && out.at(-1) !== "") out.push(""); word = ""; continue; }
    word += c === "\n" ? (/grid-template-areas/.test(word) ? "\n" + pad() + "  " : " ") : c;
    word = /grid-template-areas/.test(word) ? word.replace(/\n +(?= )/g, `\n${pad()}  `).replace(/(\n +) +/g, `\n${pad()}  `) : word.replace(/ {2,}/g, " ");
  }
  put(word);
  return out.join("\n").trim();
}

const BLOCK = /^(div|p|h[1-6]|ul|ol|li|dl|dt|dd|section|article|main|header|footer|nav|aside|form|fieldset|legend|figure|figcaption|table|caption|thead|tbody|tr|details|summary|dialog|label|button|img|input|small|select|option|datalist|blockquote|hr)$/;
/** Breaks long lines between elements and between words, and moves what's inside to the right. Text in `pre` stays as it is. */
export function tidyHtml(html: string): string {
  if (/<(pre|textarea)\b/.test(html) || html.split("\n").every((l) => l.length <= WIDE + 8)) return html;
  type Node = { open: string; tag: string; kids: (Node | string)[] };
  const root: Node = { open: "", tag: "", kids: [] }, stack = [root];
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<\/([\w-]+)>|<([\w-]+)(?:"[^"]*"|[^">])*>|[^<]+/g)) {
    const top = stack.at(-1)!; if (m[1]) { stack.pop(); continue; }
    if (m[2]) { const n: Node = { open: m[0].replace(/\s+/g, " "), tag: m[2].toLowerCase(), kids: [] }; top.kids.push(n); if (!/^(img|input|br|hr|meta|link|source|path|circle|rect)$/.test(n.tag)) stack.push(n); } else if (m[0].startsWith("<!--")) top.kids.push(m[0]); else { const t = m[0].replace(/\s+/g, " "); if (t !== " " || top.kids.length) top.kids.push(t); }
  }
  /** A link around a heading and a paragraph is laid out like a block too. */
  const big = (n: Node): boolean => BLOCK.test(n.tag) || (n.tag === "a" && /class=/.test(n.open) && flat(n).length > WIDE) || n.kids.some((k) => typeof k !== "string" && big(k) && !/^(small|label|button|input|img|select)$/.test(k.tag));
  const none = /^(img|input|br|hr|path|circle|rect|source)$/, flat = (n: Node | string): string => typeof n === "string" ? n : `${n.open}${n.kids.map(flat).join("")}${none.test(n.tag) ? "" : `</${n.tag}>`}`;
  const wrap = (text: string, pad: string) => { const lines: string[] = []; let line = ""; for (const w of text.trim().match(/(?:<[^>]*>|[^\s<])+/g) ?? []) { if (line && (pad + line + w).length > WIDE + 6) { lines.push(pad + line); line = ""; } line += (line ? " " : "") + w; } if (line) lines.push(pad + line); return lines; };
  const draw = (n: Node, pad: string): string[] => {
    const one = flat(n).trim(); if ((pad + one).length <= WIDE + 8) return [pad + one];
    if (none.test(n.tag)) return [pad + one];
    // Long class lists and the like: the opening tag stays whole, because a broken one is harder to read.
    const inner = pad + "  ", rows: string[] = []; let run = "";
    const flush = () => { if (run.trim()) rows.push(...wrap(run, inner)); run = ""; };
    for (const k of n.kids) if (typeof k !== "string" && big(k)) { flush(); rows.push(...draw(k, inner)); } else run += flat(k);
    flush(); return [`${pad}${n.open}`, ...rows, `${pad}</${n.tag}>`];
  };
  const out: string[] = []; let run = "";
  const flush = () => { if (run.trim()) out.push(...wrap(run, "")); run = ""; };
  for (const k of root.kids) if (typeof k !== "string" && (big(k) || flat(k).length > WIDE)) { flush(); out.push(...draw(k, "")); } else run += flat(k);
  flush(); return out.join("\n");
}
