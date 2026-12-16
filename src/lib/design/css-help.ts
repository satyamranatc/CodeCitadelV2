/**
 * Finds the slips that make a browser quietly ignore a line of CSS: a missing semicolon, a misspelt word, a size without a unit,
 * a class that isn't on the page. `fits` is the browser's own CSS.supports, so nothing here has to know every property.
 */
export interface Slip { line: number; text: string }
export type Fits = (prop: string, value: string) => boolean;

const COMMON = "align-items align-self background background-color background-image border border-bottom border-collapse border-color border-left border-radius border-right border-style border-top border-width bottom box-shadow box-sizing color column-gap cursor display flex flex-direction flex-grow flex-wrap font font-family font-size font-style font-weight gap grid-auto-rows grid-column grid-row grid-template-columns grid-template-rows height justify-content justify-items left letter-spacing line-height list-style margin margin-bottom margin-left margin-right margin-top max-height max-width min-height min-width object-fit opacity outline overflow padding padding-bottom padding-left padding-right padding-top place-items position right row-gap text-align text-decoration text-transform top transform transition vertical-align white-space width z-index".split(" ");
const UK: Record<string, string> = { colour: "color", "background-colour": "background-color", "border-colour": "border-color", "text-colour": "color", "text-color": "color", "font-color": "color", "font-colour": "color", "text-size": "font-size", "corner-radius": "border-radius", "align-text": "text-align" };
const PIXELS = /^(width|height|min-|max-|font-size|padding|margin|border|gap|row-gap|column-gap|top|right|bottom|left|letter-spacing)/;

/** How many letters have to change to turn one word into the other. */
function steps(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length]!;
}
const nearest = (word: string) => UK[word] ?? COMMON.map((c) => [steps(word, c), c] as const).filter(([n]) => n <= Math.max(1, Math.floor(word.length / 4))).sort((a, b) => a[0] - b[0])[0]?.[1];

/** `page` tells which classes, ids and tags there are. Without it, names aren't looked at. */
export function slipsOf(css: string, fits: Fits, page?: Pick<Document, "querySelector">): Slip[] {
  // Comments and quoted words become spaces, so a bracket or semicolon inside them doesn't count.
  const blank = (s: string) => s.replace(/[^\n]/g, " "), text = css.replace(/\/\*[\s\S]*?(\*\/|$)/g, blank).replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, (s) => `"${blank(s.slice(1, -1))}"`);
  const slips: Slip[] = [], lineAt = (i: number) => css.slice(0, i).split("\n").length, open: { at: number; rules: boolean }[] = [];
  const first = (from: number, part: string) => from + part.length - part.trimStart().length;
  const selector = (part: string, from: number) => {
    const sel = part.trim(), at = lineAt(first(from, part));
    if (!sel) return void slips.push({ line: at, text: "These curly brackets need a name in front, such as h1 or .card" });
    if (/^[^{]*:[^{]*;/.test(sel)) return void slips.push({ line: at, text: "This line is outside any curly brackets, so the browser skips it" });
    if (!page || sel.startsWith("@") || sel.includes("*")) return;
    const plain = sel.replace(/::?(hover|focus|focus-visible|focus-within|active|visited|link|before|after|marker|placeholder|checked|open|disabled|selection)\b/g, "");
    try {
      if (page.querySelector(plain)) return;
      const one = /^[a-z][\w-]*$/i.test(plain) && !/^(html|body)$/i.test(plain) ? plain : "";
      slips.push({ line: at, text: one && page.querySelector(`.${one}`) ? `“${one}” is a class here, so it needs a dot: .${one}` : `Nothing on the page matches ${sel}` });
    } catch { slips.push({ line: at, text: `“${sel}” isn’t a name the browser understands` }); }
  };
  const declaration = (part: string, from: number, closed: boolean) => {
    const own = part.trim(); if (!own) return;
    const start = first(from, part), colon = own.indexOf(":"), line = lineAt(start);
    if (colon < 0) {
      const eq = /^([\w-]+)\s*=/.exec(own);
      return void slips.push({ line, text: eq ? `Use a colon here, not an equals sign: ${eq[1]}:` : `“${own.split("\n")[0]!.slice(0, 40)}” needs a colon between the property and its value` });
    }
    const prop = own.slice(0, colon).trim().toLowerCase(), raw = css.slice(start + colon + 1, start + own.length), value = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*!important\s*$/i, "").trim();
    if (prop.startsWith("--") || prop.startsWith("-")) return;
    const lost = /\n\s*[a-z-]+\s*:/i.exec(own.slice(colon + 1));
    if (lost) return void slips.push({ line: lineAt(start + colon + 1 + own.slice(colon + 1, colon + 1 + lost.index).trimEnd().length), text: "This line needs a semicolon at the end" });
    if (/\s/.test(prop)) return void slips.push({ line, text: "Something before this line isn’t finished. Look for a missing semicolon or bracket" });
    if (!fits(prop, "inherit")) { const near = nearest(prop); return void slips.push({ line, text: `“${prop}” isn’t a CSS property${near ? `. Did you mean ${near}?` : ""}` }); }
    if (!value) return void (closed && slips.push({ line, text: `${prop} has no value yet` }));
    if (/var\(/.test(value) || fits(prop, value)) return;
    const unit = PIXELS.test(prop) && /(^|\s)-?\d*\.?[1-9]\d*(?=\s|$)/.exec(value), hash = /^#?[\da-f]{3,8}$/i.test(value) && /colou?r|background/.test(prop);
    slips.push({ line, text: /\d\s+(px|%|rem|em)\b/.test(value) ? "There can’t be a space between a number and its unit" : unit ? `A size needs a unit: ${unit[0].trim()}px` : hash ? `A colour code starts with # and has 3 or 6 letters after it` : `${prop} doesn’t understand “${value.split("\n")[0]!.slice(0, 40)}”` });
  };
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!, inside = open.at(-1);
    if (c === "{") {
      const part = text.slice(from, i);
      if (inside && !inside.rules) { slips.push({ line: lineAt(inside.at), text: "This { is never closed. Add a } after its last line" }); return slips; }
      selector(part, from); open.push({ at: i, rules: /^\s*@(media|supports|keyframes|layer|container)/i.test(part) }); from = i + 1;
    } else if (c === "}") {
      if (!inside) { slips.push({ line: lineAt(i), text: "There is a } here with no { before it" }); return slips; }
      if (!inside.rules) declaration(text.slice(from, i), from, true);
      open.pop(); from = i + 1;
    } else if (c === ";" && inside && !inside.rules) { declaration(text.slice(from, i), from, true); from = i + 1; }
    else if (c === ";" && !inside) { if (!/^\s*@/.test(text.slice(from, i))) slips.push({ line: lineAt(first(from, text.slice(from, i))), text: "This line is outside any curly brackets, so the browser skips it" }); from = i + 1; }
  }
  const last = open.at(-1);
  if (last) slips.push({ line: lineAt(last.at), text: "This { is never closed. Add a } after its last line" });
  return slips;
}
