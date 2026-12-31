/** What Aethria can dress up as and hold, with how long each lasts. Only words and numbers, so every page can know them: the drawings come later, when she is about to use one (aethria-wardrobe.tsx). */
export type Movie = "iron" | "hulk" | "thor" | "wick" | "matrix" | "inter" | "robot" | "bat" | "dream" | "grid" | "mars" | "prince" | "cipher" | "player" | "bot" | "clock";
export const MOVIES: [Movie, number][] = [
  ["iron", 4600], ["hulk", 4000], ["thor", 4600], ["wick", 4200], ["matrix", 4800], ["inter", 5400],
  ["robot", 4800], ["bat", 4600], ["dream", 5200], ["grid", 4600], ["mars", 5200], ["prince", 5400], ["cipher", 4800], ["player", 4400], ["bot", 4200], ["clock", 4600],
];
/** Small things she holds or does with her hands. She keeps her crown on for these. */
export type Prop = "drink" | "chai" | "read" | "stretch" | "dance" | "shy" | "cheer" | "namaste";
export const PROPS: [Prop, number][] = [["drink", 3400], ["chai", 3400], ["read", 3600], ["stretch", 2800], ["dance", 3200], ["shy", 2800], ["cheer", 2600], ["namaste", 2400]];
export type Outfit = Movie | Prop;
export const isMovie = (m: string): m is Movie => MOVIES.some(([id]) => id === m);
export const isOutfit = (m: string): m is Outfit => isMovie(m) || PROPS.some(([id]) => id === m);
export const lasts = (o: Outfit) => [...MOVIES, ...PROPS].find(([id]) => id === o)![1];
/** Only these change colour. In the others she keeps her own, so she is always still Aethria. */
export const SKIN: Partial<Record<Outfit, [string, string, string]>> = { iron: ["#e2555a", "#b3202a", "#7d1420"], hulk: ["#9bd977", "#4f9e3f", "#2f6f2c"], grid: ["#2b4560", "#16283b", "#0d1926"], bot: ["#eaf0f6", "#b3c0cf", "#8395a9"] };
