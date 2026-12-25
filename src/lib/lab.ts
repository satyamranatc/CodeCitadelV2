/**
 * The 3D lessons. Each one is only data: what it is built of, what its parts are called, and what Aethria says about them.
 * A new lesson is one more entry in LABS. The engine in aethria-lab.ts never has to know about it.
 * Everything fits into a ball with a radius of 1. x goes right, y up, and z towards the person.
 */
import type { V3 } from "./aethria-shape";
import type { Beat } from "./board";
import type { FingerCheck } from "./companion";

export interface Piece {
  /** The part it belongs to, for its name and its light. */ part?: string;
  shape: "ball" | "box" | "tube" | "cone" | "pyramid" | "ring" | "disc" | "pipe" | "lathe"; color: string; at?: V3; size?: number | V3; turn?: V3; /** For a ring: how thick, as a part of its size. */ thin?: number;
  /** A pipe goes along these points, `r` thick. Little drops may run through it. */ path?: V3[]; r?: number; flow?: { color: string; n: number; speed: number };
  /** The outline that a lathe turns round. */ round?: [number, number][]; glow?: number; /** How much one can see through it: 1 is not at all. */ solid?: number; metal?: number; picture?: "earth" | "bands" | "rock"; words?: string;
  /** Goes round the middle: how far out, how many seconds for one turn, and where it starts. */ orbit?: { r: number; s: number; from: number }; spin?: number;
  /** Beats like a heart: how much, and how late in the beat. */ beat?: { by: number; late: number }; /** Where it moves to when the model is pulled apart. */ apart?: V3;
  /** Only there, or only bright, when the model works. */ when?: "on"; lit?: boolean; /** Turns this far when it is switched on. */ throws?: V3;
}
/** Something to put in its place. `kind` says which places fit. */
export interface Loose { id: string; kind: string; name: string; pieces: Piece[]; home: V3; r: number }
export interface Slot { kind: string; at: V3; r: number }
export interface Build { task: string; done: string; wrong: string; loose: Loose[]; slots: Slot[]; /** In this order only, from the first to the last. */ inOrder?: boolean; /** What is switched on with a tap once everything is in place. Without it, it works at once. */ switch?: string }
export interface Lab {
  id: string; title: string; subject: string; about: string; words: RegExp; /** How it is turned at first. */ pose: V3; parts: Record<string, { name: string; note: string }>; pieces: Piece[]; beats: (Beat & { apart?: boolean })[]; check: FingerCheck; build?: Build;
  /** Made larger with two hands, it counts along. `s` is its size, 1 at first. */ counts?: (s: number) => [name: string, value: string][]; /** Turns by itself, in radians a second. */ turns?: number; /** Models that belong together. */ more?: string[];
}

const round2 = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString("en-IN"), say = (say: string, focus?: string, more: { apart?: boolean } = {}) => ({ say, focus, ...more });

