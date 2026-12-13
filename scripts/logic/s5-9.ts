import { a, count, grid, list, n, prime, r2, sum, up, vowel, yes, type Stage } from "./kit";
/** Every list comes the same way, so C and Java can read it as easily as Python. */
const G = "The first line has how many numbers there are, and the second line has the numbers with spaces between them. ";
const v = (L: string[]) => a(L, 1), uniq = (l: number[]) => [...new Set(l)], nums = (from: number, to: number) => up(from, to) as number[], rev = (s: string) => [...s].reverse().join("");
const A = "5|4 -2 7 0 9", B = "6|3 3 8 1 8 8", C = "4|10 20 30 40", D = "3|-5 -1 -9", E1 = "1|7";
const fact = (k: number): number => (k < 2 ? 1 : k * fact(k - 1)), fib = (k: number) => { const f = [0, 1]; while (f.length < k) f.push(f.at(-1)! + f.at(-2)!); return f.slice(0, k); };
export const LISTS: Stage = { name: "Lists and arrays", goal: "Keep many values together and work with all of them. Python calls it a list, the other languages an array.", levels: [
  { name: "First steps", tip: "The first item is at position 0, so the last is at length minus 1.", list: [
    ["Make a list", "Put 10, 20, 30, 40 and 50 in a list. Print them on one line with spaces between.", () => "10 20 30 40 50", ""],
    ["First item", `${G}Print the first number.`, (L) => v(L)[0]!, A, C, E1],
    ["Last item", `${G}Print the last number.`, (L) => v(L).at(-1)!, A, C, E1],
    ["Length", "Numbers are given on one line with spaces between them, followed by 0, which isn't one of them. Print how many numbers there are before the 0.", (L) => a(L).length - 1, "4 2 7 9 0", "5 0", "1 2 3 4 5 6 7 0"],
    ["Change the second item", `${G}Change the second number to 99, then print the list on one line.`, (L) => list(v(L).with(1, 99)), A, C, "2|1 2"],
    ["Add at the end", `${G}The third line has one more number. Add it at the end and print the list on one line.`, (L) => list([...v(L), n(L, 2)]), `${A}|5`, `${C}|50`, `${E1}|8`],
    ["Insert in the middle", `${G}The third line has a position and a number. Put the number at that position and print the list on one line. Positions start at 0.`, (L) => list(v(L).toSpliced(a(L, 2)[0]!, 0, a(L, 2)[1]!)), `${C}|2 25`, `${A}|0 100`, `${E1}|1 9`],
    ["Remove an item", `${G}The third line has a number that is in the list. Remove the first one like it and print the list on one line.`, (L) => list(v(L).toSpliced(v(L).indexOf(n(L, 2)), 1)), `${C}|30`, `${B}|8`, `${A}|4`],
    ["Is it there?", `${G}The third line has a number to look for. Print Yes if it is in the list, otherwise No.`, (L) => yes(v(L).includes(n(L, 2))), `${A}|7`, `${A}|8`, `${E1}|7`],
    ["Print by position", `${G}Print each item as position, a space, then the item. One on each line, starting from position 0.`, (L) => v(L).map((x, i) => `${i} ${x}`), C, A, E1],
  ] },
  { name: "Going through a list", tip: "Start from the first item, not from 0, when you look for the largest or smallest.", list: [
    ["Print all", `${G}Print each number on its own line, using a loop.`, v, A, C, E1],
    ["Backwards", `${G}Print the numbers in reverse order, each on its own line.`, (L) => v(L).reverse(), A, C, E1],
    ["Even numbers in a list", `${G}Print the even ones, each on its own line. There is at least one.`, (L) => v(L).filter((x) => x % 2 === 0), A, B, C],
    ["Odd numbers in a list", `${G}Print the odd ones, each on its own line. There is at least one.`, (L) => v(L).filter((x) => x % 2), A, B, D],
    ["Sum of a list", `${G}Print their sum.`, (L) => sum(v(L)), A, C, D, E1],
    ["Average of a list", `${G}Print their average.`, (L) => r2(sum(v(L)) / v(L).length), A, C, D, B],
    ["Largest", `${G}Print the largest, without a built-in max.`, (L) => Math.max(...v(L)), A, C, D],
    ["Smallest", `${G}Print the smallest, without a built-in min.`, (L) => Math.min(...v(L)), A, C, D],
    ["Count positive in a list", `${G}Print how many are greater than zero.`, (L) => v(L).filter((x) => x > 0).length, A, D, C],
    ["Count negative in a list", `${G}Print how many are less than zero.`, (L) => v(L).filter((x) => x < 0).length, A, D, C],
  ] },
  { name: "Lists, loops and conditions", tip: "Not sure where to start? Work it out on paper for three numbers.", list: [
    ["Even and odd counts", `${G}Print how many are even, then how many are odd, on two lines.`, (L) => [v(L).filter((x) => x % 2 === 0).length, v(L).filter((x) => x % 2).length], A, B, C],
    ["Second largest", `${G}Print the second largest different number, without sorting. There are at least two different numbers.`, (L) => uniq(v(L)).sort((x, y) => y - x)[1]!, A, B, D, "4|9 9 9 2"],
    ["Second smallest", `${G}Print the second smallest different number, without sorting. There are at least two different numbers.`, (L) => uniq(v(L)).sort((x, y) => x - y)[1]!, A, B, D, "4|2 2 2 9"],
    ["Above average", `${G}Print the numbers greater than the average, each on its own line. There is at least one.`, (L) => v(L).filter((x) => x > sum(v(L)) / v(L).length), A, C, B],
    ["How many times?", `${G}The third line has a number. Print how many times it appears in the list.`, (L) => v(L).filter((x) => x === n(L, 2)).length, `${B}|8`, `${B}|5`, `${A}|0`],
    ["Count duplicates", `${G}Print how many different numbers appear more than once.`, (L) => [...count(v(L)).values()].filter((k) => k > 1).length, B, C, "7|1 1 2 2 3 3 3"],
    ["Only once", `${G}Print the numbers that appear exactly once, in order, on one line. If there are none, print None.`, (L) => list(v(L).filter((x) => count(v(L)).get(x) === 1)), B, C, "4|2 2 5 5"],
    ["Remove duplicates", `${G}Keep only the first of each number and print the list on one line. Don't use a set.`, (L) => list(uniq(v(L))), B, C, "5|7 7 7 7 7"],
    ["In both lists", "Four lines are given: how many numbers are in the first list, those numbers, then the same for the second list. No list has repeats. Print the numbers that are in both, in the order of the first list, on one line. If there are none, print None.", (L) => list(v(L).filter((x) => a(L, 3).includes(x))), "4|1 2 3 4|3|3 4 5", "2|1 2|2|8 9", "3|5 6 7|3|7 6 5"],
    ["Only in the first", "Four lines are given: how many numbers are in the first list, those numbers, then the same for the second list. Print the numbers of the first list that aren't in the second, in order, on one line. If there are none, print None.", (L) => list(v(L).filter((x) => !a(L, 3).includes(x))), "4|1 2 3 4|3|3 4 5", "2|1 2|3|2 1 0", "3|5 6 7|1|9"],
    ["Positive and negative", `${G}There are no zeros. Print the positive numbers on the first line and the negative ones on the second. If a line would be empty, print None there.`, (L) => [list(v(L).filter((x) => x > 0)), list(v(L).filter((x) => x < 0))], "5|4 -2 7 -8 9", D, C],
    ["Squares of even numbers", `${G}Make a new list with the squares of the even numbers and print it on one line. If it is empty, print None.`, (L) => list(v(L).filter((x) => x % 2 === 0).map((x) => x * x)), A, B, "3|1 3 5"],
    ["Sum at even positions", `${G}Print the sum of the numbers at positions 0, 2, 4 and so on.`, (L) => sum(v(L).filter((_, i) => i % 2 === 0)), A, C, E1],
    ["Sum at odd positions", `${G}Print the sum of the numbers at positions 1, 3, 5 and so on.`, (L) => sum(v(L).filter((_, i) => i % 2)), A, C, E1],
    ["List palindrome", `${G}Print Yes if the list reads the same backwards, otherwise No.`, (L) => yes(list(v(L)) === list(v(L).reverse())), "5|1 2 3 2 1", A, E1, "4|5 6 6 5", "4|1 2 1 2"],
  ] },
  { name: "A little harder", tip: "Say what you want each variable to hold after every step. Then write the loop.", list: [
    ["Largest difference", `${G}Print the difference between the largest and the smallest.`, (L) => Math.max(...v(L)) - Math.min(...v(L)), A, C, E1],
    ["Zeros to the end", `${G}Move every zero to the end and keep the others in order. Print the list on one line.`, (L) => list([...v(L).filter((x) => x), ...v(L).filter((x) => !x)]), "6|0 4 0 7 1 0", A, "3|0 0 0"],
    ["Rotate left", `${G}Move every number one place to the left. The first goes to the end. Print the list on one line.`, (L) => list([...v(L).slice(1), v(L)[0]!]), C, A, E1],
    ["Rotate right", `${G}Move every number one place to the right. The last comes to the front. Print the list on one line.`, (L) => list([v(L).at(-1)!, ...v(L).slice(0, -1)]), C, A, E1],
    ["Merge two lists", "Four lines are given: how many numbers are in the first list, those numbers, then the same for the second list. Make one list with the first followed by the second, using a loop and not +. Print it on one line.", (L) => list([...v(L), ...a(L, 3)]), "3|1 2 3|2|4 5", "1|9|1|9", "2|0 0|3|1 1 1"],
    ["Missing number", "N is given on the first line. The second line has every number from 1 to N except one, in any order. Print the missing one.", (L) => sum(nums(1, n(L))) - sum(v(L)), "5|1 2 4 5", "3|3 1", "8|8 7 6 5 4 3 2", "2|1"],
    ["Pairs with a target", `${G}The third line has a target. Print every pair that adds up to it, each on its own line, with the number that comes first in the list first. Go in order of the first number. If there are none, print None.`, (L) => { const l = v(L), out = l.flatMap((x, i) => l.slice(i + 1).filter((y) => x + y === n(L, 2)).map((y) => `${x} ${y}`)); return out.length ? out : ["None"]; }, "5|1 4 3 2 5|6", "3|1 2 3|10", "4|2 2 1 3|4"],
    ["Even first, then odd", `${G}Print the list on one line with all even numbers first and then all odd ones, each group in its original order.`, (L) => list([...v(L).filter((x) => x % 2 === 0), ...v(L).filter((x) => x % 2)]), "6|3 8 5 2 9 4", A, "2|1 2"],
    ["Count every number", `${G}For each different number, in the order it first appears, print the number, a space and how many times it appears.`, (L) => [...count(v(L))].map(([x, k]) => `${x} ${k}`), B, C, "5|2 1 2 1 2"],
    ["Same lists?", "Four lines are given: how many numbers are in the first list, those numbers, then the same for the second list. Print Yes if both have the same numbers in the same order, otherwise No.", (L) => yes(L[1] === L[3]), "3|1 2 3|3|1 2 3", "3|1 2 3|3|3 2 1", "2|1 2|3|1 2 3"],
  ] },
] };

