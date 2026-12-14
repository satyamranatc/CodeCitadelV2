import { fairOutput, tidy, type CheckRow } from "./checks";

/** Says in plain words why a test didn't pass. It points at the problem and never at the solution. */
export interface Why { say: string; help: string; /** The first line of the output that isn't right, from 0. */ line?: number }

/** The errors beginners meet most, in the words of each language. The first that matches wins. */
const ERRORS: [RegExp, string, string][] = [
  [/IndentationError|TabError/, "The spaces at the start of a line are wrong", "Lines inside an if, a loop or a function all start with the same number of spaces."],
  [/EOFError|NoSuchElementException/, "It asked for more input than there was", "Count how many times you read input, and how many lines the test gives."],
  [/InputMismatchException|NumberFormatException|ValueError: invalid literal|could not convert string/, "It tried to turn text into a number", "Look at how the input arrives. Two numbers on one line have to be split first."],
  [/ZeroDivisionError|\/ by zero|Floating point exception/, "It divided by zero", "Check the number you divide by before you divide."],
  [/IndexError|ArrayIndexOutOfBounds|StringIndexOutOfBounds/, "It went past the end of a list", "The last position is one less than the length."],
  [/NameError|ReferenceError|cannot find symbol|undeclared|was not declared/, "It uses a name it doesn’t know", "Look for a spelling mistake, or a variable used before it gets a value."],
  [/KeyError/, "It looked up a key that isn’t there", "Check that the key exists before you use it."],
  [/can only concatenate|unsupported operand|incompatible types/, "It mixed two kinds of value", "Text and numbers don’t add up together. Turn one into the other first."],
  [/RecursionError|StackOverflowError|Maximum call stack/, "A function kept calling itself", "Every function that calls itself needs a case where it stops."],
  [/NullPointerException|Cannot read propert/, "It used something that is empty", "Check that the value exists before you use it."],
  [/class \w+ is public, should be declared|Could not find or load main class|ClassNotFoundException: Main/, "The main class has the wrong name", "Call it Main, with a capital M."],
  [/SyntaxError|error: .*expected|expected ['‘].+['’]|unclosed|reached end of file while parsing/, "There’s a small writing mistake in the code", "Look for a missing bracket, quote, colon or semicolon on that line or the one above it."],
];
/** The line of the student's own file an error points at. Python names the closest one last, the others first. */
export function errorLine(err: string) {
  const python = [...err.matchAll(/File "[^"]*main\.py", line (\d+)/g)].at(-1), other = /(?:Main\.java|main\.c(?:pp)?|index\.js):(\d+)/.exec(err);
  return Number((python ?? other)?.[1]) || null;
}
function crash(err: string): Why {
  const at = errorLine(err), where = at ? ` Start at line ${at}.` : "", known = ERRORS.find(([re]) => re.test(err));
  return known ? { say: known[1], help: known[2] + where } : { say: "It stopped with an error", help: `Read the last lines of the error below.${where}` };
}

const squash = (s: string) => s.replace(/\s+/g, "");
export function whyNot(r: CheckRow): Why | null {
  if (r.pass) return null;
  if (r.ended === "slow") return { say: "It took too long", help: "It was stopped after 4 seconds. Look for a loop that never ends, or input you read that isn’t there." };
  // A hidden test gives nothing away: only how the program ended.
  if (r.hidden && !r.expected) return r.ended === "failed" ? { say: "It stopped with an error here", help: "Run it with other values: zero, a negative number, an empty line or just one item." } : { say: "It printed something else here", help: "It works for some inputs but not all. Try zero, negative numbers, equal values and very big ones." };
  const got = tidy(r.got), want = tidy(r.expected), a = got.split("\n"), b = want.split("\n");
  if (r.ended === "failed" && r.err.trim()) return fairOutput(r.got, r.expected) ? { say: "The answer is right, but then it crashed", help: crash(r.err).help } : crash(r.err);
  if (!got.trim()) return { say: "It printed nothing", help: "Check that the line that prints the answer is really reached." };
  const line = b.findIndex((l, i) => a[i] === undefined || !fairOutput(a[i]!, l)), first = line < 0 ? b.length : line;
  if (got.toLowerCase() === want.toLowerCase()) return { say: "Only the capital letters are different", help: "Copy the words exactly as the question writes them.", line: first };
  if (squash(got) === squash(want)) return { say: "Only the spaces or line breaks are different", help: "Compare where each line ends and how many spaces sit between the values.", line: first };
  if (squash(got).includes(squash(want))) return { say: "The answer is there, with something extra around it", help: "Print only the answer. Remove other words, and any lines you printed to test.", line: first };
  if (a.length !== b.length) return { say: a.length < b.length ? `It printed ${a.length} of ${b.length} lines` : `It printed ${a.length} lines instead of ${b.length}`, help: "Check how many times your printing line runs.", line: first };
  return { say: b.length > 1 ? `Line ${first + 1} is different` : "The answer is different", help: "Work this example out on paper, then follow your code with the same values.", line: first };
}
/** When nothing ran at all, every test says the same thing, so it is said once. */
export const neverRan = (rows: CheckRow[]) => { const seen = rows.filter((r) => r.err), one = seen[0]; return one && rows.every((r) => r.ended === "failed" && !r.got) && seen.every((r) => r.err === one.err) && /SyntaxError|IndentationError|TabError|error:/.test(one.err) ? one : null; };
/** Right for every example shown and wrong for every hidden one: usually the answers were typed in. */
export const onlyExamples = (rows: CheckRow[]) => { const hidden = rows.filter((r) => r.hidden), shown = rows.filter((r) => !r.hidden); return hidden.length > 0 && shown.length > 0 && shown.every((r) => r.pass) && hidden.every((r) => !r.pass); };