/* ---- The solar system. Sizes and distances are squeezed, or most planets would be too small to see. ---- */
const PLANETS: [id: string, name: string, far: number, size: number, color: string, seconds: number, note: string, picture?: Piece["picture"]][] = [
  ["mercury", "Mercury", 0.27, 0.034, "#b9b2a8", 5, "The smallest planet, and the fastest. Its year is only 88 days.", "rock"], ["venus", "Venus", 0.36, 0.052, "#e8c27a", 8, "The hottest planet. Its thick air keeps the heat in, like a closed car in May.", "bands"],
  ["earth", "Earth", 0.46, 0.056, "#ffffff", 11, "Our home, and the only place where we know of life.", "earth"], ["mars", "Mars", 0.55, 0.043, "#d2623c", 15, "It is red because of rust in its dust.", "rock"],
  ["jupiter", "Jupiter", 0.68, 0.112, "#dfb48a", 24, "The largest. More than a thousand Earths would fit inside.", "bands"], ["saturn", "Saturn", 0.81, 0.09, "#e7c98d", 31, "Its rings are pieces of ice and rock, some as small as sand, some as large as a house.", "bands"],
  ["uranus", "Uranus", 0.9, 0.066, "#9fdfe6", 40, "It lies on its side, so it rolls around the Sun like a ball.", "bands"], ["neptune", "Neptune", 0.98, 0.064, "#4b74e8", 50, "The farthest. It needs 165 years to go round the Sun once.", "bands"],
];
const solar: Lab = {
  id: "solar", title: "The solar system", subject: "Space", about: "Eight planets that go round one star", words: /solar system|planets?\b|saur ?mandal|सौर ?मंडल|ग्रह/i, pose: [0.5, 0, 0.06],
  parts: { sun: { name: "The Sun", note: "A star. Over a million Earths would fit inside it, and it gives us all our light and warmth." }, ...Object.fromEntries(PLANETS.map(([id, name, , , , , note]) => [id, { name, note }])) },
  pieces: [
    { part: "sun", shape: "ball", color: "#ffb52e", size: 0.3, glow: 1.1, spin: 0.2 }, { part: "sun", shape: "ball", color: "#ffd76a", size: 0.37, glow: 0.8, solid: 0.2 },
    ...PLANETS.flatMap(([id, _name, far, size, color, s, _note, picture], i): Piece[] => [{ shape: "ring", color: "#8b7bff", size: far * 2, turn: [Math.PI / 2, 0, 0], thin: 0.0035 / far, solid: 0.4 }, { part: id, shape: "ball", color, size: size * 2, orbit: { r: far, s, from: i * 2.4 }, spin: 1.1, picture }, ...(id === "saturn" ? [{ part: id, shape: "disc" as const, color: "#d9b77c", size: size * 4.6, turn: [Math.PI / 2.3, 0.2, 0] as V3, orbit: { r: far, s, from: i * 2.4 }, solid: 0.8 }] : [])]),
  ],
  beats: [say("This is our home in space. One star in the middle, and eight planets going round it."), say("The Sun holds everything together. Its gravity pulls on every planet, so none of them flies away.", "sun"), say("These four are close to the Sun, small, and made of rock. Mercury, Venus, Earth and Mars.", "earth"), say("Then come the giants. Jupiter is the largest. More than a thousand Earths would fit inside.", "jupiter"), say("Saturn's rings are pieces of ice and rock.", "saturn"), say("The farther out a planet is, the slower it goes. Watch Mercury race, and Neptune crawl.", "neptune"), say("Turn it with your hand, or point at a planet to hear about it.", "all")],
  check: { question: "Why don't the planets fly away?", options: ["They are tied to each other", "The Sun's gravity pulls them", "Space is sticky"], right: 1, why: "Gravity bends their way into a path around the Sun." },
};

