# Variables and Types
> Boxes with a name and a type, the eight basic types, why 7 / 2 is 3, what happens when a number gets too big, and boxes that only hold an address.
part: First steps
---
Look at the shelf of a kirana shop. The rice stands in a drum, the oil in a tin, the saffron in a tiny box. Nobody pours oil into a paper bag. The shopkeeper chose the container *before* the thing went in, and so nothing ever leaks.

Python lets you put anything into any box. Java is that shopkeeper: first say what kind of box it is.

## A variable is a labelled box
```run
int fee = 1500;
int months = 3;
int total = fee * months;

System.out.println(total);
```

Read the first line like this: make a box for a whole number (`int`), call it `fee`, and put 1500 in. The `=` doesn't mean "is equal to". It means "goes into", from right to left.

You name the type only once. After that the box is there:

```run
int score = 10;
score = score + 5;
System.out.println(score);
```

Take the old value, add five, put it back.

### The box refuses the wrong thing
```run fails
int age = "twenty";
```

The program didn't even start. The compiler saw it and stopped. In many other languages you'd find this mistake while a customer is waiting.

### An empty box can't be read
```run fails
int marks;
System.out.println(marks);
```

Java wants to be sure that you put something in first.

## The eight basic types
Java calls them **primitive** types. They hold a plain value, nothing else.

| Type | Size | Holds | Use it for |
|---|---|---|---|
| `byte` | 1 byte | -128 to 127 | raw data, files |
| `short` | 2 bytes | about ±32 thousand | almost never |
| `int` | 4 bytes | about ±2.1 billion | **whole numbers** |
| `long` | 8 bytes | about ±9 million million million | ids, phone numbers, milliseconds |
| `float` | 4 bytes | about 7 digits | graphics, machine learning |
| `double` | 8 bytes | about 15 digits | **numbers with a point** |
| `char` | 2 bytes | one letter or sign | single letters |
| `boolean` | | `true` or `false` | **yes or no** |

Eight look like a lot. In daily work you'll use four: `int`, `double`, `boolean`, and `long` when a number is big. Text is a `String`, and that isn't in this table. We'll come to why.

```run
int students = 42;
long people = 1_450_000_000L;
double average = 72.5;
float small = 1.5f;
char grade = 'A';
boolean passed = true;

System.out.println(students + " " + people + " " + average + " " + small + " " + grade + " " + passed);
```

Four small things to see:

- A `long` number gets an `L` at the end, and a `float` an `f`.
- Underscores in a number are only for your eyes.
- A `char` has **single** quotes and holds exactly one sign. A `String` has double quotes.
- `true` and `false` are written without quotes.

::: mistake
`char grade = "A";` doesn't work. `"A"` is a text that happens to be one letter long. `'A'` is a letter.
:::

## Two surprises with numbers
### 7 / 2 is 3
```run
System.out.println(7 / 2);
System.out.println(7 / 2.0);
System.out.println(7 % 2);
```

Two whole numbers give a whole number, and the rest is thrown away. Not rounded: **thrown away**. As soon as one of them has a point, you get the exact answer. `%` gives you what was left over.

This hides in averages, and it costs beginners hours:

```run
int total = 455, subjects = 6;
double wrong = total / subjects;
double right = (double) total / subjects;

System.out.println(wrong);
System.out.println(right);
```

In the second line Java divided first, got 75, and only *then* made it 75.0. Too late.

### A number that's too big turns around
```run
int big = 2_147_483_647;
System.out.println(big);
System.out.println(big + 1);
```

No error, no warning. The counter jumped from the largest number to the smallest, like the kilometre counter of an old scooter that shows 99999 and then 00000. This is called **overflow**. For large numbers take a `long`. And where a wrong number would be dangerous, `Math.addExact(big, 1)` stops the program instead of lying to you.

::: class
In 2014 the counter of the video "Gangnam Style" came close to 2,147,483,647 views, the largest `int`. YouTube changed its counter to a `long`. The next limit is about nine million million million views. That should do for a while.
:::

### Money
```run
System.out.println(0.1 + 0.2);
```

