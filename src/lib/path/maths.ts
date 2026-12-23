/** The sums behind the scenes of the AI course. No drawing in here, so every number can be tested. */
export type Point = readonly [x: number, y: number];
export const round = (n: number, d = 4) => { const r = Number(n.toFixed(d)); return r === 0 ? 0 : r; };
/** A number as we write it: with a real minus sign. */
export const show = (n: number, d = 4) => String(round(n, d)).replace("-", "−");
/** The same inside a sum, where a minus needs brackets. */
export const inside = (n: number) => (n < 0 ? `(${show(n)})` : show(n));

export const mse = (points: readonly Point[], w: number, b: number) => points.reduce((s, [x, y]) => s + (w * x + b - y) ** 2, 0) / points.length;
export const gradient = (points: readonly Point[], w: number, b: number) => ({ w: (2 * points.reduce((s, [x, y]) => s + (w * x + b - y) * x, 0)) / points.length, b: (2 * points.reduce((s, [x, y]) => s + (w * x + b - y), 0)) / points.length });

export const SQUASH = {
  sigmoid: { f: (x: number) => 1 / (1 + Math.exp(-x)), d: (x: number) => { const s = 1 / (1 + Math.exp(-x)); return s * (1 - s); }, say: "Any number becomes one between 0 and 1. Good for a chance. Far from the middle it is flat, so there is almost no slope to learn from." },
  tanh: { f: Math.tanh, d: (x: number) => 1 - Math.tanh(x) ** 2, say: "Like sigmoid, but from −1 to 1, so its middle is 0. Flat at both ends too." },
  ReLU: { f: (x: number) => Math.max(0, x), d: (x: number) => (x > 0 ? 1 : 0), say: "Below zero it says 0. Above zero it lets the number through, with a slope of exactly 1. Simple, fast, and the usual choice in hidden layers." },
} as const;
export type SquashName = keyof typeof SQUASH;

/** Chances out of scores. A low temperature makes the best one win clearly, a high one makes them alike. */
export function softmax(scores: readonly number[], t = 1) { const top = Math.max(...scores), e = scores.map((s) => Math.exp((s - top) / t)), sum = e.reduce((a, b) => a + b, 0); return e.map((x) => x / sum); }

/** The best polynomial of a degree through some points, by least squares. Returns the function itself. */
export function fitCurve(points: readonly Point[], degree: number) {
  const n = degree + 1, xs = points.map((p) => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), unit = (x: number) => ((x - lo) / (hi - lo)) * 2 - 1;
  const m = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => points.reduce((s, [x]) => s + unit(x) ** (i + j), 0)), points.reduce((s, [x, y]) => s + y * unit(x) ** i, 0)]);
  for (let c = 0; c < n; c++) {
    let best = c; for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[best]![c]!)) best = r;
    [m[c], m[best]] = [m[best]!, m[c]!];
    for (let r = 0; r < n; r++) if (r !== c) { const k = m[r]![c]! / m[c]![c]!; for (let j = c; j <= n; j++) m[r]![j]! -= k * m[c]![j]!; }
  }
  const a = m.map((row, i) => row[n]! / row[i]!);
  return (x: number) => a.reduce((s, k, i) => s + k * unit(x) ** i, 0);
}
export const missBy = (f: (x: number) => number, points: readonly Point[]) => points.reduce((s, [x, y]) => s + (f(x) - y) ** 2, 0) / points.length;
/** Seen rides and new rides for the lesson on learning by heart. The truth bends gently, and life adds a little noise. */
export const SEEN: Point[] = [[0, 2.1], [1, 4.4], [2, 4.9], [3, 7.2], [4, 6.6], [5, 8.4], [6, 7.6], [7, 8.9]];
export const UNSEEN: Point[] = [[0.5, 3.1], [1.5, 4.9], [2.5, 6], [3.5, 7.1], [4.5, 7.5], [5.5, 8.2], [6.5, 8.3]];

