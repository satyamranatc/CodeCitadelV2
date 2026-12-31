/**
 * Lines worth a minute of thought, for the waiting room and for Aethria on her walks. Most were chosen by Satyam Rana.
 * Every line says honestly whose it is. Famous names collect words they never said, so there are three kinds:
 * said by them; "idea", where the thought is theirs and the words are newer; and "maybe", where everybody names them and nobody has found the source.
 */
export interface Quote { text: string; who: string; /** Where they said it, or whom they were speaking of. */ from?: string; kind?: "idea" | "maybe" }
const q = (text: string, who: string, from?: string): Quote => ({ text, who, ...(from && { from }) });
const idea = (text: string, who: string): Quote => ({ text, who, kind: "idea" });
const maybe = (text: string, who: string): Quote => ({ text, who, kind: "maybe" });

const AP = "Acharya Prashant";
export const QUOTES: readonly Quote[] = [
  // Truth and knowing yourself
  idea("The truth cannot be borrowed. You have to discover it yourself.", AP),
  idea("The biggest obstacle between you and truth is your own conditioning.", AP),
  idea("Don’t believe something just because everyone around you believes it.", AP),
  idea("To know yourself, observe yourself without excuses.", AP),
  idea("What you call your identity may simply be a collection of borrowed ideas.", AP),
  idea("Truth does not need your approval to be true.", AP),
  idea("The journey towards truth begins when you start questioning yourself.", AP),
  idea("Don’t seek comforting answers. Seek what is real.", AP),
  idea("Your beliefs may be the very walls imprisoning you.", AP),
  idea("Intelligence begins when you stop blindly accepting.", AP),
  idea("The ego is not what you have. It is what you falsely take yourself to be.", AP),
  idea("The more you defend your image, the more imprisoned you become.", AP),
  idea("Freedom begins when fear stops deciding your actions.", AP),
  idea("Love is not possession. Possession comes from insecurity.", AP),
  idea("The quality of your actions depends on the quality of your understanding.", AP),
  q("Arise, awake, and stop not till the goal is reached.", "Swami Vivekananda"),
  q("You have a right to your work, but never to its fruits.", "Bhagavad Gita", "chapter 2, verse 47"),
  q("The gardener may pour a hundred pots of water. The fruit still comes in its own season.", "Kabir"),
  q("Where the mind is without fear and the head is held high.", "Rabindranath Tagore", "in Gitanjali"),
  q("A journey of a thousand miles begins with a single step.", "Lao Tzu", "in the Tao Te Ching"),
  q("The beginning is the most important part of the work.", "Plato", "in The Republic"),
  q("The unexamined life is not worth living.", "Socrates", "as Plato tells it"),
  q("I think, therefore I am.", "René Descartes"),
  maybe("Knowing yourself is the beginning of all wisdom.", "Aristotle"),
  idea("The mind is not a vessel to be filled but a fire to be kindled.", "Plutarch"),
  q("We are what we repeatedly do. Excellence, then, is not an act, but a habit.", "Will Durant", "explaining Aristotle"),
  maybe("The secret of getting ahead is getting started.", "Mark Twain"),

  // Curiosity
  q("Imagination is more important than knowledge.", "Albert Einstein", "in an interview, 1929"),
  q("The important thing is not to stop questioning.", "Albert Einstein"),
  q("I have no special talents. I am only passionately curious.", "Albert Einstein", "in a letter"),
  q("Look deep into nature, and then you will understand everything better.", "Albert Einstein"),
  maybe("Anyone who has never made a mistake has never tried anything new.", "Albert Einstein"),
  maybe("The true sign of intelligence is not knowledge but imagination.", "Albert Einstein"),
  maybe("It’s not that I’m so smart, it’s just that I stay with problems longer.", "Albert Einstein"),
  q("In the middle of difficulty lies opportunity.", "John Wheeler", "on how Einstein worked"),
  q("What I cannot create, I do not understand.", "Richard Feynman", "on his blackboard"),
  q("The first principle is that you must not fool yourself, and you are the easiest person to fool.", "Richard Feynman"),
  maybe("I would rather have questions that can’t be answered than answers that can’t be questioned.", "Richard Feynman"),
  q("Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.", "Richard Feynman", "in a letter, 1965"),
  q("Nature uses only the longest threads to weave her patterns.", "Richard Feynman"),
  q("I learned very early the difference between knowing the name of something and knowing something.", "Richard Feynman"),
  q("It does not make any difference how beautiful your guess is. If it disagrees with experiment, it is wrong.", "Richard Feynman", "in a lecture, 1964"),
  q("Somewhere, something incredible is waiting to be known.", "Sharon Begley", "writing about Carl Sagan, 1977"),
  q("We are a way for the cosmos to know itself.", "Carl Sagan", "in Cosmos"),
  q("The universe is not required to be in perfect harmony with human ambition.", "Carl Sagan"),
  q("For small creatures such as we, the vastness is bearable only through love.", "Carl Sagan", "in Contact"),
  q("Science is a way of thinking much more than it is a body of knowledge.", "Carl Sagan"),
  q("The cosmos is also within us. We’re made of star-stuff.", "Carl Sagan", "in Cosmos"),
  q("We are like butterflies who flutter for a day and think it is forever.", "Carl Sagan", "in Cosmos"),
  idea("Science is a self-correcting process.", "Carl Sagan"),
  q("The present is theirs. The future, for which I really worked, is mine.", "Nikola Tesla"),
  q("Our virtues and our failings are inseparable, like force and matter.", "Nikola Tesla"),
  q("The scientific man does not aim at an immediate result.", "Nikola Tesla"),

  // The scientific spirit
  q("If I have seen further, it is by standing on the shoulders of giants.", "Isaac Newton", "in a letter"),
  q("Truth is ever to be found in simplicity, and not in the multiplicity and confusion of things.", "Isaac Newton"),
  q("A mathematician is a blind man in a dark room looking for a black cat which isn’t there.", "An old joke", "nobody knows who told it first"),
  q("Ignorance more frequently begets confidence than does knowledge.", "Charles Darwin", "in The Descent of Man"),
  q("A man who dares to waste one hour of time has not discovered the value of life.", "Charles Darwin", "in a letter"),
  q("Nothing in life is to be feared, it is only to be understood.", "Marie Curie"),
  maybe("Be less curious about people and more curious about ideas.", "Marie Curie"),
  q("I was taught that the way of progress was neither swift nor easy.", "Marie Curie"),
  q("Chance favours only the prepared mind.", "Louis Pasteur"),
  q("The good thing about science is that it’s true whether or not you believe in it.", "Neil deGrasse Tyson"),
  q("Remember to look up at the stars and not down at your feet.", "Stephen Hawking"),
  maybe("Intelligence is the ability to adapt to change.", "Stephen Hawking"),
  q("However difficult life may seem, there is always something you can do and succeed at.", "Stephen Hawking"),
  maybe("The most exciting phrase to hear in science is not “Eureka!” but “That’s funny...”", "Isaac Asimov"),
  idea("The history of life is not a predictable march towards perfection.", "Stephen Jay Gould"),

  // Computers and the people who thought them up
  q("We can only see a short distance ahead, but we can see plenty there that needs to be done.", "Alan Turing"),
  q("What we want is a machine that can learn from experience.", "Alan Turing", "in a lecture, 1947"),
  idea("Mathematical reasoning may be regarded as the exercise of intuition and ingenuity.", "Alan Turing"),
  q("Sometimes it is the people no one can imagine anything of who do the things no one can imagine.", "The Imitation Game", "the film about Alan Turing"),
  q("The Analytical Engine weaves algebraical patterns just as the Jacquard loom weaves flowers and leaves.", "Ada Lovelace", "on the first computer, 1843"),
  q("Imagination is the Discovering Faculty, pre-eminently.", "Ada Lovelace"),
  maybe("Computer science is no more about computers than astronomy is about telescopes.", "Edsger Dijkstra"),
  q("Simplicity is prerequisite for reliability.", "Edsger Dijkstra", "computer scientist"),
  q("Do only what only you can do.", "Edsger Dijkstra", "advice to a researcher"),
  q("Program testing can be used to show the presence of bugs, but never to show their absence!", "Edsger Dijkstra", "computer scientist"),
  q("The competent programmer is fully aware of the strictly limited size of his own skull.", "Edsger Dijkstra", "in The Humble Programmer"),
  q("The tools we use have a profound (and devious!) influence on our thinking habits.", "Edsger Dijkstra", "computer scientist"),
  q("Premature optimization is the root of all evil.", "Donald Knuth", "about small speed-ups, 1974"),
  q("An algorithm must be seen to be believed.", "Donald Knuth", "in The Art of Computer Programming"),
  q("Science is what we understand well enough to explain to a computer. Art is everything else we do.", "Donald Knuth"),
  q("We should continually be striving to transform every art into a science.", "Donald Knuth", "in a lecture, 1974"),
  q("The purpose of computing is insight, not numbers.", "Richard Hamming", "mathematician"),

  // Building things
  q("Stay hungry. Stay foolish.", "Whole Earth Catalog", "made famous by Steve Jobs"),
  maybe("Innovation distinguishes between a leader and a follower.", "Steve Jobs"),
  q("The only way to do great work is to love what you do.", "Steve Jobs", "at Stanford, 2005"),
  q("Your time is limited, so don’t waste it living someone else’s life.", "Steve Jobs", "at Stanford, 2005"),
  q("Great things in business are never done by one person. They’re done by a team of people.", "Steve Jobs"),
  q("The best way to predict the future is to invent it.", "Alan Kay", "computer scientist"),
  q("Simple things should be simple, complex things should be possible.", "Alan Kay", "computer scientist"),
  q("The most dangerous phrase in the language is, “We’ve always done it this way.”", "Grace Hopper", "computer scientist"),
  q("A ship in port is safe, but that’s not what ships are built for.", "Grace Hopper", "after John A. Shedd, 1928"),
  q("Talk is cheap. Show me the code.", "Linus Torvalds", "who made Linux"),
  q("The Web is more a social creation than a technical one.", "Tim Berners-Lee", "who made the Web"),

  // Writing good code
  q("Clean code always looks like it was written by someone who cares.", "Michael Feathers", "in the book Clean Code"),
  q("The only way to go fast is to go well.", "Robert C. Martin", "programmer"),
  q("Any fool can write code that a computer can understand. Good programmers write code that humans can understand.", "Martin Fowler", "in Refactoring"),
  q("Refactoring is a disciplined technique for restructuring an existing body of code, altering its internal structure without changing its external behavior.", "Martin Fowler", "programmer"),
  q("Make it work, make it right, make it fast.", "Kent Beck", "programmer"),
  q("The purpose of software engineering is to control complexity, not to create it.", "Pamela Zave", "computer scientist"),
  q("Controlling complexity is the essence of computer programming.", "Brian Kernighan", "computer scientist"),
  q("The most effective debugging tool is still careful thought, coupled with judiciously placed print statements.", "Brian Kernighan", "in 1979"),
  q("There is no single development, in either technology or management technique, which by itself promises even one order-of-magnitude improvement within a decade.", "Fred Brooks", "in No Silver Bullet"),
  q("Adding manpower to a late software project makes it later.", "Fred Brooks", "in The Mythical Man-Month"),
];

