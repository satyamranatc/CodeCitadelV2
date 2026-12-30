# Abstract Classes and Interfaces
> Promising what must be there without saying how, half-finished classes, contracts that many can sign, default and static methods in interfaces, and which one to choose.
part: Thinking in objects
---
Every shop in the market takes UPI. The chaiwala, the chemist, the big mall. They have different phones, different banks, different staff. What they share is a *promise*: here's a code, scan it, and the money arrives. How that works behind the counter is their business.

A promise without the "how" is what this chapter is about.

## A question with no answer
In the last chapter, `Shape` had an `area()` that gave back 0. That was a lie. "A shape" has no area. Only a circle has one, or a square. Java lets you say so honestly:

```run
abstract class Shape {
    private final String name;

    Shape(String name) { this.name = name; }

    abstract double area();

    void show() { System.out.printf("%s: %.2f%n", name, area()); }
}

class Circle extends Shape {
    private final double r;
    Circle(double r) { super("Circle"); this.r = r; }
    @Override double area() { return Math.PI * r * r; }
}

class Square extends Shape {
    private final double side;
    Square(double side) { super("Square"); this.side = side; }
    @Override double area() { return side * side; }
}

new Circle(1).show();
new Square(2).show();
```

`abstract double area();` has no body, only a semicolon. It says: *every child must answer this*. A class with such a gap is **abstract** itself, and nobody can make an object from it:

```run fails
abstract class Shape {
    abstract double area();
}

Shape s = new Shape();
```

And a child that forgets its homework isn't let through either:

```run fails
abstract class Shape {
    abstract double area();
}

class Triangle extends Shape { }

System.out.println(new Triangle());
```

Look at `show()` again. It stands in the parent and calls `area()`, which doesn't exist there yet. The parent writes the *plan*, and the children fill in the *steps*. That trick has a name, the **template method**, and frameworks are full of it.

::: class
A government form. The headings are printed, the rules are printed, and some lines are blank with a star: "must be filled in". You can't hand in the empty form itself. That's an abstract class.
:::

## Interfaces: a pure contract
```run
interface Payable {
    void pay(double amount);
}

class Upi implements Payable {
    @Override public void pay(double amount) { System.out.println("₹" + amount + " by scanning"); }
}

class Cash implements Payable {
    @Override public void pay(double amount) { System.out.println("₹" + amount + " in notes"); }
}

static void checkout(Payable p) { p.pay(120); }

checkout(new Upi());
checkout(new Cash());
```

An **interface** says what somebody *can do*. Not who they are, and not how. A class **implements** it, which means it signs the contract. `checkout` works with everybody who has signed, also with classes that will be written in ten years.

Everything in an interface is `public` without saying so. That's why the method in the class must be written with `public`:

```run fails
interface Payable { void pay(double amount); }

class Upi implements Payable {
    void pay(double amount) { System.out.println(amount); }
}

new Upi().pay(5);
```

The message says that you promised something public and now want to hide it.

### Signing many contracts
One parent only, but as many interfaces as you like:

```run
interface Telephone { default void call() { System.out.println("Ringing"); } }
interface Camera { void photo(); }
interface Player { void play(String song); }

class Phone implements Telephone, Camera, Player {
    public void photo() { System.out.println("Click"); }
    public void play(String song) { System.out.println("Playing " + song); }
}

Phone p = new Phone();
p.call();
p.photo();
p.play("Kun Faya Kun");

Camera c = p;
c.photo();
```

The same phone, seen as a camera, can only take photos. Each part of your program sees just the side it needs. A photo app that asks for a `Camera` will also take a real camera, a webcam or a drone.

## Methods with a body
For a long time interfaces couldn't hold any code. Then Java wanted to add new methods to `List`, and every class in the world that implemented it would have broken. So Java 8 brought **default** methods:

```run
interface Greeter {
    String name();

    default String greet() { return "Namaste, " + name(); }

    static Greeter of(String name) { return () -> name; }
}

class Student implements Greeter {
    public String name() { return "Asha"; }
}

class Robot implements Greeter {
    public String name() { return "R2"; }
    @Override public String greet() { return "BEEP " + name(); }
}

System.out.println(new Student().greet());
System.out.println(new Robot().greet());
System.out.println(Greeter.of("Ravi").greet());
```