/** A long valley: gentle one way, steep the other. */
export const valley = (x: number, y: number) => 0.5 * (x * x + 12 * y * y);
export type Runner = "SGD" | "Momentum" | "RMSprop" | "Adam";
export function run(kind: Runner, steps = 40): Point[] {
  let x = -4, y = 1.5, mx = 0, my = 0, vx = 0, vy = 0; const path: Point[] = [[x, y]];
  for (let t = 1; t <= steps; t++) {
    const gx = x, gy = 12 * y;
    if (kind === "SGD") { x -= 0.15 * gx; y -= 0.15 * gy; }
    else if (kind === "Momentum") { mx = 0.8 * mx + gx; my = 0.8 * my + gy; x -= 0.05 * mx; y -= 0.05 * my; }
    else if (kind === "RMSprop") { vx = 0.9 * vx + 0.1 * gx * gx; vy = 0.9 * vy + 0.1 * gy * gy; x -= (0.15 * gx) / (Math.sqrt(vx) + 1e-8); y -= (0.15 * gy) / (Math.sqrt(vy) + 1e-8); }
    else { mx = 0.9 * mx + 0.1 * gx; my = 0.9 * my + 0.1 * gy; vx = 0.999 * vx + 0.001 * gx * gx; vy = 0.999 * vy + 0.001 * gy * gy; const a = 1 - 0.9 ** t, b = 1 - 0.999 ** t; x -= (0.25 * (mx / a)) / (Math.sqrt(vx / b) + 1e-8); y -= (0.25 * (my / a)) / (Math.sqrt(vy / b) + 1e-8); }
    path.push([x, y]);
  }
  return path;
}

export const PICTURE = [[0, 0, 9, 9, 9], [0, 0, 9, 9, 9], [0, 0, 9, 9, 9], [0, 0, 9, 9, 9], [0, 0, 9, 9, 9]];
export const FILTERS: Record<string, number[][]> = { "Upright edges": [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], "Flat edges": [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], "Copy": [[0, 0, 0], [0, 1, 0], [0, 0, 0]] };
export const slide = (pic: number[][], k: number[][], r: number, c: number) => k.reduce((s, row, i) => s + row.reduce((t, v, j) => t + v * pic[r + i]![c + j]!, 0), 0);

/** Who looks at whom. The scores are chosen by hand to show the idea, and softmax makes them shares. */
export const WORDS = ["The", "cat", "drank", "milk", "because", "it", "was", "hungry"];
export const LOOKS = [[2, 2, 0, 0, 0, 0, 0, 0], [1, 2.5, 1, 0, 0, 1, 0, 1.5], [0, 2.4, 1.5, 2.4, 0, 0, 0, 0.5], [0.5, 0.5, 2.4, 2, 0, 0, 0, 0], [0, 0.5, 1.6, 0.4, 1.5, 0.3, 0.6, 1.6], [0, 3.4, 0.4, 1.2, 0, 1, 0, 1.4], [0, 0.8, 0, 0, 0.5, 1.8, 1.2, 1.6], [0, 2.4, 0.6, 0.4, 0.3, 2, 0.7, 1.5]];