const M = "The first line has the number of rows and columns. Then each row is on its own line. ", SQ = "The first line has the size twice, since rows and columns are equal. Then each row is on its own line. ";
const M1 = "2 3|1 2 3|4 5 6", M2 = "3 3|2 7 6|9 5 1|4 3 8", M3 = "3 2|-1 -2|-3 -4|-5 -6", I = "3 3|1 0 0|0 1 0|0 0 1", M4 = "2 2|1 1|0 1", M5 = "4 4|1 2 3 4|5 6 7 8|9 1 2 3|4 5 6 7";
const diag = (L: string[]) => grid(L).map((r, i) => r[i]!), other = (L: string[]) => grid(L).map((r, i) => r.at(-1 - i)!);
export const GRIDS: Stage = { name: "Grids and nested loops", goal: "Work with rows and columns, and compare items with each other.", levels: [
  { name: "Rows and columns", tip: "The outer loop picks the row, the inner loop picks the column.", list: [
    ["Every item", `${M}Print every item on its own line, row by row.`, (L) => grid(L).flat(), M1, M4, M3],
    ["Row by row", `${M}Print the grid as it is, one row on each line with spaces between.`, (L) => grid(L).map(list), M1, M2, M3],
    ["Sum of each row", `${M}Print the sum of each row, each on its own line.`, (L) => grid(L).map(sum), M1, M2, M3],
    ["Sum of each column", `${M}Print the sum of each column, each on its own line.`, (L) => grid(L)[0]!.map((_, c) => sum(grid(L).map((r) => r[c]!))), M1, M2, M3],
    ["Largest in a grid", `${M}Print the largest item.`, (L) => Math.max(...grid(L).flat()), M1, M2, M3],
    ["Smallest in a grid", `${M}Print the smallest item.`, (L) => Math.min(...grid(L).flat()), M1, M2, M3],
    ["Even and odd in a grid", `${M}Print how many items are even, then how many are odd, on two lines.`, (L) => [grid(L).flat().filter((x) => x % 2 === 0).length, grid(L).flat().filter((x) => x % 2).length], M1, M2, M3],
  ] },
  { name: "Diagonals and pairs", tip: "On the main diagonal, the row and the column have the same number.", list: [
    ["Main diagonal", `${SQ}Print the main diagonal, from the top left to the bottom right, on one line.`, (L) => list(diag(L)), M2, M4, M5],
    ["Other diagonal", `${SQ}Print the other diagonal, from the top right to the bottom left, on one line.`, (L) => list(other(L)), M2, M4, M5],
    ["Sum of diagonals", `${SQ}Print the sum of the main diagonal, then the sum of the other one, on two lines.`, (L) => [sum(diag(L)), sum(other(L))], M2, M4, M5],
    ["Identity matrix", `${SQ}Print Yes if the main diagonal is all 1 and everything else is 0, otherwise No.`, (L) => yes(grid(L).every((r, i) => r.every((x, j) => x === Number(i === j)))), I, M4, "1 1|1", "2 2|1 0|0 2"],
    ["Add two grids", "The first line has the number of rows and columns. Then come the rows of the first grid, and then the rows of the second. Add items in the same place and print the new grid, one row on each line.", (L) => { const k = a(L)[0]!; return grid(L).map((r, i) => list(r.map((x, j) => x + a(L, 1 + k + i)[j]!))); }, "2 2|1 2|3 4|5 6|7 8", "1 3|1 1 1|-1 0 1", "2 1|5|6|7|8"],
    ["In all three", "Three lines are given, each with numbers and no repeats. Print the numbers that are in all three, in the order of the first line, on one line. If there are none, print None.", (L) => list(a(L).filter((x) => a(L, 1).includes(x) && a(L, 2).includes(x))), "1 2 3 4|2 4 6|4 2 9", "1 2|3 4|5 6", "7 8|8 7|7 8 9"],
    ["Duplicates with nested loops", `${G}Compare every number with the ones after it. Print each number that repeats, once, in the order it first appears, on one line. If there are none, print None.`, (L) => list([...count(v(L))].filter(([, k]) => k > 1).map(([x]) => x)), B, C, "6|5 1 5 1 5 2"],
    ["All pairs", `${G}Print every pair, the earlier number first, each pair on its own line.`, (L) => v(L).flatMap((x, i) => v(L).slice(i + 1).map((y) => `${x} ${y}`)), "3|1 2 3", "2|5 9", "4|1 2 3 4"],
  ] },
] };

