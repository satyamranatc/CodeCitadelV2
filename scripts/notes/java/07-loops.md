# Loops
> Repeating work with while, do-while and for, break and continue, loops inside loops, and how to trace a loop on paper when it does something strange.
part: Making decisions
---
Your teacher in class five: "Write *I will not talk in class* a hundred times." By line twelve your hand hurts, and by line forty you've started writing in columns, all the *I*s first. You wanted a loop. You just didn't know the word.

## Three questions for every loop
Before you write any loop, answer these three:

1. Where do I **start**?
2. How long do I **go on**?
3. What **changes** each time?

Forget the third, and the loop never ends.

## while: as long as it's true
```run
int glass = 1;

while (glass <= 3) {
    System.out.println("Wash glass " + glass);
    glass++;
}
System.out.println("Done");
```

Java asks the question *before* each round. If the answer is no at the very start, the loop does nothing at all, and that's fine.

@art flow
{"items":[["glass = 1","The start, only once"],["glass <= 3 ?","Yes: do the block. No: leave"],["Wash glass 1","The work"],["glass++","The change. Then back to the question"]],"back":"again"}
Start, ask, work, change, ask again.
@end

`while` is right when you **don't know how many rounds** there will be. How many digits does a number have?

```run
int number = 4096, digits = 0, sum = 0;

while (number > 0) {
    sum += number % 10;
    number /= 10;
    digits++;
}
System.out.println(digits + " digits, together " + sum);
```

`% 10` takes the last digit, `/ 10` throws it away. Half of all beginner exercises are hidden in these two lines.

::: mistake
A loop that never ends, because nothing changes. Your fan gets loud and the screen fills. Press Ctrl + C in the terminal, or the red square in your editor. It has happened to everybody. It'll happen to you again next week.
:::

## do-while: first do it, then ask
```run in=0|15|7
Scanner in = new Scanner(System.in);
int day;

do {
    System.out.println("Day of the week, 1 to 7:");
    day = in.nextInt();
} while (day < 1 || day > 7);

System.out.println("Thank you, " + day);
```

You can't check an answer before you've asked. So this loop runs at least **once**. Menus and questions like it. Don't forget the semicolon at the end.

## for: you know how many
All three questions in one line:

```run
for (int i = 1; i <= 5; i++) {
    System.out.println("7 x " + i + " = " + 7 * i);
}
```

@art tokens
{"unit":"part","lines":[{"name":"for ( ... )","items":[["int i = 1;","start, once"],["i <= 5;","go on?"],["i++","change, after each round"]]}]}
Read it as: start at one, go on while it's at most five, one more each time.
@end

It doesn't have to go up by one:

```run
for (int i = 10; i > 0; i -= 3) System.out.print(i + " ");
System.out.println("lift off");
```

### Why does everybody start at 0?
```run
for (int i = 0; i < 4; i++) System.out.print(i + " ");
```

Because places in Java are counted from 0, as you'll see with arrays. `i = 0; i < n` gives exactly n rounds. Get used to this form. When you write `<=` with a 0 in front, look twice: that's one round too many, the famous **off by one** mistake.

### Which one, then?
| You know | Take |
|---|---|
| the number of rounds | `for` |
| only when to stop | `while` |
| that it has to run once first | `do-while` |
| you want every item of a list | the short `for`, in the chapter on arrays |

## Collecting something on the way
Nearly every useful loop has a box *outside* that fills up:

```run
int sum = 0, evens = 0;
long product = 1;

for (int i = 1; i <= 10; i++) {
    sum += i;
    product *= i;
    if (i % 2 == 0) evens++;
}
System.out.println(sum + " " + product + " " + evens);
```

A sum starts at 0, a product starts at 1. Can you say why? Anything times 0 stays 0 for ever.

::: mistake
Making the box *inside* the loop: `for (...) { int sum = 0; ... }`. It's thrown away and made new in each round. Next to the pot, not in it.
:::

## break and continue
```run
for (int seat = 1; seat <= 10; seat++) {
    if (seat == 4) continue;
    if (seat == 7) break;
    System.out.print(seat + " ");
}
```

`continue` skips *this* round: seat 4 is broken. `break` leaves the loop for good: from seat 7 on it's reserved.

A classic use: is a number prime? One divider is enough to know, so why go on?

