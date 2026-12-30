# Project and Interview Questions
> A fee desk built step by step from everything you know, a cheat sheet for the last evening, the questions interviewers really ask, and where to go from here.
part: Building something
---
You can know every spice in the kitchen by name and still never have cooked a meal. This is the meal. Nothing new comes in this chapter. You'll only see how the pieces you have fit together, and that's the part no list of topics can teach.

## The task
A small institute wants a **fee desk**. Read what the owner says, and underline:

> "Every **student** has a name and *pays* in parts. Some are **regular**, they pay ₹12,000. Some have a **scholarship** and pay only a part of it. I want to see *who still owes something*, and nobody should be able to pay too much by mistake."

@art graph
{"nodes":["Student (abstract)","Regular","Scholar","FeeDesk"],"links":[[1,0,"is a"],[2,0,"is a"],[3,0,"has many"]]}
Things became classes. "Some are" became inheritance. "Has many" became a list or a map.
@end

## Step 1: the students
Data private, doors guarded, and one question that every kind answers in its own way:

```java
abstract class Student {
    private final String name;
    private int paid;

    Student(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("A student needs a name");
        this.name = name.strip();
    }

    abstract int fee();

    void pay(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Pay more than zero");
        if (amount > due()) throw new IllegalArgumentException(name + " only owes " + due());
        paid += amount;
    }

    int due() { return fee() - paid; }
    String getName() { return name; }
}
```

`due()` is worked out, not stored. What isn't stored can't go wrong.

## Step 2: the desk, and all of it together
```run
abstract class Student {
    private final String name;
    private int paid;

    Student(String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("A student needs a name");
        this.name = name.strip();
    }

    abstract int fee();

    void pay(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Pay more than zero");
        if (amount > due()) throw new IllegalArgumentException(name + " only owes " + due());
        paid += amount;
    }

    int due() { return fee() - paid; }
    String getName() { return name; }
}

class Regular extends Student {
    static final int FEE = 12_000;
    Regular(String name) { super(name); }
    @Override int fee() { return FEE; }
}

class Scholar extends Student {
    private final int percentOff;
    Scholar(String name, int percentOff) { super(name); this.percentOff = percentOff; }
    @Override int fee() { return Regular.FEE * (100 - percentOff) / 100; }
}

class FeeDesk {
    private final Map<String, Student> students = new TreeMap<>();

    void add(Student s) {
        if (students.putIfAbsent(s.getName(), s) != null) throw new IllegalArgumentException(s.getName() + " is here already");
    }

    void pay(String name, int amount) {
        Student s = students.get(name);
        if (s == null) throw new IllegalArgumentException("Nobody here is called " + name);
        s.pay(amount);
    }

    void report() {
        int open = 0;
        for (Student s : students.values()) {
            System.out.printf("%-8s %8d %8d%n", s.getName(), s.fee(), s.due());
            open += s.due();
        }
        System.out.println("Still open: " + open);
    }
}

static void tryToPay(FeeDesk desk, String name, int amount) {
    try {
        desk.pay(name, amount);
        System.out.println(name + " paid " + amount);
    } catch (IllegalArgumentException e) {
        System.out.println("Not possible. " + e.getMessage());
    }
}

FeeDesk desk = new FeeDesk();
desk.add(new Regular("Ravi"));
desk.add(new Scholar("Asha", 50));

tryToPay(desk, "Ravi", 5000);
tryToPay(desk, "Asha", 9000);
tryToPay(desk, "Kabir", 100);
desk.report();
```

Find them all: encapsulation, a constructor that checks, an abstract method, overriding, a constant, a map, polymorphism in the loop, exceptions with clear words. No part of it is hard any more. It's only *many* small things.

::: try Make it yours. Pick one:
1. A menu with Scanner: add a student, pay, report, leave.
2. A third kind of student: a **sibling**, who pays ₹2,000 less. How many old lines do you have to change? If the answer is more than zero, look again.
3. Keep every payment in an `ArrayList`, with its date, and print a receipt.
:::

### A "stupid" question: how should I have thought of all these classes by myself?
You don't, at first. Write it badly. All in `main`, with arrays, whatever works. Then look at what hurts, and take *that* out into a class. Then the next thing. The clean version you see in books is always the third or fourth one, only nobody tells you. *Pehle chalao, phir sajao.*

