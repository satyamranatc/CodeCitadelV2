# if, else and switch
> Letting a program choose its way: if, else if, why the order matters, nested questions, the old switch with its trap, and the modern switch that gives something back.
part: Making decisions
---
The guard at the gate of a housing society looks at every visitor. Lives here? Straight in. Delivery? To the lift at the back. Stranger? Phone upstairs first. He doesn't have a special brain. He has three questions in the right order. Today your program becomes that guard.

## if: only when it's true
```run
int balance = 80, price = 50;

if (balance >= price) {
    balance = balance - price;
    System.out.println("Paid. Left: " + balance);
}
System.out.println("Goodbye");
```

In the round brackets stands a question with the answer `true` or `false`. In the curly ones stands what happens on `true`. "Goodbye" is outside, so it always comes.

### else: and if not?
```run
int number = 17;

if (number % 2 == 0) {
    System.out.println("even");
} else {
    System.out.println("odd");
}
```

Exactly one of the two happens. Never both, never none.

::: mistake
A semicolon after the question: `if (balance >= price);`. Java reads it as "if true, do nothing", and then runs the block in every case. No error, just a wrong program.
:::

### Do I need the curly brackets for one line?
Java says no. Write them anyway:

```run
int marks = 20;
if (marks >= 33)
    System.out.println("Passed");
    System.out.println("Here is your certificate");
```

A certificate for 20 marks! Only the first line belongs to the `if`. The spaces are for your eyes, Java doesn't see them.

## Many ways: else if
```run
int marks = 74;

if (marks >= 90) {
    System.out.println("A+");
} else if (marks >= 75) {
    System.out.println("A");
} else if (marks >= 60) {
    System.out.println("B");
} else if (marks >= 33) {
    System.out.println("C");
} else {
    System.out.println("Let's try again together");
}
```

Java goes down and takes the **first** one that's true. Then it leaves the whole thing. So 74 stops at B and never asks about C.

@art flow
{"items":[["marks >= 90?","No. Go on"],["marks >= 75?","No. Go on"],["marks >= 60?","Yes! Print B and leave"],["marks >= 33?","Never asked, though it would be true"]]}
The first yes wins. That's why the strictest question has to stand at the top.
@end

::: try Turn the order around, so that `marks >= 33` stands first. What does somebody with 95 get?
A C. 95 is more than 33, the first yes wins, and nobody asks further. No error message will ever tell you. So test the values at the *edges*: 32, 33, 59, 60, 89, 90.
:::

## Questions inside questions
```run
int age = 25;
boolean hasLicence = true, hasDrunk = false;

if (age >= 18) {
    if (hasLicence && !hasDrunk) {
        System.out.println("Drive carefully");
    } else {
        System.out.println("Take an auto");
    }
} else {
    System.out.println("Wait a few years");
}
```

Two levels are fine. At four you get lost. There's a trick for that: say no early, and leave.

```run
static String mayDrive(int age, boolean licence, boolean drunk) {
    if (age < 18) return "Wait a few years";
    if (!licence) return "Get a licence first";
    if (drunk) return "Take an auto";
    return "Drive carefully";
}

System.out.println(mayDrive(25, true, false));
System.out.println(mayDrive(16, false, false));
```

These are called **guard clauses**. Every line answers one question, and the good case stands at the end, without any nesting. How such a method works comes in chapter 8.

## switch: one thing, many fixed values
When you compare the *same* thing with a list of fixed values, `switch` reads better. First the old form, because you'll meet it in every company:

```run
int day = 3;

switch (day) {
    case 1:
        System.out.println("Monday");
        break;
    case 2:
        System.out.println("Tuesday");
        break;
    case 3:
        System.out.println("Wednesday");
        break;
    default:
        System.out.println("Some other day");
}
```

`default` is the `else` of a switch. And `break` means "out of here". What if you forget it?

```run
int day = 1;

switch (day) {
    case 1: System.out.println("Monday");
    case 2: System.out.println("Tuesday");
    case 3: System.out.println("Wednesday");
}
```

Java jumps in at the right place and then falls through everything below. It's called **fall through**, and it has cost people whole nights.

## The modern switch
Since Java 14 there's a better one. An arrow, no `break`, no falling through:

```run
int day = 6;

switch (day) {
    case 1, 2, 3, 4, 5 -> System.out.println("Class at 7 pm");
    case 6 -> System.out.println("Practice day");
    case 7 -> System.out.println("Sleep late");
    default -> System.out.println("There is no such day");
}
```

And it can **give a value back**. That's a *switch expression*:

```run
String drink = "coffee";

int price = switch (drink) {
    case "tea" -> 10;
    case "coffee" -> 25;
    case "juice" -> 40;
    default -> 0;
};

System.out.println("₹" + price);
```

Look at the semicolon after the last bracket. The whole switch is now one value on the right side of an `=`.

If one case needs several lines, use a block, and `yield` says which value comes out:

```run
int units = 250;
int slab = units <= 100 ? 1 : units <= 300 ? 2 : 3;

double bill = switch (slab) {
    case 1 -> units * 3.0;
    case 2 -> {
        double first = 100 * 3.0;
        yield first + (units - 100) * 5.0;
    }
    default -> 100 * 3.0 + 200 * 5.0 + (units - 300) * 8.0;
};
System.out.println(bill);
```

@art compare
{"left":{"title":"if and else if","sub":"Any question at all","points":["Ranges: marks >= 60","Several things at once: age and ticket","The order matters"]},"right":{"title":"switch","sub":"One thing, fixed values","points":["Numbers, text, and enums","Easy to read as a list","Gives a value back"]}}
A range? Take if. A menu? Take switch.
@end

### A "stupid" question: which one is quicker?
You won't notice any difference, not even with a stopwatch. Take the one your friend understands at the first look.

## Project: a small calculator
```run in=12 * 3.5
Scanner in = new Scanner(System.in);
double a = in.nextDouble();
String sign = in.next();
double b = in.nextDouble();

if (sign.equals("/") && b == 0) {
    System.out.println("Nobody can divide by zero. Not even Java.");
} else {
    double answer = switch (sign) {
        case "+" -> a + b;
        case "-" -> a - b;
        case "*" -> a * b;
        case "/" -> a / b;
        default -> Double.NaN;
    };
    System.out.println(a + " " + sign + " " + b + " = " + answer);
}
```

## Practice
::: try Print the largest of three numbers without `Math.max`.
```run
int a = 14, b = 92, c = 37;
int largest = a;
if (b > largest) largest = b;
if (c > largest) largest = c;
System.out.println(largest);
```
Hold the best one so far in your hand and compare it with the next. You'll use this idea in every loop from now on.
:::
::: try A month as a number. Print how many days it has, with a modern switch.
`case 4, 6, 9, 11 -> 30; case 2 -> 28; default -> 31;`. Then add the leap year from the last chapter.
:::
::: ask What does a `switch` accept?
Whole numbers up to `int`, `char`, `String`, enums and their wrappers. No `double`, no `boolean` and no `long`. Since Java 21 it can also look at the *type* of an object, which Java Advanced shows.
:::
::: ask Does a switch expression need a `default`?
Yes, unless you've covered every value there can be, as with an enum. It must always have something to give back.
:::

::: remember
The first yes wins, so put the strictest question on top. Always write the brackets. Use the arrow in `switch`, and nothing falls through.
:::
