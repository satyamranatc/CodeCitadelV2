import type { Outfit } from "@/lib/aethria-moods";
import "./aethria-costumes.css";

/**
 * Aethria in the mood for a film, and the small things she holds. Our own drawings on her own body, in the spirit of each story: no artwork,
 * logo or line from any of them. Most of the films are ones The Architect recommends in Community. Fetched by aethria-wardrobe.tsx.
 */
const TORSO = "M28 84H92L99 96q4 14-11 15H32q-15-1-11-15z", GLYPHS = ["0;1{", "}=01", "1();", "if01", "0[]1", "=>10", "01/*"];
const wait = (ms: number) => ({ animationDelay: `${ms}ms` });

const MONO = "ui-monospace, monospace", HAND = "#c9c0ff", ARM = "#6d6cf0", FAR_ARM = "#e3a6f5";
/** A line with round ends. */
const L = ({ d, c, w, cls, o }: { d: string; c: string; w: number; cls?: string; o?: number }) => <path className={cls} d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
const BITS = ["#f2c94c", "#5cc9f5", "#e3a6f5", "#8b7bff", "#ff9cc4", "#34c3a6", "#f2994a", "#6d5ef0", "#f2c94c", "#5cc9f5"];

/** What stands behind her. */
export function Behind({ as }: { as: Outfit }) {
  switch (as) {
    case "matrix": return <g className="ae-rain" fill="#1fae5b" fontSize="10" fontWeight="700" fontFamily="ui-monospace, monospace">{GLYPHS.map((g, i) => <g key={g} style={wait(-i * 370)}>{[...g].map((c, n) => <text key={n} x={i * 21 - 8} y={n * 14} opacity={0.35 + n * 0.2}>{c}</text>)}</g>)}</g>;
    case "inter": return <g className="ae-hole"><ellipse cx="100" cy="24" rx="30" ry="7" fill="none" stroke="#f2a13c" strokeWidth="5" /><circle cx="100" cy="24" r="18" fill="none" stroke="#ffd48a" strokeWidth="3" /><circle cx="100" cy="24" r="15" fill="#0b0a14" /><path d="M70 24q30 15 60 0" fill="none" stroke="#ffc766" strokeWidth="4" strokeLinecap="round" /></g>;
    case "robot": return <g className="ae-ball"><circle cx="60" cy="70" r="58" fill="#dff4ff" opacity="0.6" /><circle cx="60" cy="70" r="58" fill="none" stroke="#7cc8f5" strokeWidth="3" /><L d="M12 40l14 12-8 10 18 8M108 44L94 58l10 8-16 12M60 12l-6 16 10 6" c="#5cc9f5" w={2.6} /></g>;
    case "bat": return <circle className="ae-moon" cx="60" cy="34" r="47" fill="#ffe9a8" />;
    case "dream": return <g className="ae-fold" fill="#c5cbe6">{[[-16, 17, 36], [3, 13, 24], [18, 18, 44], [38, 13, 28], [53, 16, 38], [71, 13, 24], [86, 18, 46], [106, 17, 30]].map(([x, w, h]) => <g key={x}><rect x={x} y="-34" width={w} height={h} /><path d={`M${x! + 4} -28v${h! - 11}M${x! + w! - 4} -28v${h! - 11}`} stroke="#fff" strokeWidth="2" strokeDasharray="3 4" opacity="0.8" /></g>)}</g>;
    case "grid": return <g className="ae-floor"><L d="M-14 130H134M0 121H120M12 114H108M60 112v18M40 112L22 130M80 112l18 18M20 112l-26 18M100 112l26 18" c="#37c8e0" w={1.6} o={0.75} /></g>;
    case "mars": return <g className="ae-pop"><circle cx="106" cy="12" r="8" fill="#ffdca8" /><path d="M-16 131Q8 112 38 121q30-14 58-2 22 0 40 12z" fill="#e39a68" /><ellipse cx="22" cy="126" rx="9" ry="2.400" fill="#c97d4c" /><ellipse cx="88" cy="126" rx="7" ry="2" fill="#c97d4c" /></g>;
    case "prince": return <g><path className="ae-pop" d="M4 131Q60 102 116 131z" fill="#cdbdf0" /><g className="ae-stars" fill="#f2c94c">{[[2, 14], [22, -6], [100, -8], [122, 24]].map(([x, y], i) => <path key={x} d={`M${x} ${y! - 6}l1.700 4.300 4.300 1.700-4.300 1.700-1.700 4.300-1.700-4.300-4.300-1.700 4.300-1.700z`} style={wait(i * 230)} />)}</g></g>;
    case "cipher": return <g className="ae-pop"><rect x="-14" y="-24" width="148" height="46" rx="8" fill="#4a4038" /><rect x="-9" y="-19" width="138" height="36" rx="5" fill="#5d5147" />{[4, 32, 60, 88, 116].map((x, i) => <g key={x} className="ae-dial" style={wait(i * -190)}><circle cx={x} cy="-1" r="11" fill="#d2ac66" /><circle cx={x} cy="-1" r="4" fill="#8a6c3a" /><path d={`M${x} -11v6`} stroke="#4a4038" strokeWidth="2.800" strokeLinecap="round" /></g>)}</g>;
    default: return null;
  }
}
/** What hangs from her shoulders, so it moves with her. */
export function Cape({ as }: { as: Outfit }) {
  if (as === "thor") return <path className="ae-cape" d="M36 80Q12 104 13 122q24 8 47 7 24 1 47-7-1-18-23-42z" fill="#b3202a" />;
  if (as === "bat") return <path className="ae-wing" d="M44 68Q10 62-8 82q2 24 12 38 9-12 18-2 9-13 20 2 9-11 18 0 9-11 18 0 11-15 20-2 9-10 18 2 10-14 12-38-18-20-52-14z" fill="#23273a" />;
  return null;
}
/** What she wears, over her body and face. */
export function Costume({ as }: { as: Outfit }) {
  switch (as) {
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
    case "robot": return <>
      <g className="ae-pop" style={wait(500)}><path d={TORSO} fill="#1d1d22" /><L d="M46 84l14 15 14-15M37 86l5 12M83 86l-5 12" c="#4a4c55" w={2.6} /><path d="M60 99v12" stroke="#9aa3b2" strokeWidth="2.400" strokeDasharray="2 2" /></g>
      <g className="ae-pop" style={wait(1500)}><path d="M61 21Q68 21 71 28L87 66Q85 79 75 85L62 83 66 74 60 66 65 54 59 42 64 32z" fill="#aab6c5" /><L d="M69 34l7 16M76 76l6-6" c="#76839a" w={2.2} /><circle cx="67" cy="45" r="1.700" fill="#6c7788" /><circle cx="70" cy="79" r="1.700" fill="#6c7788" /><circle cx="71" cy="62" r="8.600" fill="#17141a" /><circle className="ae-glow" cx="71" cy="62" r="4.400" fill="#ff4a3d" /><circle cx="72.500" cy="60.400" r="1.300" fill="#fff" /></g></>;
    case "bat": return <>
      <path d={TORSO} fill="#2f344b" /><path d="M23 99H97l1 7H22z" fill="#e0b040" /><text x="60" y="96.500" textAnchor="middle" fontSize="13" fontWeight="800" fontFamily={MONO} fill="#e0b040">{"{ }"}</text>
      <g className="ae-pop" style={wait(300)}><path d="M44 42L40 3 56 21zM76 42l4-39-16 18z" fill="#23273a" /><path fillRule="evenodd" d="M49 28Q60 17 71 28L84 60Q74 74 65 70L60 65 55 70Q46 74 36 60zM41 62a8 9.200 0 1 0 16 0a8 9.200 0 1 0-16 0zM63 62a8 9.200 0 1 0 16 0a8 9.200 0 1 0-16 0z" fill="#23273a" /><L d="M43 50l12 4M77 50l-12 4" c="#3b4160" w={2.6} /></g></>;
    case "dream": return <g className="ae-pop"><path d={TORSO} fill="#4c5468" /><path d="M48 84L60 107 72 84z" fill="#fff" /><path d="M57.500 86h5l2 14-4.500 6-4.500-6z" fill="#a5423f" /><L d="M48 84l-8 10 11 3M72 84l8 10-11 3" c="#747e96" w={2.2} /></g>;
    case "grid": return <><g className="ae-pop"><path d={TORSO} fill="#0f1e2d" /></g><g className="ae-glow"><L d="M50 31L31 84M70 31l19 53M28 85h20l6 7h12l6-7h20M60 92v18M39 97l-6 12M81 97l6 12" c="#5ff3ff" w={2.8} /><circle cx="60" cy="98" r="5" fill="#0f1e2d" stroke="#5ff3ff" strokeWidth="2.600" /></g></>;
    case "mars": return <>
      <g className="ae-pop"><path d={TORSO} fill="#f0883a" /><path d="M28 84H92l4 7H24z" fill="#fff" /><rect x="68" y="95" width="15" height="10" rx="2" fill="#fff" opacity="0.9" /><path d="M71 98h9M71 101.500h6" stroke="#c4682a" strokeWidth="1.600" /><path d="M46 91v20" stroke="#c4682a" strokeWidth="2.400" /></g>
      <g className="ae-pop" style={wait(250)}><circle cx="60" cy="55" r="37" fill="#ffe8c4" opacity="0.2" /><circle cx="60" cy="55" r="37" fill="none" stroke="#fff" strokeWidth="6" /><circle cx="60" cy="55" r="40" fill="none" stroke="#d9dee7" strokeWidth="1.600" /><path d="M27 37Q60-4 93 37 60 17 27 37z" fill="#f2b93c" /><path d="M42 24q8-6 17-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" /></g></>;
    case "prince": return <>
      <g className="ae-pop"><path d={TORSO} fill="#4f9f97" />{[96, 104].map((y) => <circle key={y} cx="60" cy={y} r="2.200" fill="#f2c94c" />)}</g>
      <path className="ae-pop" style={wait(200)} d="M44 41Q34 25 48 22 47 8 60 12q15-6 17 9 12 5 0 21-7-11-16-9-10-3-17 8z" fill="#f3cf5b" />
      <g className="ae-pop" style={wait(350)}><g className="ae-scarf"><L d="M82 85q14-12 28-3t28-6" c="#f2b632" w={7} /></g><L d="M38 84q22 10 44 0" c="#f7c948" w={8.5} /></g></>;
    case "cipher": return <>
      <g className="ae-pop"><path d={TORSO} fill="#7d6a52" /><path d="M50 84l10 8 10-8z" fill="#fff" /><path d="M49 29Q56 13 71 26q9 12 11 24-13-15-34-14-5 4-8 11-1-9 9-18z" fill="#4a3425" /></g>
      <g className="ae-pop" style={wait(400)}><rect x="29" y="91" width="62" height="18" rx="3" fill="#fffdf4" stroke="#d9cfb4" strokeWidth="1.400" /><g fontSize="13" fontWeight="800" fontFamily={MONO} textAnchor="middle"><text className="ae-secret" x="60" y="104.500" fill="#7d6a52">XQZRW</text><text className="ae-plain" x="60" y="104.500" fill="#1f8f55">HELLO</text></g></g></>;
    case "player": return <>
      <g className="ae-pop"><path d={TORSO} fill="#ff7a59" /><path d="M52 91h5v3h6v-3h5v6h-3v4h-3v4h-4v-4h-3v-4h-3z" fill="#fff" /></g>
      <g className="ae-pop" style={wait(250)}><path d="M36 52l48 0 3 14H33z" fill="#1f2330" /><rect x="35" y="47" width="50" height="27" rx="10" fill="#2b2f3f" /><rect x="40" y="52" width="40" height="17" rx="7" fill="#101424" /><g className="ae-glow" fill="#6fe9ff"><path d="M46 57h7v7h-7zM67 57h7v7h-7z" /></g><path d="M43 55h10" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity="0.5" /></g></>;
    case "bot": return <>
      <g className="ae-pop"><path d="M60 21V6" stroke="#8395a9" strokeWidth="4" strokeLinecap="round" /><circle className="ae-glow" cx="60" cy="3" r="5.500" fill="#ffb02e" /><rect x="29" y="52" width="8" height="19" rx="3.500" fill="#f2994a" /><rect x="83" y="52" width="8" height="19" rx="3.500" fill="#f2994a" /></g>
      <g className="ae-pop" style={wait(200)}><rect x="40" y="87" width="40" height="19" rx="5" fill="#17212e" /><path className="ae-line" pathLength="1" d="M44 97h8l3-6 5 11 4-8 2 3h10" fill="none" stroke="#4be08a" strokeWidth="2.200" strokeLinejoin="round" strokeLinecap="round" />{[[33, 92], [87, 92], [31, 104], [89, 104]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.200" fill="#76879b" />)}</g></>;
    case "clock": return <g className="ae-pop"><path d={TORSO} fill="#262a33" /><L d="M45 84l15 13 15-13" c="#555d6d" w={3} /><rect x="28" y="96" width="21" height="9" rx="3" fill="#0d1512" /><path className="ae-glow" d="M32 100.500h2m3 0h2m3 0h2" stroke="#3ddc84" strokeWidth="3" strokeLinecap="round" /></g>;
    case "drink": return <g className="ae-glass"><L d="M99 92q5-10-5-13" c={FAR_ARM} w={7} /><path d="M73 63h20l-2.500 24h-15z" fill="#e8f7ff" /><path className="ae-water" d="M74 70h18l-1.800 16h-14.400z" fill="#5cc9f5" /><path d="M73 63h20l-2.500 24h-15z" fill="none" stroke="#8cc3e0" strokeWidth="2" strokeLinejoin="round" /><path d="M77 67l1 13" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></g>;
    case "chai": return <g className="ae-cup"><g className="ae-steam"><L d="M80 66q-4-5 0-9t0-9M89 66q-4-5 0-9t0-9" c="#b9b3d9" w={2.4} /></g><L d="M99 92q4-7-6-8" c={FAR_ARM} w={7} /><path d="M75 71h19l-3 21H78z" fill="#f6efe6" /><path d="M76 76h17l-2.300 15h-12.400z" fill="#b5703a" /><path d="M75 71h19l-3 21H78zM76.500 82h16" fill="none" stroke="#a89f93" strokeWidth="1.800" strokeLinejoin="round" /></g>;
    case "read": return <><g className="ae-pop" fill="none" stroke="#3b3a5a" strokeWidth="2.400"><circle cx="49" cy="62" r="10" /><circle cx="71" cy="62" r="10" /><path d="M59 61h2" /></g>
      <g className="ae-pop" style={wait(150)}><path d="M60 91q-15-8-33-3v22q18-5 33 3 15-8 33-3V88q-18-5-33 3z" fill="#4f46e5" /><path d="M60 90q-14-8-30-3v20q16-4 30 3 14-7 30-3V87q-16-5-30 3z" fill="#fff" /><path d="M35 92q9-2 19 2M35 98q9-2 19 2M66 94q9-4 19-2M66 100q9-4 19-2" fill="none" stroke="#c3c7e2" strokeWidth="1.800" strokeLinecap="round" /><path className="ae-page" d="M60 90q14-8 30-3v20q-16-4-30 3z" fill="#f1f3ff" stroke="#c3c7e2" strokeWidth="1" /><path d="M60 90v20" stroke="#c3c7e2" strokeWidth="1.400" /></g></>;
    case "stretch": return <g className="ae-arms"><L d="M36 82Q12 64 24 26" c={ARM} w={8} /><L d="M84 82q24-18 12-56" c={FAR_ARM} w={8} /></g>;
    case "dance": return <g className="ae-pop"><path d="M36 62Q32 12 60 12t24 50" fill="none" stroke="#f0447c" strokeWidth="5.500" /><rect x="28" y="52" width="12" height="21" rx="5.500" fill="#f0447c" /><rect x="80" y="52" width="12" height="21" rx="5.500" fill="#f0447c" /><path d="M31 57v9M89 57v9" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.6" /></g>;
    case "shy": return <><g className="ae-hand-left"><L d="M24 94Q30 78 45 67" c={ARM} w={7} /><circle cx="48" cy="63" r="11" fill={HAND} stroke={ARM} strokeWidth="1.800" /><path d="M42 58q3-3 6-3M43 64q3-2 7-2" stroke={ARM} strokeWidth="1.600" strokeLinecap="round" fill="none" opacity="0.7" /></g><g className="ae-hand-right"><L d="M96 94Q90 78 75 67" c={FAR_ARM} w={7} /><circle cx="72" cy="63" r="11" fill={HAND} stroke={ARM} strokeWidth="1.800" /><path d="M78 58q-3-3-6-3M77 64q-3-2-7-2" stroke={ARM} strokeWidth="1.600" strokeLinecap="round" fill="none" opacity="0.7" /></g></>;
    case "cheer": return <>{([[14, 34, "M30 88Q10 66 15 42", ARM, "#f2c94c"], [106, 34, "M90 88q20-22 15-46", FAR_ARM, "#5cc9f5"]] as const).map(([x, y, arm, c, pom]) => <g key={x} className={x < 60 ? "ae-pom" : "ae-pom ae-pom-late"}><L d={arm} c={c} w={7} />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={x + Math.round(Math.cos(i * 1.047) * 8)} cy={y + Math.round(Math.sin(i * 1.047) * 8)} r="6" fill={i % 2 ? pom : "#ff9cc4"} />)}<circle cx={x} cy={y} r="7" fill="#fff" opacity="0.85" /></g>)}</>;
    case "namaste": return <g className="ae-pop"><L d="M27 96q14 14 29 4" c={ARM} w={7} /><L d="M93 96q-14 14-29 4" c={FAR_ARM} w={7} /><path d="M60 82q8 8 5 23H55q-3-15 5-23z" fill="#c3b9ff" stroke="#6d5ef0" strokeWidth="1.800" strokeLinejoin="round" /><path d="M60 85v19" stroke="#6d5ef0" strokeWidth="1.400" /></g>;
    default: return null;
  }
}
/** What happens around her. */
export function Effects({ as }: { as: Outfit }) {
  switch (as) {
    case "iron": return <g className="ae-jets">{[52, 72].map((x) => <path key={x} d={`M${x - 5} 108q5 24 5 24t5-24z`} fill="#ffb347" />)}{[52, 72].map((x) => <path key={`i${x}`} d={`M${x - 2.500} 108q2.500 14 2.500 14t2.500-14z`} fill="#fff3c4" />)}</g>;
    case "hulk": return <g className="ae-crack"><path d="M60 127l-15-3-10 5-17-4M60 127l16-3 11 5 17-4M45 124l-5-7M76 124l6-7" fill="none" stroke="#6b5b4b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{[[20, 112], [100, 112], [8, 120], [112, 120]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="#b9a995" />)}</g>;
    case "thor": return <><g className="ae-hammer"><rect x="108" y="56" width="5" height="22" rx="2" fill="#7a4b2a" /><rect x="96" y="40" width="29" height="17" rx="3" fill="#8b95a5" /><path d="M99 44h23" stroke="#cfd8e3" strokeWidth="2.400" strokeLinecap="round" /></g><path className="ae-bolt" d="M112 -34l-9 24h9l-8 26M14 -30l8 22h-9l7 24" fill="none" stroke="#5cc9f5" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>;
    case "wick": return <g className="ae-pencil"><path d="M108 40h6v26l-3 7-3-7z" fill="#f2c233" /><path d="M108 66h6l-3 7z" fill="#f0d9b0" /><rect x="108" y="36" width="6" height="5" rx="1.500" fill="#ff9cc4" /></g>;
    case "matrix": return <g className="ae-semis" fill="#1fae5b" fontSize="22" fontWeight="700" fontFamily="ui-monospace, monospace">{[18, 34, 52].map((y, i) => <text key={y} x="140" y={y} style={wait(1300 + i * 330)}>;</text>)}</g>;
    case "inter": return <g className="ae-stars" fill="#f2c94c">{[[6, 20], [22, 6], [2, 60], [118, 66], [126, 100]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.200" style={wait(i * 260)} />)}</g>;
    case "robot": return <rect className="ae-scan" x="-14" y="14" width="148" height="5" rx="2.500" fill="#ff4a3d" />;
    case "dream": return <g className="ae-top"><path d="M114 86v9" stroke="#8b95a5" strokeWidth="3.400" strokeLinecap="round" /><path d="M101 98q13-8 26 0-2 11-13 24-11-13-13-24z" fill="#b3bdcd" /><path d="M102.500 99.500q11.500 6 23 0" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" /></g>;
    case "grid": return <g className="ae-disc"><ellipse cx="106" cy="64" rx="14" ry="6" fill="#0f1e2d" stroke="#37d5ec" strokeWidth="4" /><ellipse cx="106" cy="64" rx="6" ry="2.400" fill="none" stroke="#bffaff" strokeWidth="1.600" /></g>;
    case "mars": return <g className="ae-plant"><path d="M108 124V100" stroke="#4f9e3f" strokeWidth="3.400" strokeLinecap="round" /><path d="M108 112q-13 0-13-11 12 0 13 11zM108 106q12-1 13-12-13 1-13 12zM108 101q-8-3-6-12 8 3 6 12z" fill="#63b84f" /><ellipse className="ae-potato" cx="108" cy="123" rx="9.500" ry="6.500" fill="#cf9a5c" /><circle className="ae-potato" cx="105" cy="122" r="1.200" fill="#8f6331" /><circle className="ae-potato" cx="111" cy="124" r="1.200" fill="#8f6331" /></g>;
    case "prince": return <g className="ae-pop" style={wait(500)}><path d="M8 122V104" stroke="#4f9e3f" strokeWidth="2.600" strokeLinecap="round" /><path d="M8 115q7 0 8-7-8 0-8 7z" fill="#63b84f" /><path d="M8 106q-8-1-7-9 3 2 4 1 1-4 3-5 2 1 3 5 1 1 4-1 1 8-7 9z" fill="#e2475f" /><path d="M-6 124V99q0-14 14-14t14 14v25z" fill="#cfeaff" opacity="0.35" /><path d="M-6 124V99q0-14 14-14t14 14v25zM-1 97q1-6 6-7" fill="none" stroke="#a9cbe6" strokeWidth="2" strokeLinecap="round" /></g>;
    case "cipher": return <g className="ae-idea"><circle cx="110" cy="42" r="10" fill="#ffd84d" /><path d="M106 53h8M107 57h6" stroke="#8a6c3a" strokeWidth="2.600" strokeLinecap="round" /><path d="M110 26v-4M124 34l4-3M126 46h5M96 34l-4-3" stroke="#f2b632" strokeWidth="2.600" strokeLinecap="round" /></g>;
    case "player": return <><g className="ae-coins">{[[6, 70], [114, 74], [14, 30], [108, 26]].map(([x, y], i) => <g key={x} style={wait(700 + i * 420)}><rect x={x! - 6} y={y! - 6} width="12" height="12" rx="2" fill="#f2c233" /><rect x={x! - 2} y={y! - 3.500} width="4" height="7" fill="#fff3b8" /></g>)}</g><text className="ae-level" x="60" y="2" textAnchor="middle" fontSize="17" fontWeight="800" fontFamily={MONO} fill="#ff5a36" stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">LEVEL UP</text></>;
    case "bot": return <>{[[110, 34, 9], [8, 42, 7]].map(([x, y, r], i) => <g key={x} className={i ? "ae-gear ae-back" : "ae-gear"}><circle cx={x} cy={y} r={r} fill="none" stroke="#9aa7b8" strokeWidth="6" strokeDasharray={`${(r! * Math.PI) / 8}`} /><circle cx={x} cy={y} r={r! - 1.500} fill="#c4cedb" /><circle cx={x} cy={y} r="2.600" fill="#76879b" /></g>)}</>;
    case "clock": return <g className="ae-digits" fontSize="19" fontWeight="800" fontFamily={MONO} textAnchor="middle" stroke="#fff" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">{(["0:03", "0:02", "0:01"] as const).map((t, i) => <text key={t} x="60" y="8" fill="#d8453d" style={wait(300 + i * 700)}>{t}</text>)}<text className="ae-saved" x="60" y="8" fill="#1f9d5a">24:00</text></g>;
    case "drink": return <g className="ae-drops" fill="#5cc9f5">{[[22, 60], [14, 82], [106, 48]].map(([x, y], i) => <path key={x} d={`M${x} ${y! - 7}q6 7 0 11-6-4 0-11z`} style={wait(1900 + i * 220)} />)}</g>;
    case "dance": return <g className="ae-zs" fill="#6d5ef0" fontWeight="700"><text x="100" y="44" fontSize="19">♪</text><text x="4" y="34" fontSize="22">♫</text></g>;
    case "cheer": return <g className="ae-confetti">{BITS.map((c, i) => <rect key={i} x={8 + i * 11} y="-16" width="5" height="8" rx="1.500" fill={c} style={wait((i * 370) % 1100)} />)}</g>;
    default: return null;
  }
}
