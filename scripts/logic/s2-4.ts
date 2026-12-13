import { count, letter, n, prime, r2, sum, up, vowel, yes, type Stage } from "./kit";
const star = (k: number) => "*".repeat(k), fact = (k: number) => up(1, k).reduce<number>((x, y) => x * Number(y), 1), nums = (from: number, to: number) => up(from, to) as number[];
const table = (k: number) => up(1, 10, (i) => `${k} x ${i} = ${k * i}`), fib = (k: number) => { const f = [0, 1]; while (f.length < k) f.push(f.at(-1)! + f.at(-2)!); return f.slice(0, k); }, rev = (s: string) => [...s].reverse().join("");
const digits = (x: string | number) => sum([...String(x)].map(Number));
export const LOOPS: Stage = { name: "Loops", goal: "Repeat work without writing the same line again and again.", levels: [
  { name: "For loops", tip: "A for loop counts for you. Decide where it starts, where it stops and how big a step it takes.", list: [
    ["1 to 10", "Print the numbers from 1 to 10, each on its own line.", () => nums(1, 10), ""],
    ["10 to 1", "Print the numbers from 10 down to 1, each on its own line.", () => nums(1, 10).reverse(), ""],
    ["1 to 50", "Print the numbers from 1 to 50, each on its own line.", () => nums(1, 50), ""],
    ["Even numbers to 20", "Print the even numbers from 1 to 20, each on its own line. Try it with a step of 2.", () => nums(1, 20).filter((i) => i % 2 === 0), ""],
    ["Odd numbers to 20", "Print the odd numbers from 1 to 20, each on its own line.", () => nums(1, 20).filter((i) => i % 2), ""],
    ["Multiples of 5", "Print the multiples of 5 from 1 to 100, each on its own line.", () => nums(1, 20).map((i) => i * 5), ""],
    ["Table of 5", "Print the table of 5 up to 10, each line like 5 x 1 = 5.", () => table(5), ""],
    ["Any table", "A number is given. Print its table up to 10, each line like 7 x 1 = 7.", (L) => table(n(L)), "7", "12", "1"],
    ["Squares", "Print the squares of the numbers from 1 to 10, each on its own line.", () => nums(1, 10).map((i) => i * i), ""],
    ["Cubes", "Print the cubes of the numbers from 1 to 10, each on its own line.", () => nums(1, 10).map((i) => i ** 3), ""],
  ] },
  { name: "Adding things up", tip: "Keep a running total in a variable outside the loop, and add to it inside.", list: [
    ["Sum 1 to 10", "Print the sum of the numbers from 1 to 10.", () => 55, ""],
    ["Sum 1 to N", "N is given. Print the sum of the numbers from 1 to N.", (L) => sum(nums(1, n(L))), "5", "100", "1", "37"],
    ["Sum of even numbers", "Print the sum of the even numbers from 1 to 100.", () => 2550, ""],
    ["Sum of odd numbers", "Print the sum of the odd numbers from 1 to 100.", () => 2500, ""],
    ["Product 1 to 5", "Print the product of the numbers from 1 to 5.", () => 120, ""],
    ["Factorial", "A number from 0 to 12 is given. Print its factorial. The factorial of 0 is 1.", (L) => fact(n(L)), "5", "3", "0", "12"],
    ["First 10 multiples", "A number is given. Print its first 10 multiples, each on its own line.", (L) => nums(1, 10).map((i) => i * n(L)), "3", "8", "25"],
    ["Count them", "Use a loop to count how many numbers there are from 1 to 100, and print the count.", () => 100, ""],
    ["Average 1 to N", "N is given. Print the average of the numbers from 1 to N.", (L) => r2(sum(nums(1, n(L))) / n(L)), "4", "9", "1", "10"],
    ["Fibonacci", "Print the first 10 Fibonacci numbers, starting 0, 1, 1, 2. Put each on its own line.", () => fib(10), ""],
  ] },
  { name: "While loops", tip: "A while loop runs as long as its condition is true. Something inside must change, or it never ends.", list: [
    ["1 to 10 with while", "Print the numbers from 1 to 10 with a while loop, each on its own line.", () => nums(1, 10), ""],
    ["10 to 1 with while", "Print the numbers from 10 down to 1 with a while loop, each on its own line.", () => nums(1, 10).reverse(), ""],
    ["Sum with while", "N is given. Print the sum from 1 to N with a while loop.", (L) => sum(nums(1, n(L))), "6", "50", "1"],
    ["Even numbers to 50", "Print the even numbers from 1 to 50 with a while loop, each on its own line.", () => nums(1, 25).map((i) => i * 2), ""],
    ["Table with while", "A number is given. Print its table up to 10 with a while loop, each line like 4 x 1 = 4.", (L) => table(n(L)), "4", "9", "15"],
    ["Reverse a number", "A positive number that doesn't end in 0 is given. Print it backwards. Use % 10 to take off the last digit.", (L) => Number(rev(L[0]!)), "1234", "7", "90871", "55"],
    ["Count the digits", "A positive number is given. Print how many digits it has.", (L) => L[0]!.length, "4821", "7", "1000000", "10"],
    ["Sum of digits", "A positive number is given. Print the sum of its digits.", (L) => digits(L[0]!), "482", "9", "1000", "99999"],
    ["Number palindrome", "A positive number is given. Print Yes if it reads the same backwards, otherwise No.", (L) => yes(L[0] === rev(L[0]!)), "1221", "1234", "7", "12321"],
    ["Until it is right", "Passwords are given, one on each line. For every wrong one print Try again. When you reach sesame, print Welcome and stop.", (L) => [...L.slice(0, L.indexOf("sesame")).map(() => "Try again"), "Welcome"], "hello|1234|sesame", "sesame", "a|b|c|d|sesame"],
  ] },
  { name: "Loops inside loops", tip: "The outer loop makes the rows. The inner loop fills one row.", list: [
    ["Square of stars", "N is given. Print a square of stars, N rows of N stars, with no spaces.", (L) => Array(n(L)).fill(star(n(L))), "4", "2", "1", "6"],
    ["Triangle of stars", "N is given. Print N rows. Row 1 has 1 star, row 2 has 2, and so on.", (L) => up(1, n(L), star), "4", "2", "1", "6"],
    ["Upside-down triangle", "N is given. Print N rows. The first has N stars, and each one after it has one less.", (L) => (nums(1, n(L)).reverse()).map(star), "4", "3", "1", "6"],
    ["Pyramid", "N is given. Print a pyramid N rows high. Row i has N - i spaces, then 2 x i - 1 stars.", (L) => up(1, n(L), (i) => " ".repeat(n(L) - i) + star(2 * i - 1)), "3", "5", "1"],
    ["Number triangle", "N is given. Row i has the numbers from 1 to i with a space between them.", (L) => up(1, n(L), (i) => nums(1, i).join(" ")), "4", "2", "1", "7"],
    ["Tables 1 to 5", "Print the tables from 1 to 5 as a grid. Row i has i x 1 to i x 10 with a space between them.", () => up(1, 5, (i) => nums(1, 10).map((j) => i * j).join(" ")), ""],
    ["Rectangle", "The rows and columns are given, one on each line. Print a rectangle of stars that size.", (L) => Array(n(L)).fill(star(n(L, 1))), "3|5", "1|4", "6|2"],
    ["Diamond", "N is given. Print a pyramid N rows high, then the same pyramid upside down without repeating the widest row.", (L) => [...nums(1, n(L)), ...nums(1, n(L) - 1).reverse()].map((i) => " ".repeat(n(L) - i) + star(2 * i - 1)), "3", "2", "1", "5"],
  ] },
] };