const X = "Two lines are given, each with numbers. Treat each line as a set, so a repeated number counts once. ", asc = (l: number[]) => list(uniq(l).sort((x, y) => x - y)), P = "The first line has how many students there are. Then each line has a name and marks. ";
const people = (L: string[]) => L.slice(1, 1 + n(L)).map((l) => l.split(" ")).map(([k, m]) => [k!, Number(m)] as const), P1 = "3|Asha 82|Ravi 67|Meera 91", P2 = "1|Kabir 40", P3 = "4|A 10|B 20|C 30|D 5";
export const KEEPERS: Stage = { name: "Tuples, sets and dictionaries", goal: "Pick the right way to keep your data. In C, C++, Java and JavaScript use an array, a set or a map.", levels: [
  { name: "Tuples", tip: "A tuple is a list that can't change. Use one for values that belong together.", list: [
    ["Five in a tuple", "Put 3, 6, 9, 12 and 15 in a tuple or a fixed array. Print each on its own line.", () => [3, 6, 9, 12, 15], ""],
    ["Sum of a tuple", `${G}Store them in a tuple and print their sum, using a loop.`, (L) => sum(v(L)), A, C, D],
    ["Largest and smallest", `${G}Store them in a tuple. Print the largest, then the smallest, on two lines.`, (L) => [Math.max(...v(L)), Math.min(...v(L))], A, D, E1],
    ["Count in a tuple", `${G}The third line has a number. Print how many times it appears.`, (L) => v(L).filter((x) => x === n(L, 2)).length, `${B}|3`, `${C}|5`, `${B}|8`],
    ["Inside a tuple", `${G}The third line has a number. Print Yes if it is there, otherwise No.`, (L) => yes(v(L).includes(n(L, 2))), `${A}|9`, `${A}|1`],
    ["Change a tuple", `${G}Store them in a tuple. A tuple can't change, so copy it to a list, change the first number to 0 and print the list on one line.`, (L) => list(v(L).with(0, 0)), A, C, E1],
  ] },
  { name: "Sets", tip: "A set keeps each value once, and finds it quickly.", list: [
    ["Union", `${X}Print every number that is in either, from small to large, on one line.`, (L) => asc([...a(L), ...a(L, 1)]), "1 2 3|3 4 5", "7 7|7", "9 1|5 3"],
    ["Intersection", `${X}Print the numbers that are in both, from small to large, on one line. If there are none, print None.`, (L) => asc(a(L).filter((x) => a(L, 1).includes(x))), "1 2 3|3 2 5", "1 2|3 4", "4 4 4|4"],
    ["Difference", `${X}Print the numbers in the first that aren't in the second, from small to large, on one line. If there are none, print None.`, (L) => asc(a(L).filter((x) => !a(L, 1).includes(x))), "1 2 3|3 4 5", "1 2|2 1", "8 6 7|1"],
    ["Subset", `${X}Print Yes if every number of the first is also in the second, otherwise No.`, (L) => yes(a(L).every((x) => a(L, 1).includes(x))), "1 2|1 2 3", "1 4|1 2 3", "5 5|5"],
    ["Duplicates with a set", `${G}Use a set to remove the repeats. Print what is left from small to large, on one line.`, (L) => asc(v(L)), B, A, "4|2 2 2 2"],
    ["Common to three", "Three lines are given, each with numbers. Use sets to find the numbers that are in all three. Print them from small to large on one line. If there are none, print None.", (L) => asc(a(L).filter((x) => a(L, 1).includes(x) && a(L, 2).includes(x))), "5 1 3 1|3 1 2|1 3 9", "1|2|3", "4 4 2|2 4|4 2 0"],
  ] },
  { name: "Dictionaries", tip: "A dictionary finds a value by its name. The name is the key.", list: [
    ["Names and marks", `${P}Store them in a dictionary. Then print each line as the name, a colon, a space and the marks, in the same order.`, (L) => people(L).map(([k, m]) => `${k}: ${m}`), P1, P2, P3],
    ["Only the names", `${P}Print the names, each on its own line.`, (L) => people(L).map(([k]) => k), P1, P2, P3],
    ["Only the marks", `${P}Print the marks, each on its own line.`, (L) => people(L).map(([, m]) => m), P1, P2, P3],
    ["Names with their marks", `${P}Go through the dictionary with a loop. Print Pass or Fail after each name, with a space between. Passing needs 33.`, (L) => people(L).map(([k, m]) => `${k} ${m >= 33 ? "Pass" : "Fail"}`), P1, P3, P2],
    ["Look up a name", `${P}The last line has a name. Print that student's marks, or Not found.`, (L) => people(L).find(([k]) => k === L[1 + n(L)])?.[1] ?? "Not found", `${P1}|Ravi`, `${P1}|Kabir`, `${P2}|Kabir`],
    ["Sum of all marks", `${P}Print the sum of all the marks.`, (L) => sum(people(L).map(([, m]) => m)), P1, P2, P3],
    ["Topper", `${P}Print the name of the student with the highest marks. No two are equal.`, (L) => people(L).toSorted((x, y) => y[1] - x[1])[0]![0], P1, P2, P3],
    ["Count characters", "A word is given. Use a dictionary to count its characters. For each, in the order it first appears, print the character, a space and the count.", (L) => [...count([...L[0]!])].map(([c, k]) => `${c} ${k}`), "hello", "abc", "engineering"],
    ["Count words in a sentence", "A sentence in small letters is given. For each different word, in the order it first appears, print the word, a space and how many times it appears.", (L) => [...count(L[0]!.split(" "))].map(([c, k]) => `${c} ${k}`), "the cat and the dog", "hello", "a b a b a"],
    ["Phonebook", "The first line has how many contacts there are. Then each line has a name and a number. The last line has a name to look up. Print the number, or Not found.", (L) => L.slice(1, 1 + n(L)).map((l) => l.split(" ")).find(([k]) => k === L[1 + n(L)])?.[1] ?? "Not found", "2|Asha 90001|Ravi 90002|Ravi", "2|Asha 90001|Ravi 90002|Meera", "1|Om 12345|Om"],
  ] },
] };