| In an interface | Since | What for |
|---|---|---|
| Method without a body | always | the promise. Everybody must keep it |
| `default` | 8 | a ready answer. You may override it |
| `static` | 8 | a helper that belongs to the interface: `Greeter.of(...)` |
| `private` | 9 | shared by the default methods, hidden from outside |
| A field | always | is always `public static final`, a constant |

(The arrow in `of` is a **lambda**, a short way to write a class with one method. Java Advanced takes its time with it.)

### Two defaults with the same name?
```run
interface Left { default String side() { return "left"; } }
interface Right { default String side() { return "right"; } }

class Both implements Left, Right {
    @Override public String side() { return Left.super.side() + " and " + Right.super.side(); }
}

System.out.println(new Both().side());
```

That's the diamond problem again, and Java doesn't guess. It refuses until *you* decide. `Left.super.side()` calls the one you mean.

## Which one do I take?
| | Abstract class | Interface |
|---|---|---|
| Says | what it **is** | what it **can do** |
| How many | one parent | as many as you like |
| Fields that change | yes | no, only constants |
| Constructor | yes | no |
| Methods | any kind, any access | public, plus private helpers |
| Example | `Shape`, `Account` | `Payable`, `Comparable`, `Runnable` |

@art flow
{"items":[["Do they share real data and code, and are they one family?","Abstract class. Savings and current accounts both have a balance"],["Do quite different things need the same ability?","Interface. A phone and a drone can both take photos"],["Not sure?","Interface. A class can always sign one more, but it can't get a second parent"]]}
Many good designs use both: an interface for the promise, and an abstract class that does half the work.
@end

## One you'll use tomorrow: Comparable
Java can sort numbers and text. Your own class it can't, until you say who comes first:

```run
class Student implements Comparable<Student> {
    final String name;
    final int marks;
    Student(String name, int marks) { this.name = name; this.marks = marks; }

    @Override public int compareTo(Student other) { return Integer.compare(other.marks, marks); }
    @Override public String toString() { return name + " " + marks; }
}

Student[] all = {new Student("Ravi", 61), new Student("Asha", 88), new Student("Meera", 91)};
Arrays.sort(all);
System.out.println(Arrays.toString(all));
```

`Arrays.sort` was written nearly thirty years ago by people who never heard of your Student. It works, because you signed *their* contract: below zero means I come first, zero means equal, above zero means you do. That's the power of an interface.

### A "stupid" question: an interface does nothing. Why write one at all?
A socket in the wall does nothing either. It has no light, no sound. But because of it, any lamp fits in any house, and nobody has to open the wall. You write the interface for the day when the second lamp comes. If there will only ever be one, you don't need it. *Plug point pe bulb nahi hota, par bulb usi se jalta hai.*

## The four big words, together
Every interview asks for the "four pillars of OOP". You know them all now:

| Word | In one sentence | You saw it in |
|---|---|---|
| **Encapsulation** | Hide the data, offer safe doors | BankAccount |
| **Inheritance** | Build on what's there | Student extends Person |
| **Polymorphism** | One call, everybody does it their way | `p.start()` |
| **Abstraction** | Show the what, hide the how | Payable |

## Practice
::: try An interface `Notifier` with `send(String text)`. Two classes, Email and Sms. A method that sends one text through all of them.
```run
interface Notifier { void send(String text); }

class Email implements Notifier { public void send(String t) { System.out.println("Email: " + t); } }
class Sms implements Notifier { public void send(String t) { System.out.println("SMS: " + t); } }

static void tellAll(String text, Notifier... all) {
    for (Notifier n : all) n.send(text);
}

tellAll("Class at 7 pm", new Email(), new Sms());
```
:::
::: ask Can an abstract class have a constructor, if nobody can make an object of it?
Yes. Its children call it with `super(...)` to fill the shared fields.
:::
::: ask Can an abstract class have no abstract methods at all?
Yes. Then it only says: don't make objects of me, use one of my children.
:::
::: ask Can an interface extend another one?
Yes, even several: `interface SmartPhone extends Camera, Player {}`. An interface *extends* an interface, a class *implements* it.
:::

::: remember
Abstract class: what it is, with a half-finished plan. Interface: what it can do, a contract that many can sign. When in doubt, the interface.
:::