/** The smallest network worth the name: two inputs, two hidden neurons, one output. */
export interface Net { w: [number, number, number, number]; b: [number, number]; v: [number, number]; c: number }
export const NET: Net = { w: [0.2, 0.4, 0.5, -0.3], b: [0.1, 0], v: [0.6, -0.4], c: 0.1 };
export const X = [1, 2] as const, Y = 1, RATE = 0.2;
export function forward(n: Net, x: readonly number[] = X) {
  const z1 = round(n.w[0] * x[0]! + n.w[1] * x[1]! + n.b[0]), z2 = round(n.w[2] * x[0]! + n.w[3] * x[1]! + n.b[1]), h1 = round(SQUASH.sigmoid.f(z1)), h2 = round(SQUASH.sigmoid.f(z2)), out = round(n.v[0] * h1 + n.v[1] * h2 + n.c);
  return { z1, z2, h1, h2, out, loss: round((out - Y) ** 2) };
}
export interface Move { part: "Forward" | "Loss" | "Backward" | "Update" | "Again"; what: string; sum: string; is: string; why: string; lit: string[] }
/** One full round of learning. Every result is rounded to four places and carried on like that, as one does on paper. */
export function lesson(n: Net = NET) {
  const [x1, x2] = X, f = forward(n), i = inside, d = round(2 * (f.out - Y)), gv1 = round(d * f.h1), gv2 = round(d * f.h2), s1 = round(f.h1 * (1 - f.h1)), s2 = round(f.h2 * (1 - f.h2)), e1 = round(d * n.v[0] * s1), e2 = round(d * n.v[1] * s2);
  const g = { w: [round(e1 * x1), round(e1 * x2), round(e2 * x1), round(e2 * x2)], b: [e1, e2], v: [gv1, gv2], c: d }, step = (old: number, by: number) => round(old - RATE * by);
  const next: Net = { w: [step(n.w[0], g.w[0]!), step(n.w[1], g.w[1]!), step(n.w[2], g.w[2]!), step(n.w[3], g.w[3]!)], b: [step(n.b[0], e1), step(n.b[1], e2)], v: [step(n.v[0], gv1), step(n.v[1], gv2)], c: step(n.c, d) }, a = forward(next);
  const m = (part: Move["part"], what: string, sum: string, is: number, why: string, ...lit: string[]): Move => ({ part, what, sum, is: show(is), why, lit });
  const up = (what: string, old: number, by: number, is: number, why: string, lit: string) => m("Update", what, `${show(old)} − ${RATE} × ${i(by)}`, is, why, lit);
  const moves: Move[] = [
    m("Forward", "z₁", `${i(n.w[0])} × ${x1} + ${i(n.w[1])} × ${x2} + ${i(n.b[0])}`, f.z1, "The first hidden neuron weighs both inputs and adds its bias.", "x1", "x2", "w0", "w1", "h1"),
    m("Forward", "h₁ = sigmoid(z₁)", `1 ÷ (1 + e^(−${i(f.z1)}))`, f.h1, "The bend. Without it, two layers would be no better than one.", "h1"),
    m("Forward", "z₂", `${i(n.w[2])} × ${x1} + ${i(n.w[3])} × ${x2} + ${i(n.b[1])}`, f.z2, "The second hidden neuron looks at the same inputs with weights of its own.", "x1", "x2", "w2", "w3", "h2"),
    m("Forward", "h₂ = sigmoid(z₂)", `1 ÷ (1 + e^(−${i(f.z2)}))`, f.h2, "A little below the middle, because z₂ is a little below zero.", "h2"),
    m("Forward", "Prediction ŷ", `${i(n.v[0])} × ${i(f.h1)} + ${i(n.v[1])} × ${i(f.h2)} + ${i(n.c)}`, f.out, "The output neuron weighs the two hidden answers. No bend here, so ŷ can be any number.", "h1", "h2", "v0", "v1", "o"),
    m("Loss", "Loss L", `(${show(f.out)} − ${Y})²`, f.loss, `The right answer was ${Y}. This is how wrong we are, in one number.`, "o"),
    m("Backward", "∂L/∂ŷ", `2 × (${show(f.out)} − ${Y})`, d, "Now we walk back. If ŷ grows a little, the loss falls: the slope is negative. We call this number d.", "o"),
    m("Backward", "∂L/∂v₁", `${i(d)} × ${i(f.h1)}`, gv1, "v₁ was multiplied by h₁, so its share of the blame is d × h₁.", "o", "v0", "h1"),
    m("Backward", "∂L/∂v₂", `${i(d)} × ${i(f.h2)}`, gv2, "The same for v₂, with h₂.", "o", "v1", "h2"),
    m("Backward", "∂L/∂c", `${i(d)} × 1`, d, "The bias is simply added, so its slope is 1. The blame passes through unchanged.", "o"),
    m("Backward", "Slope of the bend at h₁", `${i(f.h1)} × (1 − ${i(f.h1)})`, s1, "The derivative of sigmoid needs only its own answer: h × (1 − h).", "h1"),
    m("Backward", "∂L/∂z₁", `${i(d)} × ${i(n.v[0])} × ${i(s1)}`, e1, "The chain rule: from the loss to ŷ, along v₁, through the bend. Three slopes, multiplied. It is also the gradient of the bias b₁.", "o", "v0", "h1"),
    m("Backward", "∂L/∂w₁", `${i(e1)} × ${x1}`, g.w[0]!, "w₁ was multiplied by x₁.", "h1", "w0", "x1"),
    m("Backward", "∂L/∂w₂", `${i(e1)} × ${x2}`, g.w[1]!, "x₂ is twice as big, so w₂ gets twice the blame.", "h1", "w1", "x2"),
    m("Backward", "Slope of the bend at h₂", `${i(f.h2)} × (1 − ${i(f.h2)})`, s2, "Close to 0.25, the steepest a sigmoid can be.", "h2"),
    m("Backward", "∂L/∂z₂", `${i(d)} × ${i(n.v[1])} × ${i(s2)}`, e2, "v₂ is negative, so the sign turns: a bigger z₂ would make the loss bigger. This is the gradient of b₂ too.", "o", "v1", "h2"),
    m("Backward", "∂L/∂w₃", `${i(e2)} × ${x1}`, g.w[2]!, "Times its input, as before.", "h2", "w2", "x1"),
    m("Backward", "∂L/∂w₄", `${i(e2)} × ${x2}`, g.w[3]!, "And the last weight. Nine numbers to learn, nine gradients.", "h2", "w3", "x2"),
    up("New v₁", n.v[0], gv1, next.v[0], `Old value minus learning rate times gradient. The learning rate is ${RATE}.`, "v0"),
    up("New v₂", n.v[1], gv2, next.v[1], "A negative gradient makes the weight grow.", "v1"),
    up("New c", n.c, d, next.c, "The bias takes the biggest step, because its gradient is the biggest.", "o"),
    up("New w₁", n.w[0], g.w[0]!, next.w[0], "The first layer learns more slowly. Its gradients have come a longer way.", "w0"),
    up("New w₂", n.w[1], g.w[1]!, next.w[1], "Twice the step of w₁.", "w1"),
    up("New b₁", n.b[0], e1, next.b[0], "The bias of the first hidden neuron.", "h1"),
    up("New w₃", n.w[2], g.w[2]!, next.w[2], "This gradient is positive, so the weight shrinks.", "w2"),
    up("New w₄", n.w[3], g.w[3]!, next.w[3], "The same here.", "w3"),
    up("New b₂", n.b[1], e2, next.b[1], "All nine are updated. Only now may the network try again.", "h2"),
    m("Again", "New h₁", `1 ÷ (1 + e^(−(${i(next.w[0])} × ${x1} + ${i(next.w[1])} × ${x2} + ${i(next.b[0])})))`, a.h1, "The same inputs, the new numbers.", "x1", "x2", "w0", "w1", "h1"),
    m("Again", "New h₂", `1 ÷ (1 + e^(−(${i(next.w[2])} × ${x1} + ${i(next.w[3])} × ${x2} + ${i(next.b[1])})))`, a.h2, "This one goes down, as the gradient asked.", "x1", "x2", "w2", "w3", "h2"),
    m("Again", "New prediction ŷ", `${i(next.v[0])} × ${i(a.h1)} + ${i(next.v[1])} × ${i(a.h2)} + ${i(next.c)}`, a.out, `Before it was ${show(f.out)}.`, "h1", "h2", "v0", "v1", "o"),
    m("Again", "New loss", `(${show(a.out)} − ${Y})²`, a.loss, `Before it was ${show(f.loss)}. One round of learning, and the network is ${a.loss < f.loss ? "less" : "more"} wrong.`, "o"),
  ];
  return { moves, before: n, next, first: f, then: a, g };
}

/** Works out a sum as it is written in a lesson, to check it. Only numbers and signs are allowed in. */
export function work(sum: string): number {
  const js = sum.replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/").replaceAll(",", "").replaceAll("²", "**2").replaceAll("³", "**3").replaceAll("√", "Math.sqrt").replaceAll("e^", "Math.exp").replace(/\b(ln|sin|cos|tanh|max)\(/g, (_, f: string) => `Math.${f === "ln" ? "log" : f}(`).replaceAll(";", ",").replaceAll("^", "**");
  if (!/^[\d\s.+*/(),-]*$/.test(js.replace(/Math\.(sqrt|exp|log|sin|cos|tanh|max)/g, ""))) throw new Error(`Not a sum: ${sum}`);
  return Number(new Function(`return ${js.replace(/(^|[(*/+,-]\s*)-(\d+(?:\.\d+)?)\*\*/g, "$1-1*$2**")}`)());
}