/* ---- The heart, seen from the front. Its right side is on your left. ---- */
const BLUE = "#4a78e0", RED = "#e2354b";
const heart: Lab = {
  id: "heart", title: "The human heart", subject: "Biology", about: "A pump with four rooms", words: /\bheart\b|hriday|हृदय|\bdil kaise\b|human anatomy/i, pose: [0.06, -0.25, 0],
  parts: {
    ra: { name: "Right atrium", note: "Used blood from the whole body arrives here. It carries little oxygen." }, rv: { name: "Right ventricle", note: "It pushes the used blood to the lungs, which are close by." }, la: { name: "Left atrium", note: "Fresh blood from the lungs arrives here, full of oxygen." }, lv: { name: "Left ventricle", note: "The strongest room. It pushes fresh blood all the way to your toes, so its wall is the thickest." },
    aorta: { name: "Aorta", note: "The largest pipe in your body. All fresh blood leaves through it." }, cava: { name: "Venae cavae", note: "Two large veins that bring used blood back, one from above and one from below." }, lungs: { name: "Pulmonary artery", note: "It takes used blood to the lungs to pick up oxygen." }, veins: { name: "Pulmonary veins", note: "They bring fresh blood from the lungs." }, wall: { name: "The wall between", note: "It keeps fresh and used blood apart." },
  },
  pieces: [
    { part: "ra", shape: "ball", color: "#5d86e8", at: [-0.34, 0.2, 0.05], size: [0.46, 0.5, 0.46], beat: { by: -0.13, late: 0 }, apart: [-0.32, 0.12, 0] }, { part: "rv", shape: "ball", color: BLUE, at: [-0.18, -0.3, 0.12], size: [0.56, 0.78, 0.5], turn: [0, 0, 0.42], beat: { by: -0.12, late: 0.16 }, apart: [-0.24, -0.16, 0.04] },
    { part: "la", shape: "ball", color: "#ef6275", at: [0.29, 0.24, -0.08], size: [0.46, 0.42, 0.42], beat: { by: -0.13, late: 0 }, apart: [0.34, 0.12, 0] }, { part: "lv", shape: "ball", color: RED, at: [0.2, -0.32, 0.02], size: [0.62, 0.94, 0.58], turn: [0, 0, 0.36], beat: { by: -0.14, late: 0.16 }, apart: [0.3, -0.12, 0] },
    { part: "wall", shape: "box", color: "#f6b7bf", at: [0.0, -0.24, 0.06], size: [0.05, 0.78, 0.42], turn: [0, 0, 0.36], beat: { by: -0.06, late: 0.16 } },
    { part: "cava", shape: "pipe", color: BLUE, r: 0.085, path: [[-0.42, 0.98, 0], [-0.41, 0.7, 0], [-0.37, 0.36, 0.03]], flow: { color: "#c5d6ff", n: 5, speed: 0.5 }, apart: [-0.32, 0.3, 0] }, { part: "cava", shape: "pipe", color: BLUE, r: 0.08, path: [[-0.5, -0.86, -0.06], [-0.5, -0.4, -0.05], [-0.4, 0.06, 0.02]], flow: { color: "#c5d6ff", n: 5, speed: 0.5 }, apart: [-0.36, 0, 0] },
    { part: "aorta", shape: "pipe", color: RED, r: 0.095, path: [[0.1, 0.02, 0.02], [0.0, 0.42, 0.04], [0.02, 0.74, 0.0], [0.24, 0.88, -0.08], [0.44, 0.7, -0.16], [0.46, 0.2, -0.3], [0.44, -0.4, -0.36]], flow: { color: "#ffe0a8", n: 11, speed: 0.4 }, apart: [0.12, 0.36, 0] },
    { part: "lungs", shape: "pipe", color: BLUE, r: 0.08, path: [[-0.12, -0.02, 0.22], [-0.04, 0.34, 0.22], [0.08, 0.55, 0.14], [0.36, 0.6, 0.06], [0.66, 0.56, 0.02]], flow: { color: "#c5d6ff", n: 7, speed: 0.45 }, apart: [0.06, 0.3, 0.24] }, { part: "lungs", shape: "pipe", color: BLUE, r: 0.066, path: [[0.05, 0.5, 0.14], [-0.2, 0.62, -0.02], [-0.68, 0.56, -0.08]], flow: { color: "#c5d6ff", n: 5, speed: 0.45 }, apart: [-0.06, 0.3, 0.24] },
    { part: "veins", shape: "pipe", color: RED, r: 0.055, path: [[0.8, 0.34, -0.1], [0.56, 0.32, -0.1], [0.36, 0.28, -0.08]], flow: { color: "#ffe0a8", n: 4, speed: 0.5 }, apart: [0.42, 0.14, 0] }, { part: "veins", shape: "pipe", color: RED, r: 0.055, path: [[0.8, 0.14, -0.12], [0.56, 0.16, -0.1], [0.36, 0.2, -0.08]], flow: { color: "#ffe0a8", n: 4, speed: 0.5 }, apart: [0.42, 0.1, 0] },
  ],
  beats: [say("This is your heart, seen from the front. It is a pump with four rooms, about as big as your fist."), say("Used blood comes back from the body through these two big veins.", "cava"), say("It fills the right atrium, a small waiting room.", "ra"), say("Then the right ventricle pushes it to the lungs, to pick up fresh oxygen.", "rv"), say("Fresh blood returns from the lungs into the left atrium.", "la"), say("And now the strongest room, the left ventricle. It pushes the blood to your whole body.", "lv"), say("It leaves through the aorta, the largest pipe you have.", "aorta"), say("Pulled apart, you can see that blue and red never mix. Two pumps, side by side, in one beat.", "all", { apart: true })],
  check: { question: "Which room pushes blood to the whole body?", options: ["Right atrium", "Right ventricle", "Left ventricle", "Left atrium"], right: 2, why: "The left ventricle has the thickest wall, because it pushes the farthest." },
};

