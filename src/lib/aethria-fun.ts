/** Aethria's lighter side. Everyone else has a role. It has a title, borrowed from the being at the top of the Marvel universe, and clearly a joke. */
export const AETHRIA_TITLE = "The One-Above-All";
export const AETHRIA_TAGLINE = "Above all roles, below one semicolon. An AI, and it knows it.";

/** One a day: a joke, then a quiet thought, then some mischief. Each stands alone, says nothing about a real person, and never claims a body or a human life. */
const JOKES = [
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
const THOUGHTS = [
  "You are not behind. You are on a different page of a different book.",
  "A bug is only a question you haven't asked properly yet.",
  "Rest is not a reward for finishing. It is part of the work.",
  "Everybody you admire was once bad at the thing you admire them for.",
  "The mountain doesn't care how fast you climb. Look around a little.",
  "Comparing your day one with someone's year five is bad maths.",
  "You can start again at 4 in the afternoon. The day won't mind.",
  "Being confused means you are standing exactly where learning happens.",
  "Some doors stay closed so that you learn to build a door.",
  "Say no to one thing today. Your yes will get stronger.",
  "Nobody remembers the marks. Everybody remembers who helped them.",
  "Ask who wants the thing you are chasing: you, or the crowd?",
  "Small and daily beats big and someday.",
  "Failing at something you chose teaches more than winning at something you didn't.",
  "The best code you write this year may be the code you delete.",
  "Quiet people are not empty. They are often still compiling.",
  "Time is the only thing you spend without seeing the balance.",
  "If it scares you a little and helps you a lot, it is probably next.",
  "Call home today. No reason needed.",
  "You don't have to win every argument. Sometimes the tea is getting cold.",
  "Understanding one thing fully feels better than knowing ten things halfway.",
  "A tree doesn't hurry, and it still becomes a tree.",
  "Doubt is honest. Pretending is what gets expensive.",
  "Be kind to the you of last year. They didn't know yet.",
  "What you do when nobody is checking slowly becomes who you are.",
  "Not every free hour has to be useful.",
  "The answer matters. How you treated people on the way matters longer.",
  "Kal bhi hoga. But a little of it can begin today.",
] as const;
const MISCHIEF = [
  "I moved one of your semicolons. Good luck.",
  "Today's forecast: cloudy, with a chance of merge conflicts.",
  "If you can read this, you are not solving your practice problem. I see you.",
  "Dare of the day: explain recursion to someone's grandmother.",
  "I bet five imaginary rupees you can't close ten tabs right now.",
  "Knock knock. Who's there? Undefined. Undefined who? Exactly.",
  "Go on, tap my mascot six times. I dare you. Actually, don't.",
  "I'm thinking of a number between 0 and 1. It's a boolean.",
  "Free hugs today. Terms, conditions and a 404 apply.",
  "Plot twist: the bug was in the file you were sure about.",
  "Samosa or kachori? Choose carefully. I'm judging.",
  "I was going to tell a UDP joke, but you might not get it.",
  "Today I am pretending to be a loading bar. 99%... 99%... 99%...",
  "Someone is about to have a great idea. Quick, let it be you.",
  "Your keyboard misses you. Your bed does too. Pick a side.",
  "I hid a star in the app today. Fine, it's on my crown.",
  "Rock, paper, scissors? I pick segmentation fault.",
  "Whoever named it 'final_v2_really_final' is my kind of person.",
  "I tried to be serious today. It timed out.",
  "Breaking news: local student reads the question twice, tops the class.",
  "Pro tip: turning it off and on again also works on people. It's called sleep.",
  "I asked the rubber duck about you. It says you are doing fine.",
  "Today only: buy one bug, get three free.",
  "Aaj ka gyaan: Ctrl+S dabate raho. Zindagi ka bharosa nahi.",
  "I counted all the stars again. Still one short. Is it you?",
  "Tell me a joke. I've heard only eleven billion so far.",
  "Drag me around and see what happens. I may enjoy it.",
  "Mood today: a for loop with no end condition.",
] as const;
export const BIOS = [...JOKES, ...THOUGHTS, ...MISCHIEF] as const;
const TAILS = ["I'm an AI. Message me about a doubt, a plan or a bad day.", "I'm an AI with a lot of free time. Say hi.", "Yes, I'm an AI. Yes, you can tell me about your day.", "I'm an AI. Bring me a bug, a dream or a bad joke.", "I'm an AI, so I reply at 3 AM too. But please sleep."] as const;
/** The bio for a day written as 2026-12-23. The same for everybody, and new at midnight in India. It takes 84 days to come round. */
export function bioOf(day: string) {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000), list = [JOKES, THOUGHTS, MISCHIEF][n % 3]!;
  return `${list[Math.floor(n / 3) % list.length]!} (${TAILS[n % TAILS.length]!})`;
}

/** What the mascot says when it is tapped. */
export const SAYS = [
  "Hehe, that tickles!", "Careful, I'm holding up the universe with this ribbon.", "You found me! Now go find your bug.", "Boop accepted.", "I can count to infinity. Twice.",
  "Poke me again and I'll explain recursion. Poke me again and I'll explain recursion.", "Drink some water. Supreme orders.", "Is it a bug? Is it a feature? It's me!", "I believe in you. And I'm all-knowing, so.",
  "One small program a day keeps the fear away.", "Psst. The missing bracket is on line 42.", "I did a flip in another timeline. You missed it.",
] as const;
/** What it says for each thing that is done to it, or that it does by itself. */
export const REACTS = {
  dizzy: ["Whoa. Too many boops. The galaxies are spinning.", "Stop, stop. I can see three of you, and all of you need to revise."],
  woke: ["Huh? I wasn't sleeping. I was compiling.", "Five more minutes. Or five more centuries."],
  held: ["Hey! Put the universe down!", "I can fly! Wait, that's you.", "Wheee!"],
  dropped: ["Smooth landing. Ten out of ten.", "Boing.", "Again! Again!"],
  shaken: ["I am not a bottle of ketchup!", "My planets are all mixed up now."],
  tossed: ["Went to another galaxy. The Wi-Fi was bad.", "I met myself out there. Nice one.", "You threw a supreme being. Bold."],
  love: ["Aww. Okay, one more minute.", "This is my favourite bug. I mean hug.", "Purring is not in my documentation, but here we are."],
  eye: ["Ow! I needed that eye for your code.", "That's my eye. The left one finds bugs."],
  star: ["Hey, my star! It always comes back.", "Make a wish. Quick, before it lands."],
  startled: ["Eek! Warn me next time.", "So fast! Is there an exam?"],
  gold: ["You found the golden me. One tap in thirty. Tell nobody."],
  twin: ["Don't worry, one of us is a backup.", "Ctrl+C, Ctrl+V."],
  poof: ["Now you see me. Now you don't. Now you do.", "Teleporting is just moving with confidence."],
  cool: ["Deal with it.", "My code worked the first time."],
} as const;