const grade = (m: number) => (m >= 90 ? "A" : m >= 75 ? "B" : m >= 60 ? "C" : m >= 40 ? "D" : "Fail");
export const FUNCTIONS: Stage = { name: "Functions", goal: "Break a big problem into small pieces you can use again.", levels: [
  { name: "Your first functions", tip: "Write the function once, then call it. Nothing happens until you call it.", list: [
    ["Hello function", "Write a function that prints Hello World, then call it.", () => "Hello World", ""],
    ["Add function", "Two numbers are given, one on each line. Write a function that adds two numbers, and print what it gives.", (L) => n(L) + n(L, 1), "4|6", "-5|5", "100|250"],
    ["Square function", "A number is given. Write a function that gives its square, and print it.", (L) => n(L) ** 2, "9", "-4", "0"],
    ["Even or odd function", "A number is given. Write a function that tells whether a number is even, and use it to print Even or Odd.", (L) => (n(L) % 2 === 0 ? "Even" : "Odd"), "8", "5", "0"],
    ["Greater function", "Two numbers are given, one on each line. Write a function that gives the greater one, and print it.", (L) => Math.max(n(L), n(L, 1)), "3|8", "-2|-9", "4|4"],
    ["Area function", "The length and width are given, one on each line. Write a function for the area of a rectangle, and print it.", (L) => n(L) * n(L, 1), "6|4", "10|10", "1|9"],
    ["Celsius to Fahrenheit", "A temperature in Celsius is given. Write a function that changes it to Fahrenheit, and print it. Multiply by 9, divide by 5, then add 32.", (L) => r2((n(L) * 9) / 5 + 32), "100", "37", "0", "-40"],
    ["Factorial function", "A number from 0 to 12 is given. Write a function for its factorial, and print it.", (L) => fact(n(L)), "5", "0", "10"],
  ] },
  { name: "Giving answers back", tip: "A function that returns its answer can be used anywhere. One that only prints can't.", list: [
    ["Return the sum", "Two numbers are given, one on each line. Write a function that returns their sum. Call it twice to print the sum, then the sum added to itself, on two lines.", (L) => [n(L) + n(L, 1), 2 * (n(L) + n(L, 1))], "2|3", "10|-4", "0|0"],
    ["Return the largest of three", "Three numbers are given, one on each line. Write a function that returns the largest, and print it.", (L) => Math.max(n(L), n(L, 1), n(L, 2)), "4|9|2", "-1|-5|-3", "7|7|1"],
    ["Return the sum of even numbers", "N is given. Write a function that returns the sum of the even numbers from 1 to N, and print it.", (L) => sum(nums(1, n(L)).filter((x) => x % 2 === 0)), "10", "1", "99"],
    ["Return the number of vowels", "A line of text is given. Write a function that returns how many vowels it has, and print it.", (L) => [...L[0]!].filter(vowel).length, "Programming", "sky", "AEIOU aeiou"],
    ["Return the largest in a list", `${G}Write a function that returns the largest, and print it.`, (L) => Math.max(...v(L)), A, D, C],
    ["Return only the positive", `${G}Write a function that returns a new list with only the positive numbers. Print it on one line, or None if it is empty.`, (L) => list(v(L).filter((x) => x > 0)), A, D, C],
    ["Return whether it is prime", "A number is given. Write a function that returns whether it is prime. Print Prime or Not prime.", (L) => (prime(n(L)) ? "Prime" : "Not prime"), "29", "30", "1", "2", "49"],
    ["Return whether it is a palindrome", "A word in small letters is given. Write a function that returns whether it is a palindrome. Print Yes or No.", (L) => yes(L[0] === rev(L[0]!)), "racecar", "python", "abba"],
  ] },
  { name: "Functions working together", tip: "Give each function one job, and a name that says what it is.", list: [
    ["Split even and odd", `${G}Write a function that returns the even numbers and the odd numbers separately. Print the even ones on the first line and the odd ones on the second. Print None for an empty line.`, (L) => [list(v(L).filter((x) => x % 2 === 0)), list(v(L).filter((x) => x % 2))], A, C, "3|1 3 5"],
    ["Frequency function", `${G}Write a function that counts each number. For each different number, in the order it first appears, print the number, a space and the count.`, (L) => [...count(v(L))].map(([x, k]) => `${x} ${k}`), B, A, "3|5 5 5"],
    ["Equal lists function", "Four lines are given: how many numbers are in the first list, those numbers, then the same for the second list. Write a function that returns whether they are equal. Print Yes or No.", (L) => yes(L[1] === L[3]), "2|1 2|2|1 2", "2|1 2|2|2 1", "1|5|2|5 5"],
    ["Grade function", "The first line has how many marks there are, and the second line has the marks. Write a function that returns the grade for one: A from 90, B from 75, C from 60, D from 40, otherwise Fail. Print the grades on one line.", (L) => list(v(L).map((m) => grade(m))), "5|95 80 62 45 20", "1|90", "3|75 60 39"],
    ["Calculator with functions", "A number, an operator (+, -, * or /) and another number are given, one on each line. Write one function for each operation and print the answer. If the second number is 0 and the operator is /, print Cannot divide.", (L) => { const x = n(L), y = n(L, 2); return L[1] === "+" ? x + y : L[1] === "-" ? x - y : L[1] === "*" ? x * y : y ? r2(x / y) : "Cannot divide"; }, "8|*|5", "9|/|0", "7|/|2", "3|-|10", "1|+|1"],
  ] },
] };

