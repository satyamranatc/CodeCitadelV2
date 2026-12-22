/** Draws the little characters that stand in emails as PNGs, because mail apps show no SVG. `npm run email:art` */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { RoadArt } from "../src/components/roadmap-art";
import { BRAND_COLORS as C } from "../src/lib/email-look";
import type { ArtName } from "../src/lib/roadmaps";

const COLOR: Record<string, string> = { brand: C.brand, "brand-strong": C.brandStrong, "brand-mid": C.brandMid, "brand-pale": C.brandPale, "gold-mark": C.goldMark, none: "none", white: "#ffffff" };
const attrs = (list: string) => list.split(/\s+/).map((c) => {
  if (c === "opacity-60") return 'opacity="0.6"';
  const [, what, name] = /^(fill|stroke)-(.+)$/.exec(c) ?? []; if (!what) return "";
  const color = /^\[(#[\da-f]+)\]$/i.exec(name!)?.[1] ?? COLOR[name!]; if (!color) throw new Error(`No colour for ${c}`);
  return `${what}="${color}"`;
}).join(" ");
for (const name of ["bubble", "trophy", "target", "editor", "rocket", "books"] satisfies ArtName[]) {
  const svg = renderToStaticMarkup(createElement(RoadArt, { name })).replace(/ class="([^"]*)"/g, (_, c: string) => ` ${attrs(c)}`).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  // Three times the size it is shown at, for sharp screens.
  const { size } = await sharp(Buffer.from(svg), { density: 600 }).resize(192, 192, { fit: "contain", background: "#ffffff00" }).png({ palette: true }).toFile(`public/email/${name}.png`);
  console.log(name, `${Math.round(size / 102.4) / 10} KB`);
}
