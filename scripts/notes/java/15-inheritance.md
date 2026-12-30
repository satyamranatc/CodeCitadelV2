# Inheritance
> Building a class on top of another one, what super does, overriding a method, the order in which constructors run, the class Object, and when not to inherit.
part: Thinking in objects
---
Your mother's recipe for dal. Your sister took it over completely, and only changed the tadka. She didn't write the whole recipe again. She wrote: "Like Mummy's. But at the end, garlic instead of cumin." If Mummy finds a better way to wash the lentils tomorrow, your sister's dal gets better too.

That's inheritance.

## The same thing three times
A teacher, a student and a guard all have a name and can come through the gate. Without inheritance you'd write that three times. With it, once:

```run
class Person {
    String name;

    Person(String name) { this.name = name; }

    void enter() { System.out.println(name + " comes in"); }
}

class Student extends Person {
    int marks;

    Student(String name, int marks) {
        super(name);
        this.marks = marks;
    }

    void study() { System.out.println(name + " is studying"); }
}

Student s = new Student("Asha", 88);
s.enter();
s.study();
```

`extends` means: everything a Person has, plus something of my own. `Person` is the **parent** (or superclass), `Student` is the **child** (or subclass).

@art graph
{"nodes":["Person","Student","Teacher","Guard"],"links":[[1,0,"is a"],[2,0,"is a"],[3,0,"is a"]]}
The arrow goes from the child to the parent. Read it aloud: a student *is a* person.
@end

A class can have only **one** parent. But that parent may have a parent too, and so on.

## super: the parent's part
A child can't be finished before its parent part is finished. So the constructor calls the parent's constructor first: `super(name)`.

```run
class A {
    A() { System.out.println("A is ready"); }
}
class B extends A {
    B() { System.out.println("B is ready"); }
}
class C extends B {
    C() { System.out.println("C is ready"); }
}

new C();
```

From the top down, like building a house: foundation, walls, roof. Where you don't write `super()`, Java puts it in for you. But only the one without anything in the brackets:

```run fails
class Person {
    String name;
    Person(String name) { this.name = name; }
}

class Student extends Person {
    int marks;
    Student(int marks) { this.marks = marks; }
}

new Student(88);
```

Person has no empty constructor, so Java can't guess the name. You must write `super(...)` yourself, as the first line. (Since Java 25 you may check your values *before* it. In older versions nothing is allowed there.)

## Overriding: the same, but my way
```run
class Person {
    String name;
    Person(String name) { this.name = name; }

    String greet() { return "Namaste, I am " + name; }
}

class Teacher extends Person {
    String subject;
    Teacher(String name, String subject) { super(name); this.subject = subject; }

    @Override
    String greet() { return super.greet() + ", and I teach " + subject; }
}

System.out.println(new Person("Ravi").greet());
System.out.println(new Teacher("Kavita", "Java").greet());
```

The child writes a method with the **same name and the same parameters**, and its version wins. `super.greet()` calls the parent's version, if you only want to add something to it. Like your sister's tadka.

### Why write @Override?
```run fails
class Person {
    String greet() { return "Namaste"; }
}

class Teacher extends Person {
    @Override
    String great() { return "Good morning, class"; }
}

System.out.println(new Teacher().greet());
```

A typing mistake: `great`. Without `@Override`, Java would think you wanted a brand new method, and you'd search for an hour. With it, the compiler checks that there really is something to override. It costs nothing. Write it always.

| | Overriding | Overloading |
|---|---|---|
| Where | child and parent | usually in one class |
| Name | the same | the same |
| Parameters | the same | different |
| Decided | while it runs, by the real object | by the compiler |
| Example | `greet()` in Teacher | `add(int, int)` and `add(double, double)` |

## What does the child get?
| In the parent it's | The child |
|---|---|
| `public` or `protected` | can use it |
| nothing written | can use it in the same package |
| `private` | has it inside, but can't touch it. It needs the parent's methods |
| a constructor | doesn't inherit it, only calls it with `super(...)` |
| `final` method | can use it, can't override it |
| `final` class | can't exist: nobody may extend it. String is one |

::: class
Papa's bank account isn't yours to touch, although you belong to the family. You ask him, and he does it. `private` stays private, even for children.
:::

## Everybody's grandparent: Object
If a class extends nothing, it extends `Object`. Always. So every single object in Java can do a few things from birth:

```run
class Book {
    String title;
    Book(String title) { this.title = title; }

    @Override public String toString() { return "Book: " + title; }

    @Override public boolean equals(Object other) {
        return other instanceof Book b && b.title.equals(title);
    }
    @Override public int hashCode() { return title.hashCode(); }
}

Book a = new Book("Gitanjali"), b = new Book("Gitanjali");
System.out.println(a);
System.out.println(a == b);
System.out.println(a.equals(b));
```

`toString` tells you what it is. `equals` decides when two are the same. Without your own version, it only compares addresses, like `==`. And `hashCode` always comes along with `equals`: if you write one, write both. Java Advanced explains why, with a HashSet that goes wrong.

## When not to inherit
Say the sentence aloud: "A ... **is a** ...".

- A teacher is a person. Good.
- A car is an engine? No. A car **has an** engine. Then it's a field.

```run
class Engine {
    void start() { System.out.println("Brrrm"); }
}

class Car {
    private final Engine engine = new Engine();

    void drive() {
        engine.start();
        System.out.println("Off we go");
    }
}

new Car().drive();
```

That's called **composition**: building something out of parts. You can swap the engine for an electric one later, and nobody outside notices. Experienced people take composition far more often than inheritance. If you aren't sure, take the field.

::: mistake
Inheriting just to save typing. `class Student extends ArrayList` gives your student 60 methods, among them `clear()` and `sort()`. Ravi doesn't want to be sorted.
:::

### A "stupid" question: why can't a class have two parents, like I do?
Suppose both parents have a method `greet()`, and you don't override it. Whose should Java take? That's called the **diamond problem**. Java's makers said: one parent only, and we don't have the question. If you need abilities from several sides, there are interfaces, two chapters from here. *Ek hi ghar, par hunar kai.*

## Practice
::: try A `Vehicle` with a name and a method `fare(int km)` that takes ₹10 a kilometre. An `Auto` that costs ₹15, and a `Bus` that costs never more than ₹50.
```run
class Vehicle {
    int fare(int km) { return km * 10; }
}
class Auto extends Vehicle {
    @Override int fare(int km) { return km * 15; }
}
class Bus extends Vehicle {
    @Override int fare(int km) { return Math.min(50, super.fare(km)); }
}

System.out.println(new Vehicle().fare(8) + " " + new Auto().fare(8) + " " + new Bus().fare(8));
```
:::
::: ask In which order do the constructors run for `new C()`, if C extends B and B extends A?
A, B, C. The parent is always finished first.
:::
::: ask Can you override a `static` method?
No. A static method belongs to the class, not to an object. If a child has one with the same name, it only *hides* the parent's. The same goes for `private` methods: the child can't see them, so there's nothing to override.
:::
::: ask `super` and `this`: what's the difference?
`this` is me. `super` is the part of me that came from my parent. `this(...)` calls my other constructor, `super(...)` my parent's.
:::

::: remember
"Is a" is inheritance, "has a" is a field. `super` for the parent's part, `@Override` always. One parent only, and at the top stands Object.
:::