const hanoi = (k: number, from = "A", to = "C", via = "B"): string[] => (k ? [...hanoi(k - 1, from, via, to), `${from} ${to}`, ...hanoi(k - 1, via, to, from)] : []), gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
export const RECURSION: Stage = { name: "Recursion", goal: "Let a function solve a problem by calling itself on a smaller one.", levels: [
  { name: "Smaller and smaller", tip: "Every recursive function needs a case where it stops. Write that first.", list: [
    ["Count up", "N is given. Print the numbers from 1 to N, each on its own line, using recursion and no loop.", (L) => nums(1, n(L)), "5", "1", "12"],
    ["Count down", "N is given. Print the numbers from N down to 1, each on its own line, using recursion.", (L) => nums(1, n(L)).reverse(), "5", "1", "12"],
    ["Sum by recursion", "N is given. Print the sum from 1 to N, using recursion.", (L) => sum(nums(1, n(L))), "5", "100", "1"],
    ["Factorial by recursion", "A number from 0 to 12 is given. Print its factorial, using recursion.", (L) => fact(n(L)), "5", "0", "12"],
    ["Power", "A base and an exponent are given, one on each line. Print the base raised to the exponent, using recursion. The exponent is 0 or more.", (L) => n(L) ** n(L, 1), "2|10", "5|0", "3|4", "-2|3"],
    ["Digit sum by recursion", "A positive number is given. Print the sum of its digits, using recursion.", (L) => sum([...L[0]!].map(Number)), "1234", "9", "90909"],
    ["Reverse by recursion", "A word is given. Print it backwards, using recursion.", (L) => rev(L[0]!), "hello", "a", "stressed"],
    ["Palindrome by recursion", "A word in small letters is given. Print Yes if it is a palindrome, otherwise No. Compare the two ends, then the middle.", (L) => yes(L[0] === rev(L[0]!)), "level", "world", "a", "noon", "abca"],
  ] },
  { name: "Thinking recursively", tip: "Trust that the smaller call works. Then ask what is left to do.", list: [
    ["Fibonacci by recursion", "N is given. Print the first N Fibonacci numbers, starting 0, 1, on one line.", (L) => list(fib(n(L))), "7", "1", "2", "15"],
    ["Greatest common divisor", "Two positive numbers are given, one on each line. Print the largest number that divides both, using recursion.", (L) => gcd(n(L), n(L, 1)), "12|18", "7|13", "100|75", "9|9"],
    ["List sum by recursion", `${G}Print their sum, using recursion.`, (L) => sum(v(L)), A, C, E1],
    ["List maximum by recursion", `${G}Print the largest, using recursion.`, (L) => Math.max(...v(L)), A, D, E1],
    ["Decimal to binary", "A whole number from 0 is given. Print it in binary, using recursion and no built-in converter.", (L) => n(L).toString(2), "10", "1", "0", "255"],
    ["Tower of Hanoi", "The number of discs is given. Move them from A to C using B. Only one disc moves at a time, and a larger one never goes on a smaller one. Print each move as two letters with a space between, like A C.", (L) => hanoi(n(L)), "2", "1", "3", "4"],
    ["Climbing stairs", "N steps are given. You climb 1 or 2 at a time. Print how many different ways there are to reach the top.", (L) => fib(n(L) + 2).at(-1)!, "3", "1", "5", "20"],
  ] },
] };