/** The words of somebody stand in quotation marks. An idea told in newer words doesn't. */
export const spoken = (x: Quote) => (x.kind === "idea" ? x.text : `“${x.text.replaceAll("“", "‘").replaceAll("”", "’")}”`);
/** Whose it is, in two parts: the name, and what to know about it. */
export function creditOf({ who, from, kind }: Quote) { return kind === "idea" ? { before: "An idea from ", who, after: ", in simple words" } : kind === "maybe" ? { before: "Often credited to ", who, after: "" } : { before: "", who, after: from ? `, ${from}` : "" }; }

/** Which one next, by its place in the list: one that wasn't shown lately. `luck` is from 0 to 1. Where there is little room, `most` is how many characters fit. */
export function nextQuote(seen: readonly number[], luck: number, most = Infinity) {
  const fit = QUOTES.map((_, i) => i).filter((i) => spoken(QUOTES[i]!).length <= most), left = fit.filter((i) => !seen.includes(i)), from = left.length ? left : fit;
  return from[Math.min(from.length - 1, Math.floor(luck * from.length))]!;
}
/** Two quotes, then a fact, and so on through all the quotes. */
export type Line = { quote: Quote } | { fact: string };
export function mixed(quotes: readonly Quote[], facts: readonly string[]): Line[] {
  return quotes.flatMap((quote, i): Line[] => (i % 2 && facts.length ? [{ quote }, { fact: facts[((i - 1) / 2) % facts.length]! }] : [{ quote }]));
}
