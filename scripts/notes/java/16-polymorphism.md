# Polymorphism
> One word, many behaviours: a parent variable that holds any child, how Java picks the method while the program runs, casting back safely, and why it makes programs grow without pain.
part: Thinking in objects
---
Republic Day practice. The teacher calls one word: "Start!" The singers sing. The dancers dance. The boy with the drum drums. She didn't walk to each one and explain. She said the same word to everybody, and each did *their own* thing.

The long word for this is **polymorphism**: many shapes. The idea is as simple as that teacher.

## A parent variable can hold any child
```run
class Performer {
    void start() { System.out.println("..."); }
}
class Singer extends Performer {
    @Override void start() { System.out.println("Singing"); }
}
class Dancer extends Performer {
    @Override void start() { System.out.println("Dancing"); }
}
class Drummer extends Performer {
    @Override void start() { System.out.println("Dhum dhum"); }
}

Performer[] group = {new Singer(), new Drummer(), new Dancer(), new Singer()};

for (Performer p : group) {
    p.start();
}
```

A singer *is a* performer, so a `Performer` box may hold one. In the loop we don't know who stands in front of us, and we don't need to.

## Two types at once
Every object variable has two types, and mixing them up is the reason most people find this hard.

@art compare
{"left":{"title":"The type of the variable","sub":"What the compiler sees","points":["Performer p","Decides what you're allowed to call","Never changes"]},"right":{"title":"The type of the object","sub":"What is really there","points":["new Drummer()","Decides which version runs","Known only while the program runs"]}}
The label on the box, and the thing inside.
@end

```run fails
class Performer { void start() { } }
class Drummer extends Performer {
    @Override void start() { System.out.println("Dhum dhum"); }
    void tuneDrum() { System.out.println("Tuning"); }
}

Performer p = new Drummer();
p.start();
p.tuneDrum();
```

There *is* a drummer in the box, but the label only says Performer. The compiler goes by the label, and not every performer has a drum.

And `p.start()`? That's allowed, and then the *real* object is asked. This choosing at the last moment is called **dynamic dispatch**, or runtime polymorphism.

::: class
You call "Customer care" and don't know who picks up. You may only ask what every agent can do. *How* they answer depends on who's really sitting there.
:::

## What it's good for
Without polymorphism, somebody has to ask everybody what they are:

```java
static double pay(String type, double amount) {
    if (type.equals("upi")) return amount;
    else if (type.equals("card")) return amount * 1.02;
    else if (type.equals("cash")) return amount;
    // a new way to pay? Open this again, and the eleven other places like it
    return 0;
}
```

With it, each one knows its own business:

```run
class Payment {
    double total(double amount) { return amount; }
    String name() { return "Cash"; }
}
class Upi extends Payment {
    @Override String name() { return "UPI"; }
}
class Card extends Payment {
    @Override double total(double amount) { return amount * 1.02; }
    @Override String name() { return "Card"; }
}

static void checkout(Payment p, double amount) {
    System.out.printf("%-5s ₹%.2f%n", p.name(), p.total(amount));
}

checkout(new Payment(), 500);
checkout(new Upi(), 500);
checkout(new Card(), 500);
```

Next month comes "pay later". You write **one new class**. `checkout` stays as it is, untouched and tested. That's what people mean by "open for extension, closed for changes". A long `if` chain that asks for types is nearly always a sign that a method wants to be overridden.

## Up and down: casting objects
**Up**, from child to parent, goes by itself. A drummer is always a performer:

```run
class Performer { void start() { System.out.println("..."); } }
class Drummer extends Performer {
    @Override void start() { System.out.println("Dhum dhum"); }
    void tuneDrum() { System.out.println("Tuning"); }
}

Performer p = new Drummer();        // up: by itself
if (p instanceof Drummer d) {       // down: only after asking
    d.tuneDrum();
}
```

**Down** is a claim: "trust me, there's a drummer in here". `instanceof` asks first, and if the answer is yes, hands you a ready variable `d`. That short form exists since Java 16. In older code you'll see two steps:

```java
if (p instanceof Drummer) {
    Drummer d = (Drummer) p;
    d.tuneDrum();
}
```

And if you claim something that isn't true:

```run fails
class Performer { }
class Singer extends Performer { }
class Drummer extends Performer { }

Performer p = new Singer();
Drummer d = (Drummer) p;
```

A `ClassCastException`. The cast didn't turn the singer into a drummer. A cast never changes an object, it only changes the label.

### Need it often? Think again
If your code is full of `instanceof`, ask yourself whether the method shouldn't sit in the parent and be overridden. One or two are fine. Ten are a cry for help.

## The other kind: overloading
Textbooks speak of two kinds, and so do interviewers:

| | Compile time | Runtime |
|---|---|---|
| By | overloading | overriding |
| Decided by | the compiler, from what you hand in | the JVM, from the real object |
| Example | `println(5)`, `println("Hi")` | `p.start()` |

When somebody just says "polymorphism", they mean the second one.

## Three traps
```run
class Parent {
    String name = "parent";
    static String kind() { return "static parent"; }
    String who() { return "I am the parent"; }
}
class Child extends Parent {
    String name = "child";
    static String kind() { return "static child"; }
    @Override String who() { return "I am the child"; }
}

Parent p = new Child();
System.out.println(p.who());
System.out.println(p.name);
System.out.println(p.kind());
```

Only **methods of objects** are chosen by the real object. **Fields** and **static methods** go by the label on the box. The cure is simple: keep fields private, never give a child a field with the parent's name, and call static methods on the class.

### A "stupid" question: why should I write Performer p = new Singer() and not Singer s = new Singer()?
If you only ever need a singer, write Singer. The parent on the left pays off when *anyone* could stand there: in an array with different ones, or as a parameter like in `checkout(Payment p, ...)`. That's also why everybody writes `List<String> names = new ArrayList<>()`. *Naam bada rakho, andar kuch bhi aa sakta hai.*

## Practice
::: try A `Shape` with `area()`, and two children, `Circle` and `Square`. Add up all the areas in one loop.
```run
class Shape {
    double area() { return 0; }
}
class Circle extends Shape {
    final double r;
    Circle(double r) { this.r = r; }
    @Override double area() { return Math.PI * r * r; }
}
class Square extends Shape {
    final double side;
    Square(double side) { this.side = side; }
    @Override double area() { return side * side; }
}

double sum = 0;
for (Shape s : new Shape[] {new Circle(1), new Square(2), new Circle(0.5)}) sum += s.area();
System.out.printf("%.2f%n", sum);
```
But what's the area of just "a shape"? Zero is a lie. In the next chapter you'll learn to say "there's no answer to that".
:::
::: ask What does this print? `Parent p = new Child(); p.who();`
The child's version. The variable says what may be called, the object says which version runs.
:::
::: ask Why is runtime polymorphism decided so late?
Because only then is it known. Which object ends up in the box may depend on what a user picked five seconds ago.
:::
::: ask Can a constructor be overridden?
No. It isn't inherited, and it has the name of its own class. It can be overloaded, though.
:::

::: remember
The variable decides what you may call. The object decides what happens. New kinds come as new classes, and old code stays closed.
:::
