# Input, Output and Changing Types
> Asking the reader a question with Scanner, the nextLine trap, printing neat columns, and turning one type into another without losing anything by accident.
part: First steps
---
So far your program talks and never listens. Like the announcement at the railway station: useful, but try asking it something. In this chapter your program gets ears.

## Scanner: listening to the keyboard
```run in=Asha|20
Scanner in = new Scanner(System.in);

System.out.print("Your name: ");
String name = in.nextLine();
System.out.print("Your age: ");
int age = in.nextInt();

System.out.println("\nHello " + name + ", next year you will be " + (age + 1));
```

`System.out` is the screen, so `System.in` is the keyboard. The **Scanner** sits in between and turns key presses into words and numbers.

In your own file, this has to stand at the very top, before the class. The examples here have it already:

```java
import java.util.Scanner;
```

`import` tells Java where a ready-made tool lives. `java.util` is a drawer, and Scanner lies in it.

| Method | Reads |
|---|---|
| `nextLine()` | everything up to Enter |
| `next()` | one word |
| `nextInt()`, `nextLong()` | a whole number |
| `nextDouble()` | a number with a point |
| `nextBoolean()` | `true` or `false` |

## The famous nextLine trap
Every beginner falls into this one. First the age, then the city:

```run in=20|Indore
Scanner in = new Scanner(System.in);
int age = in.nextInt();
String city = in.nextLine();
System.out.println("Age " + age + ", city [" + city + "]");
```

The city is empty! Java didn't skip your line. Look at what you really typed:

@art cells
{"items":[{"name":"What is waiting in the Scanner","cells":["2","0","Enter","I","n","d","o","r","e"],"hot":[0,1],"note":"nextInt takes only the number and leaves Enter behind"},{"name":"Then nextLine reads up to the next Enter","cells":["Enter","I","n","d","o","r","e"],"hot":[0],"note":"it finds one at once, so the line is empty"}]}
The Enter after 20 was still lying there. nextLine took that.
@end

The simple cure is to read *whole lines* always, and change them yourself:

```run in=20|Indore
Scanner in = new Scanner(System.in);
int age = Integer.parseInt(in.nextLine());
String city = in.nextLine();
System.out.println("Age " + age + ", city [" + city + "]");
```

Or put one empty `in.nextLine();` after `nextInt()`, to clear the Enter away.

::: class
You finish your plate of chaat and leave the empty leaf bowl on the table. The next guest sits down, looks at it, and thinks: "This is my food?" `nextInt` never clears the table.
:::

## Text to number and back
```run
int marks = Integer.parseInt("88");
double price = Double.parseDouble("49.50");
System.out.println(marks + 2);
System.out.println(price * 2);

String text = String.valueOf(88);
System.out.println(text + 2);
```

The last line shows 882. With text, `+` doesn't add, it **joins**. That also explains this little classic:

```run
System.out.println("Sum: " + 5 + 3);
System.out.println("Sum: " + (5 + 3));
System.out.println(5 + 3 + " is the sum");
```

Java goes from left to right. Once there's text on the left, everything after it is joined. Brackets say what you mean.

```run fails
int n = Integer.parseInt("twenty");
```

`parseInt` only accepts digits, with a minus or a plus in front if you like. A space is enough to upset it, so use `text.trim()` first. How to catch such an error is in chapter 11.

## Small to big, big to small
Pour a small glass into a jug: always fine. Pour the jug into the glass, and you have a wet table.

@art flow
{"items":[["byte","1 byte"],["short","2 bytes"],["int","4 bytes"],["long","8 bytes"],["float","4 bytes, but a much wider range"],["double","8 bytes"]]}
Downwards along this list it happens by itself. Going back up, you have to ask for it.
@end

**Small to big** needs nothing. It's called *widening*, or an implicit cast:

```run
int marks = 88;
double exact = marks;
long large = marks;
System.out.println(exact + " " + large);
```

**Big to small** could lose something, so Java refuses until you sign for it. The type in round brackets is your signature. It's an explicit **cast**:

```run fails
double price = 99.99;
int rupees = price;
```

```run
double price = 99.99;
int cut = (int) price;
long rounded = Math.round(price);
System.out.println(cut + " " + rounded);

int big = 130;
System.out.println((byte) big);
```

A cast to `int` cuts, it never rounds. And 130 doesn't fit into a `byte`, which ends at 127, so it turned around and became -126. You signed for it, so Java said nothing.

### A "stupid" question: long has 8 bytes and float only 4, so why does long go into float by itself?
Good eyes. A `float` doesn't keep every digit. It keeps about seven of them and remembers where the point is, so it reaches much *further*. The size of the number survives, the last digits may not. Java accepts that, and you should be careful.

## Neat output with printf
```run
String item = "Samosa";
int count = 3;
double price = 12.5;

System.out.printf("%s x %d = ₹%.2f%n", item, count, count * price);
```

Think of a form with blanks. Every `%` is a blank, and the values fill them in order.

| Blank | For | Example |
|---|---|---|
| `%s` | text, or anything | `Samosa` |
| `%d` | a whole number | `3` |
| `%.2f` | a number with 2 places after the point | `37.50` |
| `%5d`, `%-10s` | the same, at least 5 or 10 wide. Minus means left | columns |
| `%,d` | a whole number with commas | `1,250,000` |
| `%n` | a new line | |

```run
System.out.printf("%-10s %4s %8s%n", "Item", "Qty", "Total");
System.out.printf("%-10s %4d %8.2f%n", "Samosa", 3, 37.5);
System.out.printf("%-10s %4d %8.2f%n", "Chai", 12, 120.0);
```

Straight columns, like a real bill. If you want the text and not the printing, `String.format(...)` does the same and gives it back.

::: mistake
`%d` with a `double`. The program stops with an `IllegalFormatConversionException`. `d` stands for *decimal integer*, a whole number. For a point, take `%f`.
:::

## Project: a shop bill
Everything of these four chapters, together:

```run in=Notebook|45.50|4
Scanner in = new Scanner(System.in);
System.out.print("Item: ");
String item = in.nextLine();
System.out.print("Price: ");
double price = Double.parseDouble(in.nextLine());
System.out.print("How many: ");
int count = Integer.parseInt(in.nextLine());

double sum = price * count, gst = sum * 0.18;

System.out.printf("%n%-12s %8s%n", item, "x" + count);
System.out.printf("%-12s %8.2f%n", "Sum", sum);
System.out.printf("%-12s %8.2f%n", "GST 18%", gst);
System.out.printf("%-12s %8.2f%n", "To pay", sum + gst);
```

::: try Give 5% off before the GST is added.
After `sum`, write `double off = sum * 0.05;`, work out the GST from `sum - off`, and print one more line for the discount.
:::
::: try Ask for a number of seconds and show hours, minutes and seconds.
```run in=7384
Scanner in = new Scanner(System.in);
int s = in.nextInt();
System.out.printf("%d h %d min %d s%n", s / 3600, s % 3600 / 60, s % 60);
```
`/` tells you how many fit, `%` tells you what's left.
:::
::: ask What does `(int) 9.99` give? And `Math.round(9.5)`?
9, because a cast cuts. 10, because `round` goes to the nearest, and up when it stands exactly between.
:::
::: ask How do you read one single letter?
There's no `nextChar()`. Take the first letter of a word: `char c = in.next().charAt(0);`
:::

::: remember
Read whole lines and change them yourself, and the trap can't catch you. Small to big goes by itself. Big to small needs your signature, and it cuts.
:::