/* ---- Molecules, put together by hand. ---- */
const ATOMS = { H: ["Hydrogen", "#f2f5fb", 0.34], O: ["Oxygen", "#e8404f", 0.5], C: ["Carbon", "#3d4256", 0.54], N: ["Nitrogen", "#4b74e8", 0.52] } as const;
type Atom = keyof typeof ATOMS;
/** The middle atom stands there already. The others are brought to it, and then the bonds hold. */
function molecule(m: Pick<Lab, "id" | "title" | "about" | "words" | "beats" | "check" | "more"> & { middle: Atom; note: string; around: [Atom, V3, bonds: 1 | 2][]; done: string }): Lab {
  const [name, _color, size] = ATOMS[m.middle], kinds = [...new Set(m.around.map(([a]) => a))], atom = (a: Atom, at?: V3): Piece => ({ part: a, shape: "ball", color: ATOMS[a][1], size: ATOMS[a][2], at, words: a });
  const bond = ([a, to, n]: (typeof m.around)[number]): Piece[] => { const l = Math.hypot(...to), near = size / 2 - 0.06, far = l - ATOMS[a][2] / 2 + 0.06, mid = (near + far) / 2 / l, side: V3 = Math.abs(to[1]) > l * 0.9 ? [0.07, 0, 0] : [0, 0.07, 0]; return (n === 2 ? [1, -1] : [0]).map((s) => ({ part: "bond", shape: "pipe", color: "#b8c0d6", r: 0.04, when: "on", path: [near / l, mid, far / l].map((k) => to.map((x, i) => x * k + side[i]! * s) as V3) })); };
  return {
    ...m, subject: "Chemistry", pose: [0.12, -0.3, 0], turns: 0.25,
    parts: { [m.middle]: { name, note: m.note }, ...Object.fromEntries(kinds.map((a) => [a, { name: ATOMS[a][0], note: a === "H" ? "The smallest atom there is. It can hold on to one neighbour." : a === "O" ? "It can hold on twice: to two neighbours, or doubly to one." : "It can hold on to several neighbours." }])), bond: { name: "Bond", note: "Two atoms share electrons here, and that holds them together." } },
    pieces: [atom(m.middle, [0, 0, 0]), ...m.around.flatMap(bond)],
    build: { task: `Bring each atom to an empty place around the ${name.toLowerCase()}.`, done: m.done, wrong: "That atom doesn't fit there.", slots: m.around.map(([a, at]) => ({ kind: a, at, r: ATOMS[a][2] / 2 })), loose: m.around.map(([a], i) => { const n = m.around.length, x = n === 2 ? (i ? 0.92 : -0.92) : -0.95 + (i * 1.9) / (n - 1); return { id: `${a}${i}`, kind: a, name: ATOMS[a][0], pieces: [atom(a)], home: [x, -0.95, 0.3] as V3, r: ATOMS[a][2] / 2 }; }) },
  };
}
const water = molecule({
  id: "water", title: "Water, H₂O", about: "Build the molecule you drink", words: /molecules?\b|chemistry|\bh ?2 ?o\b|\bwater\b|\bpaani\b|अणु|पानी/i, middle: "O", note: "It has room for two neighbours.", around: [["H", [-0.55, -0.42, 0], 1], ["H", [0.55, -0.42, 0], 1]], done: "That is water! Two hydrogens and one oxygen, in the shape of a wide V.", more: ["water", "carbon-dioxide", "methane"],
  beats: [say("Everything around you is made of atoms that hold on to each other. Let's build water."), say("This is oxygen. It has room for exactly two neighbours.", "O"), say("Pick up a hydrogen, and bring it to an empty place. Then the other one.", "H")],
  check: { question: "What does the 2 in H₂O mean?", options: ["Two water drops", "Two hydrogen atoms", "Two oxygen atoms"], right: 1, why: "The small number counts the atom that stands before it." },
});
const carbon = molecule({
  id: "carbon-dioxide", title: "Carbon dioxide, CO₂", about: "What you breathe out", words: /carbon ?dioxide|\bco ?2\b/i, middle: "C", note: "It has room for four bonds.", around: [["O", [-0.72, 0, 0], 2], ["O", [0.72, 0, 0], 2]], done: "Carbon dioxide! Each oxygen holds on with two bonds, so it is perfectly straight.", more: ["water", "carbon-dioxide", "methane"],
  beats: [say("You breathe this out, and plants breathe it in."), say("Carbon sits in the middle. It can make four bonds.", "C"), say("Bring one oxygen to each side. Each of them holds on doubly.", "O")],
  check: { question: "How many bonds does carbon have here?", options: ["Two", "Three", "Four"], right: 2, why: "Two double bonds make four." },
});
const T = 0.62 / Math.sqrt(3);
const methane = molecule({
  id: "methane", title: "Methane, CH₄", about: "The gas in a kitchen flame", words: /methane|\bch ?4\b/i, middle: "C", note: "It has room for four neighbours.", around: [["H", [T, T, T], 1], ["H", [-T, -T, T], 1], ["H", [-T, T, -T], 1], ["H", [T, -T, -T], 1]], done: "Methane! The four hydrogens keep as far from each other as they can, and that gives this shape.", more: ["water", "carbon-dioxide", "methane"],
  beats: [say("This is the main part of natural gas, which burns in many kitchens."), say("One carbon in the middle, with room for four neighbours.", "C"), say("Bring all four hydrogens. Turn the model to find the places at the back.", "H")],
  check: { question: "Why does methane have this shape?", options: ["Hydrogens keep away from each other", "Carbon is square", "It is by chance"], right: 0, why: "The bonds push each other away, so they spread out evenly." },
});

