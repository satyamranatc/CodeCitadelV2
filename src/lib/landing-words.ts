/**
 * What the landing page says while one scrolls: first the opening, then the hero's own words, then the three steps.
 * Aethria says the same words out loud (`landing-voice.ts`), so they live in one place. Changed words are silent until they
 * have been recorded again: npm run voice:record
 */
export type Words = [title: string, body: string];

/** Said while the page opens: a small block, then threads, then a tree. */
export const OPENING: Words[] = [
  ["A tree doesn’t bloom in a day.", "Scroll slowly. Good things take their time."],
  ["A good engineer isn’t built in a day.", "You ask one small question. Then you ask the next one."],
  ["Both start small, and grow every day.", "A little practice, tied together, becomes something strong."],
];

export const HERO: Words = ["Learn to code at The Prime Step", "CodeCitadel is the institute’s classroom online: live classes, courses you can play with, practice in the browser, and feedback that shows you what to learn next."];

/** Told one after another on large screens while the castle's block climbs its stairs. */
export const STEPS: Words[] = [
  ["Every class is a step up.", "Answer live questions from your phone, and see where you stand before the next topic starts."],
  ["Practice makes it stick.", "Solve a little every day, right in the browser. What you turn in comes back with a note on what to fix."],
  ["Then show what you can do.", "Timed exams, simple feedback and a plan for what to learn next, saved in your report card."],
];

/** Everything she says on the landing page, in the order it is scrolled past. `reading` in story-path.ts counts the same way. */
export const TOLD: Words[] = [...OPENING, HERO, ...STEPS];
