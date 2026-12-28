/** Writes the website's little characters into the phone app, with names in place of colours so they follow its theme. `npm run app:art` */
import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RoadArt } from "../src/components/roadmap-art";
import { COURSE_ART } from "../src/lib/courses";
import type { ArtName } from "../src/lib/roadmaps";

const COLOR: Record<string, string> = { brand: "brand", "brand-strong": "brandStrong", "brand-mid": "brandMid", "brand-pale": "brandPale", "gold-mark": "goldMark" };
const attrs = (list: string) => list.split(/\s+/).map((c) => {
  const [, what, name] = /^(fill|stroke)-(.+)$/.exec(c) ?? [];
  if (c === "opacity-60") return 'opacity="0.6"';
  if (!what) return "";
  if (name === "none" || name === "white") return `${what}="${name}"`;
  const hex = /^\[(#[\da-f]+)\]$/i.exec(name!)?.[1]; if (hex) return `${what}="${hex}"`;
  if (!COLOR[name!]) throw new Error(`No colour for ${c}`);
  return `${what}="{${COLOR[name!]}}"`;
}).filter(Boolean).join(" ");
const names: ArtName[] = [...new Set<ArtName>([...COURSE_ART, "bubble", "trophy", "cup", "plant", "panda", "editor", "keyboard"])];
const out = Object.fromEntries(names.map((name) => [name, renderToStaticMarkup(createElement(RoadArt, { name })).replace(/ class="([^"]*)"/g, (_, c: string) => ` ${attrs(c)}`).replace(' aria-hidden="true"', "")
  // The tricks the characters do on the website, and the parts only seen then, stay there.
  .replace(/ data-trick="[^"]*"/, "").replace(/<(\w+) [^>]*opacity="0"[^>]*><\/\1>/g, "")]));
writeFileSync(new URL("../mobile/src/lib/art.ts", import.meta.url), `/** Made by \`npm run app:art\` from the website's drawings. Don't change it by hand. */\nexport const ART: Record<string, string> = ${JSON.stringify(out, null, 2)};\n`);
console.log(`${names.length} drawings, ${Math.round(JSON.stringify(out).length / 1024)} KB`);