/* ---- Solids that count along while they grow. A side is 4 cm at first. ---- */
const SOLIDS = ["cube", "cylinder", "cone", "sphere"], A = 4;
const solid = (m: Pick<Lab, "id" | "title" | "about" | "words" | "parts" | "pieces" | "beats" | "check" | "counts">): Lab => ({ ...m, subject: "Geometry", pose: [0.38, -0.55, 0], turns: 0.3, more: SOLIDS });
const EDGE = 1.06, corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z] as V3)));
const cube = solid({
  id: "cube", title: "The cube", about: "Faces, edges, corners and volume", words: /geometry|\bcube\b|\bvolume\b|\b3d shapes?\b|घन/i,
  parts: { face: { name: "Face", note: "A flat side. A cube has 6, and all are the same square." }, edge: { name: "Edge", note: "Where two faces meet. There are 12." }, corner: { name: "Corner", note: "Where three edges meet. There are 8." } },
  pieces: [
    ...([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] as V3[]).map((n, i): Piece => ({ part: "face", shape: "box", color: ["#6d5ef0", "#6d5ef0", "#5cc9f5", "#5cc9f5", "#e3a6f5", "#e3a6f5"][i]!, at: n.map((x) => (x * EDGE) / 2) as V3, size: n.map((x) => (x ? 0.02 : EDGE * 0.96)) as V3, solid: 0.62, apart: n.map((x) => x * 0.34) as V3 })),
    ...corners.flatMap((c) => [0, 1, 2].filter((i) => c[i] === -1).map((i): Piece => { const b = [...c] as V3; b[i] = 1; return { part: "edge", shape: "pipe", color: "#312e81", r: 0.018, path: [c, c.map((x, k) => (x + b[k]!) / 2) as V3, b].map((p) => p.map((x) => (x * EDGE) / 2) as V3) }; })), ...corners.map((c): Piece => ({ part: "corner", shape: "ball", color: "#f3bd3a", at: c.map((x) => (x * EDGE) / 2) as V3, size: 0.09 })),
  ],
  counts: (s) => { const a = A * s; return [["Side", `${round2(a)} cm`], ["Surface", `${round2(6 * a * a)} cm²`], ["Volume", `${round2(a ** 3)} cm³`]]; },
  beats: [say("A cube, the shape of a dice. Let's take it apart."), say("It has six faces, and all are the same square.", "face", { apart: true }), say("Twelve edges, where two faces meet.", "edge"), say("And eight corners.", "corner"), say("Now pull it larger with two hands, and watch the numbers. When the side doubles, the volume grows eight times.", "all")],
  check: { question: "The side of a cube doubles. Its volume becomes...", options: ["2 times as much", "4 times as much", "8 times as much"], right: 2, why: "It doubles in three directions: 2 × 2 × 2 = 8." },
});
const cylinder = solid({
  id: "cylinder", title: "The cylinder", about: "A circle that was pulled up", words: /cylinder|बेलन/i, parts: { top: { name: "Circle", note: "There is one above and one below. Its area is π r²." }, side: { name: "Curved side", note: "Unrolled, it is a rectangle, as long as the way round the circle." } },
  pieces: [{ part: "side", shape: "tube", color: "#5cc9f5", size: [1, 1.2, 1], solid: 0.55 }, ...[1, -1].map((s): Piece => ({ part: "top", shape: "tube", color: "#6d5ef0", at: [0, s * 0.61, 0], size: [1.01, 0.025, 1.01], apart: [0, s * 0.34, 0] }))],
  counts: (s) => { const r = 3 * s, h = 7.2 * s; return [["Radius", `${round2(r)} cm`], ["Height", `${round2(h)} cm`], ["Volume", `${round2(Math.PI * r * r * h)} cm³`]]; },
  beats: [say("A cylinder, like a tin or a glass. It is a circle that was pulled up."), say("The area of the circle is pi times r squared.", "top", { apart: true }), say("Multiply that by the height, and you have the volume.", "side"), say("Make it larger with two hands, and watch the numbers.", "all")], check: { question: "The volume of a cylinder is...", options: ["π r² h", "2 π r h", "π r²"], right: 0, why: "The area of the circle, times the height." },
});
const cone = solid({
  id: "cone", title: "The cone", about: "A third of a cylinder", words: /\bcones?\b|शंकु/i, parts: { side: { name: "Cone", note: "It fills exactly a third of a cylinder with the same circle and height." }, can: { name: "The cylinder around it", note: "Three cones full of water fill it to the top." } },
  pieces: [{ part: "side", shape: "cone", color: "#e8a13a", size: [1, 1.2, 1] }, { part: "can", shape: "tube", color: "#8fd0ff", size: [1.03, 1.2, 1.03], solid: 0.2 }],
  counts: (s) => { const r = 3 * s, h = 7.2 * s, v = Math.PI * r * r * h; return [["Cylinder", `${round2(v)} cm³`], ["Cone", `${round2(v / 3)} cm³`], ["Cones to fill it", "3"]]; },
  beats: [say("A cone, like the one for your ice cream."), say("Put it inside a cylinder of the same width and height.", "can"), say("Three cones full of water fill that cylinder exactly. So a cone is one third of it.", "side"), say("Make it larger with two hands. The third stays a third.", "all")], check: { question: "How many cones of water fill the cylinder?", options: ["Two", "Three", "Four"], right: 1, why: "A cone holds one third of a cylinder with the same circle and height." },
});
const sphere = solid({
  id: "sphere", title: "The sphere", about: "The roundest shape there is", words: /\bspheres?\b|गोला/i, parts: { ball: { name: "Sphere", note: "Every point on it is equally far from the middle." }, r: { name: "Radius", note: "From the middle to the skin. It is the same in every direction." } },
  pieces: [{ part: "ball", shape: "ball", color: "#e3a6f5", size: 1.4, solid: 0.42 }, { part: "ball", shape: "ring", color: "#6d5ef0", size: 1.4, thin: 0.012, turn: [Math.PI / 2, 0, 0] }, { part: "r", shape: "pipe", color: "#f3bd3a", r: 0.022, path: [[0, 0, 0], [0.34, 0.12, 0.1], [0.66, 0.2, 0.13]] }, { part: "r", shape: "ball", color: "#f3bd3a", size: 0.09 }],
  counts: (s) => { const r = 4.2 * s; return [["Radius", `${round2(r)} cm`], ["Surface", `${round2(4 * Math.PI * r * r)} cm²`], ["Volume", `${round2((4 / 3) * Math.PI * r ** 3)} cm³`]]; },
  beats: [say("A sphere. No corners, no edges."), say("Every point on its skin is equally far from the middle. That distance is the radius.", "r"), say("No other shape holds so much with so little skin. That is why bubbles are round.", "ball"), say("Make it larger with two hands, and watch the numbers.", "all")], check: { question: "Why are soap bubbles round?", options: ["Air is round", "It needs the least skin for the air inside", "Soap is heavy"], right: 1, why: "The skin pulls itself as small as it can, and that gives a sphere." },
});