Computers count in twos, and in twos one tenth never ends. So a `double` is always a tiny bit off. For heights and averages nobody cares. For money, count in paise with `long`, or use `BigDecimal`, which Java Advanced explains.

## Good names
- Small letter first, then a capital for every new word: `totalFee`, `isPresent`. It's called **camelCase**.
- Classes start with a capital: `Student`, `String`, `Main`.
- Letters, digits, `_` and `$`, but never a digit first, and no spaces.
- Words that Java needs itself are taken: `class`, `int`, `for`, `new`, ...

`int d;` saves you two seconds today. `int daysLeft;` saves you ten minutes next month.

## Values that never change
```run fails
final double GST = 0.18;
System.out.println(1000 * GST);
GST = 0.28;
```

`final` closes the box. Write such names in capitals: `MAX_STUDENTS`. It protects you from yourself, at eleven at night.

### Let Java work out the type: var
```run
var city = "Indore";
var pin = 452001;
System.out.println(city.toUpperCase() + " " + pin);
```

`var` isn't "any type". Java looks at the right side, decides *once*, and `city` is a String for ever. Use it where everybody can see the type anyway. It only works inside methods.

## Two kinds of boxes
Now the big idea of this chapter. A primitive box holds the **value itself**. For everything else, such as text, arrays and objects, the box holds only an **address**: where the thing can be found. These are **reference types**.

@art heap
{"stack":[["age","20"],["passed","true"],["name",0],["marks",1]],"heap":[["String","\"Asha\""],["int[]","88, 91, 76"]],"left":"Your variables","right":"Objects"}
`age` holds 20. `name` holds the way to a text that lives somewhere else.
@end

So copying does two different things:

```run
int a = 5;
int b = a;
b = 9;
System.out.println(a + " " + b);

int[] first = {1, 2, 3};
int[] second = first;
second[0] = 99;
System.out.println(first[0]);
```

`b` got its own 5. But `second` only got the address, so both names lead to the same three numbers. *Ghar ek hi hai, chaabi do.*

A reference can also lead nowhere. That's `null`. Ask `null` for something, and the program stops with a `NullPointerException`, the most famous error of Java.

```run fails
String name = null;
System.out.println(name.length());
```

### A "stupid" question: why does String have a capital S and int doesn't?
Because `int` is a basic type, built into the language, and `String` is a class, like the ones you'll write yourself. Classes begin with a capital. So the first letter tells you which kind of box it is.

## Wrappers: a primitive in a gift box
Some parts of Java, such as lists, only take objects. So every primitive has a class that wraps it: `Integer` for `int`, `Double`, `Boolean`, `Character` and so on. Java wraps and unwraps by itself, which is called **autoboxing** and **unboxing**:

```run
Integer boxed = 25;      // boxing
int plain = boxed;       // unboxing
System.out.println(plain + 1);
System.out.println(Integer.MAX_VALUE);
System.out.println(Integer.toBinaryString(10));
```

Use `int` unless something needs an object. A wrapper can be `null`, an `int` never can, and two wrappers must be compared with `equals`, not with `==`.

## Practice
::: try Store your name, age and height, and print them in one sentence.
```run
String name = "Asha";
int age = 20;
double height = 1.62;
System.out.println(name + " is " + age + " years old and " + height + " m tall.");
```
:::
::: try Two glasses, `a` with water and `b` with juice. Swap what's in them.
You need a third glass:
```run
int a = 5, b = 9;
int spare = a;
a = b;
b = spare;
System.out.println(a + " " + b);
```
:::
::: ask What does `System.out.println('A' + 1);` show, and why?
66. A `char` is a number behind the scenes, and the number of A is 65. `(char) ('A' + 1)` gives you B.
:::
::: ask What type would you choose for a mobile number?
`String`. You'll never add two phone numbers together, and as a number it would lose a zero at the front. A `long` would hold it, an `int` wouldn't.
:::

::: remember
First the type, then the name. `int` for whole, `double` for a point, `boolean` for yes or no, `String` for text. A primitive holds the value, a reference holds the address.
:::
