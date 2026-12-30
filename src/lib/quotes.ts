/** Short lines for the waiting room. Only ones whose source is known: a book, a letter, a talk. A nice line that somebody "is said to have said" stays out. */
export interface Quote { text: string; who: string }
const q = (text: string, who: string): Quote => ({ text, who });
export const QUOTES: readonly Quote[] = [
  q("The beginning is the most important part of the work.", "Plato, in The Republic"),
  q("If I have seen further, it is by standing on the shoulders of giants.", "Isaac Newton, in a letter"),
  q("We can only see a short distance ahead, but we can see plenty there that needs to be done.", "Alan Turing"),
  q("What I cannot create, I do not understand.", "Richard Feynman, on his blackboard"),
  q("Talk is cheap. Show me the code.", "Linus Torvalds, who made Linux"),
  q("Make it work, make it right, make it fast.", "Kent Beck, programmer"),
  q("The best way to predict the future is to invent it.", "Alan Kay, computer scientist"),
  q("Simplicity is prerequisite for reliability.", "Edsger Dijkstra, computer scientist"),
  q("Testing shows the presence, not the absence of bugs.", "Edsger Dijkstra, computer scientist"),
  q("The purpose of computing is insight, not numbers.", "Richard Hamming, mathematician"),
  q("Arise, awake, and stop not till the goal is reached.", "Swami Vivekananda"),
  q("You have a right to your work, but never to its fruits.", "Bhagavad Gita, 2.47"),
  q("The gardener may pour a hundred pots of water. The fruit still comes in its own season.", "Kabir"),
  q("Where the mind is without fear and the head is held high.", "Rabindranath Tagore, in Gitanjali"),
  q("A journey of a thousand miles begins with a single step.", "Lao Tzu, in the Tao Te Ching"),
  q("The important thing is not to stop questioning.", "Albert Einstein"),
  q("I have no special talents. I am only passionately curious.", "Albert Einstein, in a letter"),
  q("Chance favours only the prepared mind.", "Louis Pasteur"),
  q("The unexamined life is not worth living.", "Socrates"),
];