/* ---- A program made of blocks. ---- */
const LINES: [kind: string, text: string, indent: number, color: string][] = [["1", "age = 20", 0, "#6d5ef0"], ["2", "if age >= 18:", 0, "#e8a13a"], ["3", 'print("You can vote")', 1, "#2fa36b"], ["4", "else:", 0, "#e8a13a"], ["5", 'print("Wait a little")', 1, "#2fa36b"]];
/** Where each line waits, under the empty places. None of them covers another. */
const WAITS: [x: number, y: number][] = [[0.5, -0.9], [-0.42, -0.9], [0, -1.5], [-0.86, -1.2], [0.36, -1.2]];
const logic: Lab = {
  id: "logic", title: "A decision in code", subject: "Programming", about: "Put the lines in order, then run them", words: /if ?else|\blogic\b|condition(al|s)?\b|decision in code|programming blocks?/i, pose: [0, -0.16, 0],
  parts: { "1": { name: "A variable", note: "The computer remembers 20 under the name age." }, "2": { name: "The question", note: "Is age at least 18? The answer is only yes or no." }, "3": { name: "When it is true", note: "It is pushed in, so it belongs to the if above it." }, "4": { name: "Otherwise", note: "else is for every other case, so it asks nothing." }, "5": { name: "When it is false", note: "With age = 20 the computer jumps over this line." } },
  pieces: [{ shape: "box", color: "#e6e8f2", at: [-0.93, 0.1, -0.06], size: [0.025, 1.6, 0.03], solid: 0.7 }],
  build: {
    task: "Put the lines into the order in which the computer should read them.", done: "It runs! age is 20, so the question is true, and it prints: You can vote.", wrong: "Think about what the computer has to know first.", inOrder: true, slots: LINES.map(([kind, , indent], i) => ({ kind, at: [-0.16 + indent * 0.2, 0.78 - i * 0.34, 0], r: 0.14 })),
    loose: LINES.map(([kind, text, , color], i) => ({ id: `l${kind}`, kind, name: text, home: [...WAITS[i]!, 0.24] as V3, r: 0.3, pieces: [{ part: kind, shape: "box", color, size: [text.length * 0.058 + 0.22, 0.25, 0.12], words: text }] })),
  },
  beats: [say("A computer reads from top to bottom, one line after the other. These five lines got mixed up."), say("First it has to know the age. Then comes the question, then what to do when it is true, and at the end what to do when it isn't.", "all"), say("Pick up a line, and put it in its place.")],
  check: { question: "age = 15. What is printed?", options: ["You can vote", "Wait a little", "Nothing", "Both"], right: 1, why: "15 is not at least 18, so it goes to else." },
};

