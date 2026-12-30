# Methods
> Giving a piece of work a name, handing things in and getting something back, where a variable lives, overloading, why Java always passes copies, and methods that call themselves.
part: Making decisions
---
In every family there's one person who makes the perfect chai. Nobody tells them each time: water, ginger, wait, milk, tea leaves, sugar, wait. You say one word, "chai!", perhaps "two, less sugar", and a few minutes later two cups come back.

That's a method. A name, some wishes going in, a result coming out. And nobody outside has to know how it's done.

## The first method
```run
static void line() {
    System.out.println("--------------");
}

line();
System.out.println("  Fee receipt");
line();
```

You **define** it once, and **call** it with its name and round brackets. The work happens only when you call.

On this page, methods stand beside your other lines, and the page puts them into the right place. In your own file they go inside the class, but *next to* `main`, never in it:

```java
public class Main {
    static void line() {
        System.out.println("--------------");
    }

    public static void main(String[] args) {
        line();
    }
}
```

## Handing something in
```run
static void greet(String name, int classes) {
    System.out.println("Namaste " + name + ", you have " + classes + " classes today.");
}

greet("Asha", 2);
greet("Ravi", 3);
```

`name` and `classes` are **parameters**, the empty blanks on the form. `"Asha"` and `2` are **arguments**, what you write into them. Java checks both the number and the types:

```run fails
static void greet(String name, int classes) {
    System.out.println("Namaste " + name);
}

greet("Asha");
```

## Getting something back
```run
static double withGst(double price) {
    return price * 1.18;
}

double bill = withGst(1000);
System.out.println(bill);
System.out.println(withGst(200) + withGst(300));
```

@art tokens
{"unit":"part","lines":[{"name":"The head of a method","items":[["static","needs no object"],["double","what comes back"],["withGst","its name"],["(double price)","what goes in"]]}]}
The word before the name says what you'll get. `void` means nothing comes back.
@end

`return` does two things: it hands over the value, and it **ends** the method. A line after it is never reached, and Java even refuses to compile it.

::: mistake
Printing instead of returning. `static void withGst(double p) { System.out.println(p * 1.18); }` looks fine until you want to *add* two of them. Something that's only on the screen can't be used any further. Let the method work out, and let the caller print.
:::

Java also makes sure that something really comes back, in every case:

```run fails
static String result(int marks) {
    if (marks >= 33) return "Pass";
}

System.out.println(result(50));
```

It doesn't help that you called it with 50. For 20 there would be no answer, so Java says no.

## Why bother?
@art compare
{"left":{"title":"Without methods","sub":"The same five lines in six places","points":["GST changes, and you hunt for six places","You find five","main has 400 lines and nobody understands it"]},"right":{"title":"With methods","sub":"Written once, with a name","points":["One change, in one place","You can test the small part alone","main reads like a list of contents"]}}
A good method does one thing, and its name says which.
@end

If you need the word "and" to describe a method, it wants to be two.

## Where does a variable live?
```run fails
static void count() {
    int visitors = 5;
}

count();
System.out.println(visitors);
```

A variable lives between the curly brackets where it was born. That's its **scope**. Outside, nobody knows it. That's a good thing: two methods can both have an `i` and never get in each other's way.

## Same name, other blanks: overloading
```run
static int add(int a, int b) { return a + b; }
static double add(double a, double b) { return a + b; }
static int add(int a, int b, int c) { return a + b + c; }

System.out.println(add(2, 3));
System.out.println(add(2.5, 3));
System.out.println(add(2, 3, 4));
```

Java looks at *what you hand in* and picks the one that fits. That's called **overloading**. You've used it all along: `println` has ten versions, for int, text, boolean and so on.

What comes back doesn't count. Two methods that differ only in that are an error, because `add(2, 3);` alone wouldn't tell Java which one you mean.

### As many as you like: varargs
```run
static int sum(int... numbers) {
    int total = 0;
    for (int n : numbers) total += n;
    return total;
}

System.out.println(sum(1, 2));
System.out.println(sum(5, 10, 15, 20));
System.out.println(sum());
```

