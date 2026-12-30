# Errors and Debugging
> The three kinds of mistakes, reading an error message without panic, catching trouble with try and catch, and a calm way to find any bug.
part: Text and lists
---
You press Run, and the screen turns red. Your heart sinks. "I've broken it."

No. Think of a friend who reads your letter before you post it and says: "Line 4, you forgot the pin code." You wouldn't be afraid of that friend. The red text *is* that friend. It only speaks a bit strangely.

## Three kinds of mistakes
@art family
{"items":[["Compile error","Before it starts","The text breaks a rule of Java. The compiler tells you the line","int x = \"5\";"],["Runtime error","While it runs","The text was fine, but something went wrong on the way","marks[5] of 5"],["Logic error","Nobody tells you","It runs, and the answer is wrong. The hardest kind","total / 6 in whole numbers"]]}
Be glad about the first kind. It's free, quick and exact.
@end

## Reading a compile error
```text
Main.java:4: error: ';' expected
        int fee = 1500
                      ^
1 error
```

Four facts: which **file**, which **line**, **what** is wrong, and a little arrow at the **place**. Always start with the *first* error. One forgotten bracket can cause twenty more below it, and they all vanish together.

| Java says | It usually means |
|---|---|
| `';' expected` | a semicolon is missing, often on the line *above* |
| `cannot find symbol` | a typing mistake, a missing import, or a variable that doesn't live here |
| `incompatible types` | the wrong thing for this box |
| `missing return statement` | there's a way through the method without an answer |
| `reached end of file while parsing` | a `}` is missing |
| `might not have been initialized` | you never put anything into the box |

## Reading a runtime error
```run fails
static int each(int money, int people) {
    return money / people;
}

System.out.println(each(1000, 4));
System.out.println(each(1000, 0));
```

The first call worked, the second one stopped the program. In your terminal you'd see a bit more:

```text
Exception in thread "main" java.lang.ArithmeticException: / by zero
    at Main.each(Main.java:4)
    at Main.main(Main.java:9)
```

This is a **stack trace**. Read it from the top: *what* happened, then *where*, then who had called that. Line 4 is where it fell. Line 9 is often where the real mistake is, because somebody handed in a 0.

The five you'll meet first:

| Exception | What happened |
|---|---|
| `NullPointerException` | you asked something of `null` |
| `ArrayIndexOutOfBoundsException` | a box that doesn't exist |
| `NumberFormatException` | `parseInt("twenty")` |
| `ArithmeticException` | a whole number divided by zero |
| `InputMismatchException` | the Scanner wanted a number and got letters |

## Handling problems: try and catch
Some trouble you can't avoid. People *will* type "twenty". So you make a plan:

```run in=twenty|20
Scanner in = new Scanner(System.in);
int age = -1;

while (age < 0) {
    System.out.println("Your age:");
    String text = in.nextLine();
    try {
        age = Integer.parseInt(text);
    } catch (NumberFormatException e) {
        System.out.println("\"" + text + "\" isn't a number. Digits, please.");
    }
}
System.out.println("Thank you, " + age);
```

Java **tries** the block. If something falls, it jumps straight to the **catch** that fits, and then goes on after it. The program lives.

@art flow
{"items":[["try","Do the risky thing"],["Something falls?","No: skip the catch. Yes: jump there at once, and leave the rest of the try out"],["catch","Your plan for exactly this trouble"],["finally","If you wrote one: it runs in both cases, for tidying up"]]}
Only the lines that can fail belong in the try. Not the whole program.
@end

```run
try {
    int[] seats = new int[3];
    seats[3] = 1;
    System.out.println("You never see this");
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("No such seat: " + e.getMessage());
} finally {
    System.out.println("Counter closed");
}
```

### Throwing one yourself
When somebody hands your method nonsense, say so at the door:

```run fails
static int ticketPrice(int age) {
    if (age < 0) throw new IllegalArgumentException("Age can't be negative: " + age);
    return age < 12 ? 50 : 100;
}

System.out.println(ticketPrice(8));
System.out.println(ticketPrice(-3));
```

An error with a clear sentence, right where the mistake is, beats a strange number three weeks later.

::: mistake
An empty catch: `catch (Exception e) { }`. You've unplugged the smoke alarm because it was loud. The fire is still there. At least print the message.
:::

There's much more to exceptions: the whole family, checked and unchecked, your own types. Java Advanced has a full chapter. For now this is plenty.

## Finding a logic error
No red text, only a wrong answer. Here the average should be 80:

```run
int[] marks = {70, 80, 90};
int sum = 0;
for (int i = 1; i < marks.length; i++) {
    sum += marks[i];
}
System.out.println(sum / marks.length);
```

Don't stare. Don't change things at random. Look at what *really* happens:

```run
int[] marks = {70, 80, 90};
int sum = 0;
for (int i = 1; i < marks.length; i++) {
    sum += marks[i];
    System.out.println("i=" + i + " marks[i]=" + marks[i] + " sum=" + sum);
}
```

There it is. It starts with `i=1`, and the 70 was never counted. Three minutes instead of thirty.

### The debugger does it better
Every editor has one. Click next to a line number, and a red dot appears, a **breakpoint**. Start with the little bug instead of the arrow. The program stops at the dot, and you can see every variable. *Step over* goes on by one line. It's like watching a cricket replay in slow motion.

### A calm way, always the same
1. **Read** the message. Really read it. Aloud, if you like.
2. **Make it happen again**, with the smallest input that still goes wrong.
3. **Guess** what's going on, one guess only.
4. **Look**, with a print or the debugger, whether the guess is right.
5. **Change one thing**, and run it again.

::: class
A doctor doesn't try all the medicines on the shelf at once. Where does it hurt, since when, one test, then one medicine. If you change five things and it works, you don't know why. And tomorrow it comes back.
:::

### A "stupid" question: do experienced programmers still get errors?
All day long. The difference isn't fewer errors. They read the message, nod, and fix it, because they've met it before. Collect yours in a small notebook: message, reason, cure. After two months that's worth more than any course. *Error dushman nahi, teacher hai.*

## Practice
::: ask `String city = null; System.out.println(city.length());` Which kind of error is it?
A runtime error, a `NullPointerException`. The compiler is happy, because `city` is a String. Only while it runs does Java see that nothing is there.
:::
::: try This should count down from 5 to 1, and it never ends. Why? `int i = 5; while (i > 0) { System.out.println(i); i++; }`
`i++` moves away from the end. With `i--` it stops. Whenever a loop doesn't end, look at the line that changes something.
:::
::: try Write `readNumber(String text)`, which gives back the number, or 0 for nonsense.
```run
static int readNumber(String text) {
    try {
        return Integer.parseInt(text.strip());
    } catch (NumberFormatException e) {
        return 0;
    }
}

System.out.println(readNumber(" 42 ") + " " + readNumber("abc"));
```
Is 0 a good answer for nonsense? For a counter perhaps. For a bank account certainly not. That's a decision, not a rule.
:::

::: remember
Read the first message first. Compile errors are gifts. Catch what you can handle, and never swallow it silently. Look, don't guess.
:::