const ten = (L: string[]) => L.slice(0, 10).map(Number), T1 = "4|-2|7|0|15|-9|8|3|-1|6", T2 = "10|20|30|40|50|60|70|80|90|100", T3 = "-5|-3|-8|-1|-7|-2|-9|-4|-6|-11", T4 = "1|3|5|7|9|11|13|15|17|19", hundred = nums(1, 100);
export const MIXED: Stage = { name: "Loops with conditions", goal: "Put two ideas you know together. This is where logic really grows.", levels: [
  { name: "One condition in a loop", tip: "The loop visits every number. The if decides which ones matter.", list: [
    ["Only even", "Print the even numbers from 1 to 50, each on its own line. Use an if inside the loop.", () => nums(1, 50).filter((i) => i % 2 === 0), ""],
    ["Only odd", "Print the odd numbers from 1 to 50, each on its own line. Use an if inside the loop.", () => nums(1, 50).filter((i) => i % 2), ""],
    ["Divisible by 5", "Print the numbers from 1 to 100 that 5 divides exactly, each on its own line.", () => hundred.filter((i) => i % 5 === 0), ""],
    ["Greater than 20", "Go from 1 to 50 and print only the numbers greater than 20, each on its own line.", () => nums(21, 50), ""],
    ["Count the even ones", "N is given. Print how many even numbers there are from 1 to N.", (L) => Math.floor(n(L) / 2), "100", "7", "1", "50"],
    ["Count the odd ones", "N is given. Print how many odd numbers there are from 1 to N.", (L) => Math.ceil(n(L) / 2), "100", "7", "1", "51"],
    ["Count by 7", "N is given. Print how many numbers from 1 to N are divisible by 7.", (L) => Math.floor(n(L) / 7), "100", "6", "7", "365"],
    ["Not by 3", "Print the numbers from 1 to 50 that 3 doesn't divide exactly, each on its own line.", () => nums(1, 50).filter((i) => i % 3), ""],
  ] },
  { name: "Calculating with conditions", tip: "Start a total at 0 and a product at 1. Change them only when the condition is true.", list: [
    ["Sum of even", "N is given. Print the sum of the even numbers from 1 to N.", (L) => sum(nums(1, n(L)).filter((i) => i % 2 === 0)), "100", "9", "1"],
    ["Sum of odd", "N is given. Print the sum of the odd numbers from 1 to N.", (L) => sum(nums(1, n(L)).filter((i) => i % 2)), "100", "9", "1"],
    ["Sum of those by 3", "N is given. Print the sum of the numbers from 1 to N that are divisible by 3.", (L) => sum(nums(1, n(L)).filter((i) => i % 3 === 0)), "20", "100", "2"],
    ["Product of even", "Print the product of the even numbers from 1 to 10.", () => 3840, ""],
    ["By 3 and 5", "Print how many numbers from 1 to 100 are divisible by both 3 and 5.", () => 6, ""],
    ["Largest by 7", "N is given, and it is at least 7. Print the largest number from 1 to N that 7 divides exactly.", (L) => n(L) - (n(L) % 7), "100", "7", "48", "50"],
    ["First even number", "Two numbers are given, one on each line. Print the smallest even number from the first to the second.", (L) => n(L) + (n(L) % 2), "1|100", "8|20", "15|16"],
    ["By 5 but not by 10", "N is given. Print the sum of the numbers from 1 to N that are divisible by 5 but not by 10.", (L) => sum(nums(1, n(L)).filter((i) => i % 5 === 0 && i % 10)), "100", "30", "4"],
  ] },
  { name: "Input, loops and conditions", tip: "Read one number, decide, remember the result, then read the next.", list: [
    ["Count positive", "Ten numbers are given, one on each line. Print how many are greater than zero.", (L) => ten(L).filter((x) => x > 0).length, T1, T2, T3],
    ["Even and odd", "Ten numbers are given, one on each line. Print how many are even, then how many are odd, on two lines.", (L) => [ten(L).filter((x) => x % 2 === 0).length, ten(L).filter((x) => x % 2).length], T1, T4, T2],
    ["Sum of positive", "Ten numbers are given, one on each line. Print the sum of the ones greater than zero.", (L) => sum(ten(L).filter((x) => x > 0)), T1, T2, T3],
    ["Largest of ten", "Ten numbers are given, one on each line. Print the largest. Take care when all of them are negative.", (L) => Math.max(...ten(L)), T1, T2, T3],
    ["Smallest of ten", "Ten numbers are given, one on each line. Print the smallest.", (L) => Math.min(...ten(L)), T1, T2, T3],
    ["How many passed?", "Marks of ten students are given, one on each line. Print how many got 33 or more.", (L) => ten(L).filter((x) => x >= 33).length, "45|32|33|90|12|67|5|71|33|20", T2, "1|2|3|4|5|6|7|8|9|10"],
    ["Divisible by 3", "Ten numbers are given, one on each line. Print how many are divisible by 3.", (L) => ten(L).filter((x) => x % 3 === 0).length, T1, T2, T3],
    ["Average of even", "Ten numbers are given, one on each line. Print the average of the even ones. If there are none, print None.", (L) => { const e = ten(L).filter((x) => x % 2 === 0); return e.length ? r2(sum(e) / e.length) : "None"; }, T1, T4, T2],
  ] },
  { name: "More than one decision", tip: "Check the most special case first, or an easier one will catch it.", list: [
    ["Name every number", "N is given. For every number from 1 to N print Even or Odd, each on its own line.", (L) => up(1, n(L), (i) => (i % 2 ? "Odd" : "Even")), "6", "1", "100"],
    ["FizzBuzz", "N is given. Go from 1 to N. Print Fizz for multiples of 3, Buzz for multiples of 5, FizzBuzz for both, and the number itself otherwise.", (L) => up(1, n(L), (i) => (i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : i)), "15", "5", "100"],
    ["Prime numbers", "N is given. Print all prime numbers from 1 to N, each on its own line.", (L) => nums(1, n(L)).filter(prime), "20", "100", "2"],
    ["Digit sum of 10", "Print all numbers from 1 to 500 whose digits add up to 10, each on its own line.", () => nums(1, 500).filter((i) => digits(i) === 10), ""],
    ["Perfect squares", "N is given. Print the perfect squares from 1 to N, each on its own line.", (L) => nums(1, n(L)).filter((i) => Number.isInteger(Math.sqrt(i))), "100", "10", "1"],
    ["By 3 or 7, not both", "N is given. Print the numbers from 1 to N that are divisible by 3 or 7 but not by both, each on its own line.", (L) => nums(1, n(L)).filter((i) => (i % 3 === 0) !== (i % 7 === 0)), "25", "100", "3"],
  ] },
] };

