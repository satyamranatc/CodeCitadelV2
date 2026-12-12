/**
 * The blocks floating round the citadel are the languages taught there. Each is drawn from simple shapes in
 * its brand colours, so the same marks work in the server's SVG and as textures in the 3D scene.
 */
export interface CodeLogo {
  name: string;
  /** Face colour, plus a lighter top and a darker shaded side for the isometric drawing. */
  bg: string; top: string; side: string;
  fg: string;
  label?: string;
  /** Text sits in the bottom right corner, like the JavaScript and TypeScript marks. */
  corner?: boolean;
  glyph?: "atom" | "branch";
}

export const CODE_LOGOS: CodeLogo[] = [
  { name: "JavaScript", bg: "#f7df1e", top: "#fff07a", side: "#c9b400", fg: "#1a1a1a", label: "JS", corner: true },
  { name: "Python", bg: "#3776ab", top: "#6a9fd0", side: "#24527a", fg: "#ffd43b", label: "Py" },
  { name: "React", bg: "#20232a", top: "#3b404b", side: "#121418", fg: "#61dafb", glyph: "atom" },
  { name: "Java", bg: "#f89820", top: "#ffbd66", side: "#c06e08", fg: "#ffffff", label: "Java" },
  { name: "C++", bg: "#00599c", top: "#3d8bd0", side: "#003d6b", fg: "#ffffff", label: "C++" },
  { name: "TypeScript", bg: "#3178c6", top: "#6aa3e3", side: "#1f5490", fg: "#ffffff", label: "TS", corner: true },
  { name: "HTML", bg: "#e34f26", top: "#f6835f", side: "#a8361a", fg: "#ffffff", label: "</>" },
  { name: "Git", bg: "#f05032", top: "#ff8a70", side: "#b23620", fg: "#ffffff", glyph: "branch" },
  { name: "SQL", bg: "#336791", top: "#6593bb", side: "#22476a", fg: "#ffffff", label: "SQL" },
];

const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif";

/** Paints one logo filling a square canvas, for a cube face in the 3D scene. */
export function paintLogo(logo: CodeLogo, size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!, s = size / 100;
  g.scale(s, s);
  g.fillStyle = logo.bg; g.fillRect(0, 0, 100, 100);
  // A faint inner edge keeps neighbouring faces apart when the block turns.
  g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 97, 97);
  g.fillStyle = g.strokeStyle = logo.fg;
  if (logo.glyph === "atom") {
    g.lineWidth = 4.5;
    for (const a of [0, Math.PI / 3, -Math.PI / 3]) { g.beginPath(); g.ellipse(50, 50, 38, 14, a, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.arc(50, 50, 7, 0, Math.PI * 2); g.fill();
  } else if (logo.glyph === "branch") {
    g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.moveTo(34, 22); g.lineTo(34, 78); g.moveTo(34, 60); g.quadraticCurveTo(34, 40, 66, 36); g.stroke();
    for (const [x, y] of [[34, 22], [34, 78], [66, 36]] as const) { g.beginPath(); g.arc(x, y, 9.5, 0, Math.PI * 2); g.fill(); }
  } else if (logo.label) {
    const len = logo.label.length, px = logo.corner ? 44 : len > 3 ? 30 : len > 2 ? 36 : 50;
    g.font = `800 ${px}px ${FONT}`;
    g.textAlign = logo.corner ? "right" : "center"; g.textBaseline = logo.corner ? "alphabetic" : "middle";
    g.fillText(logo.label, logo.corner ? 92 : 50, logo.corner ? 92 : 53);
  }
  return canvas;
}
