/** Small things to read and try while a class hasn't started. Nothing here is marked or saved. */
export interface Quiz { q: string; code?: string; options: string[]; right: number; why: string }
export interface Warm { facts: string[]; quizzes: Quiz[] }
const z = (q: string, options: string[], right: number, why: string, code?: string): Quiz => ({ q, options, right, why, ...(code && { code }) });

const python: Warm = {
  facts: ["Python is named after the comedy group Monty Python, not the snake.", "Type import this in Python and it prints a short poem about writing good code.", "In Python, 0.1 + 0.2 isn’t exactly 0.3. Computers keep decimals in twos, and 0.1 doesn’t fit exactly.", "Python’s whole numbers have no size limit. You can work out 2 ** 1000 and get every digit.", "Swapping two values takes one line in Python: a, b = b, a"],
  quizzes: [
    z("What does this print?", ["3", "4", "5", "An error"], 1, "len counts every item, and there are four.", "print(len([1, 2, 3, 4]))"),
    z("What does this print?", ["n", "o", "P", "h"], 0, "-1 is the last letter. It saves you from counting.", 'print("Python"[-1])'),
    z("What does this print?", ["8", "6", "9", "23"], 0, "** means “to the power of”: 2 × 2 × 2.", "print(2 ** 3)"),
    z("Which of these can’t be changed after it is made?", ["A list", "A tuple", "A dictionary", "A set"], 1, "A tuple stays as it was made. The other three can grow and shrink."),
    z("What does this print?", ["55", "10", "5 5", "An error"], 0, "Those are two pieces of text, so + joins them.", 'print("5" + "5")'),
    z("Which numbers does range(3) give?", ["1, 2, 3", "0, 1, 2", "0, 1, 2, 3", "3, 2, 1"], 1, "It starts at 0 and stops before 3."),
    z("What does this print?", ["3", "3.5", "4", "1"], 0, "// divides and drops the part after the point.", "print(7 // 2)"),
    z("How do you start a function in Python?", ["function add():", "def add():", "fun add():", "new add():"], 1, "def is short for “define”."),
  ],
};
const java: Warm = {
  facts: ["Java was first called Oak, after a tree outside its maker’s office.", "Java’s mascot is called Duke. He waves.", "Java code is turned into bytecode, so the same program runs on Windows, Mac and Linux.", "Java and JavaScript are different languages. They only share part of a name."],
  quizzes: [
    z("Where does a Java program start?", ["start()", "main()", "run()", "init()"], 1, "Java looks for public static void main and begins there."),
    z("What does this print?", ["2.5", "2", "3", "An error"], 1, "Both are whole numbers, so the answer is whole too. The rest is dropped.", "System.out.println(5 / 2);"),
    z("Which one holds true or false?", ["int", "char", "boolean", "String"], 2, "A boolean is either true or false, nothing else."),
    z("What is the index of the first item in an array?", ["0", "1", "-1", "It depends"], 0, "Arrays count from 0."),
    z("How do you check that two Strings have the same text?", ["a = b", "a == b", "a.equals(b)", "a.same(b)"], 2, "== asks if they are the same object. equals compares the text."),
    z("Which word lets one class build on another?", ["extends", "import", "static", "final"], 0, "class Dog extends Animal gets everything Animal has."),
    z("What does this print?", ["Code5", "Code23", "An error", "Code 5"], 1, "Java reads from the left. Once there is text, + keeps joining.", 'System.out.println("Code" + 2 + 3);'),
  ],
};
const web: Warm = {
  facts: ["The first JavaScript was written in ten days, in May 1995.", "The first website is still online, at info.cern.ch.", "In JavaScript, NaN means “not a number”, and typeof NaN is “number”.", "CSS knows 148 colours by name. One of them is papayawhip."],
  quizzes: [
    z("What does this print?", ["3", "12", "An error", "NaN"], 1, "One side is text, so + joins instead of adding.", 'console.log("1" + 2);'),
    z("Which one can’t be given a new value later?", ["let", "var", "const", "All of them can"], 2, "const keeps its first value."),
    z("Which tag makes a link?", ["<link>", "<a>", "<href>", "<url>"], 1, "a is short for anchor. The address goes in its href."),
    z("Which CSS property makes space inside a box?", ["margin", "padding", "gap", "border"], 1, "Padding is inside the border, margin is outside."),
    z("What does === check?", ["Only the value", "Only the type", "Value and type", "Nothing, it sets a value"], 2, 'So 5 === "5" is false.'),
    z("What does this print?", ["2", "3", "4", "undefined"], 1, "There are three items, so the length is 3.", "console.log([1, 2, 3].length);"),
    z("Which one turns a list into a new list of the same length?", ["filter", "map", "find", "push"], 1, "map does the same thing to every item and gives you the new list."),
  ],
};
const sql: Warm = {
  facts: ["SQL is more than fifty years old, and most apps on your phone still use it.", "SQL was first called SEQUEL. Many people still say it that way.", "In SQL, NULL isn’t equal to anything, not even to another NULL.", "SQLite is one small file, and it is in nearly every phone in the world."],
  quizzes: [
    z("Which one reads rows from a table?", ["GET", "SELECT", "READ", "SHOW ME"], 1, "SELECT says which columns, FROM says which table."),
    z("Which one keeps only some of the rows?", ["ORDER BY", "WHERE", "GROUP BY", "FROM"], 1, "WHERE tests each row and keeps those that pass."),
    z("How do you find rows where a mark is missing?", ["mark = NULL", "mark IS NULL", "mark == 0", "mark = ''"], 1, "NULL isn’t equal to anything, so SQL has IS NULL for it."),
    z("What does COUNT(*) give?", ["The number of columns", "The number of rows", "The largest value", "The total"], 1, "It counts rows, whatever is in them."),
    z("Which one puts the highest marks first?", ["ORDER BY marks", "ORDER BY marks DESC", "SORT marks", "TOP marks"], 1, "Without DESC it goes from small to large."),
    z("Which join keeps every row of the first table?", ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "None of them"], 1, "Where nothing matches, the other side is NULL."),
  ],
};
const data: Warm = {
  facts: ["pandas gets its name from “panel data”, not from the animal.", "Four small sets of numbers, Anscombe’s quartet, have nearly the same average but look completely different when drawn. Always draw your data.", "One very large salary can pull an average up a lot. The median hardly moves."],
  quizzes: [
    z("What is the average of 2, 4 and 9?", ["4", "5", "6", "15"], 1, "They add up to 15, and there are three of them."),
    z("What is the median of 1, 3 and 100?", ["3", "34.67", "50", "100"], 0, "The median is the one in the middle, however large the last one is."),
    z("In pandas, what does df.head() show?", ["The column names only", "The first 5 rows", "The last 5 rows", "The size"], 1, "A quick look at the start of the table. Ask for more with head(10)."),
    z("Which chart shows best how something changes over time?", ["Pie", "Line", "Scatter", "A table"], 1, "A line lets the eye follow it from left to right."),
    z("A model is perfect on old data and poor on new data. What is that called?", ["Overfitting", "Underfitting", "Sorting", "Cleaning"], 0, "It learned the old answers by heart instead of the pattern."),
    z("What does df.shape give?", ["The types", "Rows and columns", "The average", "The first row"], 1, "(100, 5) means 100 rows and 5 columns."),
  ],
};
const general: Warm = {
  facts: ["In 1947, engineers found a real moth inside a computer and taped it into their notebook as a bug.", "Ada Lovelace published a program for a computer in 1843. The computer was never finished.", "The computer that took people to the Moon had about 4 KB of memory to work in. A small photo is many times larger.", "The first computer mouse was made of wood."],
  quizzes: [
    z("How many values can one bit have?", ["1", "2", "8", "10"], 1, "A bit is 0 or 1. Eight of them make a byte."),
    z("What is 101 in binary?", ["3", "5", "7", "101"], 1, "One 4, no 2 and one 1 make 5."),
    z("You look for a name in a sorted list of 1,000, always halving it. How many looks do you need at most?", ["10", "100", "500", "1,000"], 0, "Halving 1,000 ten times leaves one. That is binary search."),
    z("A stack of plates: which plate do you take first?", ["The first one put down", "The last one put down", "The middle one", "Any"], 1, "Last in, first out. A stack in code works the same way."),
    z("What does a loop do?", ["Stops a program", "Repeats steps", "Saves a file", "Draws a circle"], 1, "It does the same steps again until it is told to stop."),
    z("What is a bug?", ["A virus", "A mistake in a program", "A slow computer", "A password"], 1, "Everyone writes them. Finding them is half the job."),
  ],
};
const both = (a: Warm, b: Warm): Warm => ({ facts: [...a.facts, ...b.facts], quizzes: [...a.quizzes, ...b.quizzes] });
/** By the names of the class and its subject. "JavaScript" is looked for before "Java". */
export function warmFor(name: string): Warm {
  const n = name.toLowerCase();
  if (/javascript|\bjs\b|react|node|html|css|web|mern|full.?stack|front.?end/.test(n)) return web;
  if (/\bjava\b/.test(n)) return java;
  if (/data|pandas|numpy|machine|\bml\b|\bai\b|power ?bi|excel|analy|statist/.test(n)) return both(data, /sql/.test(n) ? sql : python);
  if (/python|django|flask/.test(n)) return python;
  if (/sql|database|dbms|mongo/.test(n)) return sql;
  return general;
}
