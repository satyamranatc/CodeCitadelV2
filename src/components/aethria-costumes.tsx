import "./aethria-costumes.css";

/** Aethria in the mood for a film. Our own drawings on her own body, in the spirit of each story: no artwork, logo or line from any of them. */
export type Movie = "iron" | "hulk" | "thor" | "wick" | "matrix" | "inter";
/** Each one and how long it lasts. */
export const MOVIES: [Movie, number][] = [["iron", 4600], ["hulk", 4000], ["thor", 4600], ["wick", 4200], ["matrix", 4800], ["inter", 5400]];
export const isMovie = (m: string): m is Movie => MOVIES.some(([id]) => id === m);
/** Only these two change colour. In the others she keeps her own, so she is always still Aethria. */
export const SKIN: Partial<Record<Movie, [string, string, string]>> = { iron: ["#e2555a", "#b3202a", "#7d1420"], hulk: ["#9bd977", "#4f9e3f", "#2f6f2c"] };
const TORSO = "M28 84H92L99 96q4 14-11 15H32q-15-1-11-15z", GLYPHS = ["0;1{", "}=01", "1();", "if01", "0[]1", "=>10", "01/*"];
const wait = (ms: number) => ({ animationDelay: `${ms}ms` });

/** What stands behind her. */
export function Behind({ movie }: { movie: Movie }) {
  if (movie === "thor") return <path className="ae-cape" d="M36 80Q12 104 13 122q24 8 47 7 24 1 47-7-1-18-23-42z" fill="#b3202a" />;
  if (movie === "matrix") return <g className="ae-rain" fill="#1fae5b" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace">{GLYPHS.map((g, i) => <g key={g} style={wait(-i * 370)}>{[...g].map((c, n) => <text key={n} x={i * 21 - 8} y={n * 14} opacity={0.35 + n * 0.2}>{c}</text>)}</g>)}</g>;
  if (movie === "inter") return <g className="ae-hole"><ellipse cx="100" cy="24" rx="30" ry="7" fill="none" stroke="#f2a13c" strokeWidth="5" /><circle cx="100" cy="24" r="18" fill="none" stroke="#ffd48a" strokeWidth="3" /><circle cx="100" cy="24" r="15" fill="#0b0a14" /><path d="M70 24q30 15 60 0" fill="none" stroke="#ffc766" strokeWidth="4" strokeLinecap="round" /></g>;
  return null;
}
/** What she wears, over her body and face. */
export function Costume({ movie }: { movie: Movie }) {
  switch (movie) {
    case "iron": return <>
      <path className="ae-from-left" d="M60 84H28L21 96q-4 14 11 15h28z" fill="#a51c26" /><path className="ae-from-right" d="M60 84h32l7 12q4 14-11 15H60z" fill="#a51c26" />
      <g className="ae-pop" style={wait(650)}><path d="M38 86l12 12M82 86L70 98" stroke="#f0bf3f" strokeWidth="4" strokeLinecap="round" /><circle cx="60" cy="98" r="9" fill="#5b0f18" /><circle className="ae-glow" cx="60" cy="98" r="6" fill="#c9f6ff" /></g>
      <path className="ae-helm" d="M49 28Q60 17 71 28L87 66Q84 84 72 87H48Q36 84 33 66z" fill="#b3202a" />
      <g className="ae-plate"><path d="M48 44H72L80 62Q78 79 69 83H51Q42 79 40 62z" fill="#f0bf3f" /><path d="M48 44H72L74 49H46z" fill="#fff" opacity="0.3" /><path className="ae-glow" d="M44 59l12 3v4l-11-1zM76 59l-12 3v4l11-1z" fill="#d8fbff" /><path d="M53 76h14" stroke="#8a6413" strokeWidth="2.4" strokeLinecap="round" /></g></>;
    case "hulk": return <>
      <path d="M22 95H98l1 2q3 12-11 14l-5 6-7-6-7 6-7-6-7 6-7-6-7 6-7-6q-14-2-11-14z" fill="#6b3fa0" />
      <path d="M46 36Q46 17 60 18q15-1 15 18l-6-7-4 7-5-8-5 8-4-7z" fill="#1f2b1b" /><path d="M41 51l14 6M79 51l-14 6" stroke="#1f2b1b" strokeWidth="4" strokeLinecap="round" />
      <path d="M51 74h18l-1.500 7H52.500z" fill="#fff" stroke="#1f2b1b" strokeWidth="2" strokeLinejoin="round" /><path d="M57 74v7M63 74v7" stroke="#1f2b1b" strokeWidth="1.400" /></>;
    case "thor": return <>
      <g className="ae-pop"><path d={TORSO} fill="#3b4658" />{[[46, 92], [74, 92], [46, 103], [74, 103]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#cfd8e3" />)}</g>
      <g className="ae-pop" style={wait(250)}><path d="M44 46Q45 23 60 18q15 5 16 28-16-9-32 0z" fill="#c9d2de" /><path d="M60 18v22" stroke="#e0b040" strokeWidth="3" /><path d="M45 40Q28 34 24 10q14 5 23 20zM75 40Q92 34 96 10 82 15 73 30z" fill="#f4f7fb" stroke="#aab6c6" strokeWidth="1.400" /></g></>;
    case "wick": return <>
      <g className="ae-pop"><path d={TORSO} fill="#17181d" /><path d="M49 84L60 106 71 84z" fill="#fff" /><path d="M57.500 86h5l1.800 13-4.300 6-4.300-6z" fill="#17181d" /><path d="M49 84l-7 9 10 2M71 84l7 9-10 2" fill="none" stroke="#3a3d46" strokeWidth="2" /></g>
      <path d="M49 28Q60 15 71 28l11 34q-6-20-16-26-8 9-23 10l-6 22q-4-14 2-24z" fill="#2a1f1b" /><path d="M48 72q12-6 24 0l1 6q-13 11-26 0z" fill="#2a1f1b" opacity="0.32" /><path d="M43 53h12M77 53H65" stroke="#2a1f1b" strokeWidth="2.600" strokeLinecap="round" /></>;
    case "matrix": return <>
      <g className="ae-pop"><path d="M28 84H92L99 96q6 24-6 26-14-6-33-6t-33 6q-12-2-6-26z" fill="#101614" /><path d="M50 84L60 116 70 84" fill="none" stroke="#2c3a35" strokeWidth="2.400" /></g>
      <g className="ae-shades"><path d="M40 57h17l-3 8.500H44zM63 57h17l-4 8.500H66z" fill="#0b0f0d" /><path d="M56 59h8" stroke="#0b0f0d" strokeWidth="2.600" /><path d="M44 59l3 4M67 59l3 4" stroke="#4be08a" strokeWidth="1.600" strokeLinecap="round" /></g></>;
    case "inter": return <>
      <g className="ae-pop"><path d={TORSO} fill="#eef1f6" /><path d="M36 84l-4 27M84 84l4 27" stroke="#c4ccd8" strokeWidth="3" /><rect x="49" y="93" width="22" height="12" rx="3" fill="#aeb8c7" /><circle cx="55" cy="99" r="2" fill="#e2555a" /><circle cx="61" cy="99" r="2" fill="#f2c94c" /><path d="M66 96v6" stroke="#4f46e5" strokeWidth="2" /></g>
      <g className="ae-pop" style={wait(250)}><circle cx="60" cy="55" r="37" fill="#bfe6ff" opacity="0.24" /><circle cx="60" cy="55" r="37" fill="none" stroke="#dfe5ee" strokeWidth="5" /><path d="M33 46q5-15 18-19" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.9" /></g></>;
  }
}
/** What happens around her. */
export function Effects({ movie }: { movie: Movie }) {
  switch (movie) {
    case "iron": return <g className="ae-jets">{[52, 72].map((x) => <path key={x} d={`M${x - 5} 108q5 24 5 24t5-24z`} fill="#ffb347" />)}{[52, 72].map((x) => <path key={`i${x}`} d={`M${x - 2.500} 108q2.500 14 2.500 14t2.500-14z`} fill="#fff3c4" />)}</g>;
    case "hulk": return <g className="ae-crack"><path d="M60 127l-15-3-10 5-17-4M60 127l16-3 11 5 17-4M45 124l-5-7M76 124l6-7" fill="none" stroke="#6b5b4b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{[[20, 112], [100, 112], [8, 120], [112, 120]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="#b9a995" />)}</g>;
    case "thor": return <><g className="ae-hammer"><rect x="108" y="56" width="5" height="22" rx="2" fill="#7a4b2a" /><rect x="96" y="40" width="29" height="17" rx="3" fill="#8b95a5" /><path d="M99 44h23" stroke="#cfd8e3" strokeWidth="2.400" strokeLinecap="round" /></g><path className="ae-bolt" d="M112 -34l-9 24h9l-8 26M14 -30l8 22h-9l7 24" fill="none" stroke="#5cc9f5" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>;
    case "wick": return <g className="ae-pencil"><path d="M108 40h6v26l-3 7-3-7z" fill="#f2c233" /><path d="M108 66h6l-3 7z" fill="#f0d9b0" /><rect x="108" y="36" width="6" height="5" rx="1.500" fill="#ff9cc4" /></g>;
    case "matrix": return <g className="ae-semis" fill="#1fae5b" fontSize="22" fontWeight="700" fontFamily="ui-monospace, monospace">{[18, 34, 52].map((y, i) => <text key={y} x="140" y={y} style={wait(1300 + i * 330)}>;</text>)}</g>;
    case "inter": return <g className="ae-stars" fill="#f2c94c">{[[6, 20], [22, 6], [2, 60], [118, 66], [126, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.200" style={wait(i * 260)} />)}</g>;
  }
}