## Cheat sheet
| I want to | Write |
|---|---|
| print neatly | `System.out.printf("%-10s %6.2f%n", name, price)` |
| read a number safely | `Integer.parseInt(in.nextLine().strip())` |
| compare text | `a.equals(b)` |
| an exact average | `(double) sum / n` |
| the last digit, and the rest | `n % 10`, `n / 10` |
| look at an array | `Arrays.toString(a)` |
| turn text around | `new StringBuilder(s).reverse().toString()` |
| count things | `map.put(k, map.getOrDefault(k, 0) + 1)` |
| ask what an object is | `if (x instanceof Dog d)` |
| choose from a list | `switch (x) { case 1 -> ...; default -> ...; }` |

## What interviewers ask
Cover the answer, say yours aloud, then look. Aloud is important. In your head everybody is brilliant.

### About Java itself
::: ask Why is Java called platform independent?
The compiler makes bytecode, which belongs to no real machine. Each system has its own JVM that runs it. The program is independent, the JVM isn't.
:::
::: ask Is Java 100% object-oriented?
No. The eight primitive types aren't objects, and `static` members work without one.
:::
::: ask `==` or `equals()`?
`==` compares values for primitives and addresses for objects. `equals()` compares what's inside, if the class has its own version, as String does.
:::

### About classes
::: ask Can `main` be overloaded?
Yes, you may write others with different parameters. The JVM still starts with the one it knows.
:::
::: ask What does `final` do on a variable, a method and a class?
The variable can't get another value. The method can't be overridden. The class can't be extended. Careful: a `final` list can still be filled, only the variable can't point to another list.
:::
::: ask `final`, `finally`, `finalize`?
`final` closes something. `finally` is the block that always runs after `try`. `finalize` was a method called before an object was cleared away. It's outdated, don't use it.
:::
::: ask Abstract class or interface?
An abstract class says what something is. It can have fields and a constructor, and there's only one parent. An interface says what something can do, and a class can sign many. Since Java 8 it may have `default` methods.
:::
::: ask Can a class be `abstract` and `final`?
No. `abstract` says "somebody must extend me", `final` says "nobody may".
:::
::: ask What is a covariant return type?
When you override a method, you may give back a *narrower* type: the parent promises an `Animal`, the child gives a `Dog`. Every dog is an animal, so the promise is kept.
:::

### What does it print?
::: ask `System.out.println(1 + 2 + "3" + 4 + 5);`
`3345`. First 1 + 2 is 3. Then comes text, and from there on everything is joined.
:::
::: ask `String s = "Java"; s.concat(" 25"); System.out.println(s);`
`Java`. The new text was made and nobody caught it.
:::
::: ask `Integer a = 127, b = 127, c = 128, d = 128; System.out.println((a == b) + " " + (c == d));`
```run
Integer a = 127, b = 127, c = 128, d = 128;
System.out.println((a == b) + " " + (c == d));
```
Java keeps ready-made Integers from -128 to 127 and hands out the same ones. From 128 on, each one is new, and `==` compares addresses. Use `equals`.
:::
::: ask What comes back from a method with `try { return 1; } finally { System.out.println("bye"); }`?
It prints "bye" and then gives back 1. `finally` runs before the method really ends.
:::

## Small tasks for the coding round
| Task | The idea |
|---|---|
| Is it a palindrome? | two fingers, from both ends |
| Second largest | one loop, two boxes |
| Is it prime? | up to the root, leave at the first divider |
| Anagrams | sort both, or count the letters |
| Missing number | the sum it should be, minus the sum it is |
| First letter that isn't repeated | count with a map, then walk through once more |
| Two Sum | have I already met the one I need? |

You've solved most of these in this course already. The Practice section here has more, from easy to hard.

## Where to go from here
@art stairs
{"items":[["Java","You are here. Language, objects, first lists"],["Java Advanced","Collections, streams, threads, the JVM"],["SQL","So that nothing is lost when the program ends"],["Spring Boot","A real backend for a real app"]],"up":"one step at a time","over":"Your first job"}
You don't have to run. You only have to not stop.
@end

::: remember
Things become classes, "is a" becomes inheritance, "has many" becomes a list. Make it run, then make it nice. And say your answers aloud.
:::
