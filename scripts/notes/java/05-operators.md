# Operators
> Doing sums, asking yes or no questions, joining two conditions, the difference between i++ and ++i, and a calm first look at bits.
part: Making decisions
---
A chaiwala does a surprising amount of thinking for one cup. How many glasses fit into this pot? Is there milk left? Is this customer a regular *and* is it before ten? Each of those is a tiny question with a sign in the middle. In Java these signs are called **operators**.

## Sums
```run
int samosas = 23, plates = 5;

System.out.println(samosas + plates);
System.out.println(samosas - plates);
System.out.println(samosas * plates);
System.out.println(samosas / plates);
System.out.println(samosas % plates);
```

The last two belong together. 23 samosas on plates of 5: `/` says 4 full plates, `%` says 3 are left over. `%` is called **modulo**, and it's far more useful than it looks:

| Question | In Java |
|---|---|
| Is it even? | `n % 2 == 0` |
| Does 7 go into it? | `n % 7 == 0` |
| What's the last digit? | `n % 10` |
| All but the last digit? | `n / 10` |
| 10 hours after 20 o'clock? | `(20 + 10) % 24` |

### What comes first?
As in school: `*`, `/` and `%` before `+` and `-`, and brackets before everything. If you have to think about it, the next reader has to as well. Write the brackets.

```run
System.out.println(2 + 3 * 4);
System.out.println((2 + 3) * 4);
```

## Short forms
```run
int score = 10;
score += 5;
score -= 2;
score *= 3;
System.out.println(score);

int visitors = 0;
visitors++;
visitors++;
System.out.println(visitors);
```

`score += 5` means `score = score + 5`. And `visitors++` adds exactly one, because programs count all day long.

### i++ or ++i?
On a line of its own there's no difference. In the middle of something else there is:

```run
int a = 5;
int b = a++;
System.out.println(a + " " + b);

int c = 5;
int d = ++c;
System.out.println(c + " " + d);
```

`a++`: hand over the old value, then add one. `++c`: add one, then hand over the new value.

::: class
Two shopkeepers. The first gives you the ticket with number 5 and *then* turns his counter to 6. The second turns to 6 first, and gives you the 6. Both counters show 6 at the end.
:::

::: mistake
`i = i++;` does nothing at all. The old value is remembered, `i` goes up, and then the old value is put back. College exams love this one. In real code, write `i++;` on a line of its own and sleep well.
:::

## Yes or no questions
A comparison always answers with a `boolean`: `true` or `false`.

```run
int marks = 72;
System.out.println(marks >= 33);
System.out.println(marks == 100);
System.out.println(marks != 100);

boolean passed = marks >= 33;
System.out.println(passed);
```

::: mistake
One `=` puts something into a box. Two `==` ask a question. `if (marks = 100)` is an error in Java, luckily.
:::

### Text needs equals
```run in=yes
Scanner in = new Scanner(System.in);
String answer = in.nextLine();
System.out.println(answer == "yes");
System.out.println(answer.equals("yes"));
```

Both are "yes", and `==` still says false! Remember that a String variable holds an *address*. `==` asks "is this the same object?". `equals` asks "do they say the same?". For text you nearly always want `equals`. The chapter on strings shows what happens behind it.

## Joining questions
| Sign | Say | True when |
|---|---|---|
| `&&` | and | both are true |
| `\|\|` | or | at least one is true |
| `!` | not | it was false |

```run
int age = 19;
boolean hasTicket = false, isMember = true;

System.out.println(age >= 18 && hasTicket);
System.out.println(hasTicket || isMember);
System.out.println(!hasTicket);
System.out.println(age > 12 && age < 20);
```

In maths you write 12 < age < 20. Java can't read that. Ask two questions and join them.

### Java stops asking as soon as it knows
```run
String name = null;
System.out.println(name != null && name.length() > 3);
```

`name.length()` on `null` would crash. But the first half was false, so the whole can't be true any more, and Java never looked at the second half. That's **short circuit**. Put the guard on the left, and the risky question on the right.

::: ask What would happen with a single `&`?
Java would look at both sides, always, and the program would crash here. `&` and `|` on booleans exist, but you'll hardly ever want them.
:::

## A choice in one line
```run
int marks = 28;
String result = marks >= 33 ? "Pass" : "Try again";
System.out.println(result);
```

Question, `?`, the answer for yes, `:`, the answer for no. It's the **ternary** operator, the only one with three parts. Lovely for two short values. Three of them inside each other are a riddle, not code.

## Bits, without fear
Inside, every number is a row of switches, on or off. 5 is `0101`, and 3 is `0011`. Some operators work on the switches directly.

@art grids
{"items":[{"name":"5 & 3: on where both are on","head":["8","4","2","1"],"rows":[["0","1","0","1"],["0","0","1","1"],["0","0","0","1"]],"on":[3]}],"arrows":[]}
First row 5, second row 3, third row the answer: 1.
@end

```run
System.out.println(5 & 3);
System.out.println(5 | 3);
System.out.println(5 ^ 3);
System.out.println(5 << 1);
System.out.println(20 >> 2);
```

| Sign | What it does | Good to know |
|---|---|---|
| `&` | on where both are on | `n & 1` is 1 for odd numbers |
| `\|` | on where at least one is on | switches something on |
| `^` | on where they differ | `n ^ n` is 0. Finds the one number without a partner |
| `~` | turns every switch around | `~5` is -6 |
| `<<` | moves everything left | one step means times two |
| `>>` | moves everything right | one step means divided by two |

### A "stupid" question: will I ever need this?
Not in your first projects. You'll meet it in coding rounds, inside HashMap, in permissions and in colours. Know that it exists, know `& 1` and `^`, and come back when somebody asks. *Abhi tension nahi lene ka.*

## Practice
::: try Is a year a leap year? It is if 4 goes into it, but not 100, except when 400 does.
```run
for (int year : new int[] {2024, 1900, 2000, 2026})
    System.out.println(year + " " + (year % 4 == 0 && year % 100 != 0 || year % 400 == 0));
```
:::
::: try Turn 3,725 seconds into hours, minutes and seconds with `/` and `%` only.
`3725 / 3600` is 1 hour, `3725 % 3600 / 60` is 2 minutes, `3725 % 60` is 5 seconds.
:::
::: ask `int x = 5; x = x++ + ++x;` What is x?
12. `x++` hands over 5 and makes x 6. `++x` makes it 7 and hands over 7. 5 + 7 is 12. Say that in the interview, and add that you'd never write it.
:::
::: ask Why does `10 / 0` crash and `10 / 0.0` doesn't?
Whole numbers have no sign for "endless", so Java throws an `ArithmeticException`. A `double` has one: the answer is `Infinity`.
:::

::: remember
`/` how many fit, `%` what's left. `=` puts, `==` asks, `equals` for text. Guard on the left of `&&`.
:::
