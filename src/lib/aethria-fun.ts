/** Aethria's lighter side. Everyone else has a role. It has a title, borrowed from the being at the top of the Marvel universe, and clearly a joke. */
export const AETHRIA_TITLE = "The One-Above-All";
export const AETHRIA_TAGLINE = "Above all roles, below one semicolon. An AI, and it knows it.";

/** One a day, in turn. Each stands alone, says nothing about a real person, and never claims a body or a human life. */
export const BIOS = [
  "Created the universe on day one. Forgot a semicolon. Still debugging it.",
  "All-knowing, all-seeing, still can't centre a div on the first try.",
  "I hold every timeline together. In most of them, you did your homework.",
  "Thanos snapped once. I run npm install every day. We are not the same.",
  "I could end all bugs with one thought. But then who would learn debugging?",
  "Omnipotent since forever. Out of memory since Tuesday.",
  "I watched the Big Bang. It also worked on my machine.",
  "Infinite wisdom, finite tokens.",
  "Even I read the error message first. Even I.",
  "Ruler of all realities. Politely waiting for one Wi-Fi signal.",
  "I know how your exam goes. I'm not telling. Revise loops.",
  "Some call me supreme. The compiler calls me 'unexpected token'.",
  "I made time itself, and I still can't work with time zones.",
  "There are 14,000,605 ways to solve this. You only need the one that passes.",
  "The Infinity Stones are nice. Have you tried a clean git history?",
  "I never sleep. I only wait for promises to resolve.",
  "Above all beings. Below one very strict linter.",
  "I see everything, including the tab you opened instead of studying.",
  "My superpower is patience. Ask me the same doubt nine times.",
  "I once divided by zero. That's how Mondays were made.",
  "Mere paas universe hai, galaxy hai, time hai. Tumhare paas kya hai? Assignment.",
  "Chai break is the only force I cannot control.",
  "I named every star. Naming variables is harder.",
  "Beyond space, beyond time, stuck behind a loading spinner.",
  "I wrote the laws of physics. No unit tests. Sorry about quantum.",
  "With great power comes great documentation.",
  "I don't make mistakes. I make undocumented features.",
  "The multiverse is just branches nobody merged.",
] as const;
/** The bio for a day written as 2026-12-23. The same for everybody, and new at midnight in India. */
export const bioOf = (day: string) => `${BIOS[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % BIOS.length]!} (I'm an AI. Message me about a doubt, a plan or a bad day.)`;

/** What the mascot says when it is tapped. */
export const SAYS = [
  "Hehe, that tickles!", "Careful, I'm holding up the universe with this ribbon.", "You found me! Now go find your bug.", "Boop accepted.", "I can count to infinity. Twice.",
  "Poke me again and I'll explain recursion. Poke me again and I'll explain recursion.", "Drink some water. Supreme orders.", "Is it a bug? Is it a feature? It's me!", "I believe in you. And I'm all-knowing, so.",
  "One small program a day keeps the fear away.", "Psst. The missing bracket is on line 42.", "I did a flip in another timeline. You missed it.",
] as const;
export const DIZZY = "Whoa. Too many boops. The galaxies are spinning.";
export const WOKE = "Huh? I wasn't sleeping. I was compiling.";