const S = (L: string[]) => [...(L[0] ?? "")], has = (c: RegExp) => (L: string[]) => S(L).filter((x) => c.test(x)).length;
export const TEXT: Stage = { name: "Strings", goal: "See text as a row of characters, and work through it one at a time.", levels: [
  { name: "Walking through text", tip: "A loop can visit each character, just as it visits each number.", list: [
    ["One on each line", "A word is given. Print each character on its own line.", S, "code", "Hi", "Python3"],
    ["Count without len", "A line of text is given. Count its characters with a loop, without the built-in length, and print the count.", (L) => S(L).length, "hello", "I love code", "a"],
    ["Count the letter a", "A line of text is given. Print how many times the small letter a appears.", has(/a/), "banana", "sky", "A cat sat"],
    ["Count vowels", "A line of text is given. Print how many vowels it has, small or capital.", has(/[aeiou]/i), "Education", "rhythm", "I AM HERE"],
    ["Count consonants", "A line of text is given. Print how many consonants it has. Spaces and digits aren't consonants.", (L) => S(L).filter((c) => letter(c) && !vowel(c)).length, "hello world", "aeiou", "Room 101"],
    ["Capital and small", "A line of text is given. Print how many capital letters, then how many small letters, on two lines.", (L) => [has(/[A-Z]/)(L), has(/[a-z]/)(L)], "Hello World", "abc", "NASA 2026"],
    ["Count digits", "A line of text is given. Print how many digits it has.", has(/\d/), "room 101", "no digits", "9876543210"],
    ["Count spaces", "A sentence is given. Print how many spaces it has.", has(/ /), "I am learning", "word", "a b c d e"],
  ] },
  { name: "Text logic", tip: "Positions start at 0, so the first character is at position 0.", list: [
    ["Reverse it", "A line of text is given. Print it backwards, using a loop.", (L) => rev(L[0]!), "hello", "level up", "x"],
    ["Palindrome", "A word in small letters is given. Print Yes if it reads the same backwards, otherwise No.", (L) => yes(L[0] === rev(L[0]!)), "madam", "hello", "noon", "a"],
    ["Count words", "A sentence is given, with one space between words. Print how many words it has.", (L) => L[0]!.split(" ").length, "I love to code", "hello", "one two three four five six"],
    ["Only vowels", "A line of text is given, with at least one vowel. Print only its vowels, in order, on one line.", (L) => S(L).filter(vowel).join(""), "education", "Good Morning", "why not"],
    ["Only consonants", "A line of text is given, with at least one consonant. Print only its consonants, in order, on one line.", (L) => S(L).filter((c) => letter(c) && !vowel(c)).join(""), "education", "Good Morning", "a1b2c3"],
    ["Even positions", "A word is given. Print the characters at positions 0, 2, 4 and so on, on one line.", (L) => S(L).filter((_, i) => i % 2 === 0).join(""), "programming", "hi", "a", "abcdef"],
    ["Odd positions", "A word of at least two characters is given. Print the characters at positions 1, 3, 5 and so on, on one line.", (L) => S(L).filter((_, i) => i % 2).join(""), "programming", "hi", "abcdef"],
    ["First place it appears", "A word and one character are given, one on each line. Print the position where the character first appears, or -1 if it doesn't. Don't use a built-in find.", (L) => L[0]!.indexOf(L[1]!), "banana|n", "sky|a", "apple|a", "hello|o"],
  ] },
  { name: "Putting it together", tip: "Give each kind of character its own counter.", list: [
    ["Sort out the characters", "A line of text is given. Print how many vowels, consonants, digits and other characters it has, on four lines. A space is an other character.", (L) => { const v = has(/[aeiou]/i)(L), c = has(/[a-z]/i)(L) - v, d = has(/\d/)(L); return [v, c, d, S(L).length - v - c - d]; }, "Room 101!", "abc", "#@! 99"],
    ["Both cases", "A word is given. Print Yes if it has at least one capital and one small letter, otherwise No.", (L) => yes(has(/[A-Z]/)(L) && has(/[a-z]/)(L)), "Hello", "hello", "HELLO", "a1B"],
    ["Repeated characters", "A word in small letters is given. Print how many different characters appear more than once.", (L) => [...count(S(L)).values()].filter((k) => k > 1).length, "programming", "sky", "aabbcc"],
    ["Remove spaces", "A sentence is given. Print it without spaces, using a loop.", (L) => L[0]!.replaceAll(" ", ""), "I love code", "word", "a b c"],
    ["How often each appears", "A word is given. For each different character, in the order it first appears, print the character, a space and how many times it appears.", (L) => [...count(S(L))].map(([c, k]) => `${c} ${k}`), "banana", "abc", "mississippi"],
    ["Equal without ==", "Two words are given, one on each line. Compare them character by character. Print Equal or Different.", (L) => (L[0] === L[1] ? "Equal" : "Different"), "code|code", "code|cope", "code|coder", "a|b"],
    ["First and last in the alphabet", "A word in small letters is given. Print the character that comes last in the alphabet, then the one that comes first, on two lines.", (L) => { const s = S(L).sort(); return [s.at(-1)!, s[0]!]; }, "python", "apple", "z"],
    ["Only letters", "A line of text is given. Print Yes if every character is a letter, otherwise No.", (L) => yes(S(L).every(letter)), "Python", "Python3", "two words", "A"],
  ] },
] };