Three dots: zero, one or many. Inside, it's an array, which is the next chapter. The dots may only stand at the last parameter.

## Java hands over copies
Read this slowly, because every interviewer asks it.

```run
static void raise(int fee) {
    fee = fee + 500;
}

int fee = 1500;
raise(fee);
System.out.println(fee);
```

Still 1500. The method got a **copy** of the number and changed that. Now the same with an array:

```run
static void raiseAll(int[] fees) {
    fees[0] = fees[0] + 500;
}

int[] fees = {1500, 1800};
raiseAll(fees);
System.out.println(fees[0]);
```

2000! Did Java cheat? No. It copied again, but what stands in the box of an array is its *address*. Two copies of one address lead to the same house.

@art heap
{"stack":[["fees in main",0],["fees in raiseAll",0]],"heap":[["int[]","2000, 1800"]]}
Two names, two copies of the address, one array.
@end

::: class
You photocopy a page and I scribble on the copy: your page is clean. You photocopy your *house key* and I paint your kitchen with it: your kitchen is blue.
:::

So: **Java is always pass by value.** For objects, the value is the address. The method can change what's in the house, but it can't make your key open another one.

```run
static void replace(int[] fees) {
    fees = new int[] {0, 0};
}

int[] fees = {1500, 1800};
replace(fees);
System.out.println(fees[0]);
```

## A method that calls itself
How many people stand before you in the queue? You could walk along and count. Or you ask the person in front: "How many are before you?", and add one. They do the same. The first one says "nobody", and the answer comes back, growing by one each time.

```run
static int before(int place) {
    if (place == 1) return 0;
    return before(place - 1) + 1;
}

System.out.println(before(5));
```

That's **recursion**. It needs two things: a **stop** (the first one in the queue), and a step that brings you **closer** to it.

```run
static long factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

System.out.println(factorial(5));
System.out.println(factorial(20));
```

@art pipe
{"items":[{"step":"factorial(4)","say":"waits for","things":["4 x factorial(3)"]},{"step":"factorial(3)","say":"waits for","things":["3 x factorial(2)"]},{"step":"factorial(2)","say":"waits for","things":["2 x factorial(1)"]},{"step":"factorial(1)","say":"knows it","things":["1"]}]}
Down to the one who knows. Then back up: 1, 2, 6, 24.
@end

And without a stop?

```run fails
static int forever(int n) { return forever(n + 1); }

System.out.println(forever(1));
```

Every call that waits takes up a bit of memory, the **stack**. When it's full, you get a `StackOverflowError`. Yes, that's where the famous website has its name from.

### A "stupid" question: a loop can do all of that, so why recursion?
For counting and factorials, take the loop. But folders have folders in them, and those have folders too. A family tree, a menu with submenus, a chess game: there recursion is short, and a loop is torture. *Jahan cheez ke andar wahi cheez ho, wahan recursion.*

## Practice
::: try Write `isPrime(int n)` and use it to print all primes up to 30.
```run
static boolean isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++) if (n % i == 0) return false;
    return true;
}

for (int i = 1; i <= 30; i++) if (isPrime(i)) System.out.print(i + " ");
```
See how nicely the last line reads now.
:::
::: try Write a recursive method for the sum of the digits of a number.
```run
static int digits(int n) { return n < 10 ? n : n % 10 + digits(n / 10); }

System.out.println(digits(4096));
```
:::
::: ask Parameter and argument: what's the difference?
The parameter is the blank in the method, the argument is the value you put in when you call it.
:::
::: ask Is Java pass by reference for objects?
No. It's always pass by value. For an object the value that's copied is the reference. You can change the object through it, but you can't make the caller's variable point somewhere else.
:::

::: remember
One method, one job, one good name. Return, don't print. Java passes copies, and for objects the copy is an address. Recursion needs a stop.
:::
