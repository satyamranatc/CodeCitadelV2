/** What can be called into the room by its name. The words are for the ear: people say them in English, in Hinglish, and the browser writes Hindi. */
export type ThingName = "ball" | "star" | "heart" | "cube" | "pyramid" | "ring" | "crystal" | "earth" | "moon" | "saturn" | "sun" | "rocket" | "apple" | "book" | "balloon" | "pencil" | "tree" | "coin";
export const THINGS: Record<ThingName, { name: string; words: RegExp; /** How high, in metres. */ tall: number; bounce: number; mass: number; floats?: boolean; fact: string }> = {
  ball: { name: "Ball", words: /\b(ball|football|gend|geend)\b|गेंद|बॉल/i, tall: 0.2, bounce: 0.78, mass: 1, fact: "A ball bounces because it is squeezed on the floor and springs back." },
  star: { name: "Star", words: /\b(star|sitara|tara)\b|स्टार|तारा|सितारा/i, tall: 0.22, bounce: 0.6, mass: 0.7, fact: "The light of most stars has travelled for years before you see it." },
  heart: { name: "Heart", words: /\b(love heart|heart shape|dil)\b/i, tall: 0.2, bounce: 0.65, mass: 0.7, fact: "Your real heart beats about a hundred thousand times a day." },
  cube: { name: "Cube", words: /\b(cube|box|block|dabba|dibba)\b|क्यूब|डिब्बा/i, tall: 0.17, bounce: 0.35, mass: 1.3, fact: "A cube has 6 faces, 8 corners and 12 edges." },
  pyramid: { name: "Pyramid", words: /\b(pyramid|triangle)\b|पिरामिड/i, tall: 0.2, bounce: 0.35, mass: 1.1, fact: "Three pyramids fill exactly one box with the same floor and height." },
  ring: { name: "Ring", words: /\b(ring|donut|doughnut|circle|torus)\b|अंगूठी/i, tall: 0.2, bounce: 0.6, mass: 0.8, fact: "Cut a ring open, straighten it, and you get a cylinder." },
  crystal: { name: "Crystal", words: /\b(crystal|diamond|gem|heera)\b|हीरा/i, tall: 0.2, bounce: 0.45, mass: 1.1, fact: "Diamond and pencil lead are both carbon. Only the pattern of the atoms differs." },
  earth: { name: "Earth", words: /\b(earth|globe|world|dharti|prithvi|planet)\b|पृथ्वी|धरती/i, tall: 0.24, bounce: 0.6, mass: 1.4, floats: true, fact: "Earth turns once a day, and carries you along at over a thousand kilometres an hour." },
  moon: { name: "Moon", words: /\b(moon|chand|chaand)\b|चाँद|चांद/i, tall: 0.15, bounce: 0.6, mass: 0.7, floats: true, fact: "The Moon always shows us the same side." },
  saturn: { name: "Saturn", words: /\b(saturn|shani)\b|शनि/i, tall: 0.22, bounce: 0.5, mass: 1.2, floats: true, fact: "Saturn is lighter than water for its size." },
  sun: { name: "Sun", words: /\b(sun|suraj|sooraj)\b|सूरज/i, tall: 0.26, bounce: 0.5, mass: 2, floats: true, fact: "Light from the Sun needs about eight minutes to reach you." },
  rocket: { name: "Rocket", words: /\b(rocket|spaceship)\b|रॉकेट/i, tall: 0.3, bounce: 0.3, mass: 1, floats: true, fact: "A rocket pushes gas down, and the gas pushes the rocket up." },
  apple: { name: "Apple", words: /\b(apple|seb)\b|सेब|एप्पल/i, tall: 0.17, bounce: 0.4, mass: 1, fact: "The force that drops an apple also keeps the Moon on its way round us." },
  book: { name: "Book", words: /\b(book|kitab|kitaab)\b|किताब/i, tall: 0.2, bounce: 0.2, mass: 1.5, fact: "Ten pages a day are about twelve books a year." },
  balloon: { name: "Balloon", words: /\b(balloon|gubbara)\b|गुब्बारा/i, tall: 0.28, bounce: 0.8, mass: 0.25, floats: true, fact: "Helium is lighter than air, so the air pushes the balloon up." },
  pencil: { name: "Pencil", words: /\b(pencil|pen)\b|पेंसिल/i, tall: 0.28, bounce: 0.3, mass: 0.5, fact: "The lead in a pencil is graphite. There is no lead in it at all." },
  tree: { name: "Tree", words: /\b(tree|ped|plant)\b|पेड़/i, tall: 0.32, bounce: 0.2, mass: 1.6, fact: "Most of a tree is made from air: it takes carbon out of it." },
  coin: { name: "Coin", words: /\b(coin|sikka|money)\b|सिक्का/i, tall: 0.15, bounce: 0.5, mass: 1, fact: "Ten heads in a row don't make the next one any less likely." },
};
export const THING_NAMES = Object.keys(THINGS) as ThingName[];
/** The things somebody named, in the order they said them. "three stars" and "teen star" give three. */
export function thingsIn(said: string, most = 6): ThingName[] {
  const found = THING_NAMES.flatMap((n) => { const m = new RegExp(THINGS[n].words.source.replace(/\\b\)|\)\\b/g, ")(?:s|es)?\\b"), "i").exec(said); return m ? [{ n, at: m.index }] : []; }).sort((a, b) => a.at - b.at), out: ThingName[] = [];
  const COUNT: [RegExp, number][] = [[/\b(two|do|2)\s*$|दो\s*$/i, 2], [/\b(three|teen|3)\s*$|तीन\s*$/i, 3], [/\b(four|char|chaar|4)\s*$|चार\s*$/i, 4], [/\b(five|paanch|panch|5|many|some|lots of|bahut|kuch)\s*$|पाँच\s*$/i, 5]];
  for (const { n, at } of found) { const before = said.slice(Math.max(0, at - 14), at), k = COUNT.find(([r]) => r.test(before))?.[1] ?? 1; for (let i = 0; i < k && out.length < most; i++) out.push(n); } return out;
}