/* ---- A circuit. ---- */
const WIRE = "#c98a4b", loop = (path: V3[]): Piece => ({ part: "wire", shape: "pipe", color: WIRE, r: 0.026, path, metal: 0.6 }), drops = (path: V3[]): Piece => ({ part: "wire", shape: "pipe", color: WIRE, r: 0.02, path, when: "on", flow: { color: "#7fe0ff", n: 6, speed: 0.55 } });
const RUNS2: V3[][] = [[[0.32, -0.62, 0], [0.86, -0.62, 0], [0.9, -0.58, 0], [0.9, 0.0, 0], [0.9, 0.5, 0], [0.84, 0.56, 0], [0.24, 0.56, 0]], [[-0.24, 0.56, 0], [-0.84, 0.56, 0], [-0.9, 0.5, 0], [-0.9, 0.24, 0]], [[-0.9, -0.24, 0], [-0.9, -0.56, 0], [-0.84, -0.62, 0], [-0.32, -0.62, 0]]];
const circuit: Lab = {
  id: "circuit", title: "A simple circuit", subject: "Electronics", about: "Make the bulb glow", words: /circuits?\b|electr(ic|onic|icity)|\bbijli\b|\bbulb\b|परिपथ|बिजली/i, pose: [-0.12, 0.16, 0],
  parts: { battery: { name: "Battery", note: "It pushes the electrons, like a pump pushes water." }, bulb: { name: "Bulb", note: "Electrons squeeze through a thin wire in here. It gets so hot that it glows." }, switch: { name: "Switch", note: "Open, the way is broken and nothing flows. Closed, it is one round trip." }, wire: { name: "Wire", note: "Copper lets electrons move easily." } },
  pieces: [...RUNS2.map(loop), ...RUNS2.map(drops)],
  build: {
    task: "Put the battery, the bulb and the switch into the gaps.", done: "Everything is in its place. Now tap the switch!", wrong: "That one belongs into another gap.", switch: "switch", slots: [{ kind: "battery", at: [0, -0.62, 0], r: 0.3 }, { kind: "bulb", at: [0, 0.56, 0], r: 0.24 }, { kind: "switch", at: [-0.9, 0, 0], r: 0.24 }],
    loose: [
      { id: "battery", kind: "battery", name: "Battery", home: [0.32, 0.06, 0.3], r: 0.26, pieces: [{ part: "battery", shape: "tube", color: "#3d4256", size: [0.24, 0.42, 0.24], turn: [0, 0, Math.PI / 2], at: [-0.06, 0, 0] }, { part: "battery", shape: "tube", color: "#f3bd3a", size: [0.242, 0.14, 0.242], turn: [0, 0, Math.PI / 2], at: [0.2, 0, 0], metal: 0.6 }, { part: "battery", shape: "tube", color: "#c7cede", size: [0.09, 0.06, 0.09], turn: [0, 0, Math.PI / 2], at: [0.29, 0, 0], metal: 0.9 }] },
      { id: "bulb", kind: "bulb", name: "Bulb", home: [-0.36, 0.04, 0.3], r: 0.24, pieces: [{ part: "bulb", shape: "ball", color: "#fff3c4", at: [0, 0.2, 0], size: 0.36, solid: 0.5, lit: true }, { part: "bulb", shape: "ring", color: "#ffb52e", at: [0, 0.17, 0], size: 0.13, thin: 0.14, lit: true }, { part: "bulb", shape: "tube", color: "#aab2c6", at: [0, -0.01, 0], size: [0.2, 0.13, 0.2], metal: 0.8 }, { part: "bulb", shape: "tube", color: "#8a92a8", at: [0, 0, 0], size: [0.05, 0.46, 0.05], turn: [0, 0, Math.PI / 2], metal: 0.8 }] },
      { id: "switch", kind: "switch", name: "Switch", home: [0, 0.02, 0.44], r: 0.22, pieces: [{ part: "switch", shape: "box", color: "#e6e8f2", size: [0.16, 0.5, 0.05], at: [0, 0, -0.04] }, { part: "switch", shape: "ball", color: "#c7cede", size: 0.09, at: [0, -0.2, 0.02], metal: 0.8 }, { part: "switch", shape: "ball", color: "#c7cede", size: 0.09, at: [0, 0.2, 0.02], metal: 0.8 }, { part: "switch", shape: "lathe", color: "#6d5ef0", at: [0, -0.2, 0.03], round: [[0, 0], [0.03, 0], [0.03, 0.42], [0, 0.44]], turn: [0, 0, -0.75], throws: [0, 0, 0.75] }] },
    ],
  },
  beats: [say("Electricity only flows when it can make a full round trip, and come back to where it started."), say("Here is the way, but it has three gaps.", "wire"), say("The battery pushes, the bulb glows, and the switch opens or closes the way. Put each one into its gap.", "all")],
  check: { question: "The switch is open. Why is the bulb dark?", options: ["The battery is empty", "The way round is broken", "The bulb is upside down"], right: 1, why: "Without a full round trip no electrons move." },
};

export const LABS: Lab[] = [solar, heart, water, cube, logic, circuit, carbon, methane, cylinder, cone, sphere];
/** One for each subject, for the first choice. The others stand beside them once they are open. */
export const LAB_FIRST = LABS.slice(0, 6);
export const labOf = (id: string) => LABS.find((l) => l.id === id);
/** The model for what somebody named. The special ones come before "molecule" and "geometry". */
export const labFor = (said: string): Lab | null => { const hit = LABS.filter((l) => l.words.test(said)); return hit.at(-1) ?? null; };
export const lessonOfLab = (l: Lab) => ({ id: `lab/${l.id}`, title: l.title, from: { name: `Learning lab: ${l.subject}` }, beats: l.beats.map((b, i) => (i ? b : { ...b, show: { kind: "model" as const, id: l.id } })), check: l.check });