```run
int n = 91;
boolean prime = n > 1;

for (int i = 2; i * i <= n; i++) {
    if (n % i == 0) {
        System.out.println(i + " goes into it");
        prime = false;
        break;
    }
}
System.out.println(n + (prime ? " is prime" : " is not prime"));
```

`i * i <= n` saves a lot of work. If no number up to the root goes in, none above it will either. For a number near a billion that's about 31,000 rounds instead of a billion.

## Loops inside loops
The hands of a clock: the minute hand goes all the way round, and only then the hour hand moves by one. The **inner** loop finishes completely in every round of the **outer** one.

```run
for (int row = 1; row <= 4; row++) {
    for (int star = 1; star <= row; star++) {
        System.out.print("* ");
    }
    System.out.println();
}
```

Star patterns look silly and teach a lot. For each row ask: how many spaces, how many stars?

@art grids
{"items":[{"name":"A pyramid with 4 rows","head":["row","spaces","stars"],"rows":[["1","3","1"],["2","2","3"],["3","1","5"],["4","0","7"]],"on":[]}],"arrows":[]}
Spaces: 4 minus the row. Stars: twice the row, minus one. Find the rule in a small table first, then write the loops.
@end

```run
int n = 4;
for (int row = 1; row <= n; row++) {
    System.out.print(" ".repeat(n - row));
    System.out.println("*".repeat(2 * row - 1));
}
```

`repeat` hides the inner loops. In an exam you may have to write them yourself, so try that too.

### Leaving both loops at once
`break` only leaves the inner one. With a name in front, a **label**, it leaves the outer one:

```run
search:
for (int a = 1; a <= 9; a++) {
    for (int b = 1; b <= 9; b++) {
        if (a * b == 42) {
            System.out.println(a + " x " + b);
            break search;
        }
    }
}
```

Good to know, rarely needed. A method with `return` is usually nicer.

## When a loop goes mad: trace it on paper
Make a table with one column for each variable and go through it by hand, one line for each round. Let's do that for "turn a number around":

```run
int n = 123, back = 0;
while (n > 0) {
    back = back * 10 + n % 10;
    n /= 10;
    System.out.println("n = " + n + ", back = " + back);
}
```

It feels slow. It's quicker than staring at the screen for an hour. *Kaagaz pe chalao, phir computer pe.*

### A "stupid" question: why is it always called i?
From *index*, and before that from maths. For short loops everybody writes `i`, then `j` inside. When the loop walks through something with a name, use the name: `row`, `seat`, `student`.

## Project: guess the number
```run in=50|25|37|31
Scanner in = new Scanner(System.in);
int secret = 31;   // for a real game: (int) (Math.random() * 100) + 1
int guess, tries = 0;

do {
    guess = in.nextInt();
    tries++;
    if (guess < secret) System.out.println(guess + " is too low");
    else if (guess > secret) System.out.println(guess + " is too high");
} while (guess != secret);

System.out.println("Yes! In " + tries + " tries.");
```

::: ask Always guess the middle. How many tries do you need at most, for 1 to 100?
Seven. Every answer throws away half: 100, 50, 25, 12, 6, 3, 1. You've just invented **binary search**.
:::

## Practice
::: try FizzBuzz: from 1 to 15, "Fizz" for 3, "Buzz" for 5, "FizzBuzz" for both, else the number.
```run
for (int i = 1; i <= 15; i++) {
    if (i % 15 == 0) System.out.print("FizzBuzz ");
    else if (i % 3 == 0) System.out.print("Fizz ");
    else if (i % 5 == 0) System.out.print("Buzz ");
    else System.out.print(i + " ");
}
```
The question for both has to come first. The first yes wins, remember?
:::
::: try Print the first ten Fibonacci numbers: each one is the sum of the two before it.
```run
int a = 0, b = 1;
for (int i = 0; i < 10; i++) {
    System.out.print(a + " ");
    int next = a + b;
    a = b;
    b = next;
}
```
:::
::: ask How often does the inner line run? `for (int i = 0; i < 100; i++) for (int j = 0; j < 100; j++) work();`
10,000 times. Loops inside loops multiply. With a thousand each it's already a million.
:::

::: remember
Start, go on, change. `for` when you know how many, `while` when you know when to stop. Collect in a box outside. And when it goes wrong, trace it on paper.
:::
